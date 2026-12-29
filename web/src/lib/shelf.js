// Cómo se ve un libro cerrado: su tela, su grosor y su alto salen del título y las páginas, así que
// el mismo libro es siempre igual en todos los dispositivos y en la biblioteca de tus amigos.
import { hash } from './format.js'
// [tela, letras, adorno]
export const CLOTH = [
  ['#2f6b4f', '#fff3c9', '#f2b632'], ['#c7345a', '#fff0ea', '#ffc9b8'], ['#f2b632', '#3d221a', '#b52d53'], ['#5d4a8c', '#fbe9ff', '#ffb3c6'], ['#8cc7cf', '#18363c', '#b52d53'], ['#ffb59e', '#47202b', '#c7345a'],
  ['#7a4a35', '#ffe9c9', '#f2b632'], ['#b9d48b', '#23382d', '#2f6b4f'], ['#b9a3ea', '#2b1f45', '#5d4a8c'], ['#23382d', '#dbe8bd', '#ff9fb4'], ['#fff6e0', '#7a2440', '#c7345a'], ['#1f5c69', '#e2f6f5', '#ffd76b'],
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
