<script>
  // Una pared de repisas y una cámara. Al bajar la página la cámara va de una a otra en cualquier dirección.
  // El desplazamiento es el del navegador; la cámara lo sigue con inercia, se detiene en cada repisa y arranca y frena despacio.
  // Si alguien pide menos movimiento, o si una repisa no cabe entera en la pantalla, se ven una debajo de otra.
  import { tick } from 'svelte'
  import { calm, clamp } from '../lib/motion.js'
  import Escalera from './Escalera.svelte'
  let { path, moving = true, children } = $props()
  let track, stage, world, cam = $state(false), at = $state(0)
  // En alturas de pantalla: cuánto se descansa en cada repisa y cuánto dura cada traslado.
  const REST = .5, MOVE = 1.05, STEP = REST + MOVE, n = $derived(path.length)
  const ease = t => t * t * t * (t * (t * 6 - 15) + 10)
  const spot = p => { const i = Math.min(n - 1, Math.floor(p / STEP)), t = i === n - 1 ? 0 : ease(clamp((p - i * STEP - REST / 2) / MOVE)), a = path[i], b = path[Math.min(n - 1, i + 1)]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, t > .5 ? i + 1 : i] }
  const where = () => clamp(-(track.getBoundingClientRect().top - head()) / stage.clientHeight, 0, (n - 1) * STEP)
  const head = () => parseFloat(getComputedStyle(stage).top) || 0
  export const go = i => { if (!cam) return cells()[i]?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); scrollTo({ top: track.getBoundingClientRect().top + scrollY - head() + i * STEP * stage.clientHeight, behavior: 'smooth' }) }
  const cells = () => [...world.children].filter(c => c.dataset.celda)
  $effect(() => {
    moving
    let raf = 0, last = 0, now, rooms = [], alive = true
    const draw = () => {
      const [x, y, i] = spot(now), W = stage.clientWidth, H = stage.clientHeight
      world.style.transform = `translate3d(${(-x * W).toFixed(2)}px, ${(-y * H).toFixed(2)}px, 0)`; at = i
      // Los ojos están en el centro de la pantalla: cada repisa se ve de costado, desde arriba o desde abajo según por dónde llega.
      for (const r of rooms) {
        const dx = x - r.x, dy = y - r.y, near = Math.abs(dx) < 1.02 && Math.abs(dy) < 1.02
        if (near && r.box) r.box.style.perspectiveOrigin = `${((.5 + dx) * W).toFixed(1)}px ${((.5 + dy) * H).toFixed(1)}px`
      }
    }
    const run = t => { raf = 0; const want = where(), dt = clamp((t - last) / 1000, .004, .05), top = Math.min(dt, .0167) * 5.2; last = t; now += clamp((want - now) * (1 - Math.exp(-dt * 6.5)), -top, top); if (Math.abs(want - now) < .0004) now = want; draw(); if (now !== want) raf = requestAnimationFrame(run) }
    const ask = () => { if (cam && !raf) { last = performance.now(); raf = requestAnimationFrame(run) } }
    // Con el teclado se llega a cualquier repisa: la cámara va a donde está el foco.
    const focus = e => { const i = cells().indexOf(e.target.closest('[data-celda]')); if (cam && i >= 0 && i !== at && e.target.matches(':focus-visible')) go(i) }
    async function fit() {
      if (calm()) { cam = false; return clear() }
      cam = true; await tick(); if (!alive) return
      const over = cells().map(c => Math.round(c.firstElementChild.scrollHeight - c.clientHeight)); track.dataset.sobra = over
      if (stage.clientHeight < 380 || over.some(x => x > 3)) { cam = false; return clear() }
      rooms = [...world.children].map(el => ({ el, x: +el.style.getPropertyValue('--x'), y: +el.style.getPropertyValue('--y'), box: el.querySelector('.caja') })); now = where(); draw()
      if (!warm) { warm = true; heat() }
    }
    // La tarjeta gráfica prepara cada efecto la primera vez que lo dibuja. Se hace mientras nadie se mueve, con cada repisa
    // un instante casi transparente sobre la actual, para que el primer traslado no dé un tirón.
    let warm = false
    const heat = async () => {
      const still = () => alive && cam && !raf && document.visibilityState === 'visible', wait = ms => new Promise(r => setTimeout(r, ms))
      await wait(250)
      if (!alive) return
      for (const c of cells()) {
        if (!still()) return
        const [x, y] = spot(now)
        Object.assign(c.style, { left: x * 100 + '%', top: y * 100 + '%', opacity: c.dataset.celda === String(at) ? '' : '.01', pointerEvents: c.dataset.celda === String(at) ? '' : 'none', zIndex: c.dataset.celda === String(at) ? '' : 5 })
        await wait(90); if (!alive) return
        Object.assign(c.style, { left: '', top: '', opacity: '', pointerEvents: '', zIndex: '' })
      }
    }
    const clear = () => { world.style.transform = ''; for (const c of world.children) { c.style.contentVisibility = ''; const b = c.querySelector('.caja'); if (b) b.style.perspectiveOrigin = '' } }
    let size = ''; const ro = new ResizeObserver(() => { const s = innerWidth + 'x' + stage.clientHeight; if (cam ? s !== size : innerWidth + 'x' + innerHeight !== size) { size = cam ? s : innerWidth + 'x' + innerHeight; fit() } })
    fit(); ro.observe(track.parentElement); document.fonts?.ready.then(() => alive && fit())
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', fit); world.addEventListener('focusin', focus)
    return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('scroll', ask); removeEventListener('resize', fit); world?.removeEventListener('focusin', focus) }
  })
</script>
<div class={['track', { cam }]} bind:this={track} style:--largo={(n - 1) * STEP + 1}><div class="stage" bind:this={stage}><div class="world" bind:this={world} data-cam={cam || undefined}>{@render children()}</div></div></div>
{#if cam}<Escalera {at} onpick={go} />{:else}<Escalera />{/if}
<style>
  .stage { position: relative; } .track:not(.cam) :global(.relleno) { display: none; }
  .cam { --alto: calc(100svh - var(--cabeza, 0rem)); height: calc(var(--alto) * var(--largo)); }
  .cam .stage { position: sticky; top: var(--cabeza, 0rem); height: var(--alto); overflow: clip; } .cam { background: var(--grain), var(--w2); }
  .cam .world { position: absolute; inset: 0; }
  .cam .world > :global(*) { position: absolute; left: calc(var(--x) * 100%); top: calc(var(--y) * 100%); width: 100%; height: 100%; }
  .cam .world :global(.balda) { height: 100%; display: flex; flex-direction: column; } .cam .world :global(.caja) { flex: 1 0 auto; min-height: 0; }
  /* Cada repisa lleva sus propios costados: al pasar de lado se ve el poste que las separa */
  :global(.mueble:has(> .cam))::before, :global(.mueble:has(> .cam))::after { display: none; }
  .cam .world > :global(*)::before, .cam .world > :global(*)::after { content: ''; position: absolute; z-index: 3; inset: 0 auto 0 0; width: var(--post); background: linear-gradient(to right, var(--w1), var(--w2) 30%, var(--w2) 70%, var(--w3)); pointer-events: none; } .cam .world > :global(*)::after { inset: 0 0 0 auto; }
  .cam .world :global(.cajon) { height: 100%; overflow-y: auto; border-bottom-width: 2.5rem; display: grid; align-content: safe center; scrollbar-width: none; }
</style>
