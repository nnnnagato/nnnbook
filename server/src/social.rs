use crate::{App, books, stats, util::*};
use axum::{Json, extract::{Path, Query, State}, http::StatusCode};
use rusqlite::{Connection, OptionalExtension, params};
use serde::Deserialize;
use serde_json::{Value, json};

/// Crea o refresca un evento del muro. El id es estable, así que repetir una acción no duplica publicaciones.
pub fn event(c: &Connection, id: &str, uid: &str, kind: &str, book: Option<&str>, note: Option<&str>, data: Value) -> Res<()> {
    c.prepare_cached("INSERT INTO events VALUES(?1,?2,?3,?4,?5,?6,?7) ON CONFLICT(id) DO UPDATE SET data=?6, created=CASE WHEN kind='goal' THEN created ELSE ?7 END")?
        .execute(params![id, uid, kind, book, note, data.to_string(), now()])?;
    Ok(())
}
pub fn brief(c: &Connection, id: &str) -> Res<Value> {
    Ok(c.prepare_cached("SELECT id,username,name,color FROM users WHERE id=?")?.query_row([id], |r| Ok(json!({
        "id": r.get::<_, String>(0)?, "username": r.get::<_, String>(1)?, "name": r.get::<_, String>(2)?, "color": r.get::<_, i64>(3)? })))?)
}

#[derive(Deserialize)]
pub struct FeedQ { before: Option<i64>, user: Option<String> }

