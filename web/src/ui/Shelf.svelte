<script>
  // El estante se recorre deslizando: cada libro gira hasta mirarte de frente al llegar al centro.
  import Volume from './Volume.svelte'
  import Icon from './Icon.svelte'
  import Stars from './Stars.svelte'
  import { openBook } from '../lib/router.svelte.js'
  import { pct, STATUS } from '../lib/format.js'
  import { calm } from '../lib/motion.js'
  let { list } = $props()
  let el = $state(), mid = $state(0)
  const cur = $derived(list[Math.min(mid, list.length - 1)])
  let id = 0
  function lay() {
    id = 0; if (!el) return
    const c = el.scrollLeft + el.clientWidth / 2; let best = 0, near = 1e9
    for (let i = 0; i < el.children.length; i++) {
      const k = el.children[i], w = k.offsetWidth, d = (k.offsetLeft + w / 2 - c) / w, a = Math.abs(d); if (a < near) { near = a; best = i }
      if (a > 9) continue
      const s = Math.sign(d), t = Math.min(1, a), v = k.firstElementChild
      v.style.setProperty('--ry', `${-s * t * 58}deg`); k.style.transform = calm() ? '' : `translateX(${-s * Math.max(0, a - .55) * w * .36}px) scale(${1 - t * .2})`; k.style.zIndex = 100 - Math.round(a * 10)
    }
    mid = best
  }
  const ask = () => { id ||= requestAnimationFrame(lay) }
  $effect(() => { list; el; ask(); const o = new ResizeObserver(ask); if (el) o.observe(el); return () => { o.disconnect(); cancelAnimationFrame(id); id = 0 } })
  const go = i => { const k = el.children[Math.max(0, Math.min(list.length - 1, i))]; el.scrollTo({ left: k.offsetLeft + k.offsetWidth / 2 - el.clientWidth / 2, behavior: calm() ? 'auto' : 'smooth' }) }
  // Con ratón también se arrastra.
  let grab = null, dragged = false
  const down = e => { if (e.pointerType === 'mouse' && !e.button) { grab = { x: e.clientX, l: el.scrollLeft }; dragged = false } }
  const move = e => { if (!grab) return; const d = e.clientX - grab.x; if (Math.abs(d) > 5) { dragged = true; el.style.scrollSnapType = 'none'; el.scrollLeft = grab.l - d } }
  const up = () => { if (grab && dragged) { el.style.scrollSnapType = ''; go(mid) } grab = null }
</script>
<svelte:window onpointermove={move} onpointerup={up} />
<div class="shelf">
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="rail" bind:this={el} onscroll={ask} onpointerdown={down} ondragstart={e => e.preventDefault()}>
    {#each list as b, i (b.id)}<button class="item" aria-label="{b.title}{b.author ? `, de ${b.author}` : ''}. {STATUS[b.status]}{b.status === 'reading' ? `, ${pct(b.progress)} %` : ''}" onfocus={e => { if (e.currentTarget.matches(':focus-visible')) go(i) }} onclick={e => { if (dragged) return; i === mid ? openBook(b.id, e.currentTarget.querySelector('.cover')) : go(i) }}><Volume book={b} yaw={0} still eager={i < 6} /></button>{/each}
  </div>
  <div class="cap"><button class="icon" onclick={() => go(mid - 1)} disabled={!mid} aria-label="Libro anterior"><Icon name="back" /></button>
    {#if cur}{#key cur.id}<div class="what"><h2>{cur.title}</h2><p class="soft">{cur.author}</p>{#if cur.rating}<Stars value={cur.rating} readonly size={18} />{:else}<p class="num">{cur.status === 'reading' ? `Vas por el ${pct(cur.progress)} %` : STATUS[cur.status]}</p>{/if}</div>{/key}{/if}
    <button class="icon" onclick={() => go(mid + 1)} disabled={mid >= list.length - 1} aria-label="Libro siguiente"><Icon name="next" /></button></div>
</div>
<style>
  .shelf { --bw: clamp(9.5rem, 40vw, 13.5rem); } .rail { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; padding: 2rem calc(50% - var(--bw) / 2) 2.6rem; cursor: grab; } .rail:active { cursor: grabbing; }
  .item { position: relative; flex: none; width: var(--bw); scroll-snap-align: center; cursor: inherit; outline-offset: 8px; user-select: none; } .item :global(.cover) { box-shadow: none; } .item::after { content: ''; position: absolute; left: 6%; right: 2%; bottom: -1.3rem; height: 1rem; border-radius: 50%; background: radial-gradient(closest-side, rgb(30 12 30 / .42), transparent); }
  .cap { display: grid; grid-template-columns: auto minmax(0, 26rem) auto; justify-content: center; align-items: center; gap: 1rem; min-height: 6.5rem; } .what { display: grid; justify-items: center; text-align: center; gap: .15rem; animation: in .28s var(--out); } .cap .icon:disabled { opacity: .3; }
  .what h2 { display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  @keyframes in { from { opacity: 0; transform: translateY(6px); } }
</style>
