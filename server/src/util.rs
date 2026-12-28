use crate::App;
use axum::{Json, extract::FromRequestParts, http::{StatusCode, request::Parts}, response::{IntoResponse, Response}};
use rusqlite::{Connection, OptionalExtension, params};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug)]
pub struct Error(pub StatusCode, pub String);
pub type Res<T> = Result<T, Error>;
pub type J = Res<Json<Value>>;

impl Error {
    pub fn bad(m: impl Into<String>) -> Self { Self(StatusCode::BAD_REQUEST, m.into()) }
    pub fn not_found(m: impl Into<String>) -> Self { Self(StatusCode::NOT_FOUND, m.into()) }
    pub fn internal() -> Self { Self(StatusCode::INTERNAL_SERVER_ERROR, "Algo falló en el servidor. Inténtalo otra vez".into()) }
}
impl IntoResponse for Error {
    fn into_response(self) -> Response { (self.0, Json(json!({ "error": self.1 }))).into_response() }
}
impl From<rusqlite::Error> for Error {
    fn from(e: rusqlite::Error) -> Self {
        if matches!(e, rusqlite::Error::QueryReturnedNoRows) { return Self::not_found("No encontrado") }
        eprintln!("db: {e}");
        Self::internal()
    }
}
impl From<std::io::Error> for Error {
    fn from(e: std::io::Error) -> Self { eprintln!("io: {e}"); Self::internal() }
}

pub fn now() -> i64 { SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as i64).unwrap_or(0) }

pub fn random_id(bytes: usize) -> String {
    let mut b = vec![0u8; bytes];
    getrandom::fill(&mut b).expect("fuente de azar del sistema");
    hex(&b)
}
pub fn hex(b: &[u8]) -> String { b.iter().map(|x| format!("{x:02x}")).collect() }
pub fn hash_token(t: &str) -> String { hex(&Sha256::digest(t.as_bytes())) }

/// Los ids que genera el cliente (para poder trabajar sin conexión) deben tener esta forma.
pub fn check_id(id: &str) -> Res<()> {
    if (16..=40).contains(&id.len()) && id.bytes().all(|b| b.is_ascii_alphanumeric()) { Ok(()) } else { Err(Error::bad("Identificador no válido")) }
}

pub fn text(v: &Value, key: &str, max: usize) -> Res<Option<String>> {
    match v.get(key) {
        None => Ok(None),
        Some(Value::Null) => Ok(Some(String::new())),
        Some(Value::String(s)) if s.chars().count() <= max => Ok(Some(s.trim().to_string())),
        Some(Value::String(_)) => Err(Error::bad(format!("El texto es demasiado largo (máximo {max} caracteres)"))),
        _ => Err(Error::bad(format!("Campo no válido: {key}"))),
    }
}

