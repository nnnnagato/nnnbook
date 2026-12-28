<script>
  // El logo: tres «n» que son tres tomos en un estante, el último apoyado. También es la meta diaria: engordan al leer.
  import { N } from '../lib/tomo.js'
  let { size = 118, value = null, draw = false, label = '' } = $props()
  const T = ['', 'translate(100 0)', 'translate(219 0) rotate(-15 0 120)']
  const part = i => value === null ? 1 : Math.max(0, Math.min(1, value * 3 - i))
</script>
<svg width={size} viewBox="0 -24 307 146" class={[{ draw, done: value !== null && value >= 1 }]} role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : 'true'}>
  {#each T as t, i}
    <g transform={t}><g class="hop" style:--i={i}>
      {#if value !== null}<path d={N} class="track" />{/if}
      <path d={N} class={['v' + i]} style:clip-path="inset({(1 - part(i)) * 100}% 0 0 0)" />
    </g></g>
  {/each}
</svg>
<style>
  svg { height: auto; overflow: visible; }
  .track { fill: var(--track, var(--line)); } .v0 { fill: currentColor; } .v1 { fill: var(--ribbon); } .v2 { fill: var(--brass); }
  path { transition: clip-path 1.1s var(--out); }
  .hop { transform-box: fill-box; transform-origin: 50% 100%; }
  .draw .hop { animation: drop .7s var(--out) backwards; animation-delay: calc(var(--i) * .13s); }
  .done .hop { animation: hop .7s var(--out) both; animation-delay: calc(.6s + var(--i) * .1s); }
  @keyframes drop { from { transform: translateY(-46px); opacity: 0; } } @keyframes hop { 40% { transform: translateY(-14px); } }
</style>
