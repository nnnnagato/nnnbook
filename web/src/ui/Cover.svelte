<script>
  // Sin portada, el libro se encuaderna en su tela, con un grabado propio. El lomo (Lomo.svelte) usa la misma.
  import { hash, pct } from '../lib/format.js'
  import { url } from '../lib/api.js'
  import { cloth } from '../lib/shelf.js'
  let { book, ribbon = true, eager = false } = $props()
  const h = $derived(hash(book.title)), c = $derived(cloth(book)), kind = $derived((h >>> 7) % 5), k = $derived((h >>> 11) % 5)
  let broken = $state('')
  const show = $derived(book.cover && broken !== book.cover)
  const on = $derived(ribbon && book.progress > 0 && book.progress < 1)
</script>
<span class="cover" style:background-color={c[0]} style:color={c[1]}>
  {#if show}<img src={url(book.cover)} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" referrerpolicy="no-referrer" onerror={() => broken = book.cover} />
  {:else}<svg viewBox="0 0 100 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true" fill="none" stroke={c[2]} stroke-width="1.5">
    {#if kind === 0}{#each [44, 37, 30, 23, 16] as r, i}<circle cx="54" cy="150" {r} fill={i === 4 - k % 3 ? c[2] : 'none'} />{/each}
    {:else if kind === 1}<circle cx={36 + k * 9} cy="98" r="14" fill={c[2]} stroke="none" />{#each [0, 1, 2, 3, 4] as i}<path d="M0 {116 + i * 7}q12.5 -7 25 0t25 0t25 0t25 0" />{/each}
    {:else if kind === 2}<path d="M54 146V82" />{#each [0, 1, 2, 3, 4] as i}<path d="M54 {136 - i * 11}c5 -12 14 -14 {22 - i * 2} -13c-2 9 -11 14 -{22 - i * 2} 13zM54 {136 - i * 11}c-5 -12 -14 -14 -{22 - i * 2} -13c2 9 11 14 {22 - i * 2} 13z" fill={i % 2 === k % 2 ? c[2] : 'none'} />{/each}
    {:else if kind === 3}{#each [0, 1, 2] as y}{#each [0, 1, 2, 3] as x}<path d="M{15 + x * 21} {92 + y * 19}l9 -9l9 9l-9 9z" fill={(x + y + k) % 3 ? 'none' : c[2]} />{/each}{/each}
    {:else}<path d="M22 150V108a32 32 0 0 1 64 0V150M30 150V110a24 24 0 0 1 48 0V150" /><path d="M62 92a13 13 0 1 0 6 22a16 16 0 0 1 -6 -22z" fill={c[2]} stroke="none" /><path d="M16 143h76" />{/if}
    <rect x="9" y="5.500" width="86" height="139" rx="1.500" stroke-width=".7" opacity=".75" /></svg>
    <span class="t">{book.title}</span><span class="a">{book.author?.split(';')[0]}</span>{/if}
  {#if on}<span class="prog num"><span class="sr">Leído </span>{pct(book.progress)}%</span>{/if}
</span>
<style>
  .cover { position: relative; display: block; aspect-ratio: 2 / 3; width: 100%; container-type: inline-size; border-radius: .16rem .3rem .3rem .16rem; overflow: hidden; box-shadow: 0 .5rem 1rem -.45rem rgb(20 8 2 / .6); }
  .cover::after { content: ''; position: absolute; inset: 0; border-radius: inherit; background: linear-gradient(to right, rgb(255 255 255 / .2), transparent 2.5%, rgb(0 0 0 / .16) 5.5%, transparent 8%); pointer-events: none; }
  img, svg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .t { position: absolute; inset: 12cqi 11cqi auto 15cqi; font: 400 clamp(.5rem, 12cqi, 2.4rem) / 1.08 var(--display); letter-spacing: -.01em; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 4; line-clamp: 4; -webkit-box-orient: vertical; overflow-wrap: anywhere; hyphens: auto; }
  .a { position: absolute; inset: 66cqi 11cqi auto 15cqi; font-size: clamp(.45rem, 6.6cqi, 1.05rem); line-height: 1.15; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  @container (max-width: 4.6rem) { .a { display: none; } .t { inset: 11cqi 10cqi auto 14cqi; font-size: 16cqi; } }
  @container (max-width: 2.9rem) { .t { display: none; } }
  .prog { position: absolute; z-index: 1; right: 0; bottom: 9cqi; padding: .22rem .55rem .22rem .6rem; border-radius: .2rem 0 0 .2rem; background: var(--ribbon); color: var(--on-ribbon); font: 700 .78rem / 1.2 var(--body); }
  @container (max-width: 4.6rem) { .prog { font-size: .7rem; padding: .1rem .35rem; bottom: 5cqi; } }
</style>
