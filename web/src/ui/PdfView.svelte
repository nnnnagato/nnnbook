<script>
  import { onMount } from 'svelte'
  import { openPdf, TextLayer } from '../lib/pdf.js'
  import { isDark } from '../lib/themes.js'
  let { file, start, zoom = 100, page: pageColors, onready, onmove, onerror } = $props()
  let box = $state(), sizes = $state([]), width = $state(0)
  let pdf, live = new Map(), first = true, dead = false
  const cssW = $derived(Math.max(200, Math.min(width - 16, 900) * zoom / 100))
  const dark = $derived(isDark(pageColors.bg))

  onMount(() => {
    ;(async () => {
      try {
        pdf = await openPdf(file)
        const p = await pdf.getPage(1), v = p.getViewport({ scale: 1 })
        if (dead) return
        sizes = Array.from({ length: pdf.numPages }, () => v.height / v.width)
        const toc = await outline().catch(() => [])
        if (!dead) onready({ toc, goTo, next: () => box.scrollBy({ top: box.clientHeight * .9, behavior: 'smooth' }), prev: () => box.scrollBy({ top: -box.clientHeight * .9, behavior: 'smooth' }), goToFraction: f => goTo(`pdf:${f * sizes.length}`), search, pages: pdf.numPages })
      } catch (e) { if (!dead) onerror(e) }
    })()
    return () => { dead = true; for (const i of [...live.keys()]) clear(i); pdf?.destroy?.() }
  })
  async function outline() {
    const flat = async (items) => { const out = []; for (const it of items ?? []) { let d = it.dest; if (typeof d === 'string') d = await pdf.getDestination(d); const n = d ? await pdf.getPageIndex(d[0]).catch(() => null) : null; out.push({ label: it.title, href: n === null ? null : `pdf:${n}`, subitems: await flat(it.items) }) } return out }
    return flat(await pdf.getOutline())
  }
  async function* search(q) {
    const norm = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), t = norm(q)
    for (let i = 1; i <= sizes.length && !dead; i++) {
      const c = await (await pdf.getPage(i)).getTextContent(), s = c.items.map(x => x.str + (x.hasEOL ? ' ' : '')).join('').normalize('NFC'), at = norm(s).indexOf(t)
      yield { progress: i / sizes.length, hits: at < 0 ? [] : [{ href: `pdf:${i - 1}`, pre: s.slice(Math.max(0, at - 40), at), match: s.slice(at, at + q.length), post: s.slice(at + q.length, at + q.length + 60) }] }
    }
  }
  const pageEl = i => box?.querySelector(`[data-i="${i}"]`)
  function goTo(t) {
    const n = Math.max(0, Math.min(sizes.length - .0001, parseFloat(String(t).replace('pdf:', '')) || 0)), el = pageEl(Math.floor(n))
    if (el) box.scrollTop = el.offsetTop + el.offsetHeight * (n % 1)
  }
  const where = () => { let i = 0; const top = box.scrollTop + 1; while (i < sizes.length - 1 && pageEl(i + 1).offsetTop <= top) i++; const el = pageEl(i); return i + Math.max(0, Math.min(.999, (top - el.offsetTop) / el.offsetHeight)) }
  let raf
  const scrolled = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (first || !box) return; const n = where(), end = box.scrollTop + box.clientHeight >= box.scrollHeight - 4; onmove({ fraction: end ? 1 : n / sizes.length, cfi: `pdf:${n.toFixed(3)}`, page: Math.floor(n) + 1 }) }) }

  async function draw(i) {
    if (live.has(i)) return
    const job = {}; live.set(i, job)
    const el = pageEl(i), p = await pdf.getPage(i + 1)
    if (live.get(i) !== job) return
    const base = p.getViewport({ scale: 1 }), ratio = base.height / base.width
    if (Math.abs(sizes[i] - ratio) > .002) sizes[i] = ratio
    const scale = cssW / base.width, dpr = Math.min(devicePixelRatio || 1, 2), viewport = p.getViewport({ scale: scale * dpr })
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.floor(viewport.width), height: Math.floor(viewport.height) })
    job.task = p.render({ canvas, viewport })
    try { await job.task.promise } catch { return }
    if (live.get(i) !== job) return
    const text = Object.assign(document.createElement('div'), { className: 'textLayer' })
    text.style.setProperty('--total-scale-factor', scale); text.style.setProperty('--scale-factor', scale); text.style.setProperty('--user-unit', 1)
    el.replaceChildren(canvas, text)
    await new TextLayer({ textContentSource: p.streamTextContent(), container: text, viewport: p.getViewport({ scale }) }).render().catch(() => {})
  }
  function clear(i) { live.get(i)?.task?.cancel?.(); live.delete(i); pageEl(i)?.replaceChildren() }
  // Solo existen en memoria las páginas cercanas: un PDF de mil páginas pesa lo mismo que uno de diez.
  $effect(() => {
    if (!sizes.length || !cssW || !box) return
    const keep = first ? null : where()
    requestAnimationFrame(() => { if (dead) return; goTo(first ? start : keep); first = false })
    const io = new IntersectionObserver(es => { for (const e of es) { const i = +e.target.dataset.i; e.isIntersecting ? draw(i) : clear(i) } }, { root: box, rootMargin: '900px 0px' })
    for (const el of box.querySelectorAll('[data-i]')) io.observe(el)
    return () => { io.disconnect(); for (const i of [...live.keys()]) clear(i) }
  })
</script>
<div class={['box', { dark }]} bind:this={box} bind:clientWidth={width} onscroll={scrolled} style:--pg={pageColors.bg}>
  {#each sizes as r, i}<div class="pg" data-i={i} style:width="{cssW}px" style:height="{cssW * r}px"></div>{/each}
</div>
<style>
  .box { height: 100%; overflow: auto; position: relative; padding: 8px; overscroll-behavior: contain; }
  .pg { position: relative; margin: 0 auto 12px; background: #fff; isolation: isolate; overflow: hidden; }
  .pg::after { content: ''; position: absolute; inset: 0; background: var(--pg); mix-blend-mode: multiply; pointer-events: none; }
  .dark .pg { background: #000; } .dark .pg :global(canvas) { filter: invert(.92) hue-rotate(180deg); } .dark .pg::after { mix-blend-mode: lighten; }
  .pg :global(canvas) { width: 100%; height: 100%; display: block; }
  .pg :global(.textLayer) { position: absolute; inset: 0; overflow: clip; line-height: 1; text-align: initial; text-size-adjust: none; transform-origin: 0 0; --min-font-size: 1; --text-scale-factor: calc(var(--total-scale-factor) * var(--min-font-size)); --min-font-size-inv: calc(1 / var(--min-font-size)); }
  .pg :global(.textLayer :is(span, br)) { color: transparent; position: absolute; white-space: pre; cursor: text; transform-origin: 0 0; }
  .pg :global(.textLayer > :not(.markedContent)), .pg :global(.textLayer .markedContent span:not(.markedContent)) { --font-height: 0; --scale-x: 1; --rotate: 0deg; font-size: calc(var(--text-scale-factor) * var(--font-height)); transform: rotate(var(--rotate)) scaleX(var(--scale-x)) scale(var(--min-font-size-inv)); }
  .pg :global(.textLayer .markedContent) { display: contents; } .pg :global(.textLayer ::selection) { background: rgb(255 210 60 / .45); color: transparent; }
</style>
