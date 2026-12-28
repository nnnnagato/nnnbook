//! Copia permanente en un almacén compatible con S3 (Backblaze B2, por ejemplo), para alojamientos que borran el disco al dormirse.
//!
//! El servidor trabaja siempre con su disco. Los archivos se suben antes de confirmar la subida; la base se copia pocos
//! segundos después de cada cambio. `db/head` apunta a una copia completa (`db/base-…`) y lleva dentro las páginas que
//! cambiaron desde ella, así que cada copia es un único objeto que se reemplaza de una vez: nunca queda a medias.
use crate::util::{Error, Res, hash_token, hex, now, random_id};
use flate2::{Compression, read::GzDecoder, write::GzEncoder};
use futures_util::StreamExt;
use rusqlite::Connection;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::{collections::{BTreeMap, HashMap}, io::{Read, Write}, path::Path, time::Duration};
use tokio::io::{AsyncReadExt, AsyncWriteExt};

pub type Fail = Box<dyn std::error::Error + Send + Sync>;
const PAGE: usize = 4096;

#[derive(Clone)]
pub struct S3 {
    /// `https://s3.us-east-005.backblazeb2.com`
    pub endpoint: String,
    pub region: String,
    pub bucket: String,
    pub key_id: String,
    pub key: String,
}
impl S3 {
    /// `None` si no se configuró nada; error si falta algún dato, para no arrancar creyendo que hay copia.
    pub fn from_env(get: impl Fn(&str) -> Option<String>) -> Result<Option<Self>, String> {
        let names = ["NNNBOOK_S3_ENDPOINT", "NNNBOOK_S3_BUCKET", "NNNBOOK_S3_KEY_ID", "NNNBOOK_S3_KEY"];
        let v: Vec<String> = names.iter().map(|n| get(n).map(|v| v.trim().to_string()).unwrap_or_default()).collect();
        if v.iter().all(String::is_empty) { return Ok(None) }
        if let Some(i) = v.iter().position(String::is_empty) { return Err(format!("Falta la variable {}", names[i])) }
        let host = v[0].trim_end_matches('/');
        let endpoint = if host.contains("://") { host.to_string() } else { format!("https://{host}") };
        let region = get("NNNBOOK_S3_REGION").filter(|r| !r.is_empty())
            .or_else(|| endpoint.split("://").nth(1)?.strip_prefix("s3.")?.split('.').next().map(String::from)).unwrap_or_else(|| "us-east-1".into());
        Ok(Some(Self { endpoint, region, bucket: v[1].clone(), key_id: v[2].clone(), key: v[3].clone() }))
    }
}

fn hmac(key: &[u8], msg: &str) -> [u8; 32] {
    let mut k = [0u8; 64];
    if key.len() > 64 { k[..32].copy_from_slice(&Sha256::digest(key)) } else { k[..key.len()].copy_from_slice(key) }
    let pad = |x: u8| k.map(|b| b ^ x);
    let inner = Sha256::new().chain_update(pad(0x36)).chain_update(msg).finalize();
    Sha256::new().chain_update(pad(0x5c)).chain_update(inner).finalize().into()
}
/// Fecha en el formato de la firma: `20130524T000000Z`.
fn stamp(ms: i64) -> String {
    let (d, s) = (ms.div_euclid(86_400_000), ms.rem_euclid(86_400_000) / 1000);
    let z = d + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = yoe + era * 400 + i64::from(m <= 2);
    format!("{y:04}{m:02}{:02}T{:02}{:02}{:02}Z", doy - (153 * mp + 2) / 5 + 1, s / 3600, s / 60 % 60, s % 60)
}
/// Firma AWS versión 4. `headers` lleva los nombres en minúscula e incluye `host`, `x-amz-date` y `x-amz-content-sha256`.
fn sign(s: &S3, method: &str, path: &str, query: &str, headers: &BTreeMap<&str, String>) -> String {
    let (date, body) = (&headers["x-amz-date"], &headers["x-amz-content-sha256"]);
    let names = headers.keys().copied().collect::<Vec<_>>().join(";");
    let list: String = headers.iter().map(|(k, v)| format!("{k}:{v}\n")).collect();
    let scope = format!("{}/{}/s3/aws4_request", &date[..8], s.region);
    let request = hash_token(&format!("{method}\n{path}\n{query}\n{list}\n{names}\n{body}"));
    let mut k = hmac(format!("AWS4{}", s.key).as_bytes(), &date[..8]);
    for part in [s.region.as_str(), "s3", "aws4_request"] { k = hmac(&k, part) }
    let sig = hex(&hmac(&k, &format!("AWS4-HMAC-SHA256\n{date}\n{scope}\n{request}")));
    format!("AWS4-HMAC-SHA256 Credential={}/{scope},SignedHeaders={names},Signature={sig}", s.key_id)
}