fn feed_json(c: &Connection, me: &str, who: &[String], before: i64) -> Res<Vec<Value>> {
    let marks = vec!["?"; who.len()].join(",");
    let sql = format!("SELECT e.id,e.kind,e.data,e.created,u.id,u.username,u.name,u.color,b.id,b.title,b.author,b.cover,b.progress,b.rating,b.review,b.review_spoiler,b.pages,
        n.body,n.quote,n.progress,n.spoiler,(SELECT COUNT(*) FROM likes WHERE event_id=e.id),(SELECT COUNT(*) FROM replies WHERE event_id=e.id),
        EXISTS(SELECT 1 FROM likes WHERE event_id=e.id AND user_id=?1),
        (SELECT MAX(m.progress) FROM books m WHERE m.user_id=?1 AND m.work_key=b.work_key)
        FROM events e JOIN users u ON u.id=e.user_id LEFT JOIN books b ON b.id=e.book_id LEFT JOIN notes n ON n.id=e.note_id
        WHERE e.created<?2 AND e.user_id IN ({marks}) ORDER BY e.created DESC, e.id LIMIT 30");
    let mut p: Vec<&dyn rusqlite::ToSql> = vec![&me, &before];
    p.extend(who.iter().map(|w| w as &dyn rusqlite::ToSql));
    Ok(c.prepare(&sql)?.query_map(&p[..], |r| {
        let kind: String = r.get(1)?;
        let book: Option<String> = r.get(8)?;
        let mut e = json!({ "id": r.get::<_, String>(0)?, "kind": kind, "data": serde_json::from_str::<Value>(&r.get::<_, String>(2)?).unwrap_or(Value::Null), "created": r.get::<_, i64>(3)?,
            "user": { "id": r.get::<_, String>(4)?, "username": r.get::<_, String>(5)?, "name": r.get::<_, String>(6)?, "color": r.get::<_, i64>(7)? },
            "likes": r.get::<_, i64>(21)?, "replies": r.get::<_, i64>(22)?, "liked": r.get::<_, bool>(23)?, "my_progress": r.get::<_, Option<f64>>(24)? });
        if let Some(id) = book {
            e["book"] = json!({ "id": id, "title": r.get::<_, String>(9)?, "author": r.get::<_, String>(10)?, "cover": r.get::<_, String>(11)?, "progress": r.get::<_, f64>(12)?, "pages": r.get::<_, Option<i64>>(16)? });
        }
        if kind == "review" { e["rating"] = json!(r.get::<_, Option<i64>>(13)?); e["body"] = json!(r.get::<_, String>(14)?); e["spoiler"] = json!(r.get::<_, bool>(15)?); }
        if kind == "note" { e["body"] = json!(r.get::<_, String>(17)?); e["quote"] = json!(r.get::<_, String>(18)?); e["at"] = json!(r.get::<_, f64>(19)?); e["spoiler"] = json!(r.get::<_, bool>(20)?); }
        Ok(e)
    })?.collect::<Result<_, _>>()?)
}
pub async fn feed(State(s): State<App>, u: User, Query(q): Query<FeedQ>) -> J {
    s.db(move |c| {
        let who = match q.user {
            Some(id) => if can_view(c, &u.id, &id)? { vec![id] } else { return Err(Error::not_found("Ese perfil no está disponible")) },
            None => {
                let mut v = vec![];
                for f in friend_ids(c, &u.id)? { if can_view(c, &u.id, &f)? { v.push(f) } }
                v.push(u.id.clone());
                v
            }
        };
        Ok(Json(json!(feed_json(c, &u.id, &who, q.before.unwrap_or(i64::MAX))?)))
    }).await
}

fn event_owner(c: &Connection, me: &str, id: &str) -> Res<String> {
    let o: Option<String> = c.query_row("SELECT user_id FROM events WHERE id=?", [id], |r| r.get(0)).optional()?;
    match o { Some(o) if can_view(c, me, &o)? => Ok(o), _ => Err(Error::not_found("Esa publicación ya no está")) }
}
fn notif(c: &Connection, id: &str, to: &str, actor: &str, kind: &str, ev: Option<&str>) -> Res<()> {
    if to != actor { c.execute("INSERT OR IGNORE INTO notifs VALUES(?,?,?,?,?,?,0)", params![id, to, actor, kind, ev, now()])?; }
    Ok(())
}
pub async fn like(State(s): State<App>, u: User, Path(id): Path<String>) -> J {
    let client = u.client;
    let owner = s.db(move |c| {
        let o = event_owner(c, &u.id, &id)?;
        c.execute("INSERT OR IGNORE INTO likes VALUES(?,?)", [&id, &u.id])?;
        notif(c, &format!("like:{id}:{}", u.id), &o, &u.id, "like", Some(&id))?;
        Ok(o)
    }).await?;
    s.notify(vec![owner], "notif", &client, Value::Null);
    Ok(Json(json!({})))
}
pub async fn unlike(State(s): State<App>, u: User, Path(id): Path<String>) -> J {
    s.db(move |c| {
        c.execute("DELETE FROM likes WHERE event_id=? AND user_id=?", [&id, &u.id])?;
        c.execute("DELETE FROM notifs WHERE id=?", [format!("like:{id}:{}", u.id)])?;
        Ok(Json(json!({})))
    }).await
}
pub async fn replies(State(s): State<App>, u: User, Path(id): Path<String>) -> J {
    s.db(move |c| {
        event_owner(c, &u.id, &id)?;
        let v: Vec<Value> = c.prepare_cached("SELECT r.id,r.body,r.created,u.id,u.username,u.name,u.color FROM replies r JOIN users u ON u.id=r.user_id WHERE r.event_id=? ORDER BY r.created")?
            .query_map([&id], |r| Ok(json!({ "id": r.get::<_, String>(0)?, "body": r.get::<_, String>(1)?, "created": r.get::<_, i64>(2)?,
                "user": { "id": r.get::<_, String>(3)?, "username": r.get::<_, String>(4)?, "name": r.get::<_, String>(5)?, "color": r.get::<_, i64>(6)? } })))?.collect::<Result<_, _>>()?;
        Ok(Json(json!(v)))
    }).await
}
pub async fn reply(State(s): State<App>, u: User, Path(id): Path<String>, Json(v): Json<Value>) -> J {
    let body = text(&v, "body", 2000)?.filter(|b| !b.is_empty()).ok_or_else(|| Error::bad("Escribe una respuesta"))?;
    let (client, eid) = (u.client, id.clone());
    let to = s.db(move |c| {
        let o = event_owner(c, &u.id, &id)?;
        let rid = random_id(12);
        c.execute("INSERT INTO replies VALUES(?,?,?,?,?)", params![rid, id, u.id, body, now()])?;
        notif(c, &format!("reply:{rid}"), &o, &u.id, "reply", Some(&id))?;
        Ok(vec![o, u.id])
    }).await?;
    s.notify(to, "notif", &client, json!({ "event": eid }));
    Ok(Json(json!({})))
}
pub async fn del_reply(State(s): State<App>, u: User, Path(id): Path<String>) -> J {
    s.db(move |c| {
        // Puede borrarla quien la escribió o quien recibió la respuesta.
        let n = c.execute("DELETE FROM replies WHERE id=?1 AND (user_id=?2 OR event_id IN (SELECT id FROM events WHERE user_id=?2))", [&id, &u.id])?;
        if n == 0 { return Err(Error::not_found("Esa respuesta ya no está")) }
        c.execute("DELETE FROM notifs WHERE id=?", [format!("reply:{id}")])?;
        Ok(Json(json!({})))
    }).await
}

#[derive(Deserialize)]
pub struct Since { since: Option<String> }
pub async fn friends(State(s): State<App>, u: User, Query(q): Query<Since>) -> J {
    s.db(move |c| {
        let rows: Vec<(String, String, bool)> = c.prepare("SELECT a,b,accepted FROM friends WHERE a=?1 OR b=?1 ORDER BY created DESC")?
            .query_map([&u.id], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))?.collect::<Result<_, _>>()?;
        let (mut ok, mut incoming, mut sent) = (vec![], vec![], vec![]);
        for (a, b, acc) in rows {
            let mut p = brief(c, if a == u.id { &b } else { &a })?;
            if !acc { if a == u.id { sent.push(p) } else { incoming.push(p) } continue }
            let fid = if a == u.id { b } else { a };
            if can_view(c, &u.id, &fid)? {
                p["reading"] = json!(c.prepare_cached("SELECT id,title,author,cover,progress FROM books WHERE user_id=? AND status='reading' ORDER BY progress_at DESC LIMIT 3")?
                    .query_map([&fid], |r| Ok(json!({ "id": r.get::<_, String>(0)?, "title": r.get::<_, String>(1)?, "author": r.get::<_, String>(2)?, "cover": r.get::<_, String>(3)?, "progress": r.get::<_, f64>(4)? })))?
                    .collect::<Result<Vec<_>, _>>()?);
                if let Some(d) = &q.since {
                    p["week"] = json!(c.prepare_cached("SELECT COALESCE(SUM(seconds),0) FROM days WHERE user_id=? AND day>=?")?.query_row([&fid, d], |r| r.get::<_, i64>(0))?);
                }
            }
            ok.push(p);
        }
        Ok(Json(json!({ "friends": ok, "incoming": incoming, "sent": sent })))
    }).await
}
pub async fn add_friend(State(s): State<App>, u: User, Json(v): Json<Value>) -> J {
    let name = text(&v, "username", 30)?.unwrap_or_default().trim_start_matches('@').to_lowercase();
    let client = u.client;
    let me = u.id.clone();
    let (to, state) = s.db(move |c| {
        let id: String = c.query_row("SELECT id FROM users WHERE username=?", [&name], |r| r.get(0)).optional()?
            .ok_or_else(|| Error::not_found(format!("No hay nadie con el usuario @{name}")))?;
        if id == me { return Err(Error::bad("Ese es tu propio usuario")) }
        let back: Option<bool> = c.query_row("SELECT accepted FROM friends WHERE a=? AND b=?", [&id, &me], |r| r.get(0)).optional()?;
        let state = if back.is_some() { make_friends(c, &id, &me)?; "friends" }
        else {
            c.execute("INSERT OR IGNORE INTO friends VALUES(?,?,0,?)", params![me, id, now()])?;
            notif(c, &format!("freq:{me}:{id}"), &id, &me, "friend_request", None)?;
            "sent"
        };
        Ok((vec![id, me], state))
    }).await?;
    s.notify(to, "friends", &client, Value::Null);
    Ok(Json(json!({ "state": state })))
}
fn make_friends(c: &Connection, from: &str, me: &str) -> Res<()> {
    if c.execute("UPDATE friends SET accepted=1 WHERE a=? AND b=?", [from, me])? == 0 { return Err(Error::not_found("Esa solicitud ya no está")) }
    c.execute("DELETE FROM friends WHERE a=? AND b=?", [me, from])?;
    c.execute("DELETE FROM notifs WHERE id=?", [format!("freq:{from}:{me}")])?;
    notif(c, &format!("facc:{me}:{from}"), from, me, "friend_accept", None)
}
pub async fn accept(State(s): State<App>, u: User, Path(id): Path<String>) -> J {
    let (me, other) = (u.id.clone(), id.clone());
    s.db(move |c| make_friends(c, &other, &me)).await?;
    s.notify(vec![u.id, id], "friends", &u.client, Value::Null);
    Ok(Json(json!({})))
}
pub async fn unfriend(State(s): State<App>, u: User, Path(id): Path<String>) -> J {
    let (me, other) = (u.id.clone(), id.clone());
    s.db(move |c| {
        c.execute("DELETE FROM friends WHERE (a=?1 AND b=?2) OR (a=?2 AND b=?1)", [&me, &other])?;
        c.execute("DELETE FROM notifs WHERE kind IN ('friend_request','friend_accept') AND ((user_id=?1 AND actor_id=?2) OR (user_id=?2 AND actor_id=?1))", [&me, &other])?;
        Ok(())
    }).await?;
    s.notify(vec![u.id, id], "friends", &u.client, Value::Null);
    Ok(Json(json!({})))
}

