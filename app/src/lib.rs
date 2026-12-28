//! App nativa. En escritorio puede ser su propio servidor; en el celular se conecta a uno.

#[cfg(desktop)]
mod host {
    use nnnbook_server::{App, Config};
    use serde::Serialize;
    use std::{net::{IpAddr, Ipv4Addr, SocketAddr, UdpSocket}, path::PathBuf};
    use tauri::{AppHandle, Manager, State, async_runtime::{JoinHandle, Mutex}};

    const PORT: u16 = 4317;

    #[derive(Default)]
    struct Running { app: Option<App>, task: Option<JoinHandle<()>>, port: u16, share: bool }
    #[derive(Default)]
    pub struct Host(Mutex<Running>);

    #[derive(Serialize)]
    pub struct Info { local: String, share: bool, address: Option<String> }

    fn flag(app: &AppHandle) -> Result<PathBuf, String> { Ok(app.path().app_data_dir().map_err(|e| e.to_string())?.join("compartir")) }

    /// Dirección de este PC en la red local. No envía nada: solo pregunta qué interfaz se usaría.
    fn lan_ip() -> Option<IpAddr> {
        let s = UdpSocket::bind("0.0.0.0:0").ok()?;
        s.connect("192.0.2.1:9").ok()?;
        s.local_addr().ok().map(|a| a.ip()).filter(|ip| !ip.is_loopback() && !ip.is_unspecified())
    }
    fn info(r: &Running) -> Info {
        Info { local: format!("http://127.0.0.1:{}", r.port), share: r.share, address: lan_ip().filter(|_| r.share).map(|ip| format!("http://{ip}:{}", r.port)) }
    }
    async fn listen(r: &mut Running, share: bool) -> Result<(), String> {
        let app = r.app.clone().ok_or("El servidor local no está listo")?;
        if let Some(t) = r.task.take() { t.abort(); let _ = t.await; }
        let ip = if share { Ipv4Addr::UNSPECIFIED } else { Ipv4Addr::LOCALHOST };
        // Si el puerto habitual está ocupado se usa otro libre, para que la app abra igualmente.
        let l = match tokio::net::TcpListener::bind(SocketAddr::from((ip, PORT))).await {
            Ok(l) => l,
            Err(_) => tokio::net::TcpListener::bind(SocketAddr::from((ip, 0))).await.map_err(|e| format!("No se pudo iniciar el servidor local: {e}"))?,
        };
        r.port = l.local_addr().map_err(|e| e.to_string())?.port();
        r.share = share;
        r.task = Some(tauri::async_runtime::spawn(async move { let _ = app.serve(l).await; }));
        Ok(())
    }
    #[tauri::command]
    pub async fn host_start(app: AppHandle, host: State<'_, Host>) -> Result<Info, String> {
        let mut r = host.0.lock().await;
        if r.app.is_none() {
            let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
            r.app = Some(App::open(Config::new(dir)).map_err(|e| format!("No se pudo abrir la biblioteca de este PC: {e}"))?);
            let share = flag(&app)?.exists();
            listen(&mut r, share).await?;
        }
        Ok(info(&r))
    }
    #[tauri::command]
    pub async fn host_info(host: State<'_, Host>) -> Result<Info, String> { Ok(info(&*host.0.lock().await)) }
    #[tauri::command]
    pub async fn host_share(app: AppHandle, host: State<'_, Host>, on: bool) -> Result<Info, String> {
        let mut r = host.0.lock().await;
        listen(&mut r, on).await?;
        let f = flag(&app)?;
        if on { std::fs::write(f, "").map_err(|e| e.to_string())? } else { let _ = std::fs::remove_file(f); }
        Ok(info(&r))
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let b = tauri::Builder::default();
    #[cfg(desktop)]
    let b = b.manage(host::Host::default()).invoke_handler(tauri::generate_handler![host::host_start, host::host_info, host::host_share]);
    b.run(tauri::generate_context!()).expect("no se pudo abrir nnnbook");
}
