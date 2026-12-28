// Cómo se ve un libro cerrado: su tela, su grosor y su alto salen del título y las páginas, así que
// el mismo libro es siempre igual en todos los dispositivos y en la biblioteca de tus amigos.
import { hash } from './format.js'
// [tela, letras, adorno]
export const CLOTH = [
  ['#8e2f2a', '#f9e6c6', '#d98b4a'], ['#22504a', '#f3e6bf', '#d8a24a'], ['#2f4468', '#efe3cc', '#c96b4b'], ['#cb8d2f', '#2c1a0c', '#7a2f22'],
  ['#5b3350', '#f6e0d0', '#d79a5b'], ['#dfcfa9', '#3a2a1c', '#a5432f'], ['#3f5c34', '#f4edd4', '#d9b254'], ['#ac4d32', '#fff0da', '#3b2a33'],
  ['#8ba0ae', '#14212a', '#f3e4bd'], ['#2c2c35', '#ecdcb2', '#a85038'], ['#a9b18a', '#222b1b', '#7d3b2a'], ['#6d2438', '#f8dfcc', '#c7a24d'],
]
export const cloth = b => CLOTH[hash(b.title) % CLOTH.length]
/** Grosor en px, alto en % de la repisa, letra (0 a 2) y adorno (0 a 4) del lomo. */
export const spine = b => { const h = hash(b.title); return { w: Math.round(Math.max(27, Math.min(60, 19 + (b.pages || 240) / 15))), h: 71 + (h >>> 5) % 22, font: (h >>> 10) % 3, deco: (h >>> 13) % 5 } }
const PILE = 178
/**
 * Reparte los libros en repisas del ancho dado. Cada repisa es { units, free }; una unidad es un libro de pie
 * o una pila de tres tumbados, que rompe la fila y deja leer los títulos sin inclinar la cabeza.
 */
export function pack(list, width) {
  const rows = []; let row = { units: [], free: width }, i = 0, run = 0
  while (i < list.length) {
    const pile = run >= 8 && list.length - i >= 3 && width > 560 && row.free > PILE + 60, w = pile ? PILE : spine(list[i]).w
    if (w > row.free && row.units.length) { rows.push(row); row = { units: [], free: width }; run = 0; continue }
    row.units.push(pile ? list.slice(i, i + 3) : list[i]); row.free -= w + 3; i += pile ? 3 : 1; run = pile ? 0 : run + 1
  }
  if (row.units.length) rows.push(row)
  return rows
}
/** Libros de 300 páginas que caben en un año leyendo m minutos al día, a 40 páginas por hora. */
export const booksInYear = m => Math.round(m * 365 / 60 * 40 / 300)
