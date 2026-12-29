// Movimiento ligado a la persona: por dónde va la página y dónde está el puntero.
export const calm = () => document.documentElement.dataset.motion === 'soft'
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))

export const mix = (a, b, t) => a + (b - a) * t
export const smooth = x => { const t = clamp(x); return t * t * t * (t * (t * 6 - 15) + 10) }
export const gentle = x => { const t = clamp(x); return t * t * (3 - 2 * t) }
/**
 * Resorte con amortiguación crítica para uno o varios valores: arranca y frena suave, sin rebote, y se apaga al llegar.
 * `tope` limita la velocidad del conjunto. `draw` recibe los valores y la velocidad.
 */
export function damper(rate, from, draw) {
  let now = [...from], goal = [...from], speed = from.map(() => 0), raf = 0, last = 0, tope = Infinity
  const frame = t => {
    const dt = clamp((t - last) / 1000, .001, .034), decay = Math.exp(-rate * dt), was = now; last = t
    if (now.every((v, i) => Math.abs(v - goal[i]) < .0004 && Math.abs(speed[i]) < .002)) { now = [...goal]; speed = speed.map(() => 0); raf = 0; return draw(now, 0) }
    now = was.map((v, i) => { const d = v - goal[i], c = (speed[i] + rate * d) * dt; speed[i] = (speed[i] - rate * c) * decay; return goal[i] + (d + c) * decay })
    let v = Math.hypot(...now.map((n, i) => n - was[i])) / dt
    if (v > tope) { const k = tope / v; now = now.map((n, i) => was[i] + (n - was[i]) * k); speed = now.map((n, i) => (n - was[i]) / dt); v = tope }
    draw(now, v); raf = requestAnimationFrame(frame)
  }
  return { get now() { return now }, set tope(v) { tope = v }, to(v, instant) { goal = [...v]; if (instant) { cancelAnimationFrame(raf); raf = 0; now = [...v]; speed = v.map(() => 0); return draw(now, 0) } if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) } }, stop() { cancelAnimationFrame(raf); raf = 0 } }
}
/** Viaje de la página con duración propia. Cualquier gesto de la persona lo interrumpe. */
export function travel(top, ms, fin = () => {}) {
  if (calm()) { scrollTo({ top, behavior: 'instant' }); return fin() }
  const from = scrollY, start = performance.now(), on = ['wheel', 'touchstart', 'keydown', 'pointerdown']; let live = true
  const halt = () => { if (live) { live = false; fin(true) } }; on.forEach(s => addEventListener(s, halt, { passive: true, once: true }))
  const frame = t => { const x = clamp((t - start) / ms); if (live) scrollTo({ top: mix(from, top, gentle(x)), behavior: 'instant' }); if (live && x < 1) return requestAnimationFrame(frame); on.forEach(s => removeEventListener(s, halt)); if (live) { live = false; fin() } }
  requestAnimationFrame(frame)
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
/** Lo que llega a la vista se acomoda una vez: desde abajo, la izquierda o la derecha. */
export const llega = (dir = 'abajo') => el => { if (calm() || el.getBoundingClientRect().top < innerHeight * .9) return; el.dataset.espera = dir; const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.dataset.espera = ''; o.disconnect() } }, { rootMargin: '0px 0px -10% 0px' }); o.observe(el); return () => o.disconnect() }
