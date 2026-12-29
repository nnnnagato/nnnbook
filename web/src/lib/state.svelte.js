import { ApiError, clientId, get, isNative, newId, onSessionLost, request, session } from './api.js'
import { files, kv } from './idb.js'
import { addDays, parseDay, today } from './format.js'
import { DEFAULTS } from './themes.js'

const local = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k)) } } catch { return d } }

export const S = $state({
  me: null, books: [], stats: null, notifs: [], friends: null, ready: false, online: true, pending: 0, toasts: [],
  tick: { notes: 0, feed: 0, friends: 0, words: 0 },
  // Brillo y calidez son de cada pantalla, no de la cuenta: no se sincronizan.
  display: local('display', { brightness: 100, warmth: 0 }),
  timer: local('timer', { book: null, start: 0, acc: 0 }),
})
export const settings = () => ({ ...DEFAULTS, ...S.me?.settings, reader: { ...DEFAULTS.reader, ...S.me?.settings?.reader } })
export const bookById = id => S.books.find(b => b.id === id)

let toastId = 0
export function toast(text, { action, label, error, key, ms = 4500 } = {}) {
  const t = { id: ++toastId, text, action, label, error, key }
  S.toasts = [...S.toasts.filter(x => x.text !== text && !(key && x.key === key)).slice(-2), t]
  setTimeout(() => dismiss(t.id), action ? ms + 3500 : ms)
}
export const dismiss = id => { S.toasts = S.toasts.filter(t => t.id !== id) }
export const fail = e => { if (e?.name !== 'AbortError') toast(e?.message ?? 'Algo no funcionó', { error: true }) }

// ---------- cola de cambios: todo lo que se guarda sobrevive sin conexión ----------
let queue = []
let flushing = false
let retry
// Cada cambio se guarda por separado y con dueño: así dos pestañas abiertas no se pisan la cola.
const slot = q => `q:${String(q.at).padStart(15, '0')}:${q.n}`
const keep = q => { S.pending = queue.length; return kv.set(slot(q), { ...$state.snapshot(q), sending: false }).catch(() => {}) }
const drop = q => { queue = queue.filter(x => x !== q); S.pending = queue.length; return kv.del(slot(q)) }
// El candado vive lo que vive la pestaña; si ya no está, sus cambios quedaron huérfanos y se adoptan.
navigator.locks?.request('tab:' + clientId, () => new Promise(() => {})).catch(() => {})
async function adopt() {
  const alive = new Set((await navigator.locks?.query().catch(() => null))?.held.map(l => l.name) ?? [])
  const keys = (await kv.keys()).filter(k => String(k).startsWith('q:')).sort()
  const found = (await Promise.all(keys.map(kv.get))).filter(q => q && !alive.has('tab:' + q.owner)).map(q => ({ ...q, owner: clientId, sending: false }))
  queue = [...found, ...queue]
  await Promise.all(found.map(keep))
  S.pending = queue.length
}

export function enqueue(op) {
  // Los cambios seguidos sobre lo mismo se funden en uno, salvo el que ya va de camino.
  const last = op.key && queue.findLast(q => q.key === op.key && !q.sending)
  if (last) { last.body = { ...last.body, ...op.body }; keep(last) }
  else { const q = { n: newId(), at: Date.now(), owner: clientId, ...op }; queue.push(q); keep(q) }
  return flush()
}
async function send(q) {
  if (q.upload) {
    const blob = await files.get(q.upload)
    if (!blob) return
    const out = await request('PUT', q.path, blob)
    if (q.temp) files.del(q.upload)
    return out
  }
  return request(q.method, q.path, q.body)
}
export async function flush() {
  if (flushing || !session.token) return
  flushing = true
  clearTimeout(retry)
  try {
    while (queue.length) {
      const q = queue[0]
      q.sending = true
      try {
        const out = await send(q)
        await drop(q)
        S.online = true
        if (out?.user_id) mergeBook(out)
        if (q.path.startsWith('/reading/') && out?.day === today()) S.stats = out
      } catch (e) {
        q.sending = false
        if (!(e instanceof ApiError) || e.offline) { S.online = false; retry = setTimeout(flush, 8000); break }
        if (e.status === 401) break
        // El servidor lo rechazó: reintentar no lo arreglaría.
        await drop(q)
        fail(e)
        loadBooks()
      }
    }
  } finally { flushing = false }
}
/** Los datos del servidor con los cambios locales que aún no han llegado. */
const overlay = b => {
  let out = b
  for (const q of queue) if (q.path === `/books/${b.id}` && q.method === 'PATCH') out = { ...out, ...q.body }
  return out
}
// La copia local sigue a cada cambio: lo recién añadido también se ve al abrir sin conexión.
let keeping
const keepBooks = () => {
  clearTimeout(keeping)
  keeping = setTimeout(() => { if (S.me && session.token) kv.set('books', $state.snapshot(S.books)).catch(() => {}) }, 250)
}
const mergeBook = b => {
  b = overlay(b)
  const i = S.books.findIndex(x => x.id === b.id)
  if (i < 0) S.books.unshift(b); else S.books[i] = b
  keepBooks()
}

