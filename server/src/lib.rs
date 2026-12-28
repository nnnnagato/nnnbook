//! Servidor de nnnbook. Se usa como binario independiente y también incrustado en la app de escritorio.
mod auth;
mod books;
pub mod cloud;
mod db;
mod dict;
mod social;
mod stats;
mod util;
mod web;
mod ws;

use axum::{Router, extract::{DefaultBodyLimit, State}, http::HeaderName, routing::*};
use rusqlite::Connection;
use std::{collections::HashMap, path::PathBuf, sync::{Arc, Mutex}, time::Instant};
use std::{sync::atomic::{AtomicBool, Ordering::SeqCst}, time::Duration};
use tokio::sync::{Notify, broadcast};
use tower_http::{compression::CompressionLayer, cors::{Any, CorsLayer}};

pub use util::Error;
use util::*;

#[derive(Clone)]
pub struct Config {
    pub data: PathBuf,
    pub max_file_mb: u64,
    pub quota_mb: u64,
    /// Espacio para los archivos de todas las personas juntas.
    pub total_mb: Option<u64>,
    /// Cuentas nuevas por hora desde una misma conexión.
    pub signups: Option<u32>,
    /// Copia permanente, para alojamientos sin disco propio.
    pub s3: Option<cloud::S3>,
    /// Dirección pública, para pedir el relevo a la instancia anterior.
    pub url: Option<String>,
    /// Si existe, hace falta este código para crear una cuenta.
    pub invite: Option<String>,
}

impl Config {
    pub fn new(data: PathBuf) -> Self {
        Self { data, max_file_mb: 200, quota_mb: 4096, total_mb: None, signups: None, s3: None, url: None, invite: None }
    }
}

pub(crate) struct Inner {
    db: Mutex<Connection>,
    pub cfg: Config,
    pub http: reqwest::Client,
    pub bus: broadcast::Sender<ws::Msg>,
    pub fails: Mutex<HashMap<String, (u32, Instant)>>,
    pub signups: Mutex<HashMap<String, (u32, Instant)>>,
    pub cloud: Option<cloud::Cloud>,
    dirty: Notify,
    /// Otra instancia tomó el relevo (o se está cerrando): ya no se lee ni se escribe.
    frozen: AtomicBool,
    /// La copia final ya está guardada.
    done: AtomicBool,
}

#[derive(Clone)]
pub struct App(pub(crate) Arc<Inner>);

impl App {
    pub fn open(cfg: Config) -> Result<Self, Box<dyn std::error::Error + Send + Sync>> {
        let cloud = cfg.s3.clone().map(cloud::Cloud::new).transpose()?;
        Self::with(cfg, cloud)
    }

    /// Como `open`, pero si hay almacén configurado recupera primero los datos y los mantiene copiados.
    pub async fn start(cfg: Config) -> Result<Self, cloud::Fail> {
        let Some(s3) = cfg.s3.clone() else { return Self::open(cfg) };
        let cloud = cloud::Cloud::new(s3)?;
        std::fs::create_dir_all(&cfg.data)?;
        if cloud.closed().await? == Some(false) && let Some(u) = &cfg.url { cloud.takeover(u).await }
        let found = cloud.restore(&cfg.data.join("nnnbook.db")).await?;
        println!("nube: {}", if found { "datos recuperados" } else { "sin datos previos, se empieza de cero" });
        let app = Self::with(cfg, Some(cloud))?;
        app.save(false).await?;
        let s = app.clone();
        tokio::spawn(async move {
            loop {
                s.0.dirty.notified().await;
                // Los cambios seguidos se juntan en una sola copia.
                let mut wait = 3;
                loop {
                    tokio::time::sleep(Duration::from_secs(wait)).await;
                    if s.0.frozen.load(SeqCst) { return }
                    match s.save(false).await { Ok(()) => break, Err(e) => { eprintln!("nube: copia pendiente: {e}"); wait = (wait * 2).min(60) } }
                }
            }
        });
        Ok(app)
    }
    async fn save(&self, last: bool) -> Result<(), cloud::Fail> {
        let Some(cloud) = &self.0.cloud else { return Ok(()) };
        // El turno va antes que la foto: dos copias nunca terminan en orden inverso.
        let _turn = cloud.turn.lock().await;
        if self.0.done.load(SeqCst) { return Ok(()) }
        let s = self.clone();
        let bytes = tokio::task::spawn_blocking(move || {
            let c = s.0.db.lock().unwrap_or_else(|e| e.into_inner());
            // Con el cerrojo tomado: después de esta foto nadie más escribe.
            if last { s.0.frozen.store(true, SeqCst) }
            cloud::snapshot(&c, &s.0.cfg.data.join("nnnbook.db"))
        }).await??;
        cloud.save(bytes, last).await?;
        if last { self.0.done.store(true, SeqCst) }
        Ok(())
    }
    /// Última copia antes de cerrar. Sin almacén configurado no hace nada.
    pub async fn stop(&self) -> Result<(), cloud::Fail> {
        for wait in [1, 3] {
            match self.save(true).await { Ok(()) => return Ok(()), Err(e) => eprintln!("nube: se reintenta el cierre: {e}") }
            tokio::time::sleep(Duration::from_secs(wait)).await;
        }
        self.save(true).await
    }
    async fn handover(State(s): State<App>, h: axum::http::HeaderMap) -> J {
        let ok = s.0.cloud.as_ref().is_some_and(|c| h.get("x-relevo").is_some_and(|v| hash_token(v.to_str().unwrap_or("")) == hash_token(&c.pass())));
        if !ok { return Err(Error::not_found("Esa ruta no existe")) }
        s.stop().await.map_err(|e| { eprintln!("nube: {e}"); Error::internal() })?;
        // Si la nueva no llega a arrancar, esta se reinicia y recupera lo que entregó.
        tokio::spawn(async { tokio::time::sleep(Duration::from_secs(300)).await; std::process::exit(1) });
        Ok(axum::Json(serde_json::json!({})))
    }

