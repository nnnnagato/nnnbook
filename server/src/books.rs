use crate::{App, social::event, util::*};
use axum::{Json, body::Body, extract::{Path, Query, State}, http::{HeaderMap, StatusCode, header}, response::{IntoResponse, Response}};
use futures_util::StreamExt;
use rusqlite::{Connection, OptionalExtension, Row, params};
use serde::Deserialize;
use serde_json::{Value, json};
use tokio::io::{AsyncReadExt, AsyncWriteExt};

const COLS: &str = "id,user_id,title,author,cover,pages,year,lang,description,status,progress,progress_at,location,rating,review,review_spoiler,fav,added,started_on,finished_on,file_name,file_size,updated,shelves";
const STATUS: [&str; 4] = ["want", "reading", "read", "dropped"];

fn row(r: &Row) -> rusqlite::Result<Value> {
    Ok(json!({
        "id": r.get::<_, String>(0)?, "user_id": r.get::<_, String>(1)?, "title": r.get::<_, String>(2)?, "author": r.get::<_, String>(3)?,
        "cover": r.get::<_, String>(4)?, "pages": r.get::<_, Option<i64>>(5)?, "year": r.get::<_, Option<i64>>(6)?, "lang": r.get::<_, String>(7)?,
        "description": r.get::<_, String>(8)?, "status": r.get::<_, String>(9)?, "progress": r.get::<_, f64>(10)?, "progress_at": r.get::<_, i64>(11)?,
        "location": r.get::<_, String>(12)?, "rating": r.get::<_, Option<i64>>(13)?, "review": r.get::<_, String>(14)?, "review_spoiler": r.get::<_, bool>(15)?,
        "fav": r.get::<_, bool>(16)?, "added": r.get::<_, i64>(17)?, "started_on": r.get::<_, Option<String>>(18)?, "finished_on": r.get::<_, Option<String>>(19)?,
        "file_name": r.get::<_, Option<String>>(20)?, "file_size": r.get::<_, Option<i64>>(21)?, "updated": r.get::<_, i64>(22)?,
        "shelves": serde_json::from_str::<Value>(&r.get::<_, String>(23)?).unwrap_or(json!([])),
    }))
}
/// Lo que ve otra persona: sin archivo ni posición exacta.
pub fn public(mut b: Value) -> Value {
    if let Some(o) = b.as_object_mut() { for k in ["location", "file_name", "file_size", "progress_at", "shelves"] { o.remove(k); } }
    b
}
pub fn list_json(c: &Connection, uid: &str) -> Res<Vec<Value>> {
    Ok(c.prepare_cached(&format!("SELECT {COLS} FROM books WHERE user_id=? ORDER BY updated DESC"))?.query_map([uid], row)?.collect::<Result<_, _>>()?)
}
fn get(c: &Connection, id: &str) -> Res<Value> {
    c.prepare_cached(&format!("SELECT {COLS} FROM books WHERE id=?"))?.query_row([id], row).optional()?.ok_or_else(|| Error::not_found("Ese libro ya no está"))
}
fn mine(c: &Connection, id: &str, uid: &str) -> Res<Value> {
    let b = get(c, id)?;
    if b["user_id"] == uid { Ok(b) } else { Err(Error::not_found("Ese libro ya no está")) }
}

pub async fn list(State(s): State<App>, u: User) -> J { s.db(move |c| Ok(Json(json!(list_json(c, &u.id)?)))).await }

pub async fn one(State(s): State<App>, u: User, Path(id): Path<String>) -> J {
    s.db(move |c| {
        let b = get(c, &id)?;
        let owner = b["user_id"].as_str().unwrap_or("").to_string();
        if owner == u.id { return Ok(Json(b)) }
        if !can_view(c, &u.id, &owner)? { return Err(Error::not_found("Ese libro ya no está")) }
        let mut b = public(b);
        b["owner"] = crate::social::brief(c, &owner)?;
        // La reseña es un evento: así se puede responder y dar me gusta.
        b["review_event"] = json!(format!("rev:{id}"));
        Ok(Json(b))
    }).await
}

fn check_cover(v: &str) -> Res<()> {
    if v.is_empty() || v.starts_with("https://") || v.starts_with("/api/covers/") { Ok(()) } else { Err(Error::bad("La portada debe ser un enlace https")) }
}

