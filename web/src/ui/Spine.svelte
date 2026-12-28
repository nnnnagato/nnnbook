<script>
  import { hash, pct, STATUS } from '../lib/format.js'
  import { CLOTH } from './Cover.svelte'
  import { openBook } from '../lib/router.svelte.js'
  let { book, last = false, i = 0 } = $props()
  const h = $derived(hash(book.title + book.author))
  const [bg, fg] = $derived(CLOTH[hash(book.title) % CLOTH.length])
  const w = $derived(Math.round(Math.max(34, Math.min(66, 26 + (book.pages ?? 180 + h % 240) * .06))))
  const tall = $derived(168 + (h >> 4) % 46)
  const mid = $derived(book.progress > 0 && book.progress < 1)
</script>
<button class={['spine', { last, band: h % 3 === 0 }]} style:--w="{w}px" style:--h="{tall}px" style:--i={i % 24} style:background={bg} style:color={fg}
  onclick={e => openBook(book.id, e.currentTarget)} title={book.title} aria-label="{book.title}{book.author ? `, de ${book.author}` : ''}. {STATUS[book.status]}{mid ? `, ${pct(book.progress)} %` : ''}">
  <span>{book.title}</span>
  {#if mid}<i style:--p={book.progress}></i>{/if}
</button>
<style>
  .spine { position: relative; flex: none; width: var(--w); height: var(--h); border-radius: 3px .7rem 0 0; display: grid; place-items: center; padding: .7rem 0; transition: transform .5s var(--spring); transform-origin: 0 100%; animation: stand .6s var(--out) backwards; animation-delay: calc(var(--i) * 22ms); box-shadow: inset 5px 0 5px -3px rgb(255 255 255 / .25), inset -6px 0 7px -4px rgb(0 0 0 / .28); }
  .spine.last { margin-left: 2.900rem; transform: rotate(-12deg); }
  .spine:hover, .spine:focus-visible { transform: translateY(-16px); z-index: 2; }
  .spine.last:hover, .spine.last:focus-visible { transform: rotate(-12deg) translateY(-16px); }
  span { writing-mode: vertical-rl; font: 700 1rem / 1.05 var(--display); max-height: 100%; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; text-align: center; }
  .band::before { content: ''; position: absolute; inset: auto 0 .5rem; height: 3px; background: currentColor; opacity: .7; }
  i { position: absolute; top: -9px; right: 5px; width: 9px; height: calc(12px + (100% - 6px) * var(--p)); background: var(--ribbon); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 5px), 0 100%); }
  @keyframes stand { from { transform: translateY(40px); opacity: 0; } }
</style>
