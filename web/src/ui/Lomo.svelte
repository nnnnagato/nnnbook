<script>
  // Un libro visto de canto. La cinta que asoma marca por dónde vas.
  import { pct, STATUS } from '../lib/format.js'
  import { url } from '../lib/api.js'
  import { cloth, spine } from '../lib/shelf.js'
  let { book, flat = false, last = false, onclick, onover, tag = 'button' } = $props()
  const c = $derived(cloth(book)), s = $derived(spine(book)), art = $derived(book.cover ? `url("${encodeURI(decodeURI(url(book.cover))).replaceAll('"', '%22')}")` : '')
  const reading = $derived(book.progress > 0 && book.progress < 1)
</script>
<svelte:element this={tag} type={tag === 'button' ? 'button' : undefined} role={tag === 'button' ? undefined : 'presentation'} class={['spine', 'f' + s.font, 'd' + s.deco, { flat, last, art }]} style:--w="{s.w}px" style:--hh="{s.h}%" style:--c={c[0]} style:--fg={art ? '#fff8ea' : c[1]} style:--ac={c[2]} {onclick}
  onpointerenter={e => { if (e.pointerType === 'mouse') onover?.(e.currentTarget, book) }} onpointerleave={() => onover?.(null)}
  aria-label={tag === 'button' ? `${book.title}${book.author ? `, de ${book.author}` : ''}${book.status ? `. ${STATUS[book.status]}` : ''}${book.status === 'reading' ? `, ${pct(book.progress)} %` : ''}` : undefined}>
  <span class="b" aria-hidden="true">{#if art}<i class="img" style:background-image={art}></i>{/if}<span class="t">{book.title}</span>{#if book.fav}<svg class="fav" viewBox="0 0 24 24" width="13"><path d="M12 2.6l2.8 6.1 6.6.7-5 4.5 1.5 6.6L12 17l-5.9 3.5 1.5-6.6-5-4.5 6.6-.7z" /></svg>{/if}</span>
  {#if reading}<i class="cinta"></i>{/if}
</svelte:element>
<style>
  .spine { position: relative; flex: 0 1 var(--w); width: var(--w); min-width: 6px; height: var(--hh); display: block; outline-offset: 3px; }
  .b { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; overflow: hidden; color: var(--fg); border-radius: .16rem .16rem .06rem .06rem; background: linear-gradient(to right, rgb(0 0 0 / .32), rgb(255 255 255 / .16) 22%, rgb(255 255 255 / .05) 55%, rgb(0 0 0 / .3)), var(--c); box-shadow: 1px 0 0 rgb(0 0 0 / .3), .28rem 0 .5rem -.1rem rgb(20 8 2 / .38); transition: transform .32s var(--out); }
  /* El nombre corre de abajo hacia arriba, como en los libros en español */
  .t { writing-mode: vertical-rl; rotate: 180deg; max-height: 80%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: clamp(.68rem, calc(var(--w) * .4), 1.05rem); line-height: 1.15; position: relative; }
  .f0 .t { font-family: var(--display); } .f1 .t { font-family: var(--read); font-weight: 600; } .f2 .t { font-weight: 650; letter-spacing: .01em; }
  .b::before { content: ''; position: absolute; inset: 6% 0; pointer-events: none; }
  .d0 .b::before { border-block: 3px solid var(--ac); } .d1 .b::before { border-block: 1px solid var(--ac); box-shadow: 0 -4px 0 -3px var(--ac), 0 4px 0 -3px var(--ac); } .d2 .b::before { inset: 0 0 auto; height: 11%; background: var(--ac); opacity: .9; } .d3 .b::before { inset: auto 0 9%; height: 6px; background: var(--ac); } .art .b::before { display: none; }
  .img { position: absolute; inset: 0; background-size: auto 100%; background-position: 0 50%; } .img::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to right, rgb(0 0 0 / .5), rgb(20 14 8 / .34) 40%, rgb(0 0 0 / .58)); }
  .fav { position: absolute; bottom: 4%; fill: var(--ac); } .art .fav { fill: #f5cf70; }
  .cinta { position: absolute; left: 50%; top: -9px; width: 7px; height: 12px; margin-left: -3px; background: var(--ribbon); border-radius: 2px 2px 0 0; transition: transform .32s var(--out); }
  .last:not(.flat) { transform: rotate(5deg); transform-origin: 100% 100%; margin-left: 13px; margin-right: 4px; }
  .flat { flex: none; width: var(--hh); height: calc(var(--w) * .82); } .flat .t { writing-mode: horizontal-tb; rotate: none; max-width: 84%; max-height: none; } .flat .b { background: linear-gradient(rgb(255 255 255 / .2), transparent 30%, rgb(0 0 0 / .28)), var(--c); box-shadow: 0 1px 0 rgb(0 0 0 / .4), 0 .3rem .5rem -.1rem rgb(20 8 2 / .4); } .flat .b::before { inset: 0 5%; border-block: 0; height: auto; border-inline: 2px solid var(--ac); background: none; box-shadow: none; } .flat .cinta { left: auto; right: -9px; top: 40%; width: 12px; height: 6px; border-radius: 0 2px 2px 0; } .flat .fav { right: 7%; bottom: auto; } .flat .img { background-size: 100% auto; }
  @media (hover: hover) and (pointer: fine) { button:hover .b, button:hover .cinta { transform: translateY(-13px); } button.flat:hover .b, button.flat:hover .cinta { transform: translateX(-9px); } }
  button:active .b { transform: translateY(-6px); }
  .spine:focus-visible { z-index: 1; }
</style>
