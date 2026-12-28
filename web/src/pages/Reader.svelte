<script>
  import { onMount, untrack } from 'svelte'
  import { fly, fade } from 'svelte/transition'
  import { S, addNote, bookById, fail, goalSeconds, loadBooks, loadStats, logReading, openFile, saveBook, settings, toast } from '../lib/state.svelte.js'
  import { get, newId, request } from '../lib/api.js'
  import { kv } from '../lib/idb.js'
  import { ext, makeBook } from '../lib/convert.js'
  import { faces, FONTS, isDark, pageTheme } from '../lib/themes.js'
  import { longPress, wordAt } from '../lib/words.js'
  import { minutes, pct, today } from '../lib/format.js'
  import { back, go } from '../lib/router.svelte.js'
  import Icon from '../ui/Icon.svelte'
    import Mark from '../ui/Mark.svelte'
  import Range from '../ui/Range.svelte'
  import WordCard from '../ui/WordCard.svelte'
  import NoteSheet from '../ui/NoteSheet.svelte'
  import ReaderSettings from '../ui/ReaderSettings.svelte'
  import PdfView from '../ui/PdfView.svelte'

  let { args } = $props()
  const id = untrack(() => args[0]), jump = untrack(() => args[1])
  const book = $derived(bookById(id))
  const s = $derived(settings()), r = $derived(s.reader), pg = $derived(pageTheme(s))
  let host = $state(), error = $state(''), checked = $state(false), file = $state.raw(null), eng = $state.raw(null), isPdf = $state(false)
  let chrome = $state(true), panel = $state(''), word = $state(null), sel = $state(null), noteOpen = $state(false), draft = $state({}), notes = $state([]), shownNote = $state(null)
  let pos = $state({ fraction: 0, cfi: '', label: '', left: null, page: 0 }), slide = $state(0), cheer = $state(false)
  let q = $state(''), hits = $state(null), seeking = $state(0)
  let view, bookObj, acted = false, dead = false, saveT, lastSaved = Date.now(), lastSent = '', noteTap = 0, Overlayer
  const live = []
  const lang = $derived((bookObj?.metadata?.language?.[0]?.length > 1 ? bookObj.metadata.language[0] : bookObj?.metadata?.language) || book?.lang || 'es')
  const wordLang = $derived(typeof lang === 'string' && /^[a-z]{2,3}\b/i.test(lang) ? lang.slice(0, 2).toLowerCase() : 'es')
  const startAt = () => jump || book?.location || ''

  // ---------- posición ----------
  function moved(d) {
    pos = { ...pos, ...d }
    slide = d.fraction * 100
    if (!acted) return
    alive()
    clearTimeout(saveT)
    saveT = setTimeout(save, 1200)
  }
  function save() {
    clearTimeout(saveT)
    if (!acted || !pos.cfi || pos.cfi === lastSent || !bookById(id)) return
    lastSent = pos.cfi
    // Releer un libro terminado no lo devuelve a «Leyendo».
    if (book.status === 'read') return
    lastSaved = Date.now()
    saveBook(id, { progress: Math.min(1, pos.fraction), location: pos.cfi })
  }
  const act = f => (...a) => { acted = true; alive(); return f(...a) }
  const next = act(() => eng?.next()), prev = act(() => eng?.prev())
  const goTo = act(t => { panel = ''; eng?.goTo(t) })
  // Avance hecho en otro dispositivo mientras este libro está abierto.
  $effect(() => {
    const b = book
    if (!b || !eng || b.progress_at <= lastSaved + 800 || !b.location || b.location === untrack(() => pos.cfi)) return
    lastSaved = b.progress_at
    untrack(() => toast(`En otro dispositivo vas por el ${pct(b.progress)} %`, { key: 'otro', label: 'Ir ahí', action: () => { acted = false; clearTimeout(saveT); eng.goTo(b.location) } }))
  })

  // ---------- tiempo de lectura ----------
  let last = Date.now(), run = { id: newId(), day: today(), secs: 0 }
  const alive = () => { last = Date.now() }
  const flushTime = () => { if (run.secs >= 5) logReading(run.id, id, run.secs, run.day) }
  function tick() {
    if (!eng || document.visibilityState !== 'visible' || Date.now() - last > 180000) return
    if (run.day !== today()) { flushTime(); run = { id: newId(), day: today(), secs: 0 }; loadStats() }
    run.secs++
    if (S.stats) { const b4 = S.stats.seconds, g = goalSeconds(); S.stats.seconds = b4 + 1; if (b4 < g && b4 + 1 >= g) { cheer = true; flushTime(); setTimeout(() => cheer = false, 4200) } }
    if (run.secs % 20 === 0) flushTime()
  }

  // ---------- lectura en voz alta ----------
  let voice = $state(''), rate = $state(+localStorage.getItem('rate') || 1), turn = 0
  const synth = globalThis.speechSynthesis
  const plain = x => x ? new DOMParser().parseFromString(x, 'application/xml').documentElement.textContent.replace(/\s+/g, ' ').trim() : ''
  function quiet() { turn++; synth?.cancel(); voice = '' }
  function say(t, me) {
    const u = new SpeechSynthesisUtterance(t)
    u.lang = typeof lang === 'string' ? lang : 'es'; u.rate = rate
    const v = synth.getVoices().find(v => v.lang.slice(0, 2).toLowerCase() === u.lang.slice(0, 2).toLowerCase()); if (v) u.voice = v
    u.onend = () => { if (me === turn) more(me) }
    u.onerror = e => { if (me === turn && !['interrupted', 'canceled'].includes(e.error)) { quiet(); toast('Este dispositivo no pudo leer en voz alta', { error: true }) } }
    acted = true; alive(); synth.speak(u)
  }
  async function more(me, first) {
    try {
      for (let i = 0; i < 400 && me === turn; i++) {
        let x = first ? (view.lastLocation?.range && view.tts.from(view.lastLocation.range)) || view.tts.start() : view.tts.next(true)
        first = false
        if (x === undefined) { // fin del capítulo
          const at = view.renderer.getContents()[0]?.index
          await view.renderer.nextSection(); if (me !== turn) return
          if (view.renderer.getContents()[0]?.index === at) return quiet()
          await view.initTTS('sentence'); x = view.tts.start()
        }
        const t = plain(x)
        if (t) return say(t, me)
      }
    } catch (e) { console.warn(e) }
    if (me === turn) quiet()
  }
  async function aloud() {
    if (voice) return quiet()
    chrome = false; panel = ''; closeWord()
    const me = ++turn; voice = 'on'
    await view.initTTS('sentence'); more(me, true)
  }
  const pause = () => { if (voice === 'on') { synth.pause(); voice = 'pausa' } else { synth.resume(); voice = 'on' } }
  const faster = () => { rate = { 1: 1.25, 1.25: 1.5, 1.5: .8, .8: 1 }[rate] ?? 1; localStorage.setItem('rate', rate); if (voice) { const me = ++turn; synth.cancel(); voice = 'on'; const x = plain(view.tts.resume()); x ? say(x, me) : more(me) } }

  // ---------- documento ----------
  const css = $derived.by(() => {
    const own = r.original ? '' : `body, body *:not(code, pre, kbd, svg, svg *) { font-family: ${FONTS[r.font]?.css ?? FONTS.literata.css} !important; }`
    return `${r.original ? '' : faces(r.font)}
    html { font-size: ${r.size}px !important; color-scheme: ${isDark(pg.bg) ? 'dark' : 'light'}; -webkit-text-size-adjust: none; }
    html, body { color: ${pg.fg} !important; background: transparent !important; }
    body *:not(a, svg, svg *) { color: inherit !important; background-color: transparent !important; border-color: currentColor; }
    a:any-link { color: inherit !important; text-decoration-color: ${pg.fg}80; text-underline-offset: .18em; }
    ${own}
    body { font-size: 1rem !important; letter-spacing: ${r.spacing / 100}em !important; -webkit-touch-callout: none; }
    p, li, blockquote, dd, div { line-height: ${r.line} !important; }
    p, li, dd { text-align: ${r.justify ? 'justify' : 'start'}; hyphens: ${r.justify ? 'auto' : 'manual'}; overflow-wrap: break-word; widows: 2; orphans: 2; }
    [align=center], .center, .centered { text-align: center !important; }
    img, svg, video { max-width: 100%; } pre { white-space: pre-wrap !important; }
    ::selection { background: #ffd23c99; } ::highlight(nnn-word) { background: #ffd23c; color: #111; }`
  })
  function layout() {
    const x = view?.renderer
    if (!x || view.isFixedLayout) return
    x.setAttribute('flow', r.flow === 'scroll' ? 'scrolled' : 'paginated')
    x.setAttribute('max-inline-size', `${r.width}px`)
    x.setAttribute('max-block-size', '1600px')
    x.setAttribute('max-column-count', r.columns)
    x.setAttribute('margin', innerWidth < 600 ? '28px' : '44px')
    x.setAttribute('gap', '7%')
    s.motion ? x.setAttribute('animated', '') : x.removeAttribute('animated')
    x.setStyles?.(css)
  }
  $effect(() => { css; r.flow; r.width; r.columns; s.motion; if (eng && !isPdf) { const t = setTimeout(layout, 60); return () => clearTimeout(t) } })

  function markWord(doc, range) {
    const w = doc.defaultView
    if (!w?.CSS?.highlights) return
    range ? w.CSS.highlights.set('nnn-word', new w.Highlight(range)) : w.CSS.highlights.delete('nnn-word')
  }
  function press(doc, x, y) {
    const hit = wordAt(doc, x, y)
    if (!hit) return false
    alive()
    closeWord()
    markWord(doc, hit.range)
    navigator.vibrate?.(12)
    word = { ...hit, doc }; sel = null; chrome = false; panel = ''
  }
  const closeWord = () => { if (word) { markWord(word.doc); word = null } }
  function selection(doc, index) {
    if (voice) return
    const g = doc.getSelection(), t = g?.toString().trim() ?? ''
    if (!t || g.isCollapsed) { sel = null; return }
    if (word && !/\s/.test(t)) return
    closeWord()
    sel = { text: t.slice(0, 3000), doc, single: !/\s/.test(t), cfi: view ? view.getCFI(index, g.getRangeAt(0)) : pos.cfi }
  }
  function tap(x, w) {
    alive()
    if (word) return closeWord()
    if (panel) { panel = ''; return }
    if (x < w * .27) return prev()
    if (x > w * .73) return next()
    chrome = !chrome
  }
  function wire(doc, index) {
    const lp = longPress(doc, (x, y) => press(doc, x, y))
    let t
    doc.addEventListener('selectionchange', () => { clearTimeout(t); t = setTimeout(() => selection(doc, index), 250) })
    doc.addEventListener('keydown', keys)
    doc.addEventListener('wheel', wheel, { passive: true })
    for (const n of ['touchmove', 'pointerdown']) doc.addEventListener(n, () => { alive(); if (n === 'touchmove') acted = true }, { passive: true })
    doc.addEventListener('click', e => {
      if (lp.recent() || e.target.closest?.('a[href]') || !doc.getSelection()?.isCollapsed) return
      const f = doc.defaultView.frameElement, b = f.getBoundingClientRect(), x = b.left + e.clientX * (b.width / (f.clientWidth || b.width))
      setTimeout(() => { if (Date.now() - noteTap > 300) tap(x, innerWidth) })
    })
  }
  let wheelAt = 0
  function wheel(e) {
    acted = true; alive()
    if (isPdf || r.flow === 'scroll' && !view?.isFixedLayout || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 12 || Date.now() - wheelAt < 380) return
    wheelAt = Date.now()
    e.deltaY + e.deltaX > 0 ? next() : prev()
  }
  function keys(e) {
    if (e.target.closest?.('input, textarea, select, [role=slider], dialog') || e.ctrlKey || e.metaKey || e.altKey) return
    alive()
    const f = { ArrowRight: () => isPdf ? next() : (acted = true, view.goRight()), ArrowLeft: () => isPdf ? prev() : (acted = true, view.goLeft()), PageDown: next, PageUp: prev, ' ': e.shiftKey ? prev : next,
      ArrowDown: isPdf || r.flow === 'scroll' ? null : next, ArrowUp: isPdf || r.flow === 'scroll' ? null : prev, Escape: () => { if (word) closeWord(); else if (panel) panel = ''; else leave() } }[e.key]
    if (!eng && e.key !== 'Escape') return
    if (f) { e.preventDefault(); f() } else if (/^Arrow(Up|Down)$/.test(e.key)) acted = true
  }
  const leave = () => { back(`libro/${id}`) }

  const paint = () => { if (!view) return; for (const n of notes) if (n.cfi && !n.cfi.startsWith('pdf:')) view.addAnnotation({ value: n.cfi }).catch(() => {}) }
  $effect(() => { S.tick.notes; get(`/books/${id}/notes`).then(v => { const now = new Set(v.map(n => n.cfi)); for (const n of untrack(() => notes)) if (n.cfi && !now.has(n.cfi)) view?.deleteAnnotation({ value: n.cfi }).catch(() => {}); notes = v; paint() }).catch(async () => { if (!notes.length) { notes = (await kv.get(`notes:${id}`)) ?? []; paint() } }) })
  function underline() {
    const n = { quote: sel.text, cfi: sel.cfi, progress: pos.fraction, body: '' }
    addNote(id, n); notes = [...notes, { id: newId(), ...n }]; paint(); clearSel(); toast('Frase subrayada')
  }
  const clearSel = () => { sel?.doc.getSelection()?.removeAllRanges(); sel = null }
  const comment = () => { draft = { quote: sel?.text ?? '', cfi: sel?.cfi ?? pos.cfi, progress: pos.fraction }; clearSel(); noteOpen = true }

  async function open() {
    // La copia guardada puede ser anterior a que se añadiera el libro en otro dispositivo o pestaña.
    if (!book?.file_name) await loadBooks()
    checked = true
    if (dead || !book) return
    if (!book.file_name) { error = 'Este libro no tiene archivo. Súbelo desde su página para leerlo aquí'; return }
    try {
      const f = await openFile(book)
      if (dead) return
      if (ext(f.name) === 'pdf') { isPdf = true; file = f; return }
      ;[bookObj, { Overlayer }] = await Promise.all([makeBook(f), import('foliate-js/overlayer.js'), import('foliate-js/view.js')])
      if (dead) return bookObj.destroy?.()
      view = document.createElement('foliate-view')
      host.append(view)
      view.addEventListener('load', e => wire(e.detail.doc, e.detail.index))
      view.addEventListener('relocate', e => { const d = e.detail; moved({ fraction: d.fraction ?? 0, cfi: d.cfi, label: d.tocItem?.label?.trim() ?? '', left: d.time?.total ?? null }) })
      view.addEventListener('create-overlay', paint)
      view.addEventListener('draw-annotation', e => e.detail.draw(Overlayer.highlight, { color: '#ffd23c' }))
      view.addEventListener('show-annotation', e => { noteTap = Date.now(); shownNote = notes.find(n => n.cfi === e.detail.value) ?? null })
      view.addEventListener('external-link', e => { if (!/^https?:/i.test(e.detail.href)) e.preventDefault() })
      view.addEventListener('click', e => tap(e.clientX, innerWidth))
      await view.open(bookObj)
      layout()
      const at = startAt()
      if (at || !book.progress) await view.init({ lastLocation: at || null, showTextStart: !at })
      else await view.goToFraction(book.progress)
      if (dead) return
      eng = { toc: bookObj.toc ?? [], goTo: t => view.goTo(t), next: () => view.next(), prev: () => view.prev(), goToFraction: x => view.goToFraction(x), async *search(t) { for await (const x of view.search({ query: t })) if (x !== 'done') yield { progress: x.progress, hits: (x.subitems ?? []).map(i => ({ href: i.cfi, ...i.excerpt })) } }, clear: () => view.clearSearch() }
      ready()
    } catch (e) { console.error(e); if (!dead) error = e.message }
  }
  function ready() {
    if (book.status === 'want') saveBook(id, { status: 'reading' })
    setTimeout(() => { if (!panel) chrome = false }, 2600)
    if (!localStorage.getItem('tip-word')) { localStorage.setItem('tip-word', '1'); toast('Mantén pulsada una palabra para ver qué significa', { ms: 7000 }) }
  }
  function pdfReady(e) { eng = e; ready() }
  $effect(() => { if (isPdf && host && eng) { const lp = longPress(host, (x, y) => press(document, x, y)); live.push(lp); const c = e => { if (!lp.recent() && document.getSelection()?.isCollapsed) { alive(); if (word) closeWord(); else chrome = !chrome } }, sc = () => selection(document, 0), h = host; h.addEventListener('click', c); document.addEventListener('selectionchange', sc); return () => { lp.destroy(); h.removeEventListener('click', c); document.removeEventListener('selectionchange', sc) } } })

  let token = 0
  async function find(e) {
    e.preventDefault()
    const t = q.trim(), me = ++token
    if (t.length < 2) return
    hits = []; seeking = .01
    try { for await (const x of eng.search(t)) { if (me !== token || dead) return; seeking = x.progress ?? seeking; if (x.hits.length) hits = [...hits, ...x.hits].slice(0, 300); if (hits.length >= 300) break } } catch (x) { console.error(x) }
    seeking = 0
  }
  $effect(() => { if (panel !== 'search') { token++; seeking = 0; if (!panel) { eng?.clear?.() } } })

  let lock
  const awake = async () => { if (settings().reader.awake && document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen').catch(() => null); else if (document.visibilityState !== 'visible') { save(); flushTime() } }
  onMount(() => {
    open(); awake()
    const t = setInterval(tick, 1000)
    document.addEventListener('visibilitychange', awake)
    addEventListener('pagehide', save)
    return () => { dead = true; quiet(); clearInterval(t); save(); flushTime(); lock?.release?.(); document.removeEventListener('visibilitychange', awake); removeEventListener('pagehide', save); view?.close?.(); view?.remove(); bookObj?.destroy?.() }
  })
  const chapterMarks = $derived(eng && view ? view.getSectionFractions() : [])
</script>
<svelte:window onkeydown={keys} />
{#snippet tocList(items, d)}{#each items as it}<li><button disabled={!it.href} class={[{ here: it.label?.trim() === pos.label }]} style:padding-left="{.6 + d}rem" onclick={() => goTo(it.href)}>{it.label?.trim() || 'Sin título'}</button></li>{#if it.subitems?.length}{@render tocList(it.subitems, d + 1)}{/if}{/each}{/snippet}

<div class="reader" style:background={pg.bg} style:color={pg.fg} style:--rbg={pg.bg} style:--rfg={pg.fg}>
  <!-- Si el esquema de color no coincide con el del libro, el navegador pinta el iframe opaco -->
  <div class="host" bind:this={host} onwheel={wheel} style:color-scheme={isDark(pg.bg) ? 'dark' : 'light'}>
    {#if isPdf && file}<PdfView {file} start={startAt() || `pdf:0`} zoom={r.zoom ?? 100} page={pg} onready={pdfReady} onmove={d => { if (eng) { acted ||= Math.abs(d.fraction - pos.fraction) > .0005 && pos.cfi !== ''; moved(d) } }} onerror={e => error = e.message} />{/if}
  </div>
  {#if error || !book && checked}<div class="load"><h2>{error || 'Este libro ya no está en tu biblioteca'}</h2><button class="btn main" onclick={() => go(book ? `libro/${id}` : 'biblioteca')}>Volver</button></div>
  {:else if !eng}<div class="load" out:fade={{ duration: 200 }}><Mark size={130} draw /><p>Abriendo {book?.title ?? 'libro'}</p></div>{/if}

  <footer class="status num"><button onclick={() => chrome = !chrome} aria-label="Mostrar controles"><Mark value={(S.stats?.seconds ?? 0) / goalSeconds()} size={38} /></button><span class="clip grow">{pos.label || (isPdf && pos.page ? `Página ${pos.page} de ${eng?.pages}` : '')}</span>
    {#if pos.fraction >= .975 && book?.status === 'reading'}<button class="fin" onclick={() => { acted = false; clearTimeout(saveT); saveBook(id, { status: 'read' }); go(`libro/${id}`); toast('Libro terminado. ¿Qué te pareció?') }}>Terminé el libro</button>{/if}<span>{pct(pos.fraction)} %</span></footer>

  {#if chrome && book}
    <header class="bar" transition:fly={{ y: -70, duration: 260 }}><button class="icon" onclick={leave} aria-label="Cerrar libro"><Icon name="back" /></button><b class="grow clip">{book.title}</b>{#if eng && !isPdf && synth}<button class="icon" onclick={aloud} aria-pressed={!!voice} aria-label="Escuchar" title="Escuchar"><Icon name="ear" /></button>{/if}
      {#each [['toc', 'list', 'Índice'], ['search', 'search', 'Buscar en el libro'], ['notes', 'quote', 'Subrayados y comentarios'], ['look', 'type', 'Aspecto']] as [k, i, l]}<button class="icon" aria-pressed={panel === k} aria-label={l} title={l} onclick={() => panel = panel === k ? '' : k}><Icon name={i} /></button>{/each}</header>
    <div class="bar bottom" transition:fly={{ y: 90, duration: 260 }}>
      <div class="row small num"><span class="grow">{minutes(S.stats?.seconds ?? 0)} de {minutes(goalSeconds())} hoy</span>{#if pos.left >= 1}<span>Quedan unos {minutes(pos.left * 60)}</span>{/if}</div>
      <div class="row"><button class="icon" onclick={prev} aria-label="Página anterior"><Icon name="back" /></button><div class="grow sl">{#each chapterMarks.slice(1, -1) as c}{#if chapterMarks.length < 60}<i style:left="{c * 100}%"></i>{/if}{/each}<Range value={slide} step={.1} label="Posición en el libro" onchange={v => { acted = true; eng?.goToFraction(v / 100) }} /></div><button class="icon" onclick={next} aria-label="Página siguiente"><Icon name="next" /></button></div></div>
  {/if}
  {#if panel}<aside class="panel" transition:fly={{ y: 60, duration: 280 }}>
    <div class="row"><h2 class="grow">{{ toc: 'Índice', search: 'Buscar en el libro', notes: 'Subrayados', look: 'Aspecto' }[panel]}</h2><button class="icon" onclick={() => panel = ''} aria-label="Cerrar"><Icon name="close" /></button></div>
    {#if panel === 'look'}<ReaderSettings pdf={isPdf} />
    {:else if panel === 'toc'}<ul class="toc">{#if eng?.toc?.length}{@render tocList(eng.toc, 0)}{:else}<li class="soft">Este archivo no trae índice. Usa la barra de abajo para moverte.</li>{/if}</ul>
    {:else if panel === 'search'}<form class="row" onsubmit={find}><input type="search" bind:value={q} placeholder="Palabra o frase" aria-label="Buscar en el libro" /><button class="btn main">Buscar</button></form>{#if seeking}<p class="soft num">Buscando, {Math.round(seeking * 100)} %</p>{/if}
      <ul class="toc">{#each hits ?? [] as h}<li><button onclick={() => goTo(h.href)}>{h.pre}<mark>{h.match}</mark>{h.post}</button></li>{:else}{#if hits && !seeking}<li class="soft">Sin resultados para «{q}».</li>{/if}{/each}</ul>
    {:else}<button class="btn" onclick={comment}><Icon name="reply" /> Comentar aquí</button><ul class="toc">{#each notes as n (n.id)}<li><button disabled={!n.cfi} onclick={() => goTo(n.cfi)}>{#if n.quote}<mark>{n.quote.slice(0, 220)}</mark>{/if}{#if n.body}<br />{n.body}{/if}<br /><span class="soft small num">{pct(n.progress)} %</span></button></li>{:else}<li class="soft">Selecciona una frase para subrayarla.</li>{/each}</ul>{/if}
  </aside>{/if}
  {#if sel}<div class="selbar" transition:fly={{ y: 40, duration: 200 }}><button onclick={underline}><Icon name="edit" size={19} /> Subrayar</button><button onclick={comment}><Icon name="reply" size={19} /> Comentar</button>{#if sel.single}<button onclick={() => { const w = sel; clearSel(); word = { word: w.text.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''), context: '', doc: w.doc } }}><Icon name="word" size={19} /> Definir</button>{/if}<button onclick={() => { navigator.clipboard?.writeText(sel.text).then(() => toast('Copiado')).catch(() => toast('No se pudo copiar', { error: true })); clearSel() }}><Icon name="copy" size={19} /> Copiar</button></div>{/if}
  {#if shownNote}<div class="selbar note" transition:fly={{ y: 40, duration: 200 }}><p>{shownNote.body || shownNote.quote.slice(0, 200)}</p><div class="row"><button onclick={() => { const n = shownNote; shownNote = null; notes = notes.filter(x => x !== n); view.deleteAnnotation({ value: n.cfi }); request('DELETE', `/notes/${n.id}`).catch(fail) }}>Quitar</button><button onclick={() => shownNote = null}>Cerrar</button></div></div>{/if}
  {#if word}{#key word}<WordCard word={word.word} context={word.context} lang={wordLang} title={book?.title} onclose={closeWord} />{/key}{/if}
  {#if voice}<div class="selbar" role="group" aria-label="Lectura en voz alta" transition:fly={{ y: 40, duration: 200 }}><button onclick={pause}><Icon name={voice === 'on' ? 'pause' : 'play'} size={19} /> {voice === 'on' ? 'Pausar' : 'Seguir'}</button><button class="num" onclick={faster} aria-label="Velocidad">{rate.toLocaleString('es')}×</button><button onclick={quiet}><Icon name="stop" size={19} /> Terminar</button></div>{/if}
  {#if cheer}<div class="cheer" transition:fade>{#each Array(16) as _, i}<i style:--i={i} style:--x="{(i * 37) % 100}%"></i>{/each}<div class="ch"><Mark size={300} draw value={1} /></div><h2>Meta de hoy cumplida</h2></div>{/if}
</div>
{#if book}<NoteSheet bind:open={noteOpen} {book} {...draft} />{/if}
<style>
  .reader { position: fixed; inset: 0; display: grid; grid-template-rows: 1fr auto; padding-top: env(safe-area-inset-top); transition: background .3s, color .3s; z-index: 30; }
  .host { min-height: 0; min-width: 0; position: relative; overflow: hidden; } .host :global(foliate-view) { display: block; width: 100%; height: 100%; }
  .load { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 1.40rem; padding: 2rem; text-align: center; background: var(--rbg); z-index: 2; }
  .status { display: flex; align-items: center; gap: .9rem; padding: .3rem 1.10rem calc(.4rem + env(safe-area-inset-bottom)); font-size: .82rem; min-height: 2rem; --track: color-mix(in srgb, var(--rfg), var(--rbg) 80%); } .fin { background: var(--v1); color: #fff; font-weight: 700; padding: .35rem 1rem; border-radius: 2rem;  }
  .bar { position: absolute; inset: 0 0 auto; z-index: 5; display: flex; align-items: center; gap: .2rem; padding: calc(.4rem + env(safe-area-inset-top)) .6rem .4rem; background: var(--bg); color: var(--ink); border-bottom: 1px solid var(--line); } .bar [aria-pressed=true] { background: var(--sunk); }
  .bottom { inset: auto 0 0; display: grid; border: 0; border-top: 1px solid var(--line); padding: .7rem .8rem calc(.5rem + env(safe-area-inset-bottom)); justify-content: stretch; } .bottom > .small { padding: 0 .7rem; } .sl { position: relative; } .sl i { position: absolute; top: calc(50% - 8px); width: 1.50px; height: 16px; background: var(--ink); opacity: .4; pointer-events: none; }
  .panel { position: absolute; z-index: 6; background: var(--bg); color: var(--ink); inset: auto 0 0; max-height: 58dvh; overflow-y: auto; overscroll-behavior: contain; padding: 1rem 1.30rem calc(1.50rem + env(safe-area-inset-bottom)); border-radius: 2rem 2rem 0 0; display: grid; gap: 1rem; align-content: start; box-shadow: 0 -10px 50px rgb(0 0 20 / .25); }
  .panel > .row { position: sticky; top: -1rem; background: var(--bg); z-index: 1; padding: .3rem 0; }
  .toc button { width: 100%; padding: .7rem .6rem; border-radius: var(--page); overflow-wrap: anywhere; } .toc button:hover:enabled { background: var(--sunk); } .here { font-weight: 700; color: var(--ribbon); } mark { background: var(--mark); color: #1a1a1a; }
  .selbar { position: absolute; z-index: 7; bottom: calc(2.80rem + env(safe-area-inset-bottom)); left: 0; right: 0; margin: auto; width: max-content; max-width: 96vw; display: flex; flex-wrap: wrap; justify-content: center; background: var(--ink); color: var(--on-ink); border-radius: 2rem; padding: .3rem; box-shadow: 0 .8rem 2rem -.6rem rgb(30 12 30 / .5); } .selbar button { display: inline-flex; align-items: center; gap: .4rem; padding: .6rem .8rem; font-weight: 600; font-size: .92rem; border-radius: 2rem; } .selbar button:hover { background: rgb(128 128 128 / .3); }
  .note { display: grid; padding: .8rem 1rem; max-width: min(28rem, 92vw); }
  .ch { width: min(24rem, 74vw); }
  .cheer { position: absolute; inset: 0; z-index: 8; display: grid; place-content: center; justify-items: center; gap: 2rem; background: linear-gradient(var(--sky-a), var(--sky-b) 60%, var(--bg)); color: var(--ink); pointer-events: none; overflow: hidden; }
  /* Hojas que caen despacio al cumplir la meta */
  .cheer i { position: absolute; top: -3rem; left: var(--x); width: 1.3rem; height: 1.8rem; border-radius: .15rem .7rem .15rem .15rem; background: #fff6ec; animation: leaf 3.6s linear both; animation-delay: calc(var(--i) * 90ms); } @keyframes leaf { 30% { transform: translate3d(2rem, 30vh, 0) rotate(60deg) rotateY(40deg); } 65% { transform: translate3d(-1.5rem, 70vh, 0) rotate(120deg) rotateY(160deg); } to { transform: translate3d(1rem, 112vh, 0) rotate(200deg) rotateY(300deg); } } .cheer h2 { font-size: 2rem; }
  @media (min-width: 860px) { .panel { inset: 4rem 1rem auto auto; width: 25rem; max-height: calc(100dvh - 11rem); border-radius: var(--page-lg) !important; } }
</style>
