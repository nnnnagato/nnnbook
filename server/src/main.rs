use nnnbook_server::{App, Config};

fn env<T: std::str::FromStr>(k: &str) -> Option<T> { std::env::var(k).ok().filter(|v| !v.is_empty())?.parse().ok() }

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let mut cfg = Config::new(env::<String>("NNNBOOK_DATA").unwrap_or_else(|| "data".into()).into());
    if let Some(n) = env("NNNBOOK_MAX_FILE_MB") { cfg.max_file_mb = n }
    if let Some(n) = env("NNNBOOK_QUOTA_MB") { cfg.quota_mb = n }
    cfg.invite = env("NNNBOOK_INVITE");
    let port: u16 = env("PORT").unwrap_or(4317);
    let host = env::<String>("NNNBOOK_HOST").unwrap_or_else(|| "0.0.0.0".into());
    let listener = tokio::net::TcpListener::bind((host.as_str(), port)).await?;
    println!("nnnbook escuchando en http://localhost:{port}");
    let app = App::open(cfg)?;
    tokio::select! { r = app.serve(listener) => r?, _ = tokio::signal::ctrl_c() => {} }
    Ok(())
}
