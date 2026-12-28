<script>
  import { hash, pct, STATUS } from '../lib/format.js'
  import { CLOTH } from './Cover.svelte'
  import { openBook } from '../lib/router.svelte.js'
  let { book, last = false, i = 0 } = $props()
  const h = $derived(hash(book.title + book.author)), [bg, fg] = $derived(CLOTH[hash(book.title) % CLOTH.length])
  const w = $derived(Math.round(Math.max(36, Math.min(70, 28 + (book.pages ?? 180 + h % 240) * .06))))
  const tall = $derived(176 + (h >> 4) % 50), kind = $derived((h >> 9) % 3)
  const mid = $derived(book.progress > 0 && book.progress < 1)
</script>
<button class={['spine', 'k' + kind, { last }]} style:--w="{w}px" style:--h="{tall}px" style:--i={i % 30} style:background-color={bg} style:color={fg}
  onclick={e => openBook(book.id, e.currentTarget)} title={book.title} aria-label="{book.title}{book.author ? `, de ${book.author}` : ''}. {STATUS[book.status]}{mid ? `, ${pct(book.progress)} %` : ''}">
  <span>{book.title}</span>{#if mid}<i style:--p={book.progress} style:background={['#8f2234', '#a8543f'].includes(bg) ? '#e0c27a' : null}></i>{/if}
</button>
<style>
  /* Nervios, filetes y tejuelo: las tres maneras clásicas de vestir un lomo */
  .spine { position: relative; flex: none; width: var(--w); height: var(--h); border-radius: 3px 3px 0 0; display: grid; place-items: center; padding: 1.500rem 0; transform-origin: 0 100%; transition: transform .5s var(--out); animation: stand .55s var(--out) backwards; animation-delay: calc(var(--i) * 18ms); box-shadow: inset 6px 0 6px -4px rgb(255 255 255 / .3), inset -9px 0 9px -5px rgb(0 0 0 / .4); }
  .last { margin-left: 3rem; transform: rotate(-12deg); }
  .spine:hover, .spine:focus-visible { transform: translateY(-16px); z-index: 2; } .last:hover, .last:focus-visible { transform: rotate(-12deg) translateY(-16px); }
  span { writing-mode: vertical-rl; font: 400 1.05rem / 1.08 var(--display); max-height: 100%; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; text-align: center; }
  .spine::before, .spine::after { content: ''; position: absolute; inset: .6rem 0 auto; height: 7px; border-block: 1px solid currentColor; opacity: .85; } .spine::after { inset: auto 0 .6rem; }
  .k1::before, .k1::after { height: 5px; border: 0; background: rgb(0 0 0 / .2); box-shadow: 0 -1px rgb(255 255 255 / .3); opacity: 1; }
  .k2::before { height: 1px; border-bottom: 0; } .k2::after { height: 14px; }
  i { position: absolute; z-index: 1; top: -9px; right: 6px; width: 9px; height: calc(12px + (100% - 6px) * var(--p)); background: var(--v2); outline: 1px solid rgb(255 255 255 / .25); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 5px), 0 100%); }
  @keyframes stand { from { transform: translateY(24px) rotate(-4deg); opacity: 0; } }
</style>