/// Lo que se sabe de la última copia: de qué base parte y la huella de cada página de esa base.
#[derive(Default)]
struct Mirror { base: String, pages: Vec<[u8; 16]>, versions: HashMap<String, String> }

pub struct Cloud { s3: S3, http: reqwest::Client, mirror: tokio::sync::Mutex<Mirror>, pub turn: tokio::sync::Mutex<()> }

fn print(p: &[u8]) -> [u8; 16] { Sha256::digest(p)[..16].try_into().expect("32 bytes") }
fn gzip(b: &[u8]) -> std::io::Result<Vec<u8>> { let mut z = GzEncoder::new(vec![], Compression::fast()); z.write_all(b)?; z.finish() }
fn gunzip(b: &[u8]) -> std::io::Result<Vec<u8>> { let mut v = vec![]; GzDecoder::new(b).read_to_end(&mut v)?; Ok(v) }

/// Bytes exactos de la base. Se llama con la conexión en exclusiva: tras vaciar el WAL, el archivo está completo.
pub fn snapshot(c: &Connection, path: &Path) -> Result<Vec<u8>, Fail> {
    let busy: i64 = c.query_row("PRAGMA wal_checkpoint(TRUNCATE)", [], |r| r.get(0))?;
    if busy != 0 { return Err("La base está ocupada".into()) }
    let b = std::fs::read(path)?;
    if !b.len().is_multiple_of(PAGE) { return Err("Tamaño de base inesperado".into()) }
    Ok(b)
}

impl Cloud {
    pub fn new(s3: S3) -> Result<Self, Fail> {
        let http = reqwest::Client::builder().connect_timeout(Duration::from_secs(10)).read_timeout(Duration::from_secs(40)).build()?;
        Ok(Self { s3, http, mirror: Default::default(), turn: Default::default() })
    }
    /// Secreto para el relevo entre instancias, derivado de la clave que ambas ya comparten.
    pub fn pass(&self) -> String { hash_token(&format!("relevo:{}", self.s3.key)) }

    async fn call(&self, method: reqwest::Method, key: &str, query: &str, sha: String, body: Option<(reqwest::Body, u64)>) -> Result<Option<reqwest::Response>, Fail> {
        let path = format!("/{}/{key}", self.s3.bucket);
        let host = self.s3.endpoint.split("://").nth(1).unwrap_or_default().to_string();
        let h = BTreeMap::from([("host", host), ("x-amz-content-sha256", sha), ("x-amz-date", stamp(now()))]);
        let auth = sign(&self.s3, method.as_str(), &path, query, &h);
        let mut r = self.http.request(method, format!("{}{path}{}{query}", self.s3.endpoint, if query.is_empty() { "" } else { "?" }))
            .header("authorization", auth).header("x-amz-date", &h["x-amz-date"]).header("x-amz-content-sha256", &h["x-amz-content-sha256"]);
        if let Some((b, len)) = body { r = r.header("content-length", len).body(b) }
        let r = r.send().await?;
        if r.status() == 404 { return Ok(None) }
        if !r.status().is_success() {
            let (code, t) = (r.status(), r.text().await.unwrap_or_default());
            return Err(format!("El almacén respondió {code} en {key}: {}", t.chars().take(300).collect::<String>()).into());
        }
        Ok(Some(r))
    }
    fn version(r: &reqwest::Response) -> Option<String> { Some(r.headers().get("x-amz-version-id")?.to_str().ok()?.to_string()).filter(|v| v != "null") }

    async fn get(&self, key: &str) -> Result<Option<(Vec<u8>, Option<String>)>, Fail> {
        let Some(r) = self.call(reqwest::Method::GET, key, "", hash_token(""), None).await? else { return Ok(None) };
        let v = Self::version(&r);
        Ok(Some((r.bytes().await?.to_vec(), v)))
    }
    async fn put(&self, key: &str, data: Vec<u8>) -> Result<Option<String>, Fail> {
        let (sha, len) = (hex(&Sha256::digest(&data)), data.len() as u64);
        let r = self.call(reqwest::Method::PUT, key, "", sha, Some((data.into(), len))).await?.ok_or("No existe ese bucket en el almacén")?;
        Ok(Self::version(&r))
    }
    /// B2 guarda todas las versiones. Se borra la concreta, para que lo reemplazado no siga ocupando espacio.
    async fn drop_version(&self, key: &str, version: Option<String>) -> Result<(), Fail> {
        let q = version.map(|v| format!("versionId={}", v.bytes().map(|b| if b.is_ascii_alphanumeric() || b"-_.~".contains(&b) { (b as char).to_string() } else { format!("%{b:02X}") }).collect::<String>())).unwrap_or_default();
        self.call(reqwest::Method::DELETE, key, &q, hash_token(""), None).await.map(|_| ())
    }
    async fn current(&self, key: &str) -> Result<Option<Option<String>>, Fail> {
        Ok(self.call(reqwest::Method::HEAD, key, "", hash_token(""), None).await?.map(|r| Self::version(&r)))
    }
    pub async fn remove(&self, key: &str) {
        let r = async { if let Some(v) = self.current(key).await? { self.drop_version(key, v).await? } Ok::<_, Fail>(()) }.await;
        if let Err(e) = r { eprintln!("nube: no se pudo borrar {key}: {e}") }
    }

