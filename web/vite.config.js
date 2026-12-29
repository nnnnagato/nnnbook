import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { createHash } from 'node:crypto'
import { cpSync, readFileSync } from 'node:fs'

// Service worker con la lista exacta de archivos compilados: la app abre sin conexión.
const offline = () => ({
  name: 'nnnbook-offline',
  apply: 'build',
  generateBundle(_, bundle) {
    const files = Object.keys(bundle).filter(f => /\.(m?js|css)$/.test(f) || /(gabarito-latin-wght-normal|figtree-latin-wght-normal|literata-latin-wght-normal)[^/]*\.woff2$/.test(f)).filter(f => !/latin-ext/.test(f))
    const list = ['/', '/icon.svg', '/manifest.webmanifest', ...files.map(f => '/' + f)]
    const version = createHash('sha1').update(list.join() + readFileSync('index.html')).digest('hex').slice(0, 10)
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: readFileSync('src/sw.js', 'utf8').replace('__FILES__', JSON.stringify(list)).replace('__VERSION__', version) })
  },
  closeBundle() {
    for (const d of ['cmaps', 'standard_fonts', 'wasm']) cpSync(`node_modules/pdfjs-dist/${d}`, `dist/pdf/${d}`, { recursive: true })
  },
})

export default defineConfig({
  plugins: [svelte(), offline()],
  build: { target: 'es2022', assetsInlineLimit: 2048, chunkSizeWarningLimit: 1500 },
  server: { port: 5173, strictPort: true, proxy: { '/api': { target: 'http://127.0.0.1:4317', ws: true } } },
})
