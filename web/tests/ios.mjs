import { webkit, devices } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { serve } from './server.js'
import { files, novel } from './fixtures.js'

const OUT = process.env.SHOTS ?? join(import.meta.dirname, '../../target/shots')
mkdirSync(OUT, { recursive: true })
const S = await serve(4393), br = await webkit.launch(), errors = []
const device = async (name, app) => {
  const c = await br.newContext({ ...devices[name], locale: 'es' })
  if (app) await c.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  const p = await c.newPage()
  p.setDefaultTimeout(12000)
  p.on('crash', () => errors.push(`${name}: la pestaña se cerró`))
  // El paginador avisa así cuando se cierra un libro mientras aún se está midiendo.
  p.on('pageerror', e => /paginator-/.test(e.stack) && /documentElement|docBackground/.test(e.message) || errors.push(`${name}: ${e.message} ${e.stack?.slice(0, 300)}`))
  return p
}
const until = async (f, what, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await (async () => f())().catch(() => null); if (v) return v; await new Promise(r => setTimeout(r, 80)) } throw new Error('No ocurrió: ' + what) }
const step = async (n, p, f) => { const t = Date.now(); try { await f(); console.log(`✔ ${n} (${Date.now() - t} ms)`) } catch (e) { console.log(`✖ ${n}\n  ${e.stack?.slice(0, 700)}`); process.exitCode = 1; if (process.env.CI) console.log(`::error::${n}: ${e.stack?.slice(0, 900).replaceAll("\n", " | ")}`); await p.screenshot({ path: join(OUT, `ios-fallo-${n.replace(/\W+/g, '-')}.png`) }).catch(() => {}) } }
const api = (p, path) => p.evaluate(async path => (await fetch('/api' + path, { headers: { authorization: 'Bearer ' + localStorage.token } })).json(), path)
const signup = async (p, u) => { await p.goto(S.base + '/#/crear'); await p.getByLabel('Nombre').fill(u); await p.getByLabel('Usuario').fill(u); await p.getByLabel('Contraseña').fill('clave-larga'); await p.getByRole('button', { name: 'Crear cuenta' }).last().tap(); await p.getByRole('navigation', { name: 'Principal' }).waitFor() }
const upload = async (p, f) => { await p.goto(S.base + '/#/biblioteca'); await p.getByRole('heading', { name: 'Tu biblioteca' }).waitFor(); await p.getByRole('button', { name: /^Añadir/ }).first().tap(); await p.locator('dialog .drop input[type=file]').setInputFiles(f) }
const book = p => p.frames().slice(1).at(-1)
const place = async p => -(await (await book(p).frameElement()).boundingBox()).x
const pdf = () => {
  const text = 'BT /F1 24 Tf 40 700 Td (Hola desde el PDF) Tj ET', parts = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>', `<</Length ${text.length}>>stream\n${text}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>']
  let out = '%PDF-1.4\n'; const at = parts.map((x, i) => { const n = out.length; out += `${i + 1} 0 obj${x}endobj\n`; return n }), start = out.length
  return Buffer.from(`${out}xref\n0 6\n0000000000 65535 f \n${at.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`)
}

const web = async () => {
  const p = await device('iPhone SE (3rd gen)')
  await step('Portada y guía de instalación', p, async () => {
    await p.goto(S.base); await p.locator('.tour[data-listo]').waitFor(); await p.waitForTimeout(2500)
    await p.getByRole('navigation', { name: 'Repisas' }).getByRole('button', { name: 'Tu primer libro', exact: true }).tap()
    await p.waitForTimeout(2500); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    await p.goto(S.base + '/#/instalar'); await p.getByRole('heading', { name: /Agregar a Inicio/ }).waitFor()
  })
}
const app = async () => {
  const p = await device('iPhone 17 Pro', true)
  await step('La app instalada abre en la entrada', p, async () => { await p.goto(S.base); await p.getByRole('heading', { name: 'Entra a tu biblioteca' }).waitFor(); await signup(p, 'ana') })
  let id
  await step('Subir un EPUB y leerlo', p, async () => {
    await upload(p, { name: 'novela.epub', mimeType: '', buffer: Buffer.from(novel()) })
    id = (await until(async () => (await api(p, '/books')).find(b => b.file_size), 'archivo en el servidor')).id
    await p.goto(`${S.base}/#/leer/${id}`); await until(async () => /murciélago/.test(await book(p).locator('body').innerText()), 'texto del libro'); await p.waitForTimeout(3200)
  })
  await step('Tocar el borde y deslizar pasan de página', p, async () => {
    const a = await place(p); await p.touchscreen.tap(385, 500); const b = await until(async () => { const n = await place(p); return n > a + 300 && { n } }, 'avanzar al tocar')
    await p.waitForTimeout(500); await p.touchscreen.tap(15, 500); await until(async () => await place(p) < b.n - 300, 'volver al tocar')
  })
  await step('Sigue donde ibas y abre sin conexión', p, async () => {
    for (let i = 0; i < 4; i++) { await p.touchscreen.tap(385, 500); await p.waitForTimeout(500) }
    const a = await place(p); assert.ok(a > 0); await p.waitForTimeout(1500); await p.evaluate(() => navigator.serviceWorker.ready)
    await S.stop(); await p.reload(); await until(async () => /murciélago/.test(await book(p).locator('body').innerText()), 'texto sin conexión'); await until(async () => Math.abs(await place(p) - a) < 5, 'misma página')
  })
}
const formats = async () => {
  const p = await device('iPhone 17 Pro', true); await signup(p, 'eva')
  const all = [...Object.entries(files).map(([name, b]) => ({ name, mimeType: '', buffer: Buffer.from(b) })), { name: 'pdf.pdf', mimeType: 'application/pdf', buffer: pdf() }]
  await step(`Abre los ${all.length} formatos`, p, async () => {
    await upload(p, all); const list = await until(async () => { const l = await api(p, '/books'); return l.length === all.length && l.every(b => b.file_size) && l }, 'archivos en el servidor', 20000)
    for (const b of list) {
      await p.goto(`${S.base}/#/leer/${b.id}`)
      if (b.file_name.endsWith('pdf')) await until(async () => /Hola/.test(await p.locator('.textLayer').first().innerText()), b.file_name)
      else await until(() => book(p).evaluate(() => document.body.innerText.trim().length > 3 || !!document.querySelector('img, svg')), b.file_name)
      console.log('  ', b.file_name)
    }
  })
}
await Promise.all([web(), formats()].map(x => x.catch(e => { console.log('✖', e.message); process.exitCode = 1 })))
await app()
if (errors.length) { console.log('✖ Errores en la página:\n' + errors.join('\n')); process.exitCode = 1 }
await br.close()
