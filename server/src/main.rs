use nnnbook_server::{App, Config, cloud::S3};

fn env<T: std::str::FromStr>(k: &str) -> Option<T> { std::env::var(k).ok().filter(|v| !v.is_empty())?.parse().ok() }

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let mut cfg = Config::new(env::<String>("NNNBOOK_DATA").unwrap_or_else(|| "data".into()).into());
    if let Some(n) = env("NNNBOOK_MAX_FILE_MB") { cfg.max_file_mb = n }
    if let Some(n) = env("NNNBOOK_QUOTA_MB") { cfg.quota_mb = n }
    cfg.invite = env("NNNBOOK_INVITE");
    cfg.total_mb = env("NNNBOOK_TOTAL_MB");
    cfg.signups = env("NNNBOOK_SIGNUPS_PER_HOUR");
    cfg.s3 = S3::from_env(|k| env(k))?;
    cfg.url = env("NNNBOOK_URL").or_else(|| env("RENDER_EXTERNAL_URL"));
    if env::<String>("RENDER").is_some() && cfg.s3.is_none() {
        return Err("Render borra el disco al dormirse y se perderían todas las cuentas. Configura las variables NNNBOOK_S3_* antes de publicar".into());
    }
    let port: u16 = env("PORT").unwrap_or(4317);
    let host = env::<String>("NNNBOOK_HOST").unwrap_or_else(|| "0.0.0.0".into());
    // Primero los datos: con el puerto abierto ya se podría escribir sobre una base incompleta.
    let app = App::start(cfg).await?;
    let listener = tokio::net::TcpListener::bind((host.as_str(), port)).await?;
    println!("nnnbook escuchando en http://localhost:{port}");
    tokio::select! { r = app.clone().serve(listener) => r?, _ = quit() => {} }
    app.stop().await?;
    Ok(())
}

/// Ctrl+C, o el aviso de cierre que envían los alojamientos.
async fn quit() {
    #[cfg(unix)]
    if let Ok(mut t) = tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate()) {
        tokio::select! { _ = t.recv() => {}, _ = tokio::signal::ctrl_c() => {} }
        return;
    }
    let _ = tokio::signal::ctrl_c().await;
}
