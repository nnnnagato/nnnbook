// Movimiento ligado a la persona: por dónde va la página y dónde está el puntero.
export const calm = () => document.documentElement.dataset.motion === 'soft'
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))

export const mix = (a, b, t) => a + (b - a) * t
export const smooth = x => { const t = clamp(x); return t * t * t * (t * (t * 6 - 15) + 10) }
export const gentle = x => { const t = clamp(x); return t * t * (3 - 2 * t) }
/** Resorte con amortiguación crítica: arranca y frena suave, sin rebote, y se apaga al llegar. */
export function damper(rate, draw) {
  let now = 0, goal = 0, speed = 0, raf = 0, last = 0
  const frame = t => {
    const dt = clamp((t - last) / 1000, .001, .05), decay = Math.exp(-rate * dt), d = now - goal, c = (speed + rate * d) * dt; last = t
    if (Math.abs(d) < .0004 && Math.abs(speed) < .002) { now = goal; speed = 0; raf = 0; return draw(now) }
    speed = (speed - rate * c) * decay; now = goal + (d + c) * decay; draw(now); raf = requestAnimationFrame(frame)
  }
  return { to(v, instant) { goal = v; if (instant) { cancelAnimationFrame(raf); raf = 0; now = v; speed = 0; return draw(v) } if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) } }, stop() { cancelAnimationFrame(raf); raf = 0 } }
}
/** Viaje de la página con duración propia. Cualquier gesto de la persona lo interrumpe. */
export function travel(top, ms) {
  if (calm()) return scrollTo({ top, behavior: 'instant' })
  const from = scrollY, start = performance.now(), on = ['wheel', 'touchstart', 'keydown', 'pointerdown']; let live = true
  const halt = () => { live = false }; on.forEach(s => addEventListener(s, halt, { passive: true, once: true }))
  const frame = t => { const x = clamp((t - start) / ms); if (live) scrollTo({ top: mix(from, top, gentle(x)), behavior: 'instant' }); if (live && x < 1) requestAnimationFrame(frame); else on.forEach(s => removeEventListener(s, halt)) }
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
