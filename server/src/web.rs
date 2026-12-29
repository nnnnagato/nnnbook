use axum::{http::{StatusCode, Uri, header}, response::{IntoResponse, Response}};
use rust_embed::RustEmbed;

#[derive(RustEmbed)]
#[folder = "../web/dist"]
struct Dist;

// Los libros se dibujan en iframes blob: que heredan esta política: un EPUB no puede ejecutar código.
// frame-ancestors debe incluir 'self' o Safari bloquea esos iframes y no abre ningún libro.
const CSP: &str = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' blob:; img-src 'self' https: data: blob:; \
font-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self' blob: data:; frame-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";

pub async fn serve(uri: Uri) -> Response {
    let path = uri.path().trim_start_matches('/');
    let path = if path.is_empty() { "index.html" } else { path };
    let (path, file) = match Dist::get(path) {
        Some(f) => (path, f),
        None if path.contains('.') => return StatusCode::NOT_FOUND.into_response(),
        None => match Dist::get("index.html") { Some(f) => ("index.html", f), None => return (StatusCode::NOT_FOUND, "Falta compilar web/ (npm run build)").into_response() },
    };
    let mime = mime_guess::from_path(path).first_or_octet_stream();
    // Los archivos de assets/ llevan un hash en el nombre: nunca cambian.
    let cache = if path.starts_with("assets/") { "public, max-age=31536000, immutable" } else { "no-cache" };
    let mut r = ([(header::CONTENT_TYPE, mime.as_ref()), (header::CACHE_CONTROL, cache), (header::X_CONTENT_TYPE_OPTIONS, "nosniff"), (header::REFERRER_POLICY, "no-referrer")], file.data).into_response();
    if path.ends_with(".html") { r.headers_mut().insert(header::CONTENT_SECURITY_POLICY, header::HeaderValue::from_static(CSP)); }
    r
}
