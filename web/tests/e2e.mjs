// Prueba la app real en Edge/Chrome: dos dispositivos a la vez, sin conexión y todos los formatos.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { serve } from './server.js'
import { files, novel } from './fixtures.js'

const OUT = process.env.SHOTS ?? join(import.meta.dirname, '../../target/shots')
mkdirSync(OUT, { recursive: true })
const S = await serve(4392)
const br = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' })
const errors = []
const watch = (p, n) => { p.setDefaultTimeout(12000); p.on('pageerror', e => errors.push(`${n}: ${e.stack?.slice(0, 500)}`)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET|WebSocket|Content Security Policy|violates/.test(m.text())) errors.push(`${n}: ${m.text().slice(0, 400)} [${m.location().url}:${m.location().lineNumber} en ${p.url()}]`) }); return p }
const device = async (name, phone) => { const c = await br.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'es' } : { viewport: { width: 1360, height: 850 }, locale: 'es' }); return watch(await c.newPage(), name) }
const shot = (p, n) => p.screenshot({ path: join(OUT, n + '.png') })
const until = async (f, what, ms = 10000) => { const t = Date.now(); let v; while (Date.now() - t < ms) { v = await f().catch(() => null); if (v) return v; await new Promise(r => setTimeout(r, 80)) } throw new Error('No ocurrió: ' + what) }
const step = async (n, f) => { const t = Date.now(); try { await f(); console.log(`✔ ${n} (${Date.now() - t} ms)`) } catch (e) { console.log(`✖ ${n}\n  ${e.stack?.slice(0, 900)}`); process.exitCode = 1; for (const [i, p] of br.contexts().flatMap(c => c.pages()).entries()) await p.screenshot({ path: join(OUT, `fallo-${n.slice(0, 18).replace(/\W+/g, '-')}-${i}.png`), timeout: 4000 }).catch(() => {}) } }
const signup = async (p, u) => { await p.goto(S.base + '/#/crear'); await p.getByLabel('Nombre').fill(u[0].toUpperCase() + u.slice(1)); await p.getByLabel('Usuario').fill(u); await p.getByLabel('Contraseña').fill('clave-larga'); await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByRole('heading', { name: /Hoy/ }).first().waitFor() }
const signin = async (p, u) => { await p.goto(S.base + '/#/entrar'); await p.getByLabel('Usuario').fill(u); await p.getByLabel('Contraseña').fill('clave-larga'); await p.getByRole('button', { name: 'Entrar', exact: true }).click(); await p.getByRole('navigation', { name: 'Principal' }).waitFor() }
const api = (p, path, m = 'GET', body) => p.evaluate(async ([path, m, body]) => (await fetch('/api' + path, { method: m, headers: { authorization: 'Bearer ' + localStorage.token, 'content-type': 'application/json' }, body: body && JSON.stringify(body) })).json(), [path, m, body])
const upload = async (p, f) => { await p.goto(S.base + '/#/biblioteca'); await p.getByRole('button', { name: /^Añadir/ }).first().click(); await p.locator('dialog .drop input[type=file]').setInputFiles(f) }
/** Al pasar página el marco se reemplaza y su consulta puede no volver nunca. */
const soon = p => Promise.race([p.catch(() => ''), new Promise(r => setTimeout(r, 800, ''))])
const text = p => until(async () => { for (const f of p.frames().slice(1)) { const t = await soon(f.evaluate(() => document.body?.innerText.trim() || document.querySelector('img, svg') && 'IMG')); if (t) return t } }, 'texto en el lector', 15000)
const percent = async p => parseFloat((await p.locator('.status > span').last().innerText()))
/** Coordenadas en pantalla de una palabra visible en el lector. */
const findWord = p => until(async () => { for (const f of p.frames().slice(1)) { const el = await f.frameElement(), b = await el.boundingBox(); if (!b) continue; const vw = p.viewportSize(); const h = await f.evaluate(([bx, by, W, H]) => { const w = document.createTreeWalker(document.body, 4); let n; while (n = w.nextNode()) for (const m of n.data.matchAll(/\p{L}{5,}/gu)) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const q = r.getBoundingClientRect(), x = bx + q.left + q.width / 2, y = by + q.top + q.height / 2; if (q.width && x > W * .2 && x < W * .8 && y > 90 && y < H * .4) return { w: m[0], x, y } } }, [b.x, b.y, vw.width, vw.height]); if (h) return h } }, 'palabra visible')
const press = async (p, h) => { await p.mouse.move(h.x, h.y); await p.mouse.down(); await p.waitForTimeout(560); await p.mouse.up() }