/// Aplica los campos recibidos y deriva el resto (fechas, estado, eventos para el muro).
fn apply(c: &Connection, uid: &str, id: &str, v: &Value, fresh: bool) -> Res<Value> {
    let old = mine(c, id, uid)?;
    let day = v.get("day").and_then(Value::as_str).unwrap_or("");
    if !day.is_empty() { check_today(day)? }
    let set = |col: &str, val: &dyn rusqlite::ToSql| -> Res<()> { c.prepare_cached(&format!("UPDATE books SET {col}=? WHERE id=?"))?.execute(params![val, id])?; Ok(()) };
    for (k, max) in [("title", 300), ("author", 300), ("lang", 20), ("description", 6000), ("review", 10_000), ("cover", 1000)] {
        if let Some(t) = text(v, k, max)? {
            if k == "title" && t.is_empty() { return Err(Error::bad("Escribe el título del libro")) }
            if k == "cover" { check_cover(&t)? }
            set(k, &t)?;
        }
    }
    for (k, lo, hi) in [("pages", 1, 100_000), ("year", -3000, 2200), ("rating", 1, 10)] {
        match v.get(k) {
            None => {}
            Some(Value::Null) => set(k, &None::<i64>)?,
            Some(x) => { let n = x.as_i64().filter(|n| (lo..=hi).contains(n)).ok_or_else(|| Error::bad(match k { "pages" => "Las páginas deben ser un número mayor que 0", "year" => "El año no es válido", _ => "La valoración no es válida" }))?; set(k, &n)? }
        }
    }
    for k in ["fav", "review_spoiler"] { if let Some(b) = v.get(k).and_then(Value::as_bool) { set(k, &b)? } }
    if let Some(l) = v.get("shelves") {
        let bad = || Error::bad("Los estantes no son válidos");
        let mut names: Vec<String> = vec![];
        for n in l.as_array().filter(|l| l.len() <= 50).ok_or_else(bad)? {
            let n = n.as_str().map(str::trim).filter(|n| !n.is_empty() && n.chars().count() <= 60).ok_or_else(bad)?;
            if !names.iter().any(|x| x == n) { names.push(n.into()) }
        }
        set("shelves", &json!(names).to_string())?;
    }
    for k in ["started_on", "finished_on"] {
        match v.get(k) { None => {}, Some(Value::Null) => set(k, &None::<String>)?,
            Some(d) => { let d = d.as_str().filter(|d| day_number(d).is_some()).ok_or_else(|| Error::bad("Fecha no válida"))?; set(k, &d)? } }
    }
    let was = old["status"].as_str().unwrap_or("want").to_string();
    let mut status = was.clone();
    let mut progress = old["progress"].as_f64().unwrap_or(0.0);
    let before = progress;
    if let Some(p) = v.get("progress") {
        let p = p.as_f64().filter(|p| (0.0..=1.0).contains(p)).ok_or_else(|| Error::bad("El progreso va de 0 a 100 %"))?;
        // Gana la lectura más reciente: un móvil que estuvo sin conexión no retrocede lo avanzado en el PC.
        let at = v.get("progress_at").and_then(Value::as_i64).unwrap_or_else(now).min(now());
        if at >= old["progress_at"].as_i64().unwrap_or(0) {
            progress = p;
            set("progress", &p)?;
            set("progress_at", &at)?;
            if let Some(l) = text(v, "location", 2000)? { set("location", &l)? }
            if p > 0.0 && ["want", "dropped"].contains(&status.as_str()) { status = "reading".into() }
        }
    }
    if let Some(x) = v.get("status") {
        status = x.as_str().filter(|x| STATUS.contains(x)).ok_or_else(|| Error::bad("Estado no válido"))?.to_string();
    }
    if status != was || fresh {
        set("status", &status)?;
        if status == "read" {
            set("progress", &1.0)?;
            if was != "read" { set("progress_at", &now())?; }
            if v.get("finished_on").is_none() && !day.is_empty() { set("finished_on", &day)? }
        } else if was == "read" && v.get("finished_on").is_none() { set("finished_on", &None::<String>)?; c.execute("DELETE FROM events WHERE id=?", [format!("fin:{id}")])?; }
        if status == "reading" {
            // Volver a empezar un libro terminado parte de cero.
            if was == "read" && v.get("progress").is_none() { set("progress", &0.0)?; set("progress_at", &now())?; set("location", &"")? }
            if old["started_on"].is_null() && v.get("started_on").is_none() && !day.is_empty() { set("started_on", &day)? }
        }
        let kind = match status.as_str() { "reading" => "start", "read" => "fin", "dropped" => "drop", _ => "want" };
        event(c, &format!("{kind}:{id}"), uid, kind, Some(id), None, json!({}))?;
    } else if progress > before + 0.001 && !day.is_empty() {
        let eid = format!("prog:{id}:{day}");
        let from: f64 = c.query_row("SELECT data FROM events WHERE id=?", [&eid], |r| r.get::<_, String>(0)).optional()?
            .and_then(|d| serde_json::from_str::<Value>(&d).ok()).and_then(|d| d["from"].as_f64()).unwrap_or(before);
        event(c, &eid, uid, "progress", Some(id), None, json!({ "from": from, "to": progress }))?;
    }
    if v.get("review").is_some() || v.get("rating").is_some() {
        let b = get(c, id)?;
        let eid = format!("rev:{id}");
        if b["review"] == "" && b["rating"].is_null() { c.execute("DELETE FROM events WHERE id=?", [eid])?; }
        else if b["review"] != old["review"] || b["rating"] != old["rating"] { event(c, &eid, uid, "review", Some(id), None, json!({}))?; }
    }
    let b = get(c, id)?;
    c.execute("UPDATE books SET updated=?, work_key=? WHERE id=?", params![now(), work_key(b["title"].as_str().unwrap_or(""), b["author"].as_str().unwrap_or("")), id])?;
    get(c, id)
}

