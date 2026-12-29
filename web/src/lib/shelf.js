// Cómo se ve un libro cerrado: su tela, su grosor y su alto salen del título y las páginas, así que
// el mismo libro es siempre igual en todos los dispositivos y en la biblioteca de tus amigos.
import { hash } from './format.js'
// [tela, letras, adorno]
export const CLOTH = [
  ['#ef4a2d', '#2b0b22', '#ffc53d'], ['#0f7a55', '#fff1dc', '#ffc53d'], ['#2f55e8', '#fff1dc', '#ff8fa8'], ['#ffc53d', '#2b0b22', '#ef4a2d'],
  ['#6b1d4e', '#ffe3ea', '#ff7a2f'], ['#fff1dc', '#2b0b22', '#ef4a2d'], ['#ff8fa8', '#2b0b22', '#6b1d4e'], ['#ff7a2f', '#2b0b22', '#fff1dc'],
  ['#9fc4ff', '#0e1a4a', '#2f55e8'], ['#1d2a5e', '#fff1dc', '#ffc53d'], ['#b7dd7a', '#12331f', '#0f7a55'], ['#c9246b', '#fff1dc', '#ffc53d'],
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