const pc = await device('pc'), cel = await device('cel', true), ben = await device('ben', true), eva = await device('eva', true), pub = await device('web'), pubm = await device('webm', true)
const quijote = process.env.EPUB ?? { name: 'novela.epub', mimeType: '', buffer: Buffer.from(novel()) }
const front = step('portada pública y muestra de palabra', async () => {
    await Promise.all([pub, pubm].map(p => p.goto(S.base)))
    await pub.getByRole('heading', { name: 'Lee un poco. Todos los días.' }).waitFor(); await pub.waitForTimeout(1300); await shot(pub, 'landing-0')
    await pub.getByRole('button', { name: 'Apagar la lámpara' }).click(); await until(() => pub.evaluate(() => getComputedStyle(document.querySelector('.land')).getPropertyValue('--bg').trim() === '#e2e8d8' || getComputedStyle(document.querySelector('.land')).getPropertyValue('--bg').includes('226, 232, 216')), 'luz de día'); await pub.getByRole('button', { name: 'Encender la lámpara' }).click()
    const ir = async (nombre, id) => { await pub.getByRole('navigation', { name: 'Repisas' }).getByRole('button', { name: nombre }).click(); await until(() => pub.evaluate(i => { const b = document.getElementById(i).getBoundingClientRect(); return Math.abs(b.left) < 2 && Math.abs(b.top - 66) < 2 }, id), 'llegar a ' + nombre) }
    // Al bajar, la cámara va hacia cualquier lado: el primer traslado es a la derecha y el segundo, hacia abajo. Sin saltos.
    const donde = () => pub.evaluate(() => { const m = new DOMMatrix(getComputedStyle(document.querySelector('.world')).transform); return [m.e / innerWidth, m.f / (innerHeight - 66)] })
    await pub.mouse.move(600, 400); await pub.evaluate(() => { globalThis.PASOS = []; let a; const f = () => { const b = document.querySelector('.world')?.getBoundingClientRect(); if (!b) return; if (a) PASOS.push(Math.hypot(b.left - a.left, b.top - a.top)); a = b; requestAnimationFrame(f) }; f() })
    for (let i = 0; i < 8; i++) { await pub.mouse.wheel(0, 100); await pub.waitForTimeout(60) } await pub.waitForTimeout(900); { const [x, y] = await donde(); assert.ok(x < -.2 && x > -.98 && Math.abs(y) < .01, `a la derecha: ${x}, ${y}`) }
    await ir('En todas partes', 'dispositivos'); await ir('Tu meta diaria', 'meta'); assert.deepEqual((await donde()).map(Math.round), [-1, -1]); assert.ok(await pub.evaluate(() => Math.max(...PASOS)) < 260, 'ningún fotograma da un salto')
    // La cuenta de libros al año sigue a los minutos elegidos, y el libro del celular llega a los otros dos.
    await pub.getByRole('button', { name: '30 min', exact: true }).click(); await pub.getByRole('heading', { name: '30 minutos al día son unos 24 libros al año' }).waitFor(); assert.equal(await pub.locator('.ano .spine').count(), 24)
    await ir('En todas partes', 'dispositivos'); await pub.getByRole('button', { name: 'Añadir un libro desde el celular' }).click(); await until(async () => await pub.locator('.dev .cover').count() === 6, 'el libro en los tres dispositivos'); await pub.waitForTimeout(500); await shot(pub, 'landing-1')
    // La escalera lleva a la repisa que se elige.
    await ir('Tus amigos', 'amigos'); await ir('Diccionario', 'palabras')
    const palabra = pub.getByRole('button', { name: 'astillero' }); const b = await still(palabra); await press(pub, { x: b.x + b.width / 2, y: b.y + b.height / 2 }); await pub.getByText('Percha donde').waitFor(); await pub.waitForTimeout(600); await shot(pub, 'landing-2'); await pub.getByLabel('Cerrar').click()
    for (const [i, s] of [['Tu año', 'actividad'], ['Tus amigos', 'amigos'], ['La última repisa', 'abajo']].entries()) { await ir(...s); await pub.waitForTimeout(200); await shot(pub, 'landing-' + (i + 3)) }
    // Quien pide menos movimiento ve las repisas una debajo de otra.
    await pub.emulateMedia({ reducedMotion: 'reduce' }); await pub.reload(); await pub.getByRole('heading', { name: 'Aquí abajo hay sitio para tus libros' }).waitFor(); assert.equal(await pub.locator('[data-cam]').count(), 0); assert.ok(await pub.evaluate(() => document.getElementById('meta').getBoundingClientRect().top > document.getElementById('dispositivos').getBoundingClientRect().bottom - 2))
    // …salvo que en nnnbook elija verlas: manda la persona, y se recuerda.
    await pub.evaluate(() => scrollTo(0, 0)); await pub.getByRole('button', { name: 'Activar animaciones' }).click(); await pub.locator('[data-cam]').waitFor(); await pub.reload(); await pub.locator('[data-cam]').waitFor(); await ir('En todas partes', 'dispositivos'); assert.deepEqual((await donde()).map(Math.round), [-1, 0])
    await pubm.evaluate(() => scrollTo(0, innerHeight * .6)); await pubm.waitForTimeout(1300); await shot(pubm, 'm-landing')
    assert.equal(await pubm.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'desborda a lo ancho')
})
/** Espera a que el elemento deje de moverse (desplazamiento y perspectiva) y devuelve dónde quedó. */
const still = async l => { let a = await l.boundingBox(); for (let same = 0, i = 0; same < 3; i++) { if (i > 60) throw new Error('No deja de moverse'); await l.page().waitForTimeout(60); const b = await l.boundingBox(); same = Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < .5 ? same + 1 : 0; a = b } return a }
await step('crear cuentas', () => Promise.all([signup(pc, 'ana'), signup(ben, 'ben')]))
await signin(cel, 'ana')
let bid
await step('subir EPUB y leer en el PC', async () => {
  await upload(pc, quijote); await pc.getByRole('button', { name: 'Leer', exact: true }).click(); await text(pc); await pc.waitForTimeout(500)
  bid = (await api(pc, '/books'))[0].id
  for (let i = 0; i < 14; i++) { await pc.keyboard.press('ArrowRight'); await pc.waitForTimeout(330) }
  await pc.waitForTimeout(1600)
  await until(async () => (await api(pc, '/books'))[0].progress > 0, 'progreso guardado'); await shot(pc, 'reader-pc')
})
await step('el celular lo ve al momento y abre en el mismo punto', async () => {
  const b = (await api(pc, '/books'))[0]
  await cel.getByRole('button', { name: 'Seguir leyendo' }).waitFor({ timeout: 6000 }); await cel.waitForTimeout(900); await shot(cel, 'm-hoy')
  await cel.getByRole('button', { name: 'Seguir leyendo' }).click(); await text(cel); await cel.waitForTimeout(800)
  assert.ok(Math.abs(await percent(cel) - Math.min(99, Math.round(b.progress * 100))) <= 1)
  assert.ok(await findWord(cel))
})
await step('mantener pulsada una palabra muestra su definición', async () => {
  const h = await findWord(cel); console.log('  palabra:', h.w); await press(cel, h); await cel.locator('.card').waitFor(); await cel.locator('.card ol li, .card .body p:has-text("No encontramos")').first().waitFor(); await cel.waitForTimeout(600); await shot(cel, 'm-palabra')
  await cel.locator('.card').getByLabel('Cerrar').click()
})
await step('avanzar en el celular avisa en el PC', async () => {
  for (let i = 0; i < 12; i++) { await cel.touchscreen.tap(365, 400); await cel.waitForTimeout(330) }
  await pc.getByText(/En otro dispositivo vas por/).waitFor({ timeout: 8000 }); await pc.getByRole('button', { name: 'Ir ahí' }).click(); await pc.waitForTimeout(900)
  assert.ok(Math.abs(await percent(pc) - await percent(cel)) <= 1)
})
await step('sin conexión se sigue leyendo y al volver se sincroniza', async () => {
  const before = (await api(pc, '/books'))[0].progress
  await cel.context().setOffline(true); for (let i = 0; i < 8; i++) { await cel.touchscreen.tap(365, 400); await cel.waitForTimeout(330) }
  await cel.waitForTimeout(1500); assert.equal((await api(pc, '/books'))[0].progress, before)
  await cel.context().setOffline(false); await until(async () => (await api(pc, '/books'))[0].progress > before, 'cambio enviado al reconectar', 14000)
})
await step('aspecto del lector, subrayado y búsqueda', async () => {
  await pc.mouse.click(680, 420); await pc.getByLabel('Aspecto').click(); await pc.getByRole('button', { name: 'Azul noche' }).click(); await pc.getByRole('button', { name: 'Bitter' }).click(); await pc.waitForTimeout(700); await shot(pc, 'reader-aspecto')
  await until(async () => (await api(cel, '/me')).settings.reader?.page === 'azul', 'ajustes sincronizados')
  await pc.getByLabel('Buscar en el libro').first().click(); await pc.getByPlaceholder('Palabra o frase').fill('Dulcinea'); await pc.keyboard.press('Enter'); await pc.locator('.toc mark').first().waitFor(); await pc.keyboard.press('Escape'); await pc.locator('.panel').getByLabel('Cerrar').click()
  const h = await findWord(pc); await pc.mouse.move(h.x - 20, h.y); await pc.mouse.down(); await pc.mouse.move(h.x + 130, h.y + 34, { steps: 6 }); await pc.mouse.up(); await pc.getByRole('button', { name: 'Subrayar' }).click(); await until(async () => (await api(pc, `/books/${bid}/notes`)).length === 1, 'subrayado'); await pc.waitForTimeout(400); await shot(pc, 'reader-subrayado')
})
await step('amigos: solicitud, muro, porcentaje y respuesta', async () => {
  await ben.goto(S.base + '/#/amigos'); await ben.getByLabel('Buscar personas').fill('ana'); await ben.getByRole('button', { name: 'Agregar' }).click()
  await pc.goto(S.base + '/#/amigos'); await pc.getByRole('button', { name: 'Aceptar' }).click()
  await ben.getByText('%').first().waitFor()
  await pc.goto(`${S.base}/#/libro/${bid}`); await pc.getByRole('button', { name: 'Comentar', exact: true }).click(); await pc.getByLabel(/Tu comentario/).fill('Los molinos llegan antes de lo que recordaba.'); await pc.getByRole('button', { name: 'Guardar comentario' }).click()
  await ben.getByText('Los molinos llegan').waitFor(); await ben.getByLabel('Buscar personas').fill(''); await ben.getByLabel('Me gusta').first().click(); await ben.getByRole('button', { name: 'Responder' }).first().click(); await ben.getByLabel('Respuesta').fill('Capítulo ocho, creo.'); await ben.locator('form .btn').click()
  await until(async () => (await api(pc, '/notifications')).length >= 2, 'avisos'); await ben.waitForTimeout(600); await shot(ben, 'm-amigos')
  assert.equal(await ben.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'desborda a lo ancho')
})
const formats = step('todos los formatos abren y ningún libro ejecuta código', async () => {
  const gen = await br.newContext(), g = await gen.newPage(); await g.setContent('<title>PDF</title><h1>Hola murciélago</h1><p style="page-break-before:always">Segunda página con cigüeña</p><p style="page-break-before:always">Tercera</p>'); const pdf = await g.pdf(); await gen.close()
  const all = Object.entries(files).map(([name, b]) => ({ name, mimeType: '', buffer: Buffer.from(b) })); all.push({ name: 'pdf.pdf', mimeType: 'application/pdf', buffer: pdf })
  const real = k => process.env[k] && existsSync(process.env[k]) ? [{ name: `gutenberg.${k.toLowerCase()}`, mimeType: '', buffer: readFileSync(process.env[k]) }] : []
  all.push(...real('AZW3'))
  await upload(ben, all); await until(async () => (await api(ben, '/books')).filter(b => b.file_name).length === all.length, 'subida de ' + all.length, 25000).catch(async e => { throw new Error(e.message + '. Llegaron: ' + (await api(ben, '/books')).map(b => b.file_name) + ' / ' + await ben.locator('.toasts').innerText()) })
  // Mismo título que el AZW3: en otra cuenta, porque la app no duplica libros.
  if (real('MOBI').length) { await signup(eva, 'eva'); await upload(eva, real('MOBI')); await until(async () => (await api(eva, '/books'))[0]?.file_size, 'subida MOBI', 20000) }
  const books = [...await api(ben, '/books'), ...(real('MOBI').length ? await api(eva, '/books') : [])]
  const check = async b => {
    const p = watch(await (b.file_name.endsWith('mobi') ? eva : ben).context().newPage(), b.file_name); await p.goto(`${S.base}/#/leer/${b.id}`)
    try {
      let t = b.file_name.endsWith('pdf') ? await until(() => p.locator('.textLayer').first().innerText({ timeout: 2000 }), 'texto del PDF', 15000) : await text(p)
      if (t === 'IMG' && !b.file_name.endsWith('cbz')) for (let i = 0; i < 4 && t === 'IMG'; i++) { await p.locator('.load').waitFor({ state: 'detached' }); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500); t = await text(p) }
      if (b.file_name.endsWith('cbz')) assert.equal(t, 'IMG'); else assert.match(t, /murciélago|Quijote|Uno/i)
      if (b.file_name.startsWith('gutenberg')) assert.match(b.title, /Quijote/i)
      await p.waitForTimeout(1200); assert.equal(await p.evaluate(() => globalThis.HACKED), undefined, 'ejecutó código')
      if (/pdf|txt/.test(b.file_name)) await shot(p, 'm-' + b.file_name.split('.')[0])
      console.log(`  ${b.file_name}: ${b.title} / ${b.author}`)
    } catch (e) { throw new Error(`${b.file_name}: ${e.message}`) } finally { await p.close() }
  }
  for (let i = 0; i < books.length; i += 4) await Promise.all(books.slice(i, i + 4).map(check))
})
// Los pasos de Eva no dependen de los demás y corren a la vez.
const solo = formats.then(async () => {
  await step('dos pestañas sin conexión no se pisan los cambios', async () => {
    const c = eva.context(), a = eva; if (a.url() === 'about:blank') await a.goto(S.base); if (!await a.evaluate(() => localStorage.token)) await signup(a, 'eva')
    await a.evaluate(() => navigator.serviceWorker.ready); const mk = t => api(a, '/books', 'POST', { title: t }); const [x, y] = [await mk('Uno'), await mk('Dos')]
    const b = watch(await c.newPage(), 'eva2'); await Promise.all([[a, x], [b, y]].map(async ([p, k]) => { await p.goto(`${S.base}/#/libro/${k.id}`); await p.getByLabel('Favorito').waitFor() })); await a.waitForTimeout(400)
    await c.setOffline(true); await a.getByLabel('Favorito').click(); await b.getByLabel('Favorito').click(); await a.waitForTimeout(400)
    // Una se cierra sin haber enviado nada; al volver la red, la otra y la próxima que abra lo recuperan todo.
    await b.close(); await c.setOffline(false); await a.reload(); await until(async () => (await api(a, '/books')).filter(k => k.fav).length === 2, 'los dos favoritos')
  })
  await step('abre un libro que la copia guardada aún no conoce', async () => {
    await eva.context().newPage().then(async p => { watch(p, 'eva3'); await p.goto(S.base + '/#/'); await p.getByRole('navigation', { name: 'Principal' }).waitFor()
      const k = await api(eva, '/books', 'POST', { title: 'Reciente' }); await p.close(); await eva.evaluate(async id => { await fetch(`/api/books/${id}/file?name=r.txt`, { method: 'PUT', headers: { authorization: 'Bearer ' + localStorage.token }, body: 'El murciélago veloz' }); await new Promise(r => { const o = indexedDB.open('nnnbook'); o.onsuccess = () => { const t = o.result.transaction('kv', 'readwrite'); t.objectStore('kv').put([], 'books'); t.oncomplete = r } }) }, k.id)
      const q = watch(await eva.context().newPage(), 'eva4'); await q.goto(`${S.base}/#/leer/${k.id}`); assert.match(await text(q), /murciélago/); await q.close() })
  })
})
await step('meta, temas y todas las pantallas', async () => {
  const seed = [['La casa de los espíritus', 'Isabel Allende', 'read', 9, 433], ['Rayuela', 'Julio Cortázar', 'reading', null, 600], ['Pedro Páramo', 'Juan Rulfo', 'read', 10, 124], ['Ficciones', 'Jorge Luis Borges', 'read', 8, 218], ['Distancia de rescate', 'Samanta Schweblin', 'want', null, 124], ['2666', 'Roberto Bolaño', 'reading', null, 1125], ['El túnel', 'Ernesto Sabato', 'read', 7, 158], ['Los detectives salvajes', 'Roberto Bolaño', 'dropped', null, 609]]
  for (const [title, author, status, rating, pages] of seed) await api(pc, '/books', 'POST', { title, author, status, rating, pages, ...(status === 'reading' ? { progress: .3 + pages / 3000 } : {}), day: new Date().toLocaleDateString('sv') })
  for (let i = 0; i < 40; i++) if (i % 6 !== 5) await api(pc, `/reading/${'seed0000000000000' + i}`, 'PUT', { day: new Date(Date.now() - i * 864e5).toLocaleDateString('sv'), seconds: i ? 500 + (i * 397) % 1300 : 700 })
  await pc.goto(S.base + '/#/'); await pc.reload(); await pc.getByRole('button', { name: 'Cambiar meta' }).click(); await pc.getByLabel('Otra').fill('25'); await pc.waitForTimeout(500); await shot(pc, 'meta'); await pc.getByRole('button', { name: 'Guardar meta' }).click(); await until(async () => (await api(cel, '/me')).goal_minutes === 25, 'meta')
  await pc.waitForTimeout(1500); await shot(pc, 'hoy')
  for (const [r, n] of [['biblioteca', 'estante'], [`libro/${bid}`, 'libro'], ['u/ana', 'perfil'], ['ajustes', 'ajustes'], ['amigos', 'amigos'], ['palabras', 'palabras'], ['avisos', 'avisos'], ['diario', 'diario'], ['citas', 'citas'], ['anio', 'anio'], ['biblioteca', 'estante2']]) for (const [p, m] of [[pc, ''], [cel, 'm-']]) { await p.goto(`${S.base}/#/${r}`); await p.waitForTimeout(m ? 900 : 1100); await shot(p, m + n); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${m}${n} desborda a lo ancho`) }
  await cel.goto(S.base + '/#/ajustes'); await cel.getByRole('button', { name: 'Noche', exact: true }).click(); await pc.goto(S.base + '/#/biblioteca'); await pc.getByLabel('Portadas', { exact: true }).click(); await until(() => pc.evaluate(() => document.documentElement.style.getPropertyValue('--bg') === '#1e2b27'), 'tema sincronizado'); await pc.waitForTimeout(700); await shot(pc, 'portadas-noche')
  await cel.goto(S.base + '/#/'); await cel.waitForTimeout(1500); await shot(cel, 'm-hoy-noche')
})
await step('lo añadido en un dispositivo aparece en el otro, en los dos sentidos', async () => {
  // Un libro en papel desde la web del PC llega al celular sin recargar.
  await cel.goto(S.base + '/#/biblioteca'); await pc.goto(S.base + '/#/biblioteca'); await pc.getByRole('button', { name: /^Añadir/ }).first().click(); await pc.getByRole('button', { name: 'Añadir a mano' }).click(); await pc.getByLabel('Título').fill('Aura'); await pc.getByLabel('Autor').fill('Carlos Fuentes'); await pc.getByRole('button', { name: 'Añadir a mi biblioteca' }).click()
  await cel.getByRole('button', { name: /Aura/ }).waitFor({ timeout: 6000 })
  // Un archivo subido desde el celular llega al PC y se descarga solo para leerlo sin conexión.
  await upload(cel, { name: 'desde-el-celular.txt', mimeType: '', buffer: Buffer.from('El murciélago veloz. '.repeat(400)) })
  const b = await until(async () => (await api(pc, '/books')).find(b => b.file_name === 'desde-el-celular.txt'), 'subida desde el celular')
  await until(() => pc.evaluate(k => new Promise(r => { const o = indexedDB.open('nnnbook'); o.onsuccess = () => { const q = o.result.transaction('files').objectStore('files').count(k); q.onsuccess = () => r(q.result > 0) } }), `${b.id}:${b.file_size}`), 'descarga automática en el PC')
  await pc.goto(`${S.base}/#/leer/${b.id}`); assert.match(await text(pc), /murciélago/)
})
await step('estantes propios, importar de Goodreads, diario y año', async () => {
  const id = (await api(pc, '/books')).find(b => b.title === 'Aura').id
  await pc.goto(`${S.base}/#/libro/${id}`); await pc.getByLabel('Poner en un estante').fill('Para el verano'); await pc.getByRole('button', { name: 'Poner', exact: true }).click()
  await cel.goto(S.base + '/#/biblioteca'); await cel.getByRole('button', { name: /Para el verano/ }).click(); assert.equal(await cel.locator('.spine, .item').count(), 1)
  const csv = 'Title,Author,ISBN13,My Rating,Number of Pages,Date Read,Bookshelves,Exclusive Shelf,My Review\n"La tregua, edición ""breve""",Mario Benedetti,"=""""",4,180,2024/03/09,"favoritos, uruguay",read,"Bueno<br/>de verdad"\nAura,Carlos Fuentes,,0,,,,to-read,\n'
  await pc.goto(S.base + '/#/biblioteca'); await pc.getByRole('button', { name: /^Añadir/ }).first().click(); await pc.locator('.more input').setInputFiles({ name: 'goodreads.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) }); await pc.getByText('1 libro importado. 1 ya estaban').waitFor()
  const t = await until(async () => (await api(cel, '/books')).find(b => b.title.startsWith('La tregua')), 'importación'); assert.deepEqual([t.rating, t.finished_on, t.shelves, t.status], [8, '2024-03-09', ['favoritos', 'uruguay'], 'read'])
  assert.ok(!(await api(ben, '/feed?')).some(e => e.book?.title.startsWith('La tregua')), 'lo importado no debe llenar el muro')
  await pc.goto(S.base + '/#/diario'); await pc.getByRole('button', { name: 'Anotar lectura' }).waitFor(); await until(async () => await pc.locator('.days .has').count() > 5, 'días con lectura')
  await pc.goto(S.base + '/#/anio'); const [d] = await Promise.all([pc.waitForEvent('download'), pc.getByRole('button', { name: 'Compartir como imagen' }).click()]); await d.saveAs(join(OUT, 'img-anio.png'))
  await pc.goto(S.base + '/#/citas'); const [c] = await Promise.all([pc.waitForEvent('download'), pc.getByRole('button', { name: 'Compartir como imagen' }).first().click()]); await c.saveAs(join(OUT, 'img-cita.png'))
})
await step('actividad: el año por días, como en GitHub', async () => {
  await pc.goto(S.base + '/#/'); const now = pc.locator('.act .now'); await until(async () => await pc.locator('.act .grid .l1, .act .grid .l2, .act .grid .l3').count() > 20, 'actividad cargada'); await until(() => now.scrollIntoViewIfNeeded({ timeout: 2000 }).then(() => true), 'ver el día de hoy'); await pc.waitForTimeout(1400)
  assert.ok(await pc.locator('.act .grid button:not(:disabled)').count() >= 365); assert.ok(await pc.locator('.act .grid button.l1, .act .grid button.l2, .act .grid button.l3').count() > 20)
  await now.hover(); await pc.locator('.tip').waitFor(); await now.click(); await pc.locator('.act .day li').first().waitFor(); await pc.waitForTimeout(500); await shot(pc, 'actividad')
  await pc.keyboard.press('ArrowLeft'); await pc.keyboard.press('Enter'); assert.equal(await pc.locator('.act .grid [aria-pressed=true]').count(), 1)
  // Ben es amigo de Ana: ve su actividad, pero no puede abrir qué leyó cada día.
  await ben.goto(S.base + '/#/u/ana'); await ben.locator('.act .grid .l2, .act .grid .l3').first().waitFor(); await ben.waitForTimeout(1200); await shot(ben, 'm-actividad')
})
await step('el mueble: cada libro en su repisa y los leídos en el perfil', async () => {
  await pc.goto(S.base + '/#/biblioteca'); await pc.getByLabel('Estante', { exact: true }).click(); const books = await api(pc, '/books'), n = s => books.filter(b => b.status === s).length
  await until(async () => await pc.locator('.mueble button.spine').count() === books.length - n('reading'), 'un lomo por libro').catch(async e => { throw new Error(`${e.message}: ${await pc.locator('.mueble button.spine').count()} de ${books.length}, leyendo ${n('reading')}`) }); assert.equal(await pc.locator('.mueble .cara').count(), n('reading'))
  const s = pc.locator('button.spine').first(); await s.scrollIntoViewIfNeeded(); await still(s); await s.hover(); await pc.locator('.tip .cover').waitFor(); await shot(pc, 'estante')
  await pc.goto(S.base + '/#/u/ana'); await pc.getByRole('heading', { name: 'Leyendo ahora' }).waitFor(); assert.equal(await pc.locator('.cara').count(), n('reading')); await pc.getByRole('heading', { name: `Leídos, ${n('read')}` }).waitFor()
  // Terminar un libro en el celular lo pasa al estante de leídos del PC, sin recargar.
  const b = books.find(b => b.title === 'Rayuela'); await cel.goto(`${S.base}/#/libro/${b.id}`); await cel.getByRole('button', { name: 'Leído', exact: true }).click(); await pc.getByRole('heading', { name: `Leídos, ${n('read') + 1}` }).waitFor({ timeout: 6000 }); await pc.getByRole('button', { name: /^Rayuela.*Leído/ }).first().waitFor(); await shot(pc, 'perfil-leidos')
  // Al bajar, la perspectiva acompaña a la vista.
  const eye = () => pc.evaluate(() => document.querySelector('.caja').style.perspectiveOrigin); await pc.evaluate(() => scrollTo(0, 0)); await pc.waitForTimeout(500); const a = await eye(); await pc.mouse.move(700, 400); await pc.mouse.wheel(0, 160); await pc.waitForTimeout(700); assert.notEqual(await eye(), a)
})
await step('un celular dormido con la conexión muerta se pone al día al despertar', async () => {
  // Los avisos dejan de llegar sin que la conexión se cierre, como cuando el sistema congela la app.
  const c = await cel.context().newPage(); watch(c, 'dormido'); await c.addInitScript(() => { const W = WebSocket; globalThis.WebSocket = class extends W { set onmessage(f) { super.onmessage = e => globalThis.DEAF || f(e) } } })
  await c.goto(S.base + '/#/biblioteca'); await c.getByRole('navigation', { name: 'Principal' }).waitFor(); await c.waitForTimeout(500)
  const vis = v => c.evaluate(v => { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })) }, v)
  await c.evaluate(() => { globalThis.DEAF = true; const t = Date.now; Date.now = () => t() + (globalThis.SKIP ?? 0) }); await vis('hidden'); await api(pc, '/books', 'POST', { title: 'Mientras dormías', status: 'want' }); await c.waitForTimeout(700); assert.equal(await c.getByRole('button', { name: /Mientras dormías/ }).count(), 0)
  await c.evaluate(() => { globalThis.SKIP = 60000; globalThis.DEAF = false }); await vis('visible'); await c.getByRole('button', { name: /Mientras dormías/ }).first().waitFor({ timeout: 5000 }); await c.close()
})
await step('lectura en voz alta', async () => {
  // El navegador de pruebas no tiene voces: se sustituye el motor y se comprueba qué texto recibe.
  await pc.goto(`${S.base}/#/leer/${bid}`); await text(pc); await pc.waitForTimeout(600)
  await pc.evaluate(() => { globalThis.SAID = []; speechSynthesis.speak = u => { SAID.push(u.text); if (SAID.length < 6) setTimeout(() => u.onend?.(), 60) }; speechSynthesis.cancel = () => {} })
  await pc.getByRole('button', { name: 'Escuchar' }).click(); const said = await until(async () => { const s = await pc.evaluate(() => SAID); return s.length >= 6 && s }, 'seis fragmentos'); assert.ok(new Set(said).size > 3 && said.every(t => !/[<>]/.test(t)), JSON.stringify(said).slice(0, 700)); await pc.getByRole('button', { name: 'Terminar' }).click()
})
await step('abre sin conexión desde cero', async () => { await cel.evaluate(() => navigator.serviceWorker.ready); await cel.waitForTimeout(500); await cel.context().setOffline(true); await cel.reload(); await cel.getByRole('navigation', { name: 'Principal' }).waitFor(); await cel.getByRole('heading', { level: 1 }).waitFor() })
await Promise.all([front, solo])
await step('sin errores en consola', async () => assert.deepEqual([...new Set(errors)], []))
await br.close(); await S.stop()
