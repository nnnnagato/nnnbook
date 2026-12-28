import { N, WORD } from './tomo.js'
import { toast } from './state.svelte.js'
// Imágenes para compartir, dibujadas aquí mismo: nada sale del dispositivo hasta que la persona la envía.
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim()
const wrap = (c, text, max) => { const out = ['']; for (const w of text.split(/\s+/)) { const t = out.at(-1) ? out.at(-1) + ' ' + w : w; if (c.measureText(t).width > max && out.at(-1)) out.push(w); else out[out.length - 1] = t } return out }
async function sheet(h) {
  const el = Object.assign(document.createElement('canvas'), { width: 1080, height: h }), c = el.getContext('2d')
  await Promise.all(['400 60px "Averia Serif Libre"', 'italic 400 60px "Averia Serif Libre"', '400 40px "Figtree Variable"', '700 40px "Figtree Variable"'].map(f => document.fonts.load(f)))
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#120f2b'); g.addColorStop(1, '#4b2b52'); c.fillStyle = g; c.fillRect(0, 0, 1080, h)
  return [el, c]
}
/** Los tres tomos con su grosor, apoyados en y. */
export function trio(c, x, y, s, cloth = ['#b9486f', '#e79a55', '#6f8bc9'], word = false) {
  const p = new Path2D(N)
  for (const i of [0, 1, 2]) {
    c.save(); c.translate(x + i * 118 * s, y - 120 * s); c.scale(s, s)
    for (let k = 13; k >= 0; k--) { c.save(); c.translate(k * 1.25, -k * .62); c.fillStyle = k === 13 ? '#2a1533' : k === 0 ? cloth[i] : k % 2 ? '#f4f2e9' : '#cfccba'; c.fill(p); c.restore() }
    c.restore()
  }
  if (word) { c.save(); c.translate(x + 362 * s, y - 120 * s); c.scale(s, s); c.fillStyle = '#fdeee4'; c.fill(new Path2D(WORD)); c.restore() }
}
const board = (c, y) => { c.fillStyle = '#6d4a70'; c.fillRect(0, y, 1080, 5); c.fillStyle = '#3a2544'; c.fillRect(0, y + 5, 1080, 20) }
export async function shareQuote({ quote, title, author }) {
  const probe = document.createElement('canvas').getContext('2d')
  await document.fonts.load('italic 400 60px "Averia Serif Libre"')
  const size = quote.length > 260 ? 44 : quote.length > 130 ? 54 : 68
  probe.font = `italic 400 ${size}px "Averia Serif Libre"`
  const lines = wrap(probe, quote, 860), h = Math.max(1080, 520 + lines.length * size * 1.42), [el, c] = await sheet(h)
  c.fillStyle = '#fdeee4'; c.font = `italic 400 ${size}px "Averia Serif Libre"`
  const top = (h - 250 - lines.length * size * 1.42) / 2 + size
  lines.forEach((l, i) => c.fillText(l, 110, top + i * size * 1.42))
  c.font = '400 36px "Figtree Variable"'; c.fillStyle = '#f4b26a'
  wrap(c, [title, author].filter(Boolean).join(', '), 860).slice(0, 2).forEach((l, i) => c.fillText(l, 110, top + lines.length * size * 1.42 + 34 + i * 44))
  board(c, h - 110); trio(c, 110, h - 110, .52, undefined, true)
  return send(el, 'cita-nnnbook.png')
}
export async function shareYear({ year, name, facts, titles }) {
  const [el, c] = await sheet(1920)
  trio(c, 110, 610, 2.300); board(c, 610)
  c.fillStyle = '#fdeee4'; c.font = '400 92px "Averia Serif Libre"'; wrap(c, `El ${year} de ${name}`, 860).slice(0, 2).forEach((l, i) => c.fillText(l, 110, 790 + i * 104))
  let y = 990
  for (const [n, t] of facts.slice(0, 4)) { c.font = '400 84px "Averia Serif Libre"'; c.fillStyle = '#f4b26a'; c.fillText(n, 110, y); const w = c.measureText(n).width; c.font = '400 42px "Figtree Variable"'; c.fillStyle = '#f0d9d0'; c.fillText(t, 110 + w + 24, y); y += 118 }
  if (titles.length) { y += 40; c.font = '400 38px "Figtree Variable"'; c.fillStyle = '#b9a3b4'; c.fillText('Los que más me gustaron', 110, y); c.font = 'italic 400 46px "Averia Serif Libre"'; c.fillStyle = '#fdeee4'; for (const t of titles.slice(0, 3)) { y += 68; c.fillText(wrap(c, t, 860)[0], 110, y) } }
  c.font = '400 38px "Figtree Variable"'; c.fillStyle = '#b9a3b4'; c.fillText('nnnbook. Lee un poco. Todos los días.', 110, 1850)
  return send(el, `nnnbook-${year}.png`)
}
async function send(canvas, name) {
  const blob = await new Promise(r => canvas.toBlob(r, 'image/png')), file = new File([blob], name, { type: 'image/png' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return } catch (e) { if (e.name === 'AbortError') return } }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000)
  toast('Imagen descargada')
}
