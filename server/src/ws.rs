use crate::{App, util::*};
use axum::{extract::{State, WebSocketUpgrade, ws::{Message, WebSocket}}, response::Response};
use serde_json::{Value, json};
use std::{sync::Arc, time::Duration};
use tokio::sync::broadcast::error::RecvError;

#[derive(Clone)]
pub struct Msg { to: Arc<Vec<String>>, body: Arc<str> }

impl App {
    /// Avisa de qué cambió; cada cliente vuelve a pedir solo lo que necesita.
    pub(crate) fn notify(&self, to: Vec<String>, kind: &str, origin: &str, extra: Value) {
        let body = json!({ "t": kind, "origin": origin, "d": extra }).to_string();
        let _ = self.0.bus.send(Msg { to: Arc::new(to), body: body.into() });
    }
}

pub async fn connect(State(s): State<App>, up: WebSocketUpgrade) -> Response {
    up.max_message_size(4096).on_upgrade(move |sock| run(s, sock))
}

async fn run(s: App, mut sock: WebSocket) {
    // El token llega en el primer mensaje, no en la URL, para que no quede en los registros.
    let Ok(Some(Ok(Message::Text(token)))) = tokio::time::timeout(Duration::from_secs(10), sock.recv()).await else { return };
    let token = hash_token(token.as_str());
    let t = token.clone();
    let mut rx = s.0.bus.subscribe();
    let Ok(me) = s.db(move |c| user_by_token(c, &t)).await else {
        let _ = sock.send(Message::Text(r#"{"t":"bye"}"#.into())).await;
        return;
    };
    if sock.send(Message::Text(r#"{"t":"hi"}"#.into())).await.is_err() { return }
    let mut ping = tokio::time::interval(Duration::from_secs(25));
    loop {
        tokio::select! {
            m = rx.recv() => match m {
                Ok(m) if m.to.contains(&me) => if sock.send(Message::Text(m.body.as_ref().into())).await.is_err() { return },
                Ok(_) => {}
                // Si se perdieron avisos, se pide una recarga completa.
                Err(RecvError::Lagged(_)) => if sock.send(Message::Text(r#"{"t":"all"}"#.into())).await.is_err() { return },
                Err(RecvError::Closed) => return,
            },
            _ = ping.tick() => {
                let t = token.clone();
                if s.db(move |c| user_by_token(c, &t)).await.is_err() || sock.send(Message::Ping(Default::default())).await.is_err() { return }
            }
            m = sock.recv() => match m { Some(Ok(Message::Close(_))) | None | Some(Err(_)) => return, _ => {} },
        }
    }
}