// ---------- carga ----------
const cached = async (key, path, set) => {
  const v = await get(path)
  set(v); S.online = true
  kv.set(key, v).catch(() => {})
}
const soft = p => p.catch(e => { if (e.offline) S.online = false; else if (e.status !== 401) console.warn(e) })
const setBooks = v => {
  const pending = queue.filter(q => q.method === 'POST' && q.path === '/books' && !v.some(b => b.id === q.body.id)).map(q => bookById(q.body.id)).filter(Boolean)
  const gone = new Set(queue.filter(q => q.method === 'DELETE').map(q => q.path.split('/')[2]))
  S.books = [...pending, ...v.filter(b => !gone.has(b.id)).map(overlay)]
}
export const monday = () => addDays(today(), -((parseDay(today()).getDay() + 6) % 7))
export const loadMe = () => soft(cached('me', '/me', v => { S.me = v }))
export const loadBooks = () => soft(cached('books', '/books', setBooks))
export const loadStats = () => soft(cached('stats', `/stats?day=${today()}`, v => { S.stats = v }))
export const loadNotifs = () => soft(cached('notifs', '/notifications', v => { S.notifs = v }))
export const loadFriends = () => soft(cached('friends', `/friends?since=${monday()}`, v => { S.friends = v }))
const loadAll = () => Promise.all([loadMe(), loadBooks(), loadStats(), loadNotifs(), loadFriends()])

export async function boot() {
  if (isNative && session.server.startsWith('http://127.0.0.1')) {
    // Este PC es su propio servidor: hay que encenderlo antes de pedirle nada.
    try { session.server = (await (await import('@tauri-apps/api/core')).invoke('host_start')).local } catch (e) { fail({ message: String(e) }) }
  }
  if (session.token) {
    await adopt()
    const [me, books, stats, notifs, friends] = await Promise.all(['me', 'books', 'stats', 'notifs', 'friends'].map(kv.get))
    if (me) {
      S.me = me; setBooks(books ?? []); S.notifs = notifs ?? []; S.friends = friends ?? null
      S.stats = stats && (stats.day === today() ? stats : { ...stats, day: today(), seconds: 0, sessions: [] })
      S.ready = true
    }
    const net = flush().then(loadAll).then(stock)
    if (!me) await net
    connect()
  }
  S.ready = true
}
export async function enter({ token, me }) {
  const old = await kv.get('me')
  if (old && old.id !== me.id) await wipe()
  session.token = token
  S.me = me
  await loadAll()
  connect()
  stock()
}
const wipe = async () => { clearTimeout(keeping); queue = []; S.pending = 0; await Promise.all([kv.clear(), files.clear()]) }
const reset = () => {
  session.token = null
  sock?.close()
  Object.assign(S, { me: null, books: [], stats: null, notifs: [], friends: null })
  location.hash = '#/'
}
export async function logout() {
  await request('POST', '/logout').catch(() => {})
  await wipe()
  reset()
}
onSessionLost(() => { reset(); toast('Tu sesión se cerró. Vuelve a entrar', { error: true }) })