    // ---------- archivos ----------

    pub async fn upload(&self, key: &str, path: &Path) -> Res<()> {
        let r = async {
            let old = self.current(key).await?;
            let (mut f, mut h, mut buf) = (tokio::fs::File::open(path).await?, Sha256::new(), vec![0u8; 64 * 1024]);
            loop { let n = f.read(&mut buf).await?; if n == 0 { break } h.update(&buf[..n]) }
            let f = tokio::fs::File::open(path).await?;
            let len = f.metadata().await?.len();
            self.call(reqwest::Method::PUT, key, "", hex(&h.finalize()), Some((reqwest::Body::from(f), len))).await?.ok_or("No existe ese bucket en el almacén")?;
            if let Some(Some(v)) = old && let Err(e) = self.drop_version(key, Some(v)).await { eprintln!("nube: {e}") }
            Ok::<_, Fail>(())
        }.await;
        r.map_err(|e| { eprintln!("nube: {e}"); Error(axum::http::StatusCode::SERVICE_UNAVAILABLE, "No se pudo guardar el archivo. Inténtalo más tarde".into()) })
    }
    /// Trae al disco lo que se borró al dormir. `false` si tampoco está en la nube.
    pub async fn fetch(&self, key: &str, dest: &Path) -> Res<bool> {
        let tmp = dest.with_extension(format!("{}.part", random_id(6)));
        let r = async {
            let Some(r) = self.call(reqwest::Method::GET, key, "", hash_token(""), None).await? else { return Ok(false) };
            let (mut f, mut st) = (tokio::fs::File::create(&tmp).await?, r.bytes_stream());
            while let Some(b) = st.next().await { f.write_all(&b?).await? }
            f.flush().await?;
            drop(f);
            tokio::fs::rename(&tmp, dest).await?;
            Ok::<_, Fail>(true)
        }.await;
        if r.is_err() { let _ = tokio::fs::remove_file(&tmp).await; }
        r.map_err(|e| { eprintln!("nube: {e}"); Error(axum::http::StatusCode::SERVICE_UNAVAILABLE, "El archivo no está disponible ahora. Inténtalo más tarde".into()) })
    }

    // ---------- base de datos ----------

    /// Copia el estado actual. `closed` indica que nadie va a escribir después.
    pub async fn save(&self, db: Vec<u8>, closed: bool) -> Result<(), Fail> {
        let mut m = self.mirror.lock().await;
        let pages: Vec<_> = db.chunks(PAGE).map(print).collect();
        let changed: Vec<usize> = (0..pages.len()).filter(|&i| m.pages.get(i) != Some(&pages[i])).collect();
        // Cuando los cambios pesan demasiado frente a la base, sale más barato subir una base nueva.
        let rebase = m.base.is_empty() || changed.len() > 64.max(m.pages.len() / 8);
        let (old, mut daily) = (m.base.clone(), None);
        if rebase {
            let (key, z) = (format!("db/base-{}-{}", stamp(now()), random_id(4)), gzip(&db)?);
            let v = self.put(&key, z.clone()).await?;
            m.versions.extend(v.map(|v| (key.clone(), v)));
            (m.base, m.pages) = (key, pages.clone());
            daily = Some(z);
        }
        let changed = if rebase { vec![] } else { changed };
        let mut raw = json!({ "base": m.base, "len": pages.len(), "pages": changed, "closed": closed, "sha": hex(&Sha256::digest(&db)) }).to_string().into_bytes();
        raw.push(b'\n');
        for i in changed { raw.extend_from_slice(&db[i * PAGE..(i + 1) * PAGE]) }
        let v = self.put("db/head", gzip(&raw)?).await?;
        let prev = m.versions.remove("db/head");
        m.versions.extend(v.map(|v| ("db/head".to_string(), v)));
        // Limpieza: si falla, solo queda ocupando espacio.
        let clean = async {
            if let Some(v) = prev { self.drop_version("db/head", Some(v)).await? }
            // Una copia por día de la semana, que es un .db comprimido normal: sirve para volver atrás a mano.
            if let Some(z) = daily.take() {
                let day = format!("copias/dia-{}.db.gz", (now() / 86_400_000) % 7);
                let before = self.current(&day).await?;
                self.put(&day, z).await?;
                if let Some(Some(v)) = before { self.drop_version(&day, Some(v)).await? }
            }
            if rebase && !old.is_empty() { let v = m.versions.remove(&old); self.drop_version(&old, v).await? }
            Ok::<_, Fail>(())
        }.await;
        if let Err(e) = clean { eprintln!("nube: {e}") }
        Ok(())
    }

