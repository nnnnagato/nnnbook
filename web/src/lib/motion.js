// Movimiento ligado a la persona: por dónde va la página y dónde está el puntero.
export const calm = () => document.documentElement.dataset.motion === 'soft' || matchMedia('(prefers-reduced-motion: reduce)').matches
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))

// ---------- la altura de los ojos ----------
// Cada repisa tiene su propia perspectiva. Al bajar, tus ojos cambian de altura: las tablas de abajo
// enseñan su cara de arriba y las de arriba, la de abajo. El desplazamiento es siempre el del navegador.
const rooms = new Set()
let raf = 0, last = 0
function look(t) {
  raf = 0
  const k = 1 - Math.exp(-Math.min(.05, (t - last) / 1000 || .016) * 13), mid = innerHeight * .5; last = t
  // Primero se mide todo y después se escribe, para no forzar cálculos de más.
  const near = [...rooms].filter(r => r.near).map(r => { const b = r.el.getBoundingClientRect(); return [r, clamp(mid - b.top, -700, b.height + 700)] })
  let busy = false
  for (const [r, want] of near) {
    const d = want - (r.y ?? want)
    if (r.y !== undefined && Math.abs(d) < .3) continue
    r.y = r.y === undefined || Math.abs(d) > 600 ? want : r.y + d * k
    r.el.style.perspectiveOrigin = `50% ${r.y.toFixed(1)}px`; busy = true
  }
  if (busy) raf = requestAnimationFrame(look)
}
const ask = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(look) } }
export const eye = el => {
  if (calm()) return
  const r = { el, near: false, y: undefined }, o = new IntersectionObserver(([e]) => { r.near = e.isIntersecting; if (r.near) ask(); else r.y = undefined }, { rootMargin: '30% 0px' })
  if (!rooms.size) { addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask) }
  rooms.add(r); o.observe(el)
  return () => { o.disconnect(); rooms.delete(r); if (!rooms.size) { removeEventListener('scroll', ask); removeEventListener('resize', ask) } }
}
/** Marca data-seen la primera vez que el elemento entra en pantalla. */
export const seen = (margin = '0px 0px -12% 0px') => el => {
  const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.dataset.seen = ''; o.disconnect() } }, { rootMargin: margin }); o.observe(el)
  return () => o.disconnect()
}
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
