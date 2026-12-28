use crate::{App, social::event, util::*};
use axum::{Json, extract::{Path, Query, State}};
use rusqlite::{Connection, OptionalExtension, params};
use serde::Deserialize;
use serde_json::{Value, json};

/// Recalcula el total de un día y publica la meta cumplida la primera vez que se alcanza.
pub fn recount(c: &Connection, uid: &str, day: &str) -> Res<()> {
    let secs: i64 = c.prepare_cached("SELECT COALESCE(SUM(seconds),0) FROM reading WHERE user_id=? AND day=?")?.query_row([uid, day], |r| r.get(0))?;
    let goal: i64 = c.prepare_cached("SELECT goal_minutes FROM users WHERE id=?")?.query_row([uid], |r| r.get(0))?;
    if secs == 0 { c.execute("DELETE FROM days WHERE user_id=? AND day=?", [uid, day])?; }
    else {
        c.prepare_cached("INSERT INTO days VALUES(?1,?2,?3,?4) ON CONFLICT DO UPDATE SET seconds=?3, goal=?4")?.execute(params![uid, day, secs.min(86400), goal])?;
    }
    let id = format!("goal:{uid}:{day}");
    // Anotar un día pasado cuenta para la racha, pero no es noticia de hoy.
    let recent = day_number(day).is_some_and(|d| d >= now() / 86_400_000 - 1);
    if secs >= goal * 60 { if recent { event(c, &id, uid, "goal", None, None, json!({ "minutes": secs / 60, "goal": goal }))?; } }
    else { c.execute("DELETE FROM events WHERE id=?", [id])?; }
    Ok(())
}

#[derive(Deserialize)]
pub struct Reading { book_id: Option<String>, day: String, seconds: i64 }

/// Idempotente: el cliente repite la misma sesión con el total acumulado, así un reintento no suma dos veces.
pub async fn put_reading(State(s): State<App>, u: User, Path(id): Path<String>, Json(b): Json<Reading>) -> J {
    check_id(&id)?;
    check_today(&b.day)?;
    if !(1..=86400).contains(&b.seconds) { return Err(Error::bad("Indica entre 1 minuto y 24 horas")) }
    let (uid, client) = (u.id.clone(), u.client);
    let (out, to) = s.db(move |c| {
        let owner: Option<String> = c.query_row("SELECT user_id FROM reading WHERE id=?", [&id], |r| r.get(0)).optional()?;
        if owner.is_some_and(|o| o != uid) { return Err(Error::not_found("No encontrado")) }
        // Un libro borrado en otro dispositivo no debe hacer perder el tiempo leído.
        let book: Option<String> = match &b.book_id {
            Some(x) => c.query_row("SELECT id FROM books WHERE id=? AND user_id=?", [x, &uid], |r| r.get(0)).optional()?, None => None };
        let others: i64 = c.query_row("SELECT COALESCE(SUM(seconds),0) FROM reading WHERE user_id=? AND day=? AND id<>?", params![uid, b.day, id], |r| r.get(0))?;
        if others + b.seconds > 86400 { return Err(Error::bad("Un día no tiene más de 24 horas")) }
        c.execute("INSERT INTO reading VALUES(?1,?2,?3,?4,?5,?6) ON CONFLICT(id) DO UPDATE SET seconds=MAX(seconds,?5)",
            params![id, uid, book, b.day, b.seconds, now()])?;
        recount(c, &uid, &b.day)?;
        Ok((stats(c, &uid, &b.day)?, audience(c, &uid)?))
    }).await?;
    s.notify(to, "stats", &client, json!({ "id": u.id }));
    Ok(Json(out))
}
pub async fn del_reading(State(s): State<App>, u: User, Path(id): Path<String>) -> J {
    let (uid, client) = (u.id.clone(), u.client);
    let to = s.db(move |c| {
        let day: String = c.query_row("DELETE FROM reading WHERE id=? AND user_id=? RETURNING day", [&id, &uid], |r| r.get(0))?;
        recount(c, &uid, &day)?;
        audience(c, &uid)
    }).await?;
    s.notify(to, "stats", &client, json!({ "id": u.id }));
    Ok(Json(json!({})))
}

pub fn streaks(days: &[(i64, bool)], today: i64) -> (i64, i64) {
    let (mut best, mut run, mut prev, mut current) = (0, 0, i64::MIN, 0);
    for &(d, met) in days {
        if !met { continue }
        run = if d == prev + 1 { run + 1 } else { 1 };
        best = best.max(run);
        // Hoy sin cumplir todavía no rompe la racha de ayer.
        if d == today || d == today - 1 { current = run }
        prev = d;
    }
    (current, best)
}

