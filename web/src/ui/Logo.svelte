<script>
  import { N, STEP, WORD } from '../lib/tomo.js'
  let { h = 30 } = $props()
</script>
<svg height={h} viewBox="0 -66 826 188" role="img" aria-label="nnnbook">{#each ['var(--v1)', 'var(--v2)', 'var(--v3)'] as c, i}<g transform="translate({i * STEP} 0)"><path d={N} fill={c} style:--i={i} /></g>{/each}<path class="w" transform="translate(320 0)" d={WORD} fill="currentColor" /></svg>
<style>
  svg { width: auto; overflow: visible; } path:not(.w) { transform-origin: 0 120px; transition: transform .4s var(--out); transition-delay: calc(var(--i) * 40ms); }
  @media (hover: hover) { svg:hover path:not(.w) { transform: translateY(-14px); } }
</style>
