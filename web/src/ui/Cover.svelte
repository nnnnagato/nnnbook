<script>
  // Sin portada, el libro recibe un paisaje: un cielo, un sol y las lomas que dejan las páginas abiertas.
  import { hash, pct } from '../lib/format.js'
  import { url } from '../lib/api.js'
  let { book, ribbon = true, eager = false } = $props()
  // [cielo arriba, cielo abajo, sol, loma lejana, loma cercana, texto]
  const LAND = [['#f3b48f', '#f9dcc0', '#d9533f', '#a93a62', '#5a2648', '#4a1d3d'], ['#8fa6d8', '#e9c9d3', '#fff0d2', '#5c79b5', '#2f3f74', '#1f2b57'], ['#3a2350', '#a34a6e', '#f7c36f', '#5a2f63', '#241634', '#fde9d6'], ['#a9cdc4', '#eef0cf', '#e8a13f', '#5f8a6a', '#2c4a3d', '#1f3a30'], ['#f0c9c0', '#f8e9dd', '#e8964a', '#d57d80', '#9a3a55', '#5c1f38'], ['#14283f', '#2f6470', '#f3e3b5', '#1f4555', '#0c1b2a', '#e9f1ea'], ['#f2d377', '#f9ecc0', '#c8553a', '#d9973a', '#8a4a24', '#572a12'], ['#6b4a7d', '#e79a86', '#ffe0a8', '#8a4468', '#3b2045', '#fff0e4']]
  const h = $derived(hash(book.title)), c = $derived(LAND[h % LAND.length]), id = $derived('s' + h.toString(36))
  const sx = $derived(24 + (h >>> 4) % 52), sy = $derived(70 + (h >>> 9) % 22), r = $derived(11 + (h >>> 13) % 11), a = $derived((h >>> 17) % 14), flip = $derived((h >>> 20) % 2)
  let broken = $state('')
  const show = $derived(book.cover && broken !== book.cover)
  const on = $derived(ribbon && book.progress > 0 && book.progress < 1)
</script>
<span class="cover" style:background-color={c[4]} style:color={c[5]}>
  {#if show}<img src={url(book.cover)} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" referrerpolicy="no-referrer" onerror={() => broken = book.cover} />
  {:else}<svg viewBox="0 0 100 150" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient {id} x2="0" y2="1"><stop offset=".1" stop-color={c[0]} /><stop offset=".72" stop-color={c[1]} /></linearGradient></defs><rect width="100" height="150" fill="url(#{id})" /><circle cx={sx} cy={sy} {r} fill={c[2]} />
      <g transform={flip ? 'translate(100 0) scale(-1 1)' : ''}><path d="M0 {104 + a}C24 {82 + a} 42 {90 + a} 58 {102 + a}S88 {112 + a} 100 {98 + a}V150H0Z" fill={c[3]} /><path d="M0 {128 - a / 2}C30 {132 - a} 46 {104 + a / 2} 72 {112 + a / 2}S94 124 100 120V150H0Z" fill={c[4]} /></g></svg>
    <span class="t">{book.title}</span><span class="a" style:color={['#4a1d3d', '#1f2b57', '#1f3a30', '#5c1f38', '#572a12'].includes(c[5]) ? '#fff6ec' : c[5]}>{book.author?.split(';')[0]}</span>{/if}
  {#if on}<span class="prog num"><span class="sr">Leído </span>{pct(book.progress)}%</span>{/if}
</span>
<style>
  .cover { position: relative; display: block; aspect-ratio: 2 / 3; width: 100%; container-type: inline-size; border-radius: .28rem .5rem .5rem .28rem; overflow: hidden; box-shadow: 0 .5rem 1.1rem -.5rem rgb(30 12 30 / .55); }
  .cover::after { content: ''; position: absolute; inset: 0; border-radius: inherit; background: linear-gradient(to right, rgb(255 255 255 / .2), transparent 2.5%, rgb(0 0 0 / .13) 5.5%, transparent 8%); pointer-events: none; }
  img, svg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .t { position: absolute; inset: 9cqi 9cqi auto 12cqi; font: 400 clamp(.5rem, 13cqi, 2.6rem) / 1.06 var(--display); letter-spacing: -.01em; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 4; line-clamp: 4; -webkit-box-orient: vertical; overflow-wrap: anywhere; hyphens: auto; }
  .a { position: absolute; inset: auto 9cqi 8cqi 12cqi; font-size: clamp(.45rem, 6.8cqi, 1.05rem); line-height: 1.15; font-weight: 500; }
  @container (max-width: 4.6rem) { .a { display: none; } .t { inset: 8cqi 7cqi auto 11cqi; font-size: 17cqi; } }
  @container (max-width: 2.9rem) { .t { display: none; } }
  .prog { position: absolute; z-index: 1; right: 6cqi; bottom: 6cqi; padding: .2rem .5rem; border-radius: 1rem; background: #fff6ec; color: #3b2138; font: 700 .78rem / 1.2 var(--body); }
  @container (max-width: 4.6rem) { .prog { font-size: .7rem; padding: .1rem .35rem; right: 4cqi; bottom: 4cqi; } }
</style>