// ---------- avisos en vivo ----------
let sock, delay = 1000, wsTimer, met = false, slept = 0
const refresh = () => flush().then(loadAll).then(stock)
export function connect() {
  clearTimeout(wsTimer)
  if (!session.token || sock && sock.readyState < 2) return
  const base = (session.server || location.origin).replace(/^http/, 'ws')
  let hello = false
  sock = new WebSocket(`${base}/api/ws`)
  const me = sock
  me.onopen = () => me.send(session.token)
  me.onmessage = e => {
    const m = JSON.parse(e.data)
    // Todo lo que pasó mientras no había conexión en vivo se pide al reconectar.
    if (m.t === 'hi') { hello = true; delay = 1000; const again = met || !S.online; met = S.online = true; if (again) refresh(); return }
    if (m.t === 'bye') return loadMe()
    if (m.origin === clientId) return
    const own = !m.d?.id || m.d.id === S.me?.id
    if (m.t === 'all') loadAll()
    if (m.t === 'me') { own ? loadMe() : loadFriends(); S.tick.friends++ }
    if (m.t === 'books') { loadBooks().then(stock); loadFriends(); S.tick.feed++ }
    if (m.t === 'stats') { if (own) loadStats(); S.tick.feed++ }
    if (m.t === 'notes') { S.tick.notes++; S.tick.feed++ }
    if (m.t === 'friends') { loadFriends(); loadNotifs(); S.tick.friends++; S.tick.feed++ }
    if (m.t === 'notif') { loadNotifs(); S.tick.feed++; S.tick.notes++ }
    if (m.t === 'words') S.tick.words++
  }
  me.onclose = () => {
    if (sock !== me) return
    sock = null
    if (hello) S.online = false
    if (session.token) wsTimer = setTimeout(connect, delay = Math.min(delay * 2, 30000))
  }
}
/**
 * Al volver a la app. Un celular dormido puede creer que su conexión en vivo sigue abierta cuando el sistema ya
 * la cortó: tras un rato fuera se abre otra y se pide todo de nuevo, para no enseñar nunca una biblioteca vieja.
 */
const wake = () => {
  if (document.visibilityState !== 'visible') { slept ||= Date.now(); return }
  if (!session.token) return
  const long = slept && Date.now() - slept > 15000
  slept = 0; delay = 1000
  if (long && sock) { const old = sock; sock = null; old.close() }
  connect()
  if (long || !S.online || S.stats?.day !== today()) refresh(); else flush()
}
addEventListener('online', wake)
addEventListener('visibilitychange', wake)
addEventListener('pageshow', e => { if (e.persisted) { slept ||= 1; wake() } })

