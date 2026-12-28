<script>
  // Valoración de 1 a 10 mostrada como cinco estrellas con medias.
  let { value = $bindable(null), readonly = false, size = 30, onchange } = $props()
  let hover = $state(0)
  const v = $derived(hover || value || 0)
  const D = 'M12 2.6l2.8 6.100 6.600.700-5 4.500 1.500 6.600L12 17l-5.900 3.500 1.500-6.600-5-4.500 6.600-.700z'
  const pick = n => { value = n === value ? null : n; hover = 0; onchange?.(value) }
  const at = e => { const r = e.currentTarget.getBoundingClientRect(); return Math.max(1, Math.min(10, Math.ceil((e.clientX - r.left) / r.width * 10))) }
</script>
{#snippet stars()}
  {#each [1, 2, 3, 4, 5] as s}
    <svg width={size} height={size} viewBox="0 0 24 24" class={[{ on: v >= s * 2 - 1 }]} style:--d="{s * 30}ms">
      <path d={D} class="off" /><path d={D} class="fill" style:clip-path={v >= s * 2 ? 'none' : v === s * 2 - 1 ? 'inset(0 50% 0 0)' : 'inset(0 100% 0 0)'} />
    </svg>
  {/each}
{/snippet}
{#if readonly}<span class="s" role="img" aria-label="{(value ?? 0) / 2} de 5 estrellas">{@render stars()}</span>
{:else}
  <div class="s edit" role="slider" tabindex="0" aria-label="Valoración" aria-valuemin="0" aria-valuemax="5" aria-valuenow={(value ?? 0) / 2} aria-valuetext={value ? `${value / 2} de 5 estrellas` : 'Sin valorar'}
    onpointermove={e => { if (e.pointerType === 'mouse') hover = at(e) }} onpointerleave={() => hover = 0} onclick={e => pick(at(e))}
    onkeydown={e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); const n = Math.max(0, Math.min(10, (value ?? 0) + d)); value = n || null; onchange?.(value) } }}>{@render stars()}</div>
{/if}
<style>
  .s { display: inline-flex; } .edit { cursor: pointer; touch-action: manipulation; }
  .off { fill: var(--line); } .fill { fill: var(--ribbon); }
  .edit svg { transition: transform .4s var(--spring); transition-delay: var(--d); } .edit svg.on { transform: scale(1.06); }
</style>
