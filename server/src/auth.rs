use crate::{App, books, stats, util::*};
use argon2::{Argon2, PasswordHash, PasswordHasher, PasswordVerifier, password_hash::SaltString};
use axum::{Json, extract::State, http::{HeaderMap, StatusCode}};
use rusqlite::{Connection, OptionalExtension, params};
use serde::Deserialize;
use serde_json::{Value, json};
use std::time::{Duration, Instant};

#[derive(Deserialize)]
pub struct Creds { username: String, password: String, name: Option<String>, invite: Option<String> }

/// Cada contraseña ocupa unos 19 MB mientras se calcula: de a pocas, para no agotar la memoria.
static HASHING: tokio::sync::Semaphore = tokio::sync::Semaphore::const_new(4);

async fn hash(pass: String) -> Res<String> {
    let _turn = HASHING.acquire().await;
    tokio::task::spawn_blocking(move || {
        let mut salt = [0u8; 16];
        getrandom::fill(&mut salt).map_err(|_| Error::internal())?;
        let salt = SaltString::encode_b64(&salt).map_err(|_| Error::internal())?;
        Argon2::default().hash_password(pass.as_bytes(), &salt).map(|h| h.to_string()).map_err(|_| Error::internal())
    }).await.map_err(|_| Error::internal())?
}
async fn verify(pass: String, stored: String) -> bool {
    let _turn = HASHING.acquire().await;
    tokio::task::spawn_blocking(move || PasswordHash::new(&stored)
        .is_ok_and(|h| Argon2::default().verify_password(pass.as_bytes(), &h).is_ok())).await.unwrap_or(false)
}
fn check_pass(p: &str) -> Res<()> {
    if p.chars().count() < 8 { return Err(Error::bad("La contraseña necesita al menos 8 caracteres")) }
    if p.len() > 200 { return Err(Error::bad("La contraseña es demasiado larga")) }
    Ok(())
}
fn new_session(c: &Connection, uid: &str) -> Res<String> {
    let token = random_id(32);
    c.execute("INSERT INTO sessions VALUES(?,?,?)", params![hash_token(&token), uid, now()])?;
    Ok(token)
}

pub fn user_json(c: &Connection, id: &str) -> Res<Value> {
    Ok(c.prepare_cached("SELECT id,username,name,bio,color,goal_minutes,goal_books,settings,visibility,created FROM users WHERE id=?")?
        .query_row([id], |r| Ok(json!({
            "id": r.get::<_, String>(0)?, "username": r.get::<_, String>(1)?, "name": r.get::<_, String>(2)?, "bio": r.get::<_, String>(3)?,
            "color": r.get::<_, i64>(4)?, "goal_minutes": r.get::<_, i64>(5)?, "goal_books": r.get::<_, i64>(6)?,
            "settings": serde_json::from_str::<Value>(&r.get::<_, String>(7)?).unwrap_or(json!({})),
            "visibility": r.get::<_, String>(8)?, "created": r.get::<_, i64>(9)?,
        })))?)
}

/// Límite de cuentas nuevas: por conexión y, por si alguien falsea la suya, uno general diez veces mayor.
fn check_signups(s: &App, h: &HeaderMap) -> Res<()> {
    let Some(max) = s.0.cfg.signups else { return Ok(()) };
    let ip = ["cf-connecting-ip", "x-forwarded-for"].iter().find_map(|k| h.get(*k)?.to_str().ok()?.split(',').next()).unwrap_or("").trim().to_string();
    let mut m = s.0.signups.lock().unwrap_or_else(|e| e.into_inner());
    m.retain(|_, (_, t)| t.elapsed() < Duration::from_secs(3600));
    for (k, max) in [(ip, max), ("*".into(), max * 10)] {
        let e = m.entry(k).or_insert((0, Instant::now()));
        if e.0 >= max { return Err(Error(StatusCode::TOO_MANY_REQUESTS, "Se crearon muchas cuentas hace poco. Inténtalo en una hora".into())) }
        e.0 += 1;
    }
    Ok(())
}