pub async fn create(State(s): State<App>, u: User, Json(v): Json<Value>) -> J {
    let id = match v.get("id").and_then(Value::as_str) { Some(i) => { check_id(i)?; i.to_string() } None => random_id(12) };
    let title = text(&v, "title", 300)?.filter(|t| !t.is_empty()).ok_or_else(|| Error::bad("Escribe el título del libro"))?;
    let (bid, client) = (id.clone(), u.client);
    let (b, to) = s.db(move |c| {
        if let Some(owner) = c.query_row("SELECT user_id FROM books WHERE id=?", [&id], |r| r.get::<_, String>(0)).optional()? {
            // Reintento de una creación hecha sin conexión.
            return if owner == u.id { Ok((get(c, &id)?, vec![])) } else { Err(Error::bad("Identificador no válido")) };
        }
        c.execute("INSERT INTO books(id,user_id,title,work_key,added,updated) VALUES(?1,?2,?3,'',?4,?4)", params![id, u.id, title, now()])?;
        let b = apply(c, &u.id, &id, &v, true)?;
        // Un historial importado no inunda el muro de los amigos.
        if v.get("quiet").and_then(Value::as_bool) == Some(true) { c.execute("DELETE FROM events WHERE book_id=?", [&id])?; }
        Ok((b, audience(c, &u.id)?))
    }).await?;
    s.notify(to, "books", &client, json!({ "id": bid }));
    Ok(Json(b))
}
pub async fn patch(State(s): State<App>, u: User, Path(id): Path<String>, Json(v): Json<Value>) -> J {
    let (bid, client) = (id.clone(), u.client);
    let (b, to) = s.db(move |c| Ok((apply(c, &u.id, &id, &v, false)?, audience(c, &u.id)?))).await?;
    s.notify(to, "books", &client, json!({ "id": bid }));
    Ok(Json(b))
}
pub async fn remove(State(s): State<App>, u: User, Path(id): Path<String>) -> J {
    let (bid, client) = (id.clone(), u.client);
    let to = s.db(move |c| { mine(c, &id, &u.id)?; c.execute("DELETE FROM books WHERE id=?", [id])?; audience(c, &u.id) }).await?;
    delete_blobs(&s, &bid).await;
    s.notify(to, "books", &client, json!({ "id": bid }));
    Ok(Json(json!({})))
}
pub async fn readers(State(s): State<App>, u: User, Path(id): Path<String>) -> J {
    s.db(move |c| {
        let (owner, key): (String, String) = c.query_row("SELECT user_id,work_key FROM books WHERE id=?", [&id], |r| Ok((r.get(0)?, r.get(1)?)))?;
        if !can_view(c, &u.id, &owner)? { return Err(Error::not_found("Ese libro ya no está")) }
        let mut out = vec![];
        for f in friend_ids(c, &u.id)? {
            if f == owner || !can_view(c, &u.id, &f)? { continue }
            let b = c.prepare_cached(&format!("SELECT {COLS} FROM books WHERE user_id=? AND work_key=? LIMIT 1"))?.query_row([&f, &key], row).optional()?;
            if let Some(b) = b { let mut b = public(b); b["owner"] = crate::social::brief(c, &f)?; out.push(b) }
        }
        Ok(Json(json!(out)))
    }).await
}

