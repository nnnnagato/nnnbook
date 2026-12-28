// Historial de Goodreads o StoryGraph (CSV) convertido a libros de nnnbook.
export function parseCsv(t) {
  const rows = [[]]; let cell = '', quoted = false
  t = t.replace(/^\uFEFF/, '')
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (quoted) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++ } else quoted = false } else cell += c }
    else if (c === '"') quoted = true
    else if (c === ',') { rows.at(-1).push(cell); cell = '' }
    else if (c === '\n') { rows.at(-1).push(cell.replace(/\r$/, '')); cell = ''; rows.push([]) }
    else cell += c
  }
  rows.at(-1).push(cell)
  const [head, ...rest] = rows.filter(r => r.some(Boolean))
  return (rest ?? []).map(r => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])))
}
const day = s => { const m = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/.exec(s ?? ''); return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : null }
const STATUS = { read: 'read', 'currently-reading': 'reading', 'to-read': 'want', 'did-not-finish': 'dropped', dnf: 'dropped' }
const num = (s, lo, hi) => { const n = Math.round(parseFloat(s)); return n >= lo && n <= hi ? n : null }
export function toBooks(text) {
  const rows = parseCsv(text)
  if (!rows.length || !('Title' in rows[0])) throw new Error('Ese archivo no parece una exportación de Goodreads o StoryGraph')
  return rows.filter(r => r.Title).map(r => {
    const shelf = r['Exclusive Shelf'] || r['Read Status'] || 'to-read', status = STATUS[shelf] ?? 'want', stars = parseFloat(r['My Rating'] || r['Star Rating'])
    const isbn = (r.ISBN13 || r.ISBN || r['ISBN/UID'] || '').replace(/[^\dX]/g, '')
    const shelves = (r.Bookshelves || r.Tags || '').split(',').map(s => s.trim()).filter(s => s && !(s in STATUS)).map(s => s.slice(0, 60)).slice(0, 20)
    const review = (r['My Review'] || r.Review || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').slice(0, 10000)
    return {
      title: r.Title.slice(0, 300), author: (r.Author || r.Authors || '').slice(0, 300), status, pages: num(r['Number of Pages'], 1, 100000), year: num(r['Original Publication Year'] || r['Year Published'], -3000, 2200),
      ...(stars > 0 ? { rating: Math.min(10, Math.max(1, Math.round(stars * 2))) } : {}), ...(status === 'read' ? { finished_on: day(r['Date Read'] || r['Last Date Read']) } : {}),
      ...(review ? { review } : {}), ...(shelves.length ? { shelves } : {}), cover: /^(\d{13}|\d{9}[\dX])$/.test(isbn) ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false` : '',
    }
  })
}
