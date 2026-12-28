// Movimiento ligado a la persona: por dónde va la página y dónde está el puntero.
export const calm = () => document.documentElement.dataset.motion === 'soft' || matchMedia('(prefers-reduced-motion: reduce)').matches
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
/** Tramo de 0 a 1 entre dos puntos, con entrada y salida suaves. */
export const span = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t) }

/** Llama a f(progreso, el) al desplazar: 0 cuando el elemento asoma por abajo, 1 cuando sale por arriba. `pin` mide solo el recorrido fijo. */
export const scrub = (f, { pin = false } = {}) => el => {
  let id = 0
  const run = () => { id = 0; const r = el.getBoundingClientRect(), h = innerHeight; f(pin ? clamp(-r.top / Math.max(1, r.height - h)) : clamp((h - r.top) / (h + r.height)), el) }
  const ask = () => { id ||= requestAnimationFrame(run) }
  run(); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask)
  return () => { cancelAnimationFrame(id); removeEventListener('scroll', ask); removeEventListener('resize', ask) }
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