pub async fn register(State(s): State<App>, h: HeaderMap, Json(b): Json<Creds>) -> J {
    if let Some(code) = &s.0.cfg.invite && b.invite.as_deref() != Some(code) {
        return Err(Error(StatusCode::FORBIDDEN, "Este servidor pide un código de invitación".into()));
    }
    let username = b.username.trim().to_lowercase();
    if !(3..=24).contains(&username.len()) || !username.bytes().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'_') {
        return Err(Error::bad("El usuario lleva de 3 a 24 letras sin acento, números o guion bajo"));
    }
    check_pass(&b.password)?;
    let name = b.name.map(|n| n.trim().chars().take(50).collect::<String>()).filter(|n| !n.is_empty()).unwrap_or_else(|| username.clone());
    check_signups(&s, &h)?;
    let pass = hash(b.password).await?;
    s.db(move |c| {
        let taken: bool = c.query_row("SELECT EXISTS(SELECT 1 FROM users WHERE username=?)", [&username], |r| r.get(0))?;
        if taken { return Err(Error(StatusCode::CONFLICT, "Ese nombre de usuario ya existe. Prueba con otro".into())) }
        let id = random_id(12);
        let color = username.bytes().map(i64::from).sum::<i64>() % 8;
        c.execute("INSERT INTO users(id,username,name,color,pass,created) VALUES(?,?,?,?,?,?)", params![id, username, name, color, pass, now()])?;
        let token = new_session(c, &id)?;
        Ok(Json(json!({ "token": token, "me": user_json(c, &id)? })))
    }).await
}

pub async fn login(State(s): State<App>, Json(b): Json<Creds>) -> J {
    let username: String = b.username.trim().to_lowercase().chars().take(24).collect();
    const WINDOW: Duration = Duration::from_secs(600);
    {
        let mut f = s.0.fails.lock().unwrap_or_else(|e| e.into_inner());
        f.retain(|_, (_, t)| t.elapsed() < WINDOW);
        // Se cuenta el intento antes de comprobarlo, para que peticiones simultáneas no esquiven el límite.
        let e = f.entry(username.clone()).or_insert((0, Instant::now()));
        if e.0 >= 10 { return Err(Error(StatusCode::TOO_MANY_REQUESTS, "Demasiados intentos. Espera 10 minutos".into())) }
        e.0 += 1;
    }
    let u = username.clone();
    let row: Option<(String, String)> = s.db(move |c| Ok(c.query_row("SELECT id,pass FROM users WHERE username=?", [u], |r| Ok((r.get(0)?, r.get(1)?))).optional()?)).await?;
    // Con usuario inexistente se hace el mismo trabajo, para no revelar qué cuentas existen.
    let ok = match &row {
        Some((_, p)) => verify(b.password.clone(), p.clone()).await,
        None => { let _ = hash(b.password.clone()).await; false }
    };
    let Some((id, _)) = row.filter(|_| ok) else { return Err(Error(StatusCode::UNAUTHORIZED, "El usuario o la contraseña no coinciden".into())) };
    s.0.fails.lock().unwrap_or_else(|e| e.into_inner()).remove(&username);
    s.db(move |c| { let t = new_session(c, &id)?; Ok(Json(json!({ "token": t, "me": user_json(c, &id)? }))) }).await
}

pub async fn logout(State(s): State<App>, u: User) -> J {
    s.db(move |c| { c.execute("DELETE FROM sessions WHERE token=?", [u.token])?; Ok(Json(json!({}))) }).await
}
pub async fn me(State(s): State<App>, u: User) -> J { s.db(move |c| Ok(Json(user_json(c, &u.id)?))).await }

