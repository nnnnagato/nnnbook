//! El disco se borra, los datos no. Contra un almacén simulado que guarda todas las versiones, como Backblaze B2.
use axum::{Router, body::Bytes, extract::State, http::{HeaderMap, Method, StatusCode, Uri}, response::{IntoResponse, Response}};
use nnnbook_server::{App, Config, cloud::S3};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::{collections::BTreeMap, sync::{Arc, Mutex}, time::Duration};
use tokio::net::TcpListener;

#[derive(Default)]
struct Store { all: BTreeMap<String, Vec<(String, Vec<u8>)>>, n: u32, down: bool }
type Bucket = Arc<Mutex<Store>>;

async fn s3(State(b): State<Bucket>, m: Method, uri: Uri, h: HeaderMap, body: Bytes) -> Response {
    let mut b = b.lock().unwrap();
    if b.down { return StatusCode::SERVICE_UNAVAILABLE.into_response() }
    assert!(h["authorization"].to_str().unwrap().starts_with("AWS4-HMAC-SHA256 Credential=id/"));
    let sha: String = Sha256::digest(&body).iter().map(|x| format!("{x:02x}")).collect();
    assert_eq!(h["x-amz-content-sha256"], sha);
    let key = uri.path().strip_prefix("/cubo/").expect("bucket").to_string();
    match m {
        Method::PUT => { b.n += 1; let v = format!("v{}", b.n); b.all.entry(key).or_default().push((v.clone(), body.to_vec())); [("x-amz-version-id", v)].into_response() }
        Method::DELETE => {
            let v = uri.query().and_then(|q| q.strip_prefix("versionId=")).expect("siempre se borra una versión concreta");
            let gone = { let l = b.all.get_mut(&key).unwrap(); l.retain(|x| x.0 != v); l.is_empty() };
            if gone { b.all.remove(&key); }
            StatusCode::NO_CONTENT.into_response()
        }
        _ => match b.all.get(&key).and_then(|l| l.last()) { Some((v, d)) => ([("x-amz-version-id", v.clone())], d.clone()).into_response(), None => StatusCode::NOT_FOUND.into_response() },
    }
}
async fn listen(r: Router) -> String {
    let l = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}", l.local_addr().unwrap());
    tokio::spawn(async { axum::serve(l, r).await.unwrap() });
    url
}
async fn bucket() -> (Bucket, String) { let b = Bucket::default(); let u = listen(Router::new().fallback(s3).with_state(b.clone())).await; (b, u) }

/// Una instancia con el disco recién estrenado.
struct Node { app: App, url: String, disk: tempfile::TempDir, http: reqwest::Client, token: String }
impl Node {
    async fn try_new(s3: &str, edit: impl FnOnce(&mut Config)) -> Result<Self, String> {
        let disk = tempfile::tempdir().unwrap();
        let mut c = Config::new(disk.path().into());
        c.s3 = Some(S3 { endpoint: s3.into(), region: "r".into(), bucket: "cubo".into(), key_id: "id".into(), key: "clave".into() });
        edit(&mut c);
        let app = App::start(c).await.map_err(|e| e.to_string())?;
        Ok(Self { url: listen(app.router()).await, app, disk, http: reqwest::Client::new(), token: String::new() })
    }
    async fn new(s3: &str, token: &str) -> Self { let mut n = Self::try_new(s3, |_| {}).await.unwrap(); n.token = token.into(); n }
    async fn raw(&self, m: &str, path: &str, body: Vec<u8>) -> (u16, Vec<u8>) {
        let r = self.http.request(m.parse().unwrap(), format!("{}/api{path}", self.url)).header("authorization", format!("Bearer {}", self.token)).header("content-type", "application/json").body(body).send().await.unwrap();
        (r.status().as_u16(), r.bytes().await.unwrap().to_vec())
    }
    async fn call(&self, m: &str, path: &str, v: Value) -> (u16, Value) { let (s, b) = self.raw(m, path, v.to_string().into_bytes()).await; (s, serde_json::from_slice(&b).unwrap_or_default()) }
    async fn join(&mut self, name: &str) -> u16 {
        let (s, v) = self.call("POST", "/register", json!({ "username": name, "password": "clave-larga" })).await;
        if s == 200 { self.token = v["token"].as_str().unwrap().into() }
        s
    }
    async fn add(&self, title: &str) -> String { let (s, v) = self.call("POST", "/books", json!({ "title": title })).await; assert_eq!(s, 200, "{v}"); v["id"].as_str().unwrap().into() }
    async fn titles(&self) -> Vec<String> { let mut t: Vec<String> = self.call("GET", "/books", json!({})).await.1.as_array().expect("lista").iter().map(|b| b["title"].as_str().unwrap().into()).collect(); t.sort(); t }
}
const PNG: &[u8] = &[0x89, b'P', b'N', b'G', 1, 2, 3];
async fn settle() { tokio::time::sleep(Duration::from_millis(4500)).await }

