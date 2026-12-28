<p align="center"><img src="web/public/icon.svg" width="110" alt="Logo de nnnbook: tres letras n como libros en un estante" /></p>
<h1 align="center">nnnbook</h1>
<p align="center"><b>Lee un poco. Todos los días.</b></p>

Tu biblioteca, un lector para tus archivos y lo que están leyendo tus amigos. Funciona en la web, en el PC y en el celular, y se mantiene igual en todos.

![Portada: tres libros con forma de n y la palabra book al atardecer, en tres dimensiones](docs/portada.png)

![Pantalla de hoy: los tres tomos engordan con tu día, tu semana y tu año](docs/hoy.png)

![Actividad: un año de lectura día por día](docs/actividad.png)

| Biblioteca | Diccionario |
| --- | --- |
| ![Libros en un estante](docs/estante.png) | <img src="docs/palabra.png" width="260" alt="Ficha con la definición de una palabra" /> |

## Qué hace

- **Meta diaria** (20 minutos de inicio, la cambias cuando quieras). El tiempo se cuenta solo al leer dentro de la app; para libros en papel hay cronómetro o anotación a mano. Rachas y recordatorio para tu calendario.
- **Biblioteca** en estante, portadas o lista: por leer, leyendo, leídos y abandonados, con porcentaje, valoración, reseña, comentarios y citas.
- **Actividad**: tu año de lectura día por día, como el calendario de contribuciones de GitHub. El color depende de cuánto de tu meta leíste; al tocar un día ves qué libros fueron.
- **Diario** con el calendario de lo que leíste cada día, **citas** de todos tus libros y **tu año en libros**, que se comparte como imagen.
- **Estantes propios** e importación del historial de Goodreads o StoryGraph (CSV).
- **Lector** de EPUB, PDF, MOBI, AZW3, FB2, CBZ, DOCX, ODT, RTF, TXT, Markdown y HTML. Índice, búsqueda, subrayados, dos columnas o desplazamiento continuo, y lectura en voz alta con las voces de tu dispositivo (excepto en PDF).
- **Diccionario**: mantén pulsada una palabra y aparece su ficha. Reconoce formas conjugadas («corriendo» lleva a «correr»). Puedes guardarlas para repasar.
- **Sincronización en vivo** entre dispositivos. Sin conexión se sigue leyendo y anotando; se envía al volver. Lo último que añades se descarga solo en tus otros dispositivos.
- **Amigos**: qué leen, por dónde van, reseñas, comentarios, respuestas, me gusta y los minutos de la semana. Lo que habla de una parte a la que no has llegado se tapa. Los archivos nunca se comparten.
- **A tu gusto**: temas y colores propios, tipografías (incluida OpenDyslexic), tamaño, interlineado, márgenes, brillo, luz cálida y animaciones.

No abre libros con DRM (compras de Kindle o Adobe), CBR ni DjVu.

## Probarla en tu PC

Necesitas [Rust](https://rustup.rs) y [Node.js](https://nodejs.org).

```sh
cd web && npm ci && npm run build && cd ..
cargo run --release
```

Abre <http://localhost:4317>. Desde el celular, en la misma wifi, abre `http://IP-DE-TU-PC:4317`.

## Tenerla en internet

Para sincronizar fuera de casa, instalarla desde el navegador del celular y usarla con amigos hace falta un servidor con **https**. Es un único programa que guarda todo en una carpeta.

**Con Fly.io**, usando el `fly.toml` incluido (cambia `app` por un nombre libre):

```sh
fly launch --copy-config --no-deploy
fly volumes create nnnbook --size 1
fly deploy
```

**En cualquier máquina con Docker**: `docker compose up -d`, detrás de un proxy con https como Caddy.

| Variable | Por defecto | Para qué |
| --- | --- | --- |
| `PORT` | `4317` | Puerto |
| `NNNBOOK_HOST` | `0.0.0.0` | Interfaz de red |
| `NNNBOOK_DATA` | `data` | Carpeta con la base de datos y los libros. **Es lo que debes respaldar** |
| `NNNBOOK_INVITE` | sin valor | Código necesario para crear cuentas |
| `NNNBOOK_MAX_FILE_MB` | `200` | Tamaño máximo por archivo |
| `NNNBOOK_QUOTA_MB` | `4096` | Espacio por persona |

No hay recuperación de contraseña por correo.

## Apps

- **Web instalable**: con https, el navegador ofrece «Instalar app» en Android, Windows, macOS y Linux. En iPhone: Compartir, «Agregar a inicio».
- **Escritorio**: `npm --prefix web ci` y luego `./web/node_modules/.bin/tauri build`. Puede guardar todo en ese PC o conectarse a tu servidor.
- **Android y el resto de instaladores**: al subir una etiqueta (`git tag v0.1.0 && git push --tags`), GitHub Actions los compila y los publica en Releases. El APK es una compilación de prueba.

## Cómo está hecha

| Carpeta | Contenido |
| --- | --- |
| `server/` | Rust: Axum, SQLite y WebSocket. Incluye la web dentro del ejecutable |
| `web/` | Svelte y Vite. El lector usa [foliate-js](https://github.com/johnfactotum/foliate-js) y [PDF.js](https://mozilla.github.io/pdf.js/) |
| `app/` | Tauri 2: escritorio y Android con la misma interfaz |

Desarrollo: `cargo run` en una terminal y `npm run dev` en `web/` en otra.

Pruebas: `cargo test`, y con el servidor compilado (`cargo build`), `npm test` y `npm run e2e` dentro de `web/`. La última abre Edge con dos dispositivos simulados.

Las definiciones vienen de [Wikcionario](https://es.wiktionary.org) (CC BY-SA) y los datos de libros de [Open Library](https://openlibrary.org). El servidor les envía solo la palabra o el título buscado.

Licencia MIT.