#[derive(Deserialize)]
pub struct PatchMe { #[serde(flatten)] v: Value, day: Option<String> }

pub async fn patch_me(State(s): State<App>, u: User, Json(PatchMe { v, day }): Json<PatchMe>) -> J {
    let (id, client) = (u.id.clone(), u.client);
    let (out, to) = s.db(move |c| {
        if let Some(n) = text(&v, "name", 50)? {
            if n.is_empty() { return Err(Error::bad("Escribe un nombre")) }
            c.execute("UPDATE users SET name=? WHERE id=?", params![n, u.id])?;
        }
        if let Some(b) = text(&v, "bio", 280)? { c.execute("UPDATE users SET bio=? WHERE id=?", params![b, u.id])?; }
        for (k, max) in [("color", 7), ("goal_minutes", 720), ("goal_books", 1000)] {
            if let Some(x) = v.get(k) {
                let min = if k == "color" { 0 } else { 1 };
                let n = x.as_i64().filter(|n| (min..=max).contains(n)).ok_or_else(|| Error::bad(format!("Elige un número entre {min} y {max}")))?;
                c.execute(&format!("UPDATE users SET {k}=? WHERE id=?"), params![n, u.id])?;
            }
        }
        if v.get("goal_minutes").is_some() && let Some(d) = &day { check_today(d)?; stats::recount(c, &u.id, d)?; }
        if let Some(x) = v.get("visibility").and_then(Value::as_str) {
            if !["friends", "private"].contains(&x) { return Err(Error::bad("Privacidad no válida")) }
            c.execute("UPDATE users SET visibility=? WHERE id=?", params![x, u.id])?;
        }
        if let Some(x) = v.get("settings") {
            // Se mezclan clave a clave, para que dos dispositivos no se pisen ajustes distintos.
            let Value::Object(new) = x else { return Err(Error::bad("Ajustes no válidos")) };
            let old: String = c.query_row("SELECT settings FROM users WHERE id=?", [&u.id], |r| r.get(0))?;
            let mut m: serde_json::Map<String, Value> = serde_json::from_str(&old).unwrap_or_default();
            m.extend(new.clone());
            let t = Value::Object(m).to_string();
            if t.len() > 16_000 { return Err(Error::bad("Ajustes demasiado grandes")) }
            c.execute("UPDATE users SET settings=? WHERE id=?", params![t, u.id])?;
        }
        let to = if v.get("name").is_some() || v.get("visibility").is_some() || v.get("color").is_some() {
            let mut f = friend_ids(c, &u.id)?; f.push(u.id.clone()); f
        } else { vec![u.id.clone()] };
        Ok((user_json(c, &u.id)?, to))
    }).await?;
    s.notify(to, "me", &client, json!({ "id": id }));
    Ok(Json(out))
}

#[derive(Deserialize)]
pub struct Pass { password: String, new: Option<String> }

async fn confirm(s: &App, uid: &str, pass: String) -> Res<()> {
    let id = uid.to_string();
    let stored: String = s.db(move |c| Ok(c.query_row("SELECT pass FROM users WHERE id=?", [id], |r| r.get(0))?)).await?;
    if verify(pass, stored).await { Ok(()) } else { Err(Error(StatusCode::FORBIDDEN, "La contraseña actual no es correcta".into())) }
}
pub async fn password(State(s): State<App>, u: User, Json(b): Json<Pass>) -> J {
    let new = b.new.ok_or_else(|| Error::bad("Falta la contraseña nueva"))?;
    check_pass(&new)?;
    confirm(&s, &u.id, b.password).await?;
    let h = hash(new).await?;
    s.db(move |c| {
        c.execute("UPDATE users SET pass=? WHERE id=?", params![h, u.id])?;
        c.execute("DELETE FROM sessions WHERE user_id=? AND token<>?", params![u.id, u.token])?;
        Ok(Json(json!({})))
    }).await
}
pub async fn delete_me(State(s): State<App>, u: User, Json(b): Json<Pass>) -> J {
    confirm(&s, &u.id, b.password).await?;
    let ids: Vec<String> = s.db(move |c| {
        let ids = c.prepare("SELECT id FROM books WHERE user_id=?")?.query_map([&u.id], |r| r.get(0))?.collect::<Result<_, _>>()?;
        c.execute("DELETE FROM users WHERE id=?", [&u.id])?;
        Ok(ids)
    }).await?;
    for id in ids { books::delete_blobs(&s, &id).await }
    Ok(Json(json!({})))
}
pub async fn export(State(s): State<App>, u: User) -> J {
    s.db(move |c| {
        let bs = books::list_json(c, &u.id)?;
        let mut notes = vec![];
        for b in &bs { notes.extend(books::notes_json(c, b["id"].as_str().unwrap_or(""), &u.id)?) }
        let days: Vec<Value> = c.prepare("SELECT day,seconds,goal FROM days WHERE user_id=? ORDER BY day")?
            .query_map([&u.id], |r| Ok(json!({ "day": r.get::<_, String>(0)?, "seconds": r.get::<_, i64>(1)?, "goal": r.get::<_, i64>(2)? })))?.collect::<Result<_, _>>()?;
        Ok(Json(json!({ "app": "nnnbook", "user": user_json(c, &u.id)?, "books": bs, "notes": notes, "days": days, "words": crate::dict::words_json(c, &u.id)? })))
    }).await
}