#[tokio::test(flavor = "multi_thread")]
async fn nada_se_pierde_al_dormir_ni_al_caerse() {
    let (b, s3) = bucket().await;
    let mut a = Node::new(&s3, "").await;
    assert_eq!(a.join("ana").await, 200);
    let id = a.add("Rayuela").await;
    let text = "El murciélago veloz ".repeat(20_000).into_bytes();
    assert_eq!(a.raw("PUT", &format!("/books/{id}/file?name=r.txt"), text.clone()).await.0, 200);
    assert_eq!(a.raw("PUT", &format!("/books/{id}/cover"), PNG.to_vec()).await.0, 200);
    // Cierre ordenado justo después de escribir, sin esperar a la copia periódica.
    let ultimo = a.add("Al cerrar").await;
    a.app.stop().await.unwrap();
    assert_eq!(a.call("POST", "/books", json!({ "title": "Tarde" })).await.0, 503);

    let c = Node::new(&s3, &a.token).await;
    assert_eq!(c.titles().await, ["Al cerrar", "Rayuela"]);
    assert!(std::fs::read_dir(c.disk.path().join("files")).unwrap().next().is_none(), "el disco empieza vacío");
    assert_eq!(c.raw("GET", &format!("/books/{id}/file"), vec![]).await, (200, text));
    assert_eq!(c.raw("GET", &format!("/covers/{id}"), vec![]).await, (200, PNG.to_vec()));
    // Caída brusca: vale lo último que se copió solo. Muchas escrituras fuerzan también una base nueva.
    for i in 0..400 { c.call("POST", "/books", json!({ "title": format!("L{i:03}"), "description": "x".repeat(1500) })).await; }
    settle().await;
    c.call("DELETE", &format!("/books/{ultimo}"), json!({})).await;
    settle().await;

    let d = Node::new(&s3, &a.token).await;
    let t = d.titles().await;
    assert_eq!((t.len(), t.contains(&"Al cerrar".to_string()), t.contains(&"L399".to_string())), (401, false, true));
    // Reemplazar un archivo y borrar el libro no dejan nada ocupando espacio.
    assert_eq!(d.raw("PUT", &format!("/books/{id}/file?name=r.txt"), b"nuevo".to_vec()).await.0, 200);
    assert_eq!(b.lock().unwrap().all[&format!("files/{id}")].len(), 1);
    d.call("DELETE", &format!("/books/{id}"), json!({})).await;
    d.app.stop().await.unwrap();
    let b = b.lock().unwrap();
    let keys: Vec<_> = b.all.keys().map(|k| k.split('-').next().unwrap().to_string()).collect();
    assert_eq!(keys, ["copias/dia", "db/base", "db/head"]);
    assert!(b.all.values().all(|v| v.len() == 1), "sin versiones viejas");
}

#[tokio::test(flavor = "multi_thread")]
async fn relevo_entre_dos_versiones_del_servidor() {
    let (_b, s3) = bucket().await;
    let mut old = Node::new(&s3, "").await;
    old.join("ana").await;
    old.add("Aura").await;
    // Sin la clave nadie puede parar el servidor.
    assert_eq!(old.call("POST", "/relevo", json!({})).await.0, 404);
    let url = old.url.clone();
    let mut new = Node::try_new(&s3, |c| c.url = Some(url)).await.unwrap();
    new.token = old.token.clone();
    assert_eq!(new.titles().await, ["Aura"]);
    // La anterior sigue en pie un minuto, pero ya no puede escribir encima.
    assert_eq!(old.call("POST", "/books", json!({ "title": "Perdido" })).await.0, 503);
    old.app.stop().await.unwrap();
    new.add("Emma").await;
    new.app.stop().await.unwrap();
    assert_eq!(Node::new(&s3, &old.token).await.titles().await, ["Aura", "Emma"]);
}

#[tokio::test(flavor = "multi_thread")]
async fn si_la_nube_falla_no_arranca_vacio_ni_da_por_guardado() {
    let (b, s3) = bucket().await;
    let mut a = Node::new(&s3, "").await;
    a.join("ana").await;
    let id = a.add("Niebla").await;
    settle().await;
    b.lock().unwrap().down = true;
    assert!(Node::try_new(&s3, |_| {}).await.is_err());
    assert_eq!(a.raw("PUT", &format!("/books/{id}/file?name=r.txt"), b"hola".to_vec()).await.0, 503);
    assert_eq!(a.raw("GET", &format!("/books/{id}/file"), vec![]).await.0, 503);
    a.add("Con la nube caída").await;
    settle().await;
    b.lock().unwrap().down = false;
    // La copia pendiente se reintenta sola.
    tokio::time::sleep(Duration::from_secs(7)).await;
    assert_eq!(Node::new(&s3, &a.token).await.titles().await.len(), 2);
    let base = b.lock().unwrap().all.keys().find(|k| k.starts_with("db/base")).unwrap().clone();
    b.lock().unwrap().all.remove(&base);
    assert!(Node::try_new(&s3, |_| {}).await.is_err(), "copia incompleta");
}

#[tokio::test(flavor = "multi_thread")]
async fn limites_para_abrirlo_al_publico() {
    let (_b, s3) = bucket().await;
    let mut a = Node::try_new(&s3, |c| { c.signups = Some(2); c.quota_mb = 2; c.total_mb = Some(3) }).await.unwrap();
    assert_eq!(a.join("ana").await, 200);
    let mb = |n: usize| vec![7u8; n * 1_048_576];
    let (x, y) = (a.add("X").await, a.add("Y").await);
    let file = |id: &str| format!("/books/{id}/file?name=f");
    assert_eq!(a.raw("PUT", &file(&x), mb(2)).await.0, 200);
    assert_eq!(a.raw("PUT", &file(&x), mb(2)).await.0, 200, "reemplazar no suma dos veces");
    assert_eq!(a.raw("PUT", &file(&y), mb(1)).await.0, 413);
    assert_eq!(a.raw("PUT", &format!("/books/{y}/cover"), PNG.to_vec()).await.0, 413);
    assert_eq!(a.join("ben").await, 200);
    let z = a.add("Z").await;
    assert_eq!(a.raw("PUT", &file(&z), mb(2)).await.0, 413, "límite de todo el servidor");
    assert_eq!(a.raw("PUT", &file(&z), mb(1)).await.0, 200);
    assert_eq!(a.join("caro").await, 429);
}