// ---------- comentarios y citas ----------

pub fn notes_json(c: &Connection, book: &str, viewer: &str) -> Res<Vec<Value>> {
    Ok(c.prepare_cached("SELECT n.id,n.body,n.quote,n.cfi,n.progress,n.spoiler,n.private,n.created,n.user_id=?2,
        (SELECT COUNT(*) FROM likes WHERE event_id='note:'||n.id),(SELECT COUNT(*) FROM replies WHERE event_id='note:'||n.id),
        EXISTS(SELECT 1 FROM likes WHERE event_id='note:'||n.id AND user_id=?2)
        FROM notes n WHERE n.book_id=?1 AND (n.private=0 OR n.user_id=?2) ORDER BY n.progress, n.created")?
        .query_map([book, viewer], |r| { let own: bool = r.get(8)?; Ok(json!({
            "id": r.get::<_, String>(0)?, "book_id": book, "body": r.get::<_, String>(1)?, "quote": r.get::<_, String>(2)?,
            "cfi": if own { r.get::<_, String>(3)? } else { String::new() }, "progress": r.get::<_, f64>(4)?, "spoiler": r.get::<_, bool>(5)?,
            "private": r.get::<_, bool>(6)?, "created": r.get::<_, i64>(7)?, "event_id": format!("note:{}", r.get::<_, String>(0)?),
            "likes": r.get::<_, i64>(9)?, "replies": r.get::<_, i64>(10)?, "liked": r.get::<_, bool>(11)?,
        })) })?.collect::<Result<_, _>>()?)
}
pub async fn notes(State(s): State<App>, u: User, Path(id): Path<String>) -> J {
    s.db(move |c| {
        let owner: String = c.query_row("SELECT user_id FROM books WHERE id=?", [&id], |r| r.get(0))?;
        if !can_view(c, &u.id, &owner)? { return Err(Error::not_found("Ese libro ya no está")) }
        Ok(Json(json!(notes_json(c, &id, &u.id)?)))
    }).await
}
/// Las notas privadas y los subrayados sin comentario no salen en el muro.
fn sync_note_event(c: &Connection, uid: &str, id: &str) -> Res<()> {
    let (book, private, body): (String, bool, String) = c.query_row("SELECT book_id,private,body FROM notes WHERE id=?", [id], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))?;
    let eid = format!("note:{id}");
    if private || body.is_empty() { c.execute("DELETE FROM events WHERE id=?", [eid])?; return Ok(()) }
    if !c.query_row("SELECT EXISTS(SELECT 1 FROM events WHERE id=?)", [&eid], |r| r.get::<_, bool>(0))? { event(c, &eid, uid, "note", Some(&book), Some(id), json!({}))?; }
    Ok(())
}
pub async fn add_note(State(s): State<App>, u: User, Path(book): Path<String>, Json(v): Json<Value>) -> J {
    let id = match v.get("id").and_then(Value::as_str) { Some(i) => { check_id(i)?; i.to_string() } None => random_id(12) };
    let (bid, client) = (book.clone(), u.client);
    let to = s.db(move |c| {
        mine(c, &book, &u.id)?;
        let (body, quote, cfi) = (text(&v, "body", 5000)?.unwrap_or_default(), text(&v, "quote", 3000)?.unwrap_or_default(), text(&v, "cfi", 2000)?.unwrap_or_default());
        if body.is_empty() && quote.is_empty() { return Err(Error::bad("Escribe un comentario")) }
        let flag = |k: &str| v.get(k).and_then(Value::as_bool).unwrap_or(false);
        let p = v.get("progress").and_then(Value::as_f64).unwrap_or(0.0).clamp(0.0, 1.0);
        let n = c.execute("INSERT OR IGNORE INTO notes VALUES(?,?,?,?,?,?,?,?,?,?)", params![id, u.id, book, body, quote, cfi, p, flag("spoiler"), flag("private"), now()])?;
        if n > 0 { sync_note_event(c, &u.id, &id)?; }
        audience(c, &u.id)
    }).await?;
    s.notify(to, "notes", &client, json!({ "book": bid }));
    Ok(Json(json!({})))
}
/// Todo lo que la persona ha subrayado o comentado, en todos sus libros.
pub async fn quotes(State(s): State<App>, u: User) -> J {
    s.db(move |c| Ok(Json(json!(c.prepare_cached("SELECT id,book_id,body,quote,cfi,progress,private,created FROM notes WHERE user_id=? ORDER BY created DESC")?
        .query_map([&u.id], |r| Ok(json!({ "id": r.get::<_, String>(0)?, "book_id": r.get::<_, String>(1)?, "body": r.get::<_, String>(2)?, "quote": r.get::<_, String>(3)?,
            "cfi": r.get::<_, String>(4)?, "progress": r.get::<_, f64>(5)?, "private": r.get::<_, bool>(6)?, "created": r.get::<_, i64>(7)? })))?
        .collect::<Result<Vec<_>, _>>()?)))).await
}
fn note_book(c: &Connection, id: &str, uid: &str) -> Res<String> {
    c.query_row("SELECT book_id FROM notes WHERE id=? AND user_id=?", [id, uid], |r| r.get(0)).optional()?.ok_or_else(|| Error::not_found("Ese comentario ya no está"))
}
pub async fn patch_note(State(s): State<App>, u: User, Path(id): Path<String>, Json(v): Json<Value>) -> J {
    let client = u.client;
    let (book, to) = s.db(move |c| {
        let book = note_book(c, &id, &u.id)?;
        if let Some(b) = text(&v, "body", 5000)? { c.execute("UPDATE notes SET body=? WHERE id=?", params![b, id])?; }
        for k in ["spoiler", "private"] { if let Some(b) = v.get(k).and_then(Value::as_bool) { c.execute(&format!("UPDATE notes SET {k}=? WHERE id=?"), params![b, id])?; } }
        sync_note_event(c, &u.id, &id)?;
        Ok((book, audience(c, &u.id)?))
    }).await?;
    s.notify(to, "notes", &client, json!({ "book": book }));
    Ok(Json(json!({})))
}
pub async fn del_note(State(s): State<App>, u: User, Path(id): Path<String>) -> J {
    let client = u.client;
    let (book, to) = s.db(move |c| { let b = note_book(c, &id, &u.id)?; c.execute("DELETE FROM notes WHERE id=?", [id])?; Ok((b, audience(c, &u.id)?)) }).await?;
    s.notify(to, "notes", &client, json!({ "book": book }));
    Ok(Json(json!({})))
}

