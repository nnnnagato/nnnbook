<p align="center"><img src="web/public/icon-192.png" width="96" alt="Icono de nnnbook" /></p>

# nnnbook

Una app para llevar tus lecturas: subes tus libros, los lees ahí mismo, te pones una meta de minutos al día y ves qué están leyendo tus amigos. Lo que haces en el celular aparece en el PC, y al revés.

**Úsala aquí: [nnnbook.onrender.com](https://nnnbook.onrender.com)**. Es gratis. Si nadie ha entrado en un rato, la primera carga tarda cerca de un minuto.

![Portada de nnnbook](docs/portada.png)

<p align="center">
  <img src="docs/hoy.png" width="30%" alt="Pantalla de hoy en el celular" />
  <img src="docs/biblioteca.png" width="30%" alt="Biblioteca en el celular" />
  <img src="docs/lector.png" width="30%" alt="Lector en el celular" />
</p>

## Instalarla

No está en la App Store ni en Google Play. Se instala desde el navegador y queda como cualquier otra app: con su icono, a pantalla completa y con tus libros disponibles sin internet.

### iPhone y iPad

1. Abre [nnnbook.onrender.com](https://nnnbook.onrender.com) en **Safari**.
2. Toca **Compartir** (el cuadrado con la flecha hacia arriba). Si no lo ves, está dentro de los tres puntos junto a la dirección.
3. Baja y elige **Agregar a Inicio**. Si aparece «Abrir como app web», déjalo activado.
4. Toca **Agregar** y ábrela desde tu pantalla de inicio.

La primera vez tendrás que iniciar sesión, aunque ya lo hayas hecho en Safari.

### Android

1. Abre la página en **Chrome**.
2. Toca los tres puntos y luego **Agregar a la pantalla principal**.
3. Confirma con **Instalar**.

### Windows y Linux

Abre la página en Chrome o Edge y pulsa el icono de instalar, al final de la barra de direcciones.

### Mac

En Safari: **Archivo > Agregar al Dock** (macOS Sonoma o posterior). En Chrome o Edge, igual que en Windows.

Para ver lo mismo en todos tus dispositivos, entra con la misma cuenta.

## Qué puedes hacer

- Leer EPUB, PDF, MOBI, AZW3, FB2, CBZ, DOCX, ODT, RTF, TXT, Markdown y HTML. Los libros con DRM (Kindle, Adobe) no se pueden abrir.
- Cambiar letra, tamaño, colores y márgenes, subrayar y escuchar el texto en voz alta.
- Mantener pulsada una palabra para ver su definición.
- Ordenar tu biblioteca en leyendo, por leer y leídos, con notas y reseñas.
- Seguir tu racha, tu diario y tu año en libros.
- Agregar amigos, comentar y ver por dónde van. Los comentarios de partes que no has leído salen tapados.
- Traer tu historial de Goodreads o StoryGraph.

## Correrla en tu computador

Necesitas [Rust](https://rustup.rs) y [Node.js](https://nodejs.org).

```sh
git clone https://github.com/nnnnagato/nnnbook.git
cd nnnbook/web
npm ci
npm run build
cd ..
cargo run --release
```

Queda en <http://localhost:4317>. Las cuentas y los libros se guardan en la carpeta `data`.

Para desarrollar, deja `cargo run` en una terminal y `npm run dev` (dentro de `web`) en otra. Las pruebas son `cargo test`, `npm test`, `npm run e2e` y `npm run e2e:ios`; antes de la última, instala el motor de Safari con `npx playwright-core install webkit`.

El servidor está en `server` (Rust y SQLite), la interfaz en `web` (Svelte) y la app de escritorio en `app` (Tauri). Si quieres tu propio servidor, los pasos están en [docs/servidor.md](docs/servidor.md).

## Licencia

MIT. El lector usa [foliate-js](https://github.com/johnfactotum/foliate-js) y [PDF.js](https://mozilla.github.io/pdf.js/). Las definiciones vienen de [Wikcionario](https://es.wiktionary.org) y los datos de libros de [Open Library](https://openlibrary.org).
