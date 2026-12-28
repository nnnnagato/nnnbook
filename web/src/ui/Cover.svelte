<script module>
  export const CLOTH = [['#22368f', '#ffdf70'], ['#0d5a45', '#c9f2dc'], ['#8a1f3f', '#ffd0da'], ['#e9a713', '#3b2604'], ['#3a87b8', '#f2fbff'], ['#d9532a', '#fff0e3'], ['#4d3f9b', '#e2dcff'], ['#28655f', '#ffe9a8'], ['#c93a68', '#fff'], ['#3d4450', '#e9edf5']]
</script>
<script>
  import { hash, pct } from '../lib/format.js'
  import { url } from '../lib/api.js'
  let { book, ribbon = true, eager = false } = $props()
  const [bg, fg] = $derived(CLOTH[hash(book.title) % CLOTH.length])
  let broken = $state('')
  const show = $derived(book.cover && broken !== book.cover)
  const on = $derived(ribbon && book.progress > 0 && book.progress < 1)
</script>
<span class="cover" style:background={bg} style:color={fg}>
  {#if show}<img src={url(book.cover)} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" referrerpolicy="no-referrer" onerror={() => broken = book.cover} />
  {:else}
    <span class="t">{book.title}</span><span class="a">{book.author?.split(';')[0]}</span>
    <svg viewBox="0 0 34 40" fill="none" stroke="currentColor" stroke-width="10" aria-hidden="true"><path d="M5 40V5H17a12 12 0 0 1 12 12V40" /></svg>
  {/if}
  {#if on}<span class="ribbon num" style:--p={book.progress}><span class="sr">Leído </span>{pct(book.progress)}%</span>{/if}
</span>
<style>
  .cover { position: relative; display: flex; flex-direction: column; aspect-ratio: 2 / 3; width: 100%; container-type: inline-size; border-radius: 2px 6px 6px 2px; box-shadow: 0 1px 1px rgb(10 15 50 / .2), 0 10px 18px -10px rgb(10 15 50 / .45); }
  .cover::after { content: ''; position: absolute; inset: 0; border-radius: inherit; background: linear-gradient(to right, rgb(255 255 255 / .22), rgb(0 0 0 / .14) 3%, transparent 6.500%); pointer-events: none; }
  img { width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
  .t { font: 700 clamp(.6rem, 12.500cqi, 2.200rem) / 1.08 var(--display); padding: 11cqi 24cqi 0 11cqi; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 5; line-clamp: 5; -webkit-box-orient: vertical; hyphens: auto; overflow-wrap: break-word; }
  .a { font-size: clamp(.5rem, 7cqi, 1rem); padding: 4cqi 11cqi; line-height: 1.2; opacity: .9; }
  svg { position: absolute; right: 9cqi; bottom: 0; width: 34cqi; opacity: .3; }
  .ribbon { position: absolute; z-index: 1; top: -5px; right: 9%; width: max(1.85rem, 17cqi); height: calc(2.300rem + (100% - 1.900rem) * var(--p)); padding-bottom: .75rem; display: flex; align-items: flex-end; justify-content: center; background: var(--ribbon); color: var(--on-ribbon); font: 700 .74rem / 1 var(--body); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - .55rem), 0 100%); transition: height 1s var(--out); animation: fall 1s var(--out) backwards; }
  @keyframes fall { from { height: 0; padding-bottom: 0; } }
</style>