// ---------- archivos ----------

fn file_path(s: &App, id: &str) -> std::path::PathBuf { s.0.cfg.data.join("files").join(id) }
fn cover_path(s: &App, id: &str) -> std::path::PathBuf { s.0.cfg.data.join("covers").join(id) }
pub async fn delete_blobs(s: &App, id: &str) {
    let _ = tokio::fs::remove_file(file_path(s, id)).await;
    let _ = tokio::fs::remove_file(cover_path(s, id)).await;
    if let Some(c) = &s.0.cloud { c.remove(&format!("files/{id}")).await; c.remove(&format!("covers/{id}")).await }
}
/// Tras recibir un archivo se sube a la nube; si no se puede, no se da por guardado.
async fn keep(s: &App, dir: &str, id: &str, path: &std::path::Path) -> Res<()> {
    let Some(c) = &s.0.cloud else { return Ok(()) };
    let r = c.upload(&format!("{dir}/{id}"), path).await;
    if r.is_err() { let _ = tokio::fs::remove_file(path).await; }
    r
}
/// Abre el archivo; si el disco se vació al dormir, lo trae de la nube.
async fn open(s: &App, dir: &str, id: &str, missing: &str) -> Res<tokio::fs::File> {
    let path = s.0.cfg.data.join(dir).join(id);
    if let Ok(f) = tokio::fs::File::open(&path).await { return Ok(f) }
    if let Some(c) = &s.0.cloud && c.fetch(&format!("{dir}/{id}"), &path).await? { return Ok(tokio::fs::File::open(&path).await?) }
    Err(Error::not_found(missing))
}
/// Bytes que aún caben: lo que le queda a la persona y lo que queda en todo el servidor.
fn room(s: &App, c: &Connection, uid: &str, book: &str, own: &str) -> Res<u64> {
    let used = |all: bool| c.query_row(&format!("SELECT COALESCE(SUM(COALESCE(file_size,0)+cover_size),0)-COALESCE((SELECT COALESCE({own},0) FROM books WHERE id=?1),0) FROM books WHERE ?3 OR user_id=?2"), params![book, uid, all], |r| r.get::<_, i64>(0));
    let left = |mb: u64, used: i64| (mb * 1_048_576).saturating_sub(used.max(0) as u64);
    let mine = left(s.0.cfg.quota_mb, used(false)?);
    Ok(match s.0.cfg.total_mb { Some(t) => mine.min(left(t, used(true)?)), None => mine })
}