fn relation(c: &Connection, me: &str, id: &str) -> Res<&'static str> {
    if me == id { return Ok("me") }
    let r: Option<(String, bool)> = c.query_row("SELECT a,accepted FROM friends WHERE (a=?1 AND b=?2) OR (a=?2 AND b=?1) ORDER BY accepted DESC", [me, id], |r| Ok((r.get(0)?, r.get(1)?))).optional()?;
    Ok(match r { None => "none", Some((_, true)) => "friends", Some((a, _)) if a == me => "sent", _ => "incoming" })
}
#[derive(Deserialize)]
pub struct Q { q: String }
pub async fn search_users(State(s): State<App>, u: User, Query(q): Query<Q>) -> J {
    let t = q.q.trim().trim_start_matches('@').to_lowercase().replace(['%', '_', '\\'], "");
    if t.chars().count() < 2 { return Ok(Json(json!([]))) }
    s.db(move |c| {
        let ids: Vec<String> = c.prepare("SELECT id FROM users WHERE (username LIKE ?1||'%' OR name LIKE '%'||?1||'%') AND id<>?2 ORDER BY username LIMIT 12")?
            .query_map([&t, &u.id], |r| r.get(0))?.collect::<Result<_, _>>()?;
        let mut out = vec![];
        for id in ids { let mut p = brief(c, &id)?; p["relation"] = json!(relation(c, &u.id, &id)?); out.push(p) }
        Ok(Json(json!(out)))
    }).await
}
#[derive(Deserialize)]
pub struct Day { day: String }
pub async fn profile(State(s): State<App>, u: User, Path(name): Path<String>, Query(q): Query<Day>) -> J {
    s.db(move |c| {
        let (id, bio, vis): (String, String, String) = c.query_row("SELECT id,bio,visibility FROM users WHERE username=?", [&name], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?))).optional()?
            .ok_or_else(|| Error(StatusCode::NOT_FOUND, "No hay nadie con ese usuario".into()))?;
        let mut p = brief(c, &id)?;
        p["bio"] = json!(bio);
        p["relation"] = json!(relation(c, &u.id, &id)?);
        p["private"] = json!(vis == "private");
        if can_view(c, &u.id, &id)? {
            p["books"] = json!(books::list_json(c, &id)?.into_iter().map(books::public).collect::<Vec<_>>());
            let mut st = stats::stats(c, &id, &q.day)?;
            if let Some(o) = st.as_object_mut() { o.remove("sessions"); }
            p["stats"] = st;
        }
        Ok(Json(p))
    }).await
}
pub async fn notifs(State(s): State<App>, u: User) -> J {
    s.db(move |c| {
        let v: Vec<Value> = c.prepare("SELECT n.id,n.kind,n.created,n.seen,a.id,a.username,a.name,a.color,e.kind,b.id,b.title FROM notifs n JOIN users a ON a.id=n.actor_id
            LEFT JOIN events e ON e.id=n.event_id LEFT JOIN books b ON b.id=e.book_id WHERE n.user_id=? ORDER BY n.created DESC LIMIT 60")?
            .query_map([&u.id], |r| Ok(json!({ "id": r.get::<_, String>(0)?, "kind": r.get::<_, String>(1)?, "created": r.get::<_, i64>(2)?, "seen": r.get::<_, bool>(3)?,
                "user": { "id": r.get::<_, String>(4)?, "username": r.get::<_, String>(5)?, "name": r.get::<_, String>(6)?, "color": r.get::<_, i64>(7)? },
                "event_kind": r.get::<_, Option<String>>(8)?, "book_id": r.get::<_, Option<String>>(9)?, "book_title": r.get::<_, Option<String>>(10)? })))?.collect::<Result<_, _>>()?;
        Ok(Json(json!(v)))
    }).await
}
pub async fn seen(State(s): State<App>, u: User) -> J {
    let id = u.id.clone();
    s.db(move |c| { c.execute("UPDATE notifs SET seen=1 WHERE user_id=?", [id])?; Ok(()) }).await?;
    s.notify(vec![u.id], "notif", &u.client, Value::Null);
    Ok(Json(json!({})))
}