/// Días desde 1970 a partir de "AAAA-MM-DD"; `None` si la fecha no existe.
pub fn day_number(d: &str) -> Option<i64> {
    let b = d.as_bytes();
    if b.len() != 10 || b[4] != b'-' || b[7] != b'-' || !d.is_ascii() { return None }
    let (y, m, dd): (i64, i64, i64) = (d[..4].parse().ok()?, d[5..7].parse().ok()?, d[8..].parse().ok()?);
    let leap = y % 4 == 0 && (y % 100 != 0 || y % 400 == 0);
    let len = [31, if leap { 29 } else { 28 }, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if !(1..=12).contains(&m) || dd < 1 || dd > len[(m - 1) as usize] { return None }
    let y = if m <= 2 { y - 1 } else { y };
    let era = y.div_euclid(400);
    let yoe = y - era * 400;
    let doy = (153 * (m + if m > 2 { -3 } else { 9 }) + 2) / 5 + dd - 1;
    Some(era * 146097 + yoe * 365 + yoe / 4 - yoe / 100 + doy - 719468)
}
/// El día lo decide el dispositivo (su zona horaria), pero no puede alejarse más de un día del reloj del servidor.
pub fn check_today(d: &str) -> Res<()> {
    let n = day_number(d).ok_or_else(|| Error::bad("Fecha no válida"))?;
    if n - now() / 86_400_000 > 1 { return Err(Error::bad("La fecha está en el futuro")) }
    Ok(())
}

pub fn work_key(title: &str, author: &str) -> String {
    let norm = |s: &str| s.to_lowercase().chars().filter_map(|c| match c {
        'á' | 'à' | 'ä' | 'â' | 'ã' => Some('a'), 'é' | 'è' | 'ë' | 'ê' => Some('e'), 'í' | 'ì' | 'ï' | 'î' => Some('i'),
        'ó' | 'ò' | 'ö' | 'ô' | 'õ' => Some('o'), 'ú' | 'ù' | 'ü' | 'û' => Some('u'), 'ñ' => Some('n'), 'ç' => Some('c'),
        c if c.is_alphanumeric() => Some(c), c if c.is_whitespace() => Some(' '), _ => None,
    }).collect::<String>();
    let title = norm(title.split(['(', ':']).next().filter(|t| !t.trim().is_empty()).unwrap_or(title));
    // Solo el primer autor, con las palabras ordenadas: "García Márquez, Gabriel" = "Gabriel García Márquez".
    let author = author.split([';', '&']).next().unwrap_or("");
    let author = norm(&author.replace(',', " "));
    let mut a: Vec<_> = author.split_whitespace().collect();
    a.sort_unstable();
    format!("{}|{}", title.split_whitespace().collect::<Vec<_>>().join(" "), a.join(" "))
}

pub struct User { pub id: String, pub client: String, pub token: String }

impl FromRequestParts<App> for User {
    type Rejection = Error;
    async fn from_request_parts(p: &mut Parts, s: &App) -> Res<Self> {
        let get = |k: &str| p.headers.get(k).and_then(|v| v.to_str().ok());
        let token = get("authorization").and_then(|v| v.strip_prefix("Bearer ")).map(hash_token);
        let client = get("x-client").unwrap_or("").chars().take(40).collect();
        let Some(token) = token else { return Err(Error(StatusCode::UNAUTHORIZED, "Inicia sesión para continuar".into())) };
        let t = token.clone();
        let id = s.db(move |c| user_by_token(c, &t)).await?;
        Ok(Self { id, client, token })
    }
}
pub fn user_by_token(c: &Connection, token: &str) -> Res<String> {
    c.prepare_cached("SELECT user_id FROM sessions WHERE token=?")?.query_row([token], |r| r.get(0)).optional()?
        .ok_or_else(|| Error(StatusCode::UNAUTHORIZED, "Tu sesión se cerró. Vuelve a entrar".into()))
}

pub fn friend_ids(c: &Connection, me: &str) -> Res<Vec<String>> {
    let mut q = c.prepare_cached("SELECT b FROM friends WHERE a=?1 AND accepted=1 UNION SELECT a FROM friends WHERE b=?1 AND accepted=1")?;
    Ok(q.query_map([me], |r| r.get(0))?.collect::<Result<_, _>>()?)
}
/// Quién puede ver la actividad de `owner`: la propia persona, o sus amistades si no está en modo privado.
pub fn can_view(c: &Connection, viewer: &str, owner: &str) -> Res<bool> {
    if viewer == owner { return Ok(true) }
    Ok(c.prepare_cached("SELECT EXISTS(SELECT 1 FROM friends f JOIN users u ON u.id=?2 WHERE f.accepted=1 AND u.visibility='friends'
        AND ((f.a=?1 AND f.b=?2) OR (f.a=?2 AND f.b=?1)))")?.query_row(params![viewer, owner], |r| r.get(0))?)
}
/// Quién recibe el aviso en vivo de un cambio: los propios dispositivos y, si procede, las amistades.
pub fn audience(c: &Connection, me: &str) -> Res<Vec<String>> {
    let open: bool = c.prepare_cached("SELECT visibility='friends' FROM users WHERE id=?")?.query_row([me], |r| r.get(0))?;
    let mut v = if open { friend_ids(c, me)? } else { vec![] };
    v.push(me.to_string());
    Ok(v)
}