    /// ¿Se cerró bien la última instancia? `None` si nunca hubo copia.
    pub async fn closed(&self) -> Result<Option<bool>, Fail> {
        let Some((z, _)) = self.get("db/head").await? else { return Ok(None) };
        Ok(Some(head(&gunzip(&z)?)?.0["closed"] == true))
    }
    /// Reconstruye la base en `path`. Cualquier fallo es un error: arrancar vacío sería peor que no arrancar.
    pub async fn restore(&self, path: &Path) -> Result<bool, Fail> {
        let Some((z, version)) = self.get("db/head").await? else { return Ok(false) };
        let raw = gunzip(&z)?;
        let (h, data) = head(&raw)?;
        let base = h["base"].as_str().ok_or("Copia sin base")?.to_string();
        let (z, v) = self.get(&base).await?.ok_or("Falta la copia base")?;
        let mut db = gunzip(&z)?;
        let mut m = self.mirror.lock().await;
        m.pages = db.chunks(PAGE).map(print).collect();
        m.versions = [("db/head".to_string(), version), (base.clone(), v)].into_iter().filter_map(|(k, v)| Some((k, v?))).collect();
        m.base = base;
        db.resize(h["len"].as_u64().ok_or("Copia sin tamaño")? as usize * PAGE, 0);
        for (i, p) in h["pages"].as_array().ok_or("Copia sin páginas")?.iter().zip(data.chunks_exact(PAGE)) {
            let at = i.as_u64().ok_or("Página no válida")? as usize * PAGE;
            db.get_mut(at..at + PAGE).ok_or("Página fuera de la base")?.copy_from_slice(p);
        }
        if h["sha"] != hex(&Sha256::digest(&db)) { return Err("La copia no coincide con su huella".into()) }
        for x in ["-wal", "-shm"] { let mut p = path.as_os_str().to_owned(); p.push(x); let _ = std::fs::remove_file(p); }
        std::fs::write(path, db)?;
        Ok(true)
    }
    /// Pide a la instancia anterior, si sigue viva, que guarde y deje de escribir.
    pub async fn takeover(&self, url: &str) {
        let r = self.http.post(format!("{}/api/relevo", url.trim_end_matches('/'))).header("x-relevo", self.pass()).timeout(Duration::from_secs(25)).send().await;
        match r { Ok(r) if r.status().is_success() => println!("nube: la instancia anterior entregó sus datos"), _ => println!("nube: no había otra instancia en marcha") }
    }
}
fn head(raw: &[u8]) -> Result<(Value, &[u8]), Fail> {
    let n = raw.iter().position(|b| *b == b'\n').ok_or("Copia dañada")?;
    Ok((serde_json::from_slice(&raw[..n])?, &raw[n + 1..]))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn firma_como_el_ejemplo_de_aws() {
        let s = S3 { endpoint: String::new(), region: "us-east-1".into(), bucket: String::new(), key_id: "AKIAIOSFODNN7EXAMPLE".into(), key: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY".into() };
        let h = BTreeMap::from([("host", "examplebucket.s3.amazonaws.com".to_string()), ("range", "bytes=0-9".into()), ("x-amz-content-sha256", hash_token("")), ("x-amz-date", stamp(1_369_353_600_000))]);
        assert_eq!(h["x-amz-date"], "20130524T000000Z");
        assert!(sign(&s, "GET", "/test.txt", "", &h).ends_with("Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41"));
    }
    #[test]
    fn configuracion() {
        let env = |v: &'static [(&str, &str)]| move |k: &str| v.iter().find(|x| x.0 == k).map(|x| x.1.to_string());
        assert!(S3::from_env(env(&[])).unwrap().is_none());
        assert!(S3::from_env(env(&[("NNNBOOK_S3_BUCKET", "b")])).is_err());
        let s = S3::from_env(env(&[("NNNBOOK_S3_BUCKET", "b"), ("NNNBOOK_S3_ENDPOINT", "s3.us-east-005.backblazeb2.com"), ("NNNBOOK_S3_KEY_ID", "i"), ("NNNBOOK_S3_KEY", "k ")])).unwrap().unwrap();
        assert_eq!((s.endpoint.as_str(), s.region.as_str(), s.key.as_str()), ("https://s3.us-east-005.backblazeb2.com", "us-east-005", "k"));
    }
}
