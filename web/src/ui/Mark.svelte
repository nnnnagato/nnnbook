<script>
  // Las tres «n». Con `value` son la meta del día: se llenan una tras otra al leer.
  import { N, STEP } from '../lib/tomo.js'
  let { size = 118, value = null, draw = false, label = '' } = $props()
  const part = i => value === null ? 1 : Math.max(0, Math.min(1, value * 3 - i))
</script>
<svg width={size} viewBox="0 0 302 120" class={[{ draw, done: value !== null && value >= 1 }]} role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : 'true'}>
  {#each [0, 1, 2] as i}
    <g transform="translate({i * STEP} 0)"><g class="hop" style:--i={i}>
      {#if value !== null}<path d={N} class="track" />{/if}
      <path d={N} class={['v' + i]} style:clip-path="inset({(1 - part(i)) * 100}% 0 0 0)" />
    </g></g>
  {/each}
</svg>
<style>
  svg { height: auto; overflow: visible; }
  .track { fill: var(--track, var(--line)); } .v0 { fill: var(--v1); } .v1 { fill: var(--v2); } .v2 { fill: var(--v3); }
  path { transition: clip-path 1s var(--out); }
  .hop { transform-box: fill-box; transform-origin: 50% 100%; }
  .draw .hop { animation: drop .8s var(--out) backwards; animation-delay: calc(var(--i) * .11s); }
  .done .hop { animation: hop .7s var(--out) both; animation-delay: calc(.5s + var(--i) * .1s); }
  @keyframes drop { from { transform: translateY(-46px); opacity: 0; } } @keyframes hop { 40% { transform: translateY(-14px) scaleY(1.05); } }
</style>