pub fn stats(c: &Connection, uid: &str, day: &str) -> Res<Value> {
    let today = day_number(day).ok_or_else(|| Error::bad("Fecha no válida"))?;
    let rows: Vec<(String, i64, i64)> = c.prepare_cached("SELECT day,seconds,goal FROM days WHERE user_id=? ORDER BY day")?
        .query_map([uid], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))?.collect::<Result<_, _>>()?;
    let nums: Vec<_> = rows.iter().filter_map(|(d, s, g)| Some((day_number(d)?, *s >= g * 60))).collect();
    let (streak, best) = streaks(&nums, today);
    let total: i64 = rows.iter().map(|r| r.1).sum();
    let recent: Vec<Value> = rows.iter().filter(|(d, ..)| day_number(d).is_some_and(|n| n > today - 371)).map(|(d, s, g)| json!([d, s, g])).collect();
    let year = &day[..4];
    let (read, year_read): (i64, i64) = c.prepare_cached("SELECT COUNT(*), COALESCE(SUM(finished_on LIKE ?2||'%'),0) FROM books WHERE user_id=?1 AND status='read'")?
        .query_row([uid, year], |r| Ok((r.get(0)?, r.get(1)?)))?;
    let sessions: Vec<Value> = c.prepare_cached("SELECT r.id,r.seconds,b.title FROM reading r LEFT JOIN books b ON b.id=r.book_id WHERE r.user_id=? AND r.day=? ORDER BY r.created")?
        .query_map([uid, day], |r| Ok(json!({ "id": r.get::<_, String>(0)?, "seconds": r.get::<_, i64>(1)?, "title": r.get::<_, Option<String>>(2)? })))?.collect::<Result<_, _>>()?;
    Ok(json!({ "day": day, "seconds": rows.iter().find(|r| r.0 == day).map_or(0, |r| r.1), "streak": streak, "best": best,
        "total": total, "days": recent, "read": read, "year_read": year_read, "sessions": sessions }))
}
#[derive(Deserialize)]
pub struct Day { day: String }
pub async fn mine(State(s): State<App>, u: User, Query(q): Query<Day>) -> J { s.db(move |c| Ok(Json(stats(c, &u.id, &q.day)?))).await }

#[derive(Deserialize)]
pub struct Span { from: String, to: String }
/// Lecturas de un periodo, agrupadas por día y libro.
pub async fn diary(State(s): State<App>, u: User, Query(q): Query<Span>) -> J {
    match (day_number(&q.from), day_number(&q.to)) { (Some(a), Some(b)) if (0..=400).contains(&(b - a)) => {}, _ => return Err(Error::bad("Fecha no válida")) }
    s.db(move |c| Ok(Json(json!(c.prepare_cached("SELECT day,book_id,SUM(seconds) FROM reading WHERE user_id=? AND day>=? AND day<=? GROUP BY day,book_id ORDER BY day DESC, MAX(created) DESC")?
        .query_map([&u.id, &q.from, &q.to], |r| Ok(json!({ "day": r.get::<_, String>(0)?, "book_id": r.get::<_, Option<String>>(1)?, "seconds": r.get::<_, i64>(2)? })))?
        .collect::<Result<Vec<_>, _>>()?)))).await
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rachas() {
        assert_eq!(streaks(&[], 10), (0, 0));
        assert_eq!(streaks(&[(8, true), (9, true)], 10), (2, 2));
        assert_eq!(streaks(&[(8, true), (9, true), (10, false)], 10), (2, 2));
        assert_eq!(streaks(&[(5, true), (6, true), (7, true), (10, true)], 10), (1, 3));
        assert_eq!(streaks(&[(5, true), (6, true)], 10), (0, 2));
    }
    #[test]
    fn fechas() {
        assert_eq!(day_number("1970-01-01"), Some(0));
        assert_eq!(day_number("2000-03-01"), Some(11017));
        assert_eq!(day_number("2026-01-01").unwrap() - day_number("2025-12-31").unwrap(), 1);
        for bad in ["2025-02-29", "2025-13-01", "hola", "2025-1-01x", "2025-00-10"] { assert_eq!(day_number(bad), None) }
        assert!(day_number("2024-02-29").is_some());
    }
    #[test]
    fn misma_obra() {
        assert_eq!(work_key("Cien Años de Soledad", "Gabriel García Márquez"), work_key("Cien años de soledad (Edición)", "García Márquez, Gabriel"));
        assert_ne!(work_key("Emma", "Jane Austen"), work_key("Persuasión", "Jane Austen"));
    }
}