/// Escribe a un temporal y renombra al final: una subida cortada nunca deja un libro a medias.
async fn receive(body: Body, dest: &std::path::Path, max: u64) -> Res<u64> {
    let tmp = dest.with_extension(format!("{}.part", random_id(6)));
    let r = async {
        let mut f = tokio::fs::File::create(&tmp).await?;
        let (mut n, mut st) = (0u64, body.into_data_stream());
        while let Some(chunk) = st.next().await {
            let chunk = chunk.map_err(|_| Error::bad("La subida se interrumpió"))?;
            n += chunk.len() as u64;
            if n > max { return Err(Error(StatusCode::PAYLOAD_TOO_LARGE, format!("El archivo supera el espacio disponible ({} MB)", max / 1_048_576))) }
            f.write_all(&chunk).await?;
        }
        if n == 0 { return Err(Error::bad("El archivo está vacío")) }
        f.flush().await?;
        drop(f);
        tokio::fs::rename(&tmp, dest).await?;
        Ok(n)
    }.await;
    if r.is_err() { let _ = tokio::fs::remove_file(&tmp).await; }
    r
}

#[derive(Deserialize)]
pub struct Name { name: String }
pub async fn put_file(State(s): State<App>, u: User, Path(id): Path<String>, Query(q): Query<Name>, body: Body) -> J {
    let (uid, bid) = (u.id.clone(), id.clone());
    let t = s.clone();
    let left = s.db(move |c| { mine(c, &bid, &uid)?; room(&t, c, &uid, &bid, "file_size") }).await?;
    let size = receive(body, &file_path(&s, &id), left.min(s.0.cfg.max_file_mb * 1_048_576)).await?;
    keep(&s, "files", &id, &file_path(&s, &id)).await?;
    let name: String = q.name.chars().filter(|c| !c.is_control()).take(200).collect();
    let bid = id.clone();
    let b = s.db(move |c| {
        // La posición guardada pertenece al archivo anterior; el porcentaje sí se conserva.
        c.execute("UPDATE books SET file_name=?,file_size=?,location='',updated=? WHERE id=?", params![name, size as i64, now(), bid])?;
        get(c, &bid)
    }).await?;
    s.notify(vec![u.id], "books", &u.client, json!({ "id": id }));
    Ok(Json(b))
}
pub async fn get_file(State(s): State<App>, u: User, Path(id): Path<String>) -> Res<Response> {
    let bid = id.clone();
    s.db(move |c| mine(c, &bid, &u.id).map(|_| ())).await?;
    let f = open(&s, "files", &id, "Este libro no tiene archivo").await?;
    let len = f.metadata().await?.len();
    Ok(([(header::CONTENT_TYPE, "application/octet-stream".to_string()), (header::CONTENT_LENGTH, len.to_string()), (header::CACHE_CONTROL, "private, no-store".into())],
        Body::from_stream(tokio_util::io::ReaderStream::with_capacity(f, 64 * 1024))).into_response())
}
pub async fn del_file(State(s): State<App>, u: User, Path(id): Path<String>) -> J {
    let bid = id.clone();
    let uid = u.id.clone();
    let b = s.db(move |c| { mine(c, &bid, &uid)?; c.execute("UPDATE books SET file_name=NULL,file_size=NULL,location='',updated=? WHERE id=?", params![now(), bid])?; get(c, &bid) }).await?;
    let _ = tokio::fs::remove_file(file_path(&s, &id)).await;
    if let Some(c) = &s.0.cloud { c.remove(&format!("files/{id}")).await }
    s.notify(vec![u.id], "books", &u.client, json!({ "id": id }));
    Ok(Json(b))
}

