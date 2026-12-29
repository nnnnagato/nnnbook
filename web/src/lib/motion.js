// Movimiento ligado a la persona: por dónde va la página y dónde está el puntero.
export const calm = () => document.documentElement.dataset.motion === 'soft'
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))

// ---------- la altura de los ojos ----------
// Cada repisa tiene su propia perspectiva. Al bajar, tus ojos cambian de altura: las tablas de abajo
// enseñan su cara de arriba y las de arriba, la de abajo. El desplazamiento es siempre el del navegador.
const rooms = new Set()
let raf = 0, last = 0
function look(t) {
  raf = 0
  const k = 1 - Math.exp(-clamp((t - last) / 1000, .004, .05) * 13), mid = innerHeight * .5; last = t
  // Primero se mide todo y después se escribe, para no forzar cálculos de más.
  const rest = document.documentElement.scrollHeight - scrollY - innerHeight
  const near = [...rooms].filter(r => r.near && !r.el.closest('[data-cam]')).map(r => { const b = r.el.getBoundingClientRect(); return [r, clamp(mid - b.top, -700, b.height + 700), slide(b.top, rest)] })
  let busy = false
  for (const [r, want, far] of near) {
    // Lo que hay en la repisa llega deslizándose por la tabla: una desde la derecha, la siguiente desde la izquierda.
    if (r.things) {
      const e = far - (r.x ?? far); r.x = Math.abs(e) < .002 ? far : (r.x ?? far) + e * Math.min(1, k * .6)
      if (r.x !== r.put) { r.things.style.translate = r.x ? `${(r.x * r.dir * Math.min(150, innerWidth * .16)).toFixed(1)}px` : ''; r.put = r.x }
      if (r.x !== far) busy = true
    }
    const d = want - (r.y ?? want)
    if (r.y !== undefined && Math.abs(d) < .3) continue
    r.y = r.y === undefined || Math.abs(d) > 600 ? want : r.y + d * k
    r.el.style.perspectiveOrigin = `50% ${r.y.toFixed(1)}px`; busy = true
  }
  if (busy) raf = requestAnimationFrame(look)
}
/** 0 cuando la repisa ya subió a la vista (o la página se acaba); 1 cuando asoma por abajo. */
const slide = (top, rest) => { const t = clamp((top / innerHeight - .64) / .36) * clamp(rest / (innerHeight * .35)); return t * t * (3 - 2 * t) }
let turn = 0
const ask = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(look) } }
export const eye = el => {
  if (calm()) return
  const r = { el, near: false, y: undefined, things: el.querySelector('.cosas'), dir: turn++ % 2 ? -1 : 1 }, o = new IntersectionObserver(([e]) => { r.near = e.isIntersecting; if (r.near) ask(); else r.y = undefined }, { rootMargin: '30% 0px' })
  if (!rooms.size) { addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask) }
  rooms.add(r); o.observe(el)
  return () => { o.disconnect(); rooms.delete(r); if (!rooms.size) { removeEventListener('scroll', ask); removeEventListener('resize', ask) } }
}
/** Marca data-seen la primera vez que el elemento entra en pantalla. */
export const seen = (margin = '0px 0px -12% 0px') => el => {
  const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.dataset.seen = ''; o.disconnect() } }, { rootMargin: margin }); o.observe(el)
  return () => o.disconnect()
}
/** Los libros se asoman como una ola alrededor del puntero. */
export const ola = el => {
  if (calm()) return
  let id = 0, x = 0; const kids = () => el.querySelectorAll('.spine:not(.flat)')
  const draw = () => { id = 0; const c = [...kids()].map(k => [k, k.getBoundingClientRect()]); for (const [k, r] of c) { const d = (r.left + r.width / 2 - x) / 62; k.style.setProperty('--up', Math.exp(-d * d).toFixed(3)) } }
  const move = e => { if (e.pointerType !== 'mouse') return; el.classList.add('ola'); x = e.clientX; id ||= requestAnimationFrame(draw) }, out = () => { cancelAnimationFrame(id); id = 0; for (const k of kids()) k.style.removeProperty('--up') }
  const box = el.closest('.caja') ?? el; box.addEventListener('pointermove', move); box.addEventListener('pointerleave', out)
  return () => { cancelAnimationFrame(id); box.removeEventListener('pointermove', move); box.removeEventListener('pointerleave', out) }
}
/** Un libro que se puede agarrar y girar entero, con inercia. Con el ratón encima, te mira. */
export const gira = (base = -24) => el => {
  if (calm()) return
  let a = 0, v = 0, hx = 0, hy = 0, x = 0, y = 0, id = 0, down = null, moved = 0, last = 0
  const run = t => { const dt = clamp((t - last) / 1000, .004, .05); last = t; if (!down) { const home = Math.round((a + v * .25) / 360) * 360; v += ((home - a) * 26 - v * 5) * dt; a += v * dt } const k = 1 - Math.exp(-dt * 9); x += (hx - x) * k; y += (hy - y) * k
    el.style.setProperty('--ry', (base + a + x * 16).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-y * 9).toFixed(2) + 'deg'); id = down || Math.abs(v) > .4 || Math.abs(hx - x) + Math.abs(hy - y) > .003 || Math.abs(a % 360) > .2 ? requestAnimationFrame(run) : 0 }
  const go = () => { if (!id) { last = performance.now(); id = requestAnimationFrame(run) } }
  const press = e => { if (e.button) return; down = { x: e.clientX, t: e.timeStamp }; moved = 0; v = 0 }
  const move = e => { if (down) { const d = e.clientX - down.x, dt = Math.max(1, e.timeStamp - down.t) / 1000; moved += Math.abs(d); a += d * .75; v = v * .6 + d * .75 / dt * .4; down = { x: e.clientX, t: e.timeStamp }; go() } else if (e.pointerType === 'mouse' && el.contains(e.target)) { const r = el.getBoundingClientRect(); hx = clamp((e.clientX - r.left) / r.width) * 2 - 1; hy = clamp((e.clientY - r.top) / r.height) * 2 - 1; go() } }
  const up = () => { if (down) { down = null; v = clamp(v, -1400, 1400); go() } }, out = () => { hx = hy = 0; go() }, click = e => { if (moved > 9) { e.preventDefault(); e.stopPropagation(); moved = 0 } }
  el.addEventListener('pointerdown', press); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); el.addEventListener('pointerleave', out); el.addEventListener('click', click); el.addEventListener('dragstart', stop)
  return () => { cancelAnimationFrame(id); el.removeEventListener('pointerdown', press); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('pointerleave', out); el.removeEventListener('click', click); el.removeEventListener('dragstart', stop) }
}
const stop = e => e.preventDefault()
/** Lo que llega a la vista se acomoda en su compartimento. */
export const llega = el => { if (calm()) return; if (el.getBoundingClientRect().top < innerHeight) return; el.dataset.espera = ''; const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { delete el.dataset.espera; o.disconnect() } }, { rootMargin: '0px 0px -8% 0px' }); o.observe(el); return () => o.disconnect() }
/** El libro se inclina hacia el puntero, con inercia. Solo con ratón. */
export const tilt = (base = -24, amount = 16) => el => {
  if (calm() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
  let x = 0, y = 0, tx = 0, ty = 0, id = 0
  const run = () => { x += (tx - x) * .14; y += (ty - y) * .14; el.style.setProperty('--ry', `${base + x * amount}deg`); el.style.setProperty('--rx', `${-y * amount * .5}deg`); id = Math.abs(tx - x) + Math.abs(ty - y) > .003 ? requestAnimationFrame(run) : 0 }
  const go = (a, b) => { tx = a; ty = b; id ||= requestAnimationFrame(run) }
  const move = e => { const r = el.getBoundingClientRect(); go(clamp((e.clientX - r.left) / r.width, 0, 1) * 2 - 1, clamp((e.clientY - r.top) / r.height, 0, 1) * 2 - 1) }, out = () => go(0, 0)
  el.addEventListener('pointermove', move); el.addEventListener('pointerleave', out)
  return () => { cancelAnimationFrame(id); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', out) }
}
