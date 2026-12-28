import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { day, serve } from './server.js'
import { client, mudar } from '../src/lib/mudar.js'

let S, ana, ben, eva
const id = () => randomBytes(12).toString('hex')
const as = token => async (m, p, b, raw) => {
  const r = await fetch(`${S.base}/api${p}`, { method: m, headers: { ...(token && { authorization: `Bearer ${token}` }), ...(b !== undefined && !raw && { 'content-type': 'application/json' }) }, body: raw ? b : b === undefined ? undefined : JSON.stringify(b) })
  const t = await r.text()
  let v; try { v = JSON.parse(t) } catch { v = t }
  return { s: r.status, v }
}
const join = async u => { const { v } = await as()('POST', '/register', { username: u, name: u, password: 'clave-larga' }); return Object.assign(as(v.token), { token: v.token, me: v.me }) }
const book = async (u, o = {}) => (await u('POST', '/books', { title: 'Niebla', author: 'Miguel de Unamuno', day: day(), ...o })).v

before(async () => { S = await serve(4391); [ana, ben, eva] = [await join('ana'), await join('ben'), await join('eva')]; await ana('POST', '/friends', { username: 'ben' }); await ben('POST', `/friends/${ana.me.id}/accept`) })
after(() => S.stop())

test('cuentas: valida, no duplica y limita intentos', async () => {
  const anon = as()
  assert.equal((await anon('POST', '/register', { username: 'ANA', password: 'clave-larga' })).s, 409)
  assert.equal((await anon('POST', '/register', { username: 'x', password: 'clave-larga' })).s, 400)
  assert.equal((await anon('POST', '/register', { username: 'corta', password: '123' })).s, 400)
  assert.equal((await anon('GET', '/books')).s, 401)
  assert.equal((await as('falso')('GET', '/me')).s, 401)
  assert.equal((await anon('POST', '/login', { username: 'ana', password: 'clave-larga' })).s, 200)
  const codes = []
  for (let i = 0; i < 11; i++) codes.push((await anon('POST', '/login', { username: 'nadie', password: 'mala' })).s)
  assert.deepEqual([...new Set(codes)], [401, 429])
})
test('progreso: gana la lectura más reciente', async () => {
  const b = await book(ana), t = Date.now()
  await ana('PATCH', `/books/${b.id}`, { progress: .5, progress_at: t, location: 'pc', day: day() })
  const { v } = await ana('PATCH', `/books/${b.id}`, { progress: .2, progress_at: t - 60000, location: 'movil-viejo', day: day() })
  assert.equal(v.progress, .5); assert.equal(v.location, 'pc'); assert.equal(v.status, 'reading'); assert.equal(v.started_on, day())
  assert.equal((await ana('PATCH', `/books/${b.id}`, { progress: 1.5 })).s, 400)
  const done = (await ana('PATCH', `/books/${b.id}`, { status: 'read', day: day() })).v
  assert.equal(done.progress, 1); assert.equal(done.finished_on, day())
  const again = (await ana('PATCH', `/books/${b.id}`, { status: 'reading', day: day() })).v
  assert.equal(again.progress, 0); assert.equal(again.finished_on, null)
})
test('crear dos veces con el mismo id no duplica', async () => {
  const x = id()
  await book(ana, { id: x }); assert.equal((await book(ana, { id: x })).id, x)
  assert.equal((await ana('GET', '/books')).v.filter(b => b.id === x).length, 1)
  assert.equal((await ben('POST', '/books', { id: x, title: 'robo' })).s, 400)
})
test('lectura diaria: idempotente, con racha y meta propia de cada día', async () => {
  const u = await join('lector'), r = id()
  await u('PUT', `/reading/${r}`, { day: day(), seconds: 600 })
  assert.equal((await u('PUT', `/reading/${r}`, { day: day(), seconds: 900 })).v.seconds, 900)
  assert.equal((await u('PUT', `/reading/${r}`, { day: day(), seconds: 700 })).v.seconds, 900)
  assert.equal((await u('GET', `/stats?day=${day()}`)).v.streak, 0)
  await u('PUT', `/reading/${id()}`, { day: day(-1), seconds: 1200 })
  await u('PATCH', '/me', { goal_minutes: 15, day: day() })
  const st = (await u('GET', `/stats?day=${day()}`)).v
  assert.equal(st.streak, 2); assert.equal(st.days.find(d => d[0] === day(-1))[2], 20)
  assert.equal((await u('PUT', `/reading/${id()}`, { day: day(5), seconds: 60 })).s, 400)
  assert.equal((await u('PUT', `/reading/${id()}`, { day: day(), seconds: 86400 })).s, 400)
  assert.equal((await ana('DELETE', `/reading/${r}`)).s, 404)
  assert.equal((await u('PATCH', '/me', { goal_minutes: 0 })).s, 400)
})
test('amistad: solo las amistades ven libros, y nunca el archivo', async () => {
  const b = await book(ana, { title: 'Emma', author: 'Jane Austen', status: 'reading' })
  await ana('PUT', `/books/${b.id}/file?name=emma.txt`, 'texto', true)
  assert.equal((await ana('GET', `/books/${b.id}/file`)).v, 'texto')
  const seen = await ben('GET', `/books/${b.id}`)
  assert.equal(seen.s, 200); assert.equal(seen.v.file_name, undefined); assert.equal(seen.v.location, undefined)
  for (const [u, m, p, body] of [[ben, 'GET', `/books/${b.id}/file`], [ben, 'PATCH', `/books/${b.id}`, { title: 'x' }], [ben, 'DELETE', `/books/${b.id}`], [ben, 'POST', `/books/${b.id}/notes`, { body: 'x' }], [eva, 'GET', `/books/${b.id}`], [eva, 'GET', `/books/${b.id}/notes`], [eva, 'GET', `/feed?user=${ana.me.id}`], [eva, 'POST', `/events/start:${b.id}/like`]]) assert.equal((await u(m, p, body)).s, 404, `${m} ${p}`)
  assert.equal((await eva('GET', `/users/ana?day=${day()}`)).v.books, undefined)
  assert.ok((await ben('GET', `/users/ana?day=${day()}`)).v.books.length)
  await book(ben, { title: 'Emma', author: 'Austen, Jane' })
  assert.equal((await ben('GET', `/books/${b.id}/readers`)).v.length, 0)
  assert.equal((await ana('GET', `/books/${b.id}/readers`)).v[0].owner.username, 'ben')
  await ana('PATCH', '/me', { visibility: 'private' })
  assert.equal((await ben('GET', `/books/${b.id}`)).s, 404)
  assert.ok(!(await ben('GET', '/feed')).v.some(e => e.user.username === 'ana'))
  await ana('PATCH', '/me', { visibility: 'friends' })
})
test('una solicitud no se puede aceptar por quien la envió', async () => {
  await eva('POST', '/friends', { username: 'ana' })
  assert.equal((await eva('POST', `/friends/${ana.me.id}/accept`)).s, 404)
  assert.equal((await ana('GET', '/friends')).v.incoming[0].username, 'eva')
  assert.equal((await eva('GET', `/users/ana?day=${day()}`)).v.relation, 'sent')
  await ana('DELETE', `/friends/${eva.me.id}`)
})
test('comentarios: privados ocultos, respuestas, me gusta y avisos', async () => {
  const b = await book(ana, { title: 'Drácula' })
  await ana('POST', `/books/${b.id}/notes`, { body: 'público', quote: 'cita', cfi: 'epubcfi(/6/2)', progress: .4 })
  await ana('POST', `/books/${b.id}/notes`, { body: 'secreto', private: true })
  const ns = (await ben('GET', `/books/${b.id}/notes`)).v
  assert.deepEqual(ns.map(n => n.body), ['público']); assert.equal(ns[0].cfi, '')
  const e = (await ben('GET', '/feed')).v.find(e => e.kind === 'note'); assert.equal(e.body, 'público')
  await ben('POST', `/events/${e.id}/like`); await ben('POST', `/events/${e.id}/like`); await ben('POST', `/events/${e.id}/replies`, { body: 'hola' })
  const after = (await ana('GET', '/feed')).v.find(x => x.id === e.id)
  assert.equal(after.likes, 1); assert.equal(after.replies, 1)
  assert.deepEqual((await ana('GET', '/notifications')).v.filter(n => !n.seen && n.event_kind === 'note').map(n => n.kind).sort(), ['like', 'reply'])
  const mine = (await ana('GET', `/books/${b.id}/notes`)).v.find(n => n.body === 'público')
  await ana('PATCH', `/notes/${mine.id}`, { private: true })
  assert.ok(!(await ben('GET', '/feed')).v.some(x => x.id === e.id))
  assert.equal((await ben('DELETE', `/notes/${mine.id}`)).s, 404)
})
test('avisos en vivo: a los propios dispositivos y amistades, a nadie más', async () => {
  const listen = async t => { const w = new WebSocket(S.base.replace('http', 'ws') + '/api/ws'), got = []; w.onmessage = e => got.push(JSON.parse(e.data).t); await new Promise(r => w.onopen = r); w.send(t); while (!got.length) await new Promise(r => setTimeout(r, 10)); return { got, w } }
  const [a, b, c, bad] = await Promise.all([ana.token, ben.token, eva.token, 'falso'].map(listen))
  await book(ana)
  await new Promise(r => setTimeout(r, 200))
  assert.deepEqual([a.got, b.got, c.got, bad.got], [['hi', 'books'], ['hi', 'books'], ['hi'], ['bye']])
  for (const x of [a, b, c, bad]) x.w.close()
})
test('archivos: rechaza vacíos, portadas falsas y rutas raras', async () => {
  const b = await book(ana)
  assert.equal((await ana('PUT', `/books/${b.id}/file?name=x.txt`, '', true)).s, 400)
  assert.equal((await ana('PUT', `/books/${b.id}/cover`, '<svg onload=alert(1)>', true)).s, 400)
  assert.equal((await ana('PUT', `/books/${b.id}/cover`, Buffer.from([0xff, 0xd8, 0xff, 0]), true)).s, 200)
  assert.equal((await as()('GET', `/covers/${b.id}`)).s, 200)
  assert.equal((await as()('GET', '/covers/..%2F..%2Fnnnbook.db')).s, 400)
  assert.equal((await ana('PATCH', `/books/${b.id}`, { cover: 'javascript:alert(1)' })).s, 400)
  const page = await fetch(S.base + '/'); assert.match(page.headers.get('content-security-policy') ?? '', /script-src 'self'/)
})
test('eliminar la cuenta borra también los archivos', async () => {
  const u = await join('adios'), b = await book(u)
  await u('PUT', `/books/${b.id}/file?name=x.txt`, 'hola', true)
  assert.ok(existsSync(`${S.data}/files/${b.id}`))
  assert.equal((await u('POST', '/me/delete', { password: 'otra-clave' })).s, 403)
  assert.equal((await u('POST', '/me/delete', { password: 'clave-larga' })).s, 200)
  assert.ok(!existsSync(`${S.data}/files/${b.id}`)); assert.ok(!readdirSync(`${S.data}/files`).some(f => f.endsWith('.part')))
  assert.equal((await u('GET', '/me')).s, 401)
})
test('diccionario y buscador reales', { skip: !!process.env.OFFLINE }, async () => {
  const [a, b, c, d, e, f] = await Promise.all([['efímero', 'es'], ['corriendo', 'es'], ['Casas', 'es'], ['running', 'en'], ['zzxqwy', 'es']].map(([w, l]) => ana('GET', `/define?word=${encodeURIComponent(w)}&lang=${l}`)).concat(ana('GET', '/search?q=cien%20a%C3%B1os%20de%20soledad')))
  assert.equal(a.v.senses[0].text, 'Que dura un solo día.'); assert.equal(a.v.senses[1].synonyms, 'breve, fugaz, pasajero, transitorio')
  assert.equal(b.v.lemma, 'correr'); assert.ok(b.v.senses.length > 2); assert.match(b.v.form, /Gerundio/)
  assert.ok(c.v.senses.length); assert.ok(d.v.senses.length); assert.equal(e.s, 404)
  assert.ok(f.v.length > 3 && f.v[0].cover.startsWith('https://'), JSON.stringify(f).slice(0, 300))
  console.log(JSON.stringify([c.v, d.v]).slice(0, 700), f.v.slice(0, 3))
})
test('mudanza: la biblioteca de un PC pasa a otra cuenta sin perder ni duplicar nada', async () => {
  const T = await serve(4393)
  try {
    const eva2 = await (await fetch(T.base + '/api/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'eva', name: 'Eva', password: 'clave-larga' }) })).json()
    const gil = await join('gil'), src = client(S.base, gil.token), dst = client(T.base, eva2.token), png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), c => c.charCodeAt(0))
    const a = await book(gil, { title: 'Rayuela', author: 'Cortázar', shelves: ['Verano'] }), b = await book(gil, { title: 'Aura', author: 'Fuentes', status: 'read', finished_on: '2023-05-02', rating: 9 }), c = await book(gil, { title: 'Emma', author: 'Austen' })
    await gil('PUT', `/books/${a.id}/file?name=r.txt`, new Blob(['El murciélago veloz']), true); await gil('PATCH', `/books/${a.id}`, { progress: .42, location: 'aqui', day: day() }); await gil('PUT', `/books/${a.id}/cover`, new Blob([png]), true)
    await gil('POST', `/books/${a.id}/notes`, { id: id(), body: 'Capítulo 7', quote: 'Toco tu boca', private: true, progress: .1 }); await gil('POST', '/words', { word: 'glíglico', definition: 'Idioma inventado' })
    for (const [d, s] of [[-500, 900], [-3, 600], [0, 300]]) await gil('PUT', `/reading/${id()}`, { book_id: a.id, day: day(d), seconds: s }); await gil('PUT', `/reading/${id()}`, { day: day(-3), seconds: 120 })
    // En el destino ya estaba uno de los libros, añadido por separado.
    const emma = await dst('POST', '/books', { title: 'Emma', author: 'Austen' })
    const check = async () => {
      const all = await dst('GET', '/books'), g = t => all.filter(x => x.title === t); assert.equal(all.length, 3); assert.equal(g('Emma')[0].id, emma.id); assert.notEqual(c.id, emma.id)
      const [r] = g('Rayuela'); assert.deepEqual([r.progress, r.location, r.status, r.shelves, r.file_name], [.42, 'aqui', 'reading', ['Verano'], 'r.txt']); assert.match(r.cover, /^\/api\/covers\//); assert.equal(await (await dst('GET', `/books/${r.id}/file`, undefined, { blob: true })).text(), 'El murciélago veloz')
      const [u] = g('Aura'); assert.deepEqual([u.status, u.finished_on, u.rating], ['read', '2023-05-02', 9])
      const notes = await dst('GET', `/books/${r.id}/notes`); assert.deepEqual(notes.map(n => [n.body, n.quote, n.private]), [['Capítulo 7', 'Toco tu boca', true]]); assert.equal((await dst('GET', '/words')).length, 1)
      const x = await dst('GET', '/me/export'); assert.equal(x.days.reduce((n, d) => n + d.seconds, 0), 1920)
    }
    assert.deepEqual(await mudar(src, dst), { books: 3, skipped: [] }); await check()
    await mudar(src, dst); await check()
    assert.equal((await gil('GET', '/books')).v.length, 3)
  } finally { await T.stop() }
})