fn image_type(b: &[u8]) -> Option<&'static str> {
    match b {
        [0xff, 0xd8, 0xff, ..] => Some("image/jpeg"),
        [0x89, b'P', b'N', b'G', ..] => Some("image/png"),
        [b'R', b'I', b'F', b'F', _, _, _, _, b'W', b'E', b'B', b'P', ..] => Some("image/webp"),
        _ => None,
    }
}
pub async fn put_cover(State(s): State<App>, u: User, Path(id): Path<String>, h: HeaderMap, body: Body) -> J {
    let _ = h;
    let (uid, bid) = (u.id.clone(), id.clone());
    let t = s.clone();
    let left = s.db(move |c| { mine(c, &bid, &uid)?; room(&t, c, &uid, &bid, "cover_size") }).await?;
    let data = axum::body::to_bytes(body, 5 * 1_048_576).await.map_err(|_| Error::bad("La imagen supera los 5 MB"))?;
    if image_type(&data).is_none() { return Err(Error::bad("Usa una imagen JPG, PNG o WebP")) }
    let size = data.len() as i64;
    if size as u64 > left { return Err(Error(StatusCode::PAYLOAD_TOO_LARGE, "No queda espacio para la portada".into())) }
    tokio::fs::write(cover_path(&s, &id), &data).await?;
    keep(&s, "covers", &id, &cover_path(&s, &id)).await?;
    let bid = id.clone();
    let (b, to) = s.db(move |c| {
        c.execute("UPDATE books SET cover=?,cover_size=?,updated=? WHERE id=?", params![format!("/api/covers/{bid}?v={}", now()), size, now(), bid])?;
        Ok((get(c, &bid)?, audience(c, &u.id)?))
    }).await?;
    s.notify(to, "books", &u.client, json!({ "id": id }));
    Ok(Json(b))
}
/// Pública a propósito: las etiquetas <img> no envían sesión y el id no se puede adivinar.
pub async fn get_cover(State(s): State<App>, Path(id): Path<String>) -> Res<Response> {
    check_id(&id)?;
    let mut data = vec![];
    open(&s, "covers", &id, "Sin portada").await?.read_to_end(&mut data).await?;
    let t = image_type(&data).unwrap_or("application/octet-stream");
    Ok(([(header::CONTENT_TYPE, t), (header::CACHE_CONTROL, "public, max-age=31536000, immutable"), (header::X_CONTENT_TYPE_OPTIONS, "nosniff")], data).into_response())
}

// ---------- buscador (Open Library) ----------

#[derive(Deserialize)]
pub struct Q { q: String }
pub async fn search(State(s): State<App>, _u: User, Query(q): Query<Q>) -> J {
    let term: String = q.q.trim().chars().take(120).collect();
    if term.chars().count() < 2 { return Ok(Json(json!([]))) }
    let down = || Error(StatusCode::BAD_GATEWAY, "El buscador de libros no responde. Puedes añadirlo a mano".into());
    let v: Value = s.0.http.get("https://openlibrary.org/search.json")
        .query(&[("q", term.as_str()), ("limit", "24"), ("lang", "es"), ("fields", "key,title,author_name,cover_i,first_publish_year,number_of_pages_median,editions,editions.title,editions.language,editions.cover_i")])
        .send().await.map_err(|_| down())?.error_for_status().map_err(|_| down())?.json().await.map_err(|_| down())?;
    let out: Vec<Value> = v["docs"].as_array().into_iter().flatten().filter_map(|d| {
        let ed = &d["editions"]["docs"][0];
        let cover = ed["cover_i"].as_i64().or(d["cover_i"].as_i64());
        Some(json!({
            "key": d["key"], "title": ed["title"].as_str().or(d["title"].as_str())?,
            "author": d["author_name"].as_array().map(|a| a.iter().filter_map(Value::as_str).take(2).collect::<Vec<_>>().join("; ")).unwrap_or_default(),
            "year": d["first_publish_year"], "pages": d["number_of_pages_median"],
            "cover": cover.map(|c| format!("https://covers.openlibrary.org/b/id/{c}-L.jpg")).unwrap_or_default(),
        }))
    }).collect();
    Ok(Json(json!(out)))
}
