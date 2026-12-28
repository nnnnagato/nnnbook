// La mudanza: lleva la biblioteca de un servidor (por ejemplo, la que solo vivía en este PC) a otra cuenta.
// Conserva los identificadores, así que si se corta a la mitad se puede repetir sin duplicar nada.
import { fold } from './format.js'

export const client = (base, token) => async (method, path, body, { blob = false } = {}) => {
  const raw = body instanceof Blob
  let r
  try { r = await fetch(`${base}/api${path}`, { method, headers: { ...(token && { authorization: `Bearer ${token}` }), ...(body !== undefined && !raw && { 'content-type': 'application/json' }) }, body: raw || body === undefined ? body : JSON.stringify(body) }) } catch { throw new Error('Se cortó la conexión. Vuelve a intentarlo: sigue donde quedó') }
  if (!r.ok) throw Object.assign(new Error((await r.json().catch(() => null))?.error ?? 'El servidor no respondió bien. Inténtalo otra vez'), { status: r.status })
  return blob ? r.blob() : r.json()
}
const key = b => fold(b.title) + '|' + fold(b.author)
/** src y dst son clientes con sesión. step(hechos, total, título) avisa del avance. Devuelve { books, skipped }. */
export async function mudar(src, dst, step = () => {}) {
  const { books, notes, words, days, user } = await src('GET', '/me/export'), there = await dst('GET', '/books')
  const byId = new Map(there.map(b => [b.id, b])), byKey = new Map(there.map(b => [key(b), b])), to = new Map(), skipped = []
  for (const [i, b] of books.entries()) {
    step(i, books.length, b.title)
    // El mismo libro añadido por separado en los dos sitios no se repite.
    let mine = byId.get(b.id) ?? byKey.get(key(b))
    const { cover, file_name, file_size, ...data } = b, local = cover?.startsWith('/api/')
    if (!mine) mine = await dst('POST', '/books', { ...data, ...(cover && !local ? { cover } : {}), quiet: true })
    else if (b.progress_at > mine.progress_at && b.status !== 'want') await dst('PATCH', `/books/${mine.id}`, { status: b.status, progress: b.progress, progress_at: b.progress_at, finished_on: b.finished_on, ...(mine.file_size ? {} : { location: b.location }) })
    to.set(b.id, mine.id)
    if (local && !mine.cover) await src('GET', cover.slice(4), undefined, { blob: true }).then(f => dst('PUT', `/books/${mine.id}/cover`, f)).catch(() => {})
    if (file_name && !mine.file_size) try { await dst('PUT', `/books/${mine.id}/file?name=${encodeURIComponent(file_name)}`, await src('GET', `/books/${b.id}/file`, undefined, { blob: true })) } catch (e) { if (!e.status) throw e; skipped.push(`${b.title}: ${e.message}`) }
    // Recibir un archivo reinicia el punto de lectura: se vuelve a dejar donde iba.
    if (file_name && !mine.file_size && b.location && b.progress_at >= mine.progress_at) await dst('PATCH', `/books/${mine.id}`, { progress: b.progress, progress_at: b.progress_at, location: b.location })
  }
  step(books.length, books.length, '')
  for (const n of notes) if (to.has(n.book_id)) await dst('POST', `/books/${to.get(n.book_id)}/notes`, { id: n.id, body: n.body, quote: n.quote, cfi: n.cfi, progress: n.progress, spoiler: n.spoiler, private: n.private })
  // El diario se pide año por año. Los identificadores fijos hacen que repetir no sume dos veces.
  for (let y = +days[0]?.day.slice(0, 4); y <= +days.at(-1)?.day.slice(0, 4); y++) for (const r of await src('GET', `/diary?from=${y}-01-01&to=${y}-12-31`)) if (r.seconds > 0) await dst('PUT', `/reading/mudar${r.day.replaceAll('-', '')}${(r.book_id ?? user.id).slice(0, 26)}`, { book_id: to.get(r.book_id) ?? null, day: r.day, seconds: r.seconds })
  for (const w of words) await dst('POST', '/words', w).catch(() => {})
  return { books: books.length, skipped }
}
/** Deja la dirección como la escribe la gente en la forma que entiende la app, y comprueba que haya un nnnbook detrás. */
export async function findServer(text) {
  let s = text.trim().replace(/\/+$/, '')
  if (!s) throw new Error('Escribe la dirección de tu servidor nnnbook')
  if (!/^https?:\/\//.test(s)) s = (/^(localhost|[\d.]+)(:|$)/.test(s) ? 'http://' : 'https://') + s
  const ok = await fetch(s + '/api/health', { signal: AbortSignal.timeout(8000) }).then(r => r.json()).catch(() => null)
  if (ok?.app !== 'nnnbook') throw new Error('Esa dirección no responde como un servidor nnnbook. Revísala')
  return s
}
