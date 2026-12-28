<script>
  // Los tres tomos en su estante. Se mueven con el puntero y el elegido se abre.
  import Tomo from './Tomo.svelte'
  let { items, chosen = $bindable(-1), onpick, still = false } = $props()
  let over = $state(-1), lean = $state(0)
  // Valores animados a mano: las capas del tomo se recalculan en cada cuadro.
  let now = $state(items.map(() => ({ open: 0, thick: 0 })))
  $effect(() => {
    const goal = items.map((x, i) => ({ open: chosen === i ? .27 : over === i ? .12 : 0, thick: x.value }))
    if (still || document.documentElement.dataset.motion === 'soft') { now = goal; return }
    let id
    const run = () => {
      let busy = false
      now = now.map((n, i) => { const o = goal[i].open - n.open, t = goal[i].thick - n.thick; if (Math.abs(o) > .002 || Math.abs(t) > .002) busy = true; return { open: n.open + o * .11, thick: n.thick + t * .06 } })
      if (busy) id = requestAnimationFrame(run)
    }
    id = requestAnimationFrame(run)
    return () => cancelAnimationFrame(id)
  })
  const CLOTH = ['var(--v1)', 'var(--v2)', 'var(--v3)'], GILT = ['#17382f', 'var(--brass)', '#fff3cf']
</script>
<div class="trio" role="group" aria-label="Tus tres tomos" onpointermove={e => { if (e.pointerType === 'mouse') { const r = e.currentTarget.getBoundingClientRect(); lean = ((e.clientX - r.left) / r.width - .5) * 2 } }} onpointerleave={() => { lean = 0; over = -1 }}>
  {#each items as x, i}
    <button aria-pressed={chosen === i} aria-label={x.label} style:--i={i} class={[{ dim: chosen >= 0 && chosen !== i }]} onpointerenter={e => { if (e.pointerType === 'mouse') over = i }} onpointerleave={() => over = -1} onclick={() => { chosen = i; onpick?.(i) }}>
      <Tomo cloth={CLOTH[i]} gilt={GILT[i]} thick={Math.min(1, now[i].thick)} open={now[i].open} yaw={24 + lean * 9} /></button>
  {/each}
</div>
<style>
  .trio { display: grid; grid-template-columns: repeat(3, 1fr); gap: clamp(.2rem, 1.500vw, 1.400rem); align-items: end; }
  button { display: block; width: 100%; cursor: pointer; transform-origin: 40% 100%; transition: transform .6s var(--out); animation: place .8s var(--out) backwards; animation-delay: calc(var(--i) * .12s); }
  button:hover { transform: translateY(-1.500%); } button:focus-visible { outline-offset: 6px; }
  @keyframes place { from { transform: translateY(-14%); opacity: 0; } }
</style>
