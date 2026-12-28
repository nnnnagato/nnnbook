import test from 'node:test'
import assert from 'node:assert/strict'
import { ext, rtfToHtml, textToHtml } from '../src/lib/convert.js'
import { addDays, minutes, pct } from '../src/lib/format.js'

test('RTF: acentos, unicode y grupos ocultos', () => {
  const h = rtfToHtml(String.raw`{\rtf1\ansi{\fonttbl{\f0 Arial;}}{\*\generator x;}\uc1 Ma\'f1ana \u8212?lleg\'f3\par Segunda l\'ednea\par}`)
  assert.equal(h, '<p>Mañana —llegó</p>\n<p>Segunda línea</p>\n')
})
test('TXT: une líneas cortadas y detecta capítulos', () => {
  assert.equal(textToHtml('CAPÍTULO I\n\nEn un lugar\nde la Mancha <b>\n\nFin'), '<h2>CAPÍTULO I</h2>\n<p>En un lugar de la Mancha &lt;b&gt;</p>\n<p>Fin</p>')
})
test('formatos', () => {
  assert.equal(ext('Mi.Libro.EPUB'), 'epub'); assert.equal(pct(.999), 99); assert.equal(pct(1), 100)
  assert.equal(addDays('2024-02-28', 1), '2024-02-29'); assert.equal(minutes(5400), '1 h 30 min')
})

test('importa CSV de Goodreads y de StoryGraph', async () => {
  const { toBooks } = await import('../src/lib/importer.js')
  const [a, b] = toBooks('\uFEFFTitle,Author,ISBN13,My Rating,Date Read,Exclusive Shelf\r\n"Uno, dos ""tres""\nseguido",Ana,"=""9788437604947""",5,2023/1/9,read\r\nOtro,,,0,,to-read\r\n')
  assert.deepEqual([a.title, a.rating, a.finished_on, a.status], ['Uno, dos "tres"\nseguido', 10, '2023-01-09', 'read']); assert.match(a.cover, /9788437604947/); assert.deepEqual([b.status, b.rating, b.cover], ['want', undefined, ''])
  const [c] = toBooks('Title,Authors,Read Status,Star Rating,Last Date Read\nX,Y,did-not-finish,3.25,2024/12/01\n'); assert.deepEqual([c.status, c.rating, c.author], ['dropped', 7, 'Y'])
  assert.throws(() => toBooks('nombre,edad\nAna,3'), /Goodreads/)
})
