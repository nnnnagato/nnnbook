<p align="center"><img src="web/public/icon.svg" width="110" alt="Logo de nnnbook: tres letras n como libros en un estante" /></p>
<h1 align="center">nnnbook</h1>
<p align="center"><b>Lee un poco. Todos los días.</b></p>

Tu biblioteca, un lector para tus archivos y lo que están leyendo tus amigos. Funciona en la web, en el PC y en el celular, y se mantiene igual en todos.

![Portada: un mueble de madera con los tres tomos del logo y una lámpara encendida](docs/portada.png)

![Pantalla de hoy: el reloj de arena de tu meta y el libro que estás leyendo, apoyados en una repisa](docs/hoy.png)

![Actividad: un año de lectura día por día](docs/actividad.png)

| Biblioteca | Diccionario |
| --- | --- |
| ![Lomos de libros en las repisas de la biblioteca](docs/estante.png) | <img src="docs/palabra.png" width="260" alt="Ficha con la definición de una palabra" /> |

## Qué hace

- **Meta diaria** (20 minutos de inicio, la cambias cuando quieras). El tiempo se cuenta solo al leer dentro de la app; para libros en papel hay cronómetro o anotación a mano. Rachas y recordatorio para tu calendario.
- **Un mueble por el que se baja**: cada pantalla es una serie de repisas. La perspectiva acompaña a la vista al desplazarte, y la lámpara cambia entre día y noche.
- **Tu perfil** es tu estante: lo que lees ahora, de frente y con su avance, y debajo todo lo que has leído.
- **Biblioteca** en repisas, portadas o lista: por leer, leyendo, leídos y abandonados, con porcentaje, valoración, reseña, comentarios y citas.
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

### Gratis: Render y Backblaze B2

Render ejecuta la web y la duerme tras 15 minutos sin visitas; la siguiente tarda cerca de un minuto. Como al dormirse borra el disco, los datos se guardan en Backblaze B2 (10 GB gratis). **No registres tarjeta en ninguno de los dos**: así, al agotar el plan gratis el servicio se detiene en vez de cobrar.

1. En [Backblaze](https://www.backblaze.com/cloud-storage) crea la cuenta en la región *US East* y un bucket **privado**. En *Lifecycle Settings* elige *Keep only the last version of the file*. Anota su *Endpoint* (`s3.us-east-005.backblazeb2.com` o parecido).
2. En *Application Keys*, crea una clave solo para ese bucket con permiso *Read and Write*. La clave se muestra una única vez.
3. En [Render](https://render.com), *New > Blueprint*, conecta este repositorio. Leerá `render.yaml` y te pedirá cuatro datos: `NNNBOOK_S3_ENDPOINT`, `NNNBOOK_S3_BUCKET`, `NNNBOOK_S3_KEY_ID` y `NNNBOOK_S3_KEY`.

La base se copia unos 3 segundos después de cada cambio y al cerrarse; los libros, antes de confirmar la subida. Si no puede recuperar los datos, el servidor no arranca, para no empezar vacío encima de ellos. En `copias/` hay además una copia por día de la semana: es `nnnbook.db` comprimida con gzip. Usa el bucket con un solo servidor a la vez.

### De pago o en tu propia máquina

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
| `NNNBOOK_TOTAL_MB` | sin límite | Espacio entre todas las personas |
| `NNNBOOK_SIGNUPS_PER_HOUR` | sin límite | Cuentas nuevas por hora desde una misma conexión |
| `NNNBOOK_S3_ENDPOINT`, `_BUCKET`, `_KEY_ID`, `_KEY` | sin valor | Copia permanente en un almacén compatible con S3 |

No hay recuperación de contraseña por correo.

## Apps

- **Web instalable**: con https, el navegador ofrece «Instalar app» en Android, Windows, macOS y Linux. En iPhone: Compartir, «Agregar a inicio».
- **Escritorio**: `npm --prefix web ci` y luego `./web/node_modules/.bin/tauri build`. Se conecta a tu servidor o guarda todo solo en ese PC. Si empezaste solo en el PC, en Ajustes puedes llevar la biblioteca a tu cuenta.
- **Android y el resto de instaladores**: al subir una etiqueta (`git tag v0.1.0 && git push --tags`), GitHub Actions los compila y los publica en Releases. El APK es una compilación de prueba.

### Para que todo aparezca en todos tus dispositivos

La web, el celular y el PC tienen que usar **el mismo servidor y la misma cuenta**. Para no escribir la dirección en cada app, compílalas con `VITE_NNNBOOK_SERVER=https://tu-servidor` (en GitHub, la variable de repositorio `NNNBOOK_SERVER`) y ya vendrá puesta.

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
