<script>
  import { FILETE, N, layers } from '../lib/tomo.js'
  let { cloth = 'var(--ink)', gilt = 'var(--brass)', thick = 1, open = 0, yaw = 24, leaves = 12, foil = true, ghost = false } = $props()
  const ls = $derived(layers({ thick, open, yaw, leaves }))
</script>
<svg viewBox="0 -12 108 132" class={[{ ghost }]} style:--cloth={cloth} style:--gilt={gilt} aria-hidden="true">
  {#each ls as l, i (l.k + (l.i ?? ''))}
    <g transform={l.m}>
      {#if l.k === 'leaf'}<path d={N} class={['leaf', { alt: l.i % 2 }]} />
      {:else}<path d={N} class={l.k} class:in={l.turned} />{#if l.k === 'front' && foil && !l.turned}<path d={FILETE} class="filete" /><path d="M10.500 114V6" class="hinge" />{:else if l.k === 'front' && l.turned}<path d={FILETE} class="guard" />{/if}{/if}
    </g>
  {/each}
</svg>
<style>
  svg { display: block; width: 100%; height: auto; overflow: visible; }
  .leaf { fill: #f4f2e9; stroke: #b9b7a6; stroke-width: .35; } .alt { fill: #e6e3d5; }
  .back { fill: color-mix(in oklab, var(--cloth), #000 34%); } .front { fill: var(--cloth); }
  .in { fill: color-mix(in oklab, var(--cloth), #fff 22%); }
  .filete { fill: none; stroke: var(--gilt); stroke-width: 1; } .hinge { stroke: #000; stroke-width: 1.600; opacity: .16; }
  .guard { fill: #f4f2e9; opacity: .9; }
  .ghost .front { fill-opacity: .16; stroke: var(--cloth); stroke-width: 1; } .ghost .back, .ghost .leaf { opacity: 0; }
</style>
