// Cómo se ve un libro cerrado: su tela, su grosor y su alto salen del título y las páginas, así que
// el mismo libro es siempre igual en todos los dispositivos y en la biblioteca de tus amigos.
import { hash } from './format.js'
// [tela, letras, adorno]
export const CLOTH = [
  ['#1f3a5f', '#ffffff', '#eb6625'], ['#eb6625', '#0f2440', '#ffffff'], ['#8fb0cb', '#0f2440', '#1f3a5f'], ['#c4d6e6', '#1f3a5f', '#eb6625'], ['#3a5f88', '#ffffff', '#c4d6e6'], ['#f4b48e', '#0f2440', '#c44a10'],
  ['#0f2440', '#e4ecf3', '#8fb0cb'], ['#fdf4ec', '#1f3a5f', '#eb6625'], ['#5f7f9f', '#ffffff', '#f9cdb3'], ['#1f3a5f', '#f9cdb3', '#8fb0cb'], ['#a63f10', '#ffffff', '#f4b48e'], ['#dbe6f0', '#0f2440', '#3a5f88'],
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
