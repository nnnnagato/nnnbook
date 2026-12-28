<script>
  // El logo: tres «n» que son tres libros en un estante. También es la meta diaria: se escribe a medida que lees.
  let { size = 118, value = null, draw = false, weight = 10, label = '' } = $props()
  const D = 'M5 40V5H17a12 12 0 0 1 12 12V40'
  const T = ['', 'translate(39 0)', 'translate(84.5 0) rotate(-15 0 40)']
  const part = i => value === null ? 1 : Math.max(0, Math.min(1, value * 3 - i))
</script>

<svg width={size} viewBox="0 -8 118 48" class={[{ draw, done: value !== null && value >= 1 }]} role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : 'true'} fill="none" stroke-width={weight}>
  {#each T as t, i}
    <g transform={t}><g class="hop" style:--i={i}>
      {#if value !== null}<path d={D} class="track" />{/if}
      <path d={D} class={['ink', { last: i === 2 }]} pathLength="1" stroke-dasharray="1 1.2" style:stroke-dashoffset={1 - part(i)} style:opacity={part(i) > 0 ? 1 : 0} style:--i={i} />
    </g></g>
  {/each}
</svg>

<style>
  svg { height: auto; overflow: visible; }
  .track { stroke: var(--track, var(--line)); }
  .ink { stroke: currentColor; transition: stroke-dashoffset 1.1s var(--out); }
  .ink.last { stroke: var(--ribbon); }
  .draw .ink { animation: draw .7s var(--out) both; animation-delay: calc(var(--i) * .22s); }
  .hop { transform-box: fill-box; transform-origin: 50% 100%; }
  .done .hop { animation: hop .7s var(--out) both; animation-delay: calc(.9s + var(--i) * .1s); }
  @keyframes draw { from { stroke-dashoffset: 1; } }
  @keyframes hop { 40% { transform: translateY(-9px) scaleY(1.06); } }
</style>
