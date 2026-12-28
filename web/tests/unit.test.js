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
