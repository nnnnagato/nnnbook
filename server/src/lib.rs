//! Servidor de nnnbook. Se usa como binario independiente y también incrustado en la app de escritorio.
mod auth;
mod books;
mod db;
mod dict;
mod social;
mod stats;
mod util;
mod web;
mod ws;

use axum::{Router, extract::DefaultBodyLimit, http::HeaderName, routing::*};
use rusqlite::Connection;
use std::{collections::HashMap, path::PathBuf, sync::{Arc, Mutex}, time::Instant};
use tokio::sync::broadcast;
use tower_http::{compression::CompressionLayer, cors::{Any, CorsLayer}};

pub use util::Error;
use util::*;

#[derive(Clone)]
pub struct Config {
    pub data: PathBuf,
    pub max_file_mb: u64,
    pub quota_mb: u64,
    /// Si existe, hace falta este código para crear una cuenta.
    pub invite: Option<String>,
}

impl Config {
    pub fn new(data: PathBuf) -> Self {
        Self { data, max_file_mb: 200, quota_mb: 4096, invite: None }
    }
}

pub(crate) struct Inner {
    db: Mutex<Connection>,
    pub cfg: Config,
    pub http: reqwest::Client,
    pub bus: broadcast::Sender<ws::Msg>,
    pub fails: Mutex<HashMap<String, (u32, Instant)>>,
}

#[derive(Clone)]
pub struct App(pub(crate) Arc<Inner>);

impl App {
    pub fn open(cfg: Config) -> Result<Self, Box<dyn std::error::Error + Send + Sync>> {
        std::fs::create_dir_all(cfg.data.join("files"))?;
        std::fs::create_dir_all(cfg.data.join("covers"))?;
        let db = db::open(&cfg.data.join("nnnbook.db"))?;
        let http = reqwest::Client::builder()
            .user_agent("nnnbook/0.1 (self-hosted reading tracker)")
            .timeout(std::time::Duration::from_secs(12))
            .build()?;
        Ok(Self(Arc::new(Inner {
            db: Mutex::new(db), cfg, http, bus: broadcast::channel(256).0, fails: Mutex::default(),
        })))
    }

    /// Ejecuta trabajo de base de datos dentro de una transacción, fuera del hilo asíncrono.
    pub(crate) async fn db<T: Send + 'static>(
        &self, f: impl FnOnce(&Connection) -> Res<T> + Send + 'static,
    ) -> Res<T> {
        let s = self.clone();
        tokio::task::spawn_blocking(move || {
            let mut c = s.0.db.lock().unwrap_or_else(|e| e.into_inner());
            let tx = c.transaction()?;
            let out = f(&tx)?;
            tx.commit()?;
            Ok(out)
        }).await.map_err(|_| Error::internal())?
    }

    pub fn router(&self) -> Router {
        let api = Router::new()
            .route("/health", get(|| async { axum::Json(serde_json::json!({ "app": "nnnbook", "version": env!("CARGO_PKG_VERSION") })) }))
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