// ---------- acciones ----------
export function saveBook(id, patch) {
  const b = bookById(id)
  if (!b) return
  const body = { day: today(), ...patch }
  if ('progress' in patch) body.progress_at = Date.now()
  const next = { ...b, ...body }
  if ('progress' in patch && patch.progress > 0 && !patch.status && ['want', 'dropped'].includes(b.status)) next.status = 'reading'
  if (patch.status === 'read') Object.assign(next, { progress: 1, finished_on: patch.finished_on ?? today() })
  if (patch.status === 'reading' && b.status === 'read' && !('progress' in patch)) Object.assign(next, { progress: 0, location: '', finished_on: null })
  mergeBook(next)
  // Un cambio de estado no se funde con otros: el orden importa.
  return enqueue({ key: patch.status ? undefined : `book:${id}`, method: 'PATCH', path: `/books/${id}`, body })
}
export async function addBook(data, file, cover) {
  const id = newId()
  const book = {
    id, user_id: S.me.id, title: '', author: '', cover: '', pages: null, year: null, lang: '', description: '', status: 'want', progress: 0, progress_at: 0,
    location: '', rating: null, review: '', review_spoiler: false, fav: false, added: Date.now(), started_on: null, finished_on: null, file_name: null, file_size: null, shelves: [], ...data,
  }
  if (book.status === 'read') Object.assign(book, { progress: 1, finished_on: data.finished_on === undefined ? today() : data.finished_on })
  S.books.unshift(book)
  keepBooks()
  enqueue({ method: 'POST', path: '/books', body: { id, day: today(), ...data } })
  if (cover) await setCover(id, cover)
  if (file) await attachFile(id, file)
  return id
}
export const fileKey = b => `${b.id}:${b.file_size}`
export async function attachFile(id, file) {
  const key = `${id}:${file.size}`
  await files.set(key, file).catch(() => { throw new Error('No hay espacio en este dispositivo para guardar el archivo') })
  const b = bookById(id)
  if (b) mergeBook({ ...b, file_name: file.name, file_size: file.size, location: '' })
  return enqueue({ method: 'PUT', path: `/books/${id}/file?name=${encodeURIComponent(file.name)}`, upload: key })
}
export async function setCover(id, blob) {
  const key = `cover:${id}:${newId()}`
  await files.set(key, blob)
  return enqueue({ method: 'PUT', path: `/books/${id}/cover`, upload: key, temp: true })
}
/** Descarga por adelantado lo que estás leyendo: añadido en un dispositivo, listo sin conexión en los demás. */
let stocking = false
async function stock() {
  if (stocking || navigator.connection?.saveData) return
  stocking = true
  try {
    for (const b of S.books.filter(b => b.file_name && ['reading', 'want'].includes(b.status) && b.file_size < 60e6).sort((a, b) => b.updated - a.updated).slice(0, 6)) {
      if (!S.online || !session.token) break
      if (!await files.get(fileKey(b))) await openFile(b).catch(() => {})
    }
  } finally { stocking = false }
}
export async function openFile(b) {
  const hit = await files.get(fileKey(b))
  if (hit) return hit instanceof File ? hit : new File([hit], b.file_name)
  const blob = await request('GET', `/books/${b.id}/file`, undefined, { blob: true })
  const f = new File([blob], b.file_name)
  files.set(fileKey(b), f).catch(() => {})
  return f
}
export function removeBook(id) {
  const b = bookById(id)
  S.books = S.books.filter(x => x.id !== id)
  keepBooks()
  if (b?.file_size) files.del(fileKey(b))
  return enqueue({ method: 'DELETE', path: `/books/${id}` })
}
export function addNote(book, note) {
  return enqueue({ method: 'POST', path: `/books/${book}/notes`, body: { id: newId(), ...note } }).then(() => { S.tick.notes++; S.tick.feed++ })
}
/** `total` es el acumulado de esa sesión de lectura, no un incremento. */
export function logReading(id, book, total, day = today()) {
  if (total < 1) return
  return enqueue({ key: `read:${id}`, method: 'PUT', path: `/reading/${id}`, body: { book_id: book, day, seconds: Math.round(total) } })
}
export function saveMe(patch) {
  const { settings: st, ...rest } = patch
  if (S.me) S.me = { ...S.me, ...rest, settings: { ...S.me.settings, ...st } }
  const key = st ? 'me:settings' : 'me'
  const q = st && queue.findLast(q => q.key === key && !q.sending)
  const body = st ? { settings: { ...q?.body.settings, ...st } } : { ...rest, day: today() }
  return enqueue({ key, method: 'PATCH', path: '/me', body }).then(() => { if ('goal_minutes' in patch) loadStats() })
}
let setT, buf = {}
export function set(patch) {
  // Los deslizadores disparan muchos cambios: se ve al instante y se envía al parar.
  S.me = { ...S.me, settings: { ...S.me.settings, ...patch } }
  Object.assign(buf, patch)
  clearTimeout(setT)
  setT = setTimeout(() => { const p = buf; buf = {}; saveMe({ settings: p }) }, 500)
}
export const setReader = patch => set({ reader: { ...settings().reader, ...patch } })
export const setDisplay = patch => { Object.assign(S.display, patch); localStorage.setItem('display', JSON.stringify(S.display)) }
export const setTimer = t => { S.timer = t; localStorage.setItem('timer', JSON.stringify(t)) }
export const goalSeconds = () => (S.me?.goal_minutes ?? 20) * 60
