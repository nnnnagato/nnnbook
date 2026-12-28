<script module>
  // Telas de encuadernar y el dorado que les va.
  export const CLOTH = [['#1f4d41', '#e0c27a'], ['#8f2234', '#efcf8f'], ['#b98d35', '#2c1d06'], ['#2c4a6b', '#e3cd94'], ['#5b2d4e', '#e8c98a'], ['#c8d3c6', '#24473c'], ['#7a4a2a', '#f0d6a2'], ['#38423f', '#d9bf82'], ['#a8543f', '#fbe6c3'], ['#6d7f3c', '#fbf3cf']]
</script>
<script>
  import { hash, pct } from '../lib/format.js'
  import { url } from '../lib/api.js'
  import { FILETE } from '../lib/tomo.js'
  let { book, ribbon = true, eager = false } = $props()
  const h = $derived(hash(book.title)), [bg, fg] = $derived(CLOTH[h % CLOTH.length])
  let broken = $state('')
  const show = $derived(book.cover && broken !== book.cover)
  const on = $derived(ribbon && book.progress > 0 && book.progress < 1)
</script>
<span class="cover" style:background-color={bg} style:color={fg}>
  {#if show}<img src={url(book.cover)} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" referrerpolicy="no-referrer" onerror={() => broken = book.cover} />
  {:else}<span class={['plate', 'p' + (h >> 5) % 3]}><span class="t">{book.title}</span><svg viewBox="0 -4 90 130" aria-hidden="true"><path d={FILETE} fill="none" stroke="currentColor" stroke-width="5" /></svg><span class="a">{book.author?.split(';')[0]}</span></span>{/if}
  {#if on}<span class={['ribbon num', { gold: !show && ['#8f2234', '#a8543f'].includes(bg) }]} style:--p={book.progress}><span class="sr">Leído </span>{pct(book.progress)}%</span>{/if}
</span>
<style>
  .cover { position: relative; display: block; aspect-ratio: 2 / 3; width: 100%; container-type: inline-size; border-radius: 1px 3px 3px 1px; box-shadow: 0 1px 1px rgb(0 0 0 / .25), 3px 6px 12px -6px rgb(0 0 0 / .5); }
  /* Trama de la tela y la bisagra del lomo */
  .cover::after { content: ''; position: absolute; inset: 0; border-radius: inherit; background: linear-gradient(to right, rgb(255 255 255 / .16), transparent 2%, rgb(0 0 0 / .22) 5.500%, rgb(255 255 255 / .08) 7%, transparent 9%); pointer-events: none; }
  img { width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
  .plate { position: absolute; inset: 5cqi 5cqi 5cqi 12cqi; border: 1px solid currentColor; outline: 1px solid currentColor; outline-offset: -4cqi; display: grid; justify-items: center; align-content: space-between; text-align: center; padding: 11cqi 7cqi 9cqi; }
  .t { font: 400 clamp(.55rem, 11.500cqi, 2.300rem) / 1.12 var(--display); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 4; line-clamp: 4; -webkit-box-orient: vertical; overflow-wrap: anywhere; hyphens: auto; }
  .a { font-size: clamp(.45rem, 6.800cqi, 1.05rem); line-height: 1.15; } svg { width: 14cqi; }
  .p1 { outline: 0; align-content: center; gap: 6cqi; } .p1 svg { order: 3; } .p2 { border-width: 1px 0; outline: 0; align-content: start; gap: 5cqi; } .p2 svg { order: -1; width: 18cqi; }
  @container (max-width: 5rem) { .a, svg { display: none; } .plate { outline: 0; padding: 4cqi; align-content: center; } }
  .ribbon { position: absolute; z-index: 1; top: -5px; right: 9%; width: max(1.850rem, 16cqi); height: calc(2.300rem + (100% - 1.900rem) * var(--p)); padding-bottom: .75rem; display: flex; align-items: flex-end; justify-content: center; background: var(--v2); color: #fff; font: 700 .76rem / 1 var(--body); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - .55rem), 0 100%); transition: height 1s var(--out); animation: fall 1s var(--out) backwards; }
  .gold { background: #e0c27a; color: #2c1d06; }
  @keyframes fall { from { height: 0; padding-bottom: 0; } }
</style>