    fn with(cfg: Config, cloud: Option<cloud::Cloud>) -> Result<Self, cloud::Fail> {
        std::fs::create_dir_all(cfg.data.join("files"))?;
        std::fs::create_dir_all(cfg.data.join("covers"))?;
        let db = db::open(&cfg.data.join("nnnbook.db"))?;
        let http = reqwest::Client::builder()
            .user_agent("nnnbook/0.1 (self-hosted reading tracker)")
            .timeout(std::time::Duration::from_secs(12))
            .build()?;
        Ok(Self(Arc::new(Inner {
            db: Mutex::new(db), cfg, http, bus: broadcast::channel(256).0, fails: Mutex::default(), signups: Mutex::default(),
            cloud, dirty: Notify::new(), frozen: AtomicBool::new(false), done: AtomicBool::new(false),
        })))
    }

    /// Ejecuta trabajo de base de datos dentro de una transacción, fuera del hilo asíncrono.
    pub(crate) async fn db<T: Send + 'static>(
        &self, f: impl FnOnce(&Connection) -> Res<T> + Send + 'static,
    ) -> Res<T> {
        let s = self.clone();
        tokio::task::spawn_blocking(move || {
            let mut c = s.0.db.lock().unwrap_or_else(|e| e.into_inner());
            if s.0.frozen.load(SeqCst) { return Err(Error(axum::http::StatusCode::SERVICE_UNAVAILABLE, "nnnbook se está actualizando. Vuelve en un momento".into())) }
            let before = c.total_changes();
            let tx = c.transaction()?;
            let out = f(&tx)?;
            tx.commit()?;
            if s.0.cloud.is_some() && c.total_changes() != before { s.0.dirty.notify_one() }
            Ok(out)
        }).await.map_err(|_| Error::internal())?
    }

    pub fn router(&self) -> Router {
        let api = Router::new()
            .route("/health", get(|| async { axum::Json(serde_json::json!({ "app": "nnnbook", "version": env!("CARGO_PKG_VERSION") })) }))
            .route("/relevo", post(Self::handover))
            .route("/register", post(auth::register))
            .route("/login", post(auth::login))
            .route("/logout", post(auth::logout))
            .route("/me", get(auth::me).patch(auth::patch_me))
            .route("/me/password", post(auth::password))
            .route("/me/delete", post(auth::delete_me))
            .route("/me/export", get(auth::export))
            .route("/books", get(books::list).post(books::create))
            .route("/books/{id}", get(books::one).patch(books::patch).delete(books::remove))
            .route("/books/{id}/readers", get(books::readers))
            .route("/books/{id}/notes", get(books::notes).post(books::add_note))
            .route("/notes/{id}", patch(books::patch_note).delete(books::del_note))
            .route("/reading/{id}", put(stats::put_reading).delete(stats::del_reading))
            .route("/stats", get(stats::mine))
            .route("/diary", get(stats::diary))
            .route("/quotes", get(books::quotes))
            .route("/feed", get(social::feed))
            .route("/events/{id}/like", post(social::like).delete(social::unlike))
            .route("/events/{id}/replies", get(social::replies).post(social::reply))
            .route("/replies/{id}", delete(social::del_reply))
            .route("/friends", get(social::friends).post(social::add_friend))
            .route("/friends/{id}/accept", post(social::accept))
            .route("/friends/{id}", delete(social::unfriend))
            .route("/users", get(social::search_users))
            .route("/users/{name}", get(social::profile))
            .route("/notifications", get(social::notifs))
            .route("/notifications/seen", post(social::seen))
            .route("/words", get(dict::words).post(dict::add_word))
            .route("/words/{id}", delete(dict::del_word))
            .route("/define", get(dict::define))
            .route("/search", get(books::search))
            .layer(CompressionLayer::new());
        // Archivos y portadas van sin compresión: ya vienen comprimidos.
        let raw = Router::new()
            .route("/books/{id}/file", get(books::get_file).put(books::put_file).delete(books::del_file))
            .route("/books/{id}/cover", put(books::put_cover))
            .route("/covers/{id}", get(books::get_cover))
            .route("/ws", get(ws::connect))
            .layer(DefaultBodyLimit::disable());
        let cors = CorsLayer::new().allow_origin(Any).allow_methods(Any)
            .allow_headers([axum::http::header::AUTHORIZATION, axum::http::header::CONTENT_TYPE, HeaderName::from_static("x-client")])
            .max_age(std::time::Duration::from_secs(86400));
        Router::new()
            .nest("/api", api.merge(raw).fallback(|| async { Error::not_found("Esa ruta no existe") }))
            .fallback(web::serve)
            .layer(cors)
            .with_state(self.clone())
    }

    pub async fn serve(self, listener: tokio::net::TcpListener) -> std::io::Result<()> {
        axum::serve(listener, self.router()).await
    }
}
