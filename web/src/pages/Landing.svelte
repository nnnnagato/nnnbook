<script>
  // La portada: se baja y la cámara vuela por la torre de libros. Cada parada tiene algo que se puede tocar.
  import { onMount } from 'svelte'
  import Logo from '../ui/Logo.svelte'
  import WordCard from '../ui/WordCard.svelte'
  import { longPress, wordAt } from '../lib/words.js'
  import { booksInYear } from '../lib/shelf.js'
  import { chooseMotion, moves } from '../lib/moving.svelte.js'
  const STOPS = [['arriba', 'Inicio'], ['dispositivos', 'En todas partes'], ['meta', 'Tu meta'], ['palabras', 'Diccionario'], ['amigos', 'Amigos'], ['actividad', 'Tu año'], ['abajo', 'Empezar']], STEP = 1.35
  let cv, T3 = $state(null), at = $state(0), p = $state(0), dark = $state(false), mins = $state(20), sent = $state(1), card = $state(null), unveiled = $state(false), held = $state(null), over = $state(null), hint = $state(true), ready = $state(false), warm = $state(true), plain = $state(false), mouse = $state({ x: 0, y: 0 })
  const year = $derived(booksInYear(mins)), moving = $derived(moves()), last = STOPS.length - 1
  // Cerca de cada parada la cámara reposa; entre una y otra, vuela.
  const place = () => { const v = Math.max(0, Math.min(last, scrollY / innerHeight / STEP)), i = Math.min(last - 1, Math.floor(v)), f = Math.max(0, Math.min(1, (v - i - .14) / .72)); p = i + f; at = Math.round(p); T3?.go(p) }
  const go = i => scrollTo({ top: i * STEP * innerHeight, behavior: moving ? 'smooth' : 'auto' })
  const SAY = { gato: 'Miau. Este estante es del gato.', planta: 'Regada. Gracias.', globo: 'Leer también es viajar.', nnn: 'nnn, de nnnbook.' }
  let said = $state(''), timer
  const pick = x => { if (x?.thing) { if (x.thing === 'lampara') dark = !dark; else { said = SAY[x.thing]; clearTimeout(timer); timer = setTimeout(() => said = '', 2200) } } else held = x; hint = false }
  onMount(() => { document.title = 'nnnbook'; place(); return () => clearTimeout(timer) })
  $effect(() => {
    const still = !moving; let t, gone = false
    Promise.all([import('../lib/torre.js'), document.fonts.load('800 60px "Bricolage Grotesque Variable"'), document.fonts.load('400 27px "Literata Variable"')]).then(([m]) => { if (gone) return; try { t = m.torre(cv, { still, small: innerWidth < 860, onpick: pick, onhover: n => over = n }) } catch (e) { console.warn('Sin 3D', e); plain = true; return } T3 = t; place(); ready = true; setTimeout(() => warm = false, 500) }).catch(() => { plain = true })
    return () => { gone = true; t?.dispose(); T3 = null; held = null }
  })
  $effect(() => T3?.night(dark)); $effect(() => T3?.year(at === 2 ? year : 0))
  let down = null
  const press = e => { down = { x: e.clientX, y: e.clientY, d: 0, id: e.pointerId }; if (T3?.holding) cv.setPointerCapture(e.pointerId) }
  const move = e => { mouse = { x: e.clientX, y: e.clientY }; if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y; down.d += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY; T3?.turn(dx, dy) } T3?.move(e) }
  const up = e => { if (down && down.d < 8) T3?.click(e); down = null }
  const D = { hidalgo: ['Persona de la nobleza más baja de Castilla, con linaje pero a menudo sin fortuna.', 'Sustantivo'], astillero: ['Percha donde se colgaban las lanzas en las casas nobles.', 'Sustantivo'], adarga: ['Escudo de cuero, de forma ovalada o de corazón.', 'Sustantivo'], rocín: ['Caballo de mala raza, flaco y de poca altura.', 'Sustantivo'], galgo: ['Perro muy veloz, de cuerpo delgado y patas largas, usado para cazar liebres.', 'Sustantivo'] }
  const show = w => { const k = w.toLowerCase(), d = D[k]; card = { word: k, entry: { word: k, senses: d ? [{ pos: d[1], text: d[0] }] : [{ text: 'Dentro de la app verás aquí su definición. En esta muestra prueba con hidalgo, adarga o rocín.' }] } } }
  const demo = el => longPress(el, (x, y) => { const h = wordAt(document, x, y); if (!h) return false; getSelection()?.removeAllRanges(); show(h.word) }).destroy
  const words = 'En un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha mucho tiempo que vivía un hidalgo de los de lanza en astillero, adarga antigua, rocín flaco y galgo corredor.'.split(' ')
  const near = i => { const d = Math.abs(p - i); return moving ? Math.max(0, 1 - d * 3.4) : +(at === i) }
</script>
<svelte:window onscroll={place} onresize={place} onkeydown={e => { if (e.key === 'Escape' && held) T3.back() }} />
<div class={['land', { dark, plain, ready, tibia: warm }]} style:height="{last * STEP * 100 + 100}vh" style:--p={p}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <canvas bind:this={cv} class={{ hot: over, held }} aria-hidden="true" data-listo={ready || undefined} onpointerdown={press} onpointermove={move} onpointerup={up} onpointercancel={() => down = null} onpointerleave={() => { T3?.leave(); over = null }}></canvas>
  <header><a href="#/" aria-label="nnnbook, inicio"><Logo h={30} /></a><span class="row"><button class="pill ico" onclick={() => dark = !dark} aria-label={dark ? 'Encender el día' : 'Apagar la luz'}><svg viewBox="0 0 24 24" width="20" fill="currentColor">{#if dark}<circle cx="12" cy="12" r="5" /><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M4 20l3-3M17 7l3-3" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />{:else}<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z" />{/if}</svg></button><a class="pill solid" href="#/entrar">Entrar</a></span></header>

  {#snippet panel(i, kids)}<section id={STOPS[i][0]} class={['stop', 's' + i, { on: at === i }]} style:--o={near(i)} style:--d={p - i} inert={near(i) < .4 && at !== i} aria-label={STOPS[i][1]}><div class="in">{@render kids()}</div></section>{/snippet}
  {#snippet s0()}<h1>Lee un poco. Todos los días.</h1><p>Tus libros, los que lees y los que leen tus amigos, en un solo estante gigante.</p><div class="row wrap"><a class="pill solid big" href="#/crear">Armar mi estante</a><button class="pill big" onclick={() => go(1)}>Recorrerlo</button></div>{/snippet}
  {#snippet s1()}<h2>Lo pones aquí. Aparece allá.</h2><p>Añade un libro en el celular y ya está en tu PC y en la web, abierto en la misma página.</p><button class="pill solid big" onclick={() => { sent = T3?.send() ?? sent % 4 + 1 }}>{sent >= 4 ? 'Empezar de nuevo' : 'Añadir un libro'}</button>{/snippet}
  {#snippet s2()}<h2><span class="num">{mins}</span> minutos al día, <span class="num">{year}</span> libros al año</h2><label class="desliza"><span>Mueve los minutos y mira cómo se llena</span><input type="range" min="5" max="60" step="5" bind:value={mins} style:--v="{(mins - 5) / 55 * 100}%" aria-label="Minutos al día" /></label>{/snippet}
  {#snippet s3()}<h2>Mantén pulsada una palabra</h2><p class="quijote" {@attach demo}>{#each words as t}{@const w = t.replace(/[.,]/g, '')}{#if D[w]}<span role="button" tabindex="0" onclick={() => show(w)} onkeydown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(w) } }}>{w}</span>{t.slice(w.length)}{:else}{t}{/if}{' '}{/each}</p><p>Su significado sale sin cerrar el libro.</p>{/snippet}
  {#snippet s4()}<h2>Lean juntos, sin spoilers</h2><p>Cada quien se sienta sobre lo que lleva leído. Si alguien comenta más adelante que tú, queda tapado.</p><button class={['nota', { unveiled }]} onclick={() => unveiled = !unveiled} aria-pressed={unveiled}><b>Inés comentó en el 88 %</b><span class="q">«Nunca mires dos veces a la misma ventana del castillo.»</span><span>{unveiled ? 'Volver a tapar' : 'Tocar para destapar'}</span></button>{/snippet}
  {#snippet s5()}<h2>Cada día leído se enciende</h2><p>Un año entero en un muro de cubos. Pasa el dedo o el ratón por encima.</p>{/snippet}
  {#snippet s6()}<h2 class="xl">Falta el tuyo</h2><p>Gratis, en la web, en tu PC y en tu celular.</p><div class="row wrap"><a class="pill solid big" href="#/crear">Armar mi estante</a><a class="pill big" href="#/entrar">Ya tengo cuenta</a></div>{/snippet}
  {#each [s0, s1, s2, s3, s4, s5, s6] as s, i}{@render panel(i, s)}{/each}

  <nav aria-label="Repisas">{#each STOPS as [, n], i}<button style:--k={i} aria-current={at === i ? 'true' : undefined} onclick={() => go(i)}><span>{n}</span></button>{/each}</nav>
  {#if hint && ready && at === 0}<p class="pista">Toca cualquier libro para sacarlo</p>{/if}
  {#if over && !held}<span class="etq" style:left="{mouse.x}px" style:top="{mouse.y}px">{({ gato: 'Gato', planta: 'Planta', globo: 'Globo', lampara: dark ? 'Encender el día' : 'Apagar la luz', nnn: 'nnn' })[over] ?? over}</span>{/if}
  {#if said}<p class="dice" role="status">{said}</p>{/if}
  {#if held}<div class="ficha" role="status"><b>{held.title}</b><span>{held.author}</span>{#if held.line}<q>{held.line}</q>{/if}<span class="row wrap"><button class="pill solid" onclick={() => T3.back()}>Devolver al estante</button><small>Arrástralo para girarlo</small></span></div>{/if}
  <button class="mov" onclick={() => chooseMotion(!moving)}>{moving ? 'Quitar animaciones' : 'Activar animaciones'}</button>
</div>
{#if card}{#key card}<WordCard {...card} onclose={() => card = null} />{/key}{/if}
<style>
  .land { --tx: #2b0b22; --fondo: #ffc6d3; --bt: #2b0b22; --bf: #ffc6d3; position: relative; background: var(--fondo); color: var(--tx); transition: color .6s, background-color .6s; overflow-x: clip; } .dark { --tx: #ffe9d2; --fondo: #210a24; --bt: #ffc53d; --bf: #2b0b22; }
  canvas { position: fixed; inset: 0; width: 100%; height: 100lvh; touch-action: pan-y; opacity: 0; transition: opacity .5s; user-select: none; } .ready canvas { opacity: 1; } .hot { cursor: pointer; } .held { cursor: grab; touch-action: none; } .held:active { cursor: grabbing; }
  header { position: fixed; z-index: 5; inset: 0 0 auto; display: flex; justify-content: space-between; align-items: center; padding: calc(1.1rem + env(safe-area-inset-top)) clamp(1.2rem, 4vw, 3.4rem) 0; pointer-events: none; --v1: #ef4a2d; --v2: #2f55e8; --v3: #0f7a55; } header > * { pointer-events: auto; } header > a { padding: .55rem 1.2rem .75rem; border-radius: 5rem; background: #fff6ec; color: #2b0b22; --v1: #ef4a2d; --v2: #2f55e8; --v3: #0f7a55; }
  .pill { display: inline-flex; align-items: center; justify-content: center; min-height: 2.9rem; padding: .4rem 1.4rem; border-radius: 5rem; font-weight: 700; text-decoration: none; background: #fff6ec; color: #2b0b22; transition: transform .35s var(--spring), background-color .2s; } .pill.solid { background: var(--bt); color: var(--bf); } .pill.big { min-height: 3.6rem; padding-inline: 1.9rem; font-size: 1.12rem; } .pill:active { transform: scale(.94); } .ico { padding: 0; width: 2.9rem; } @media (hover: hover) { .pill:hover { transform: translateY(-3px) rotate(-1.2deg); } }
  .stop { position: fixed; z-index: 2; inset: 0; display: grid; align-items: center; padding: 6rem clamp(1.2rem, 4vw, 3.4rem) 5rem; pointer-events: none; opacity: var(--o); visibility: hidden; } .stop.on { visibility: visible; }
  /* Mientras carga, cada panel se dibuja una vez casi transparente: así el primer vuelo no da un tirón */
  .tibia .stop:not(.on) { visibility: visible; opacity: .004; } .tibia .stop:not(.on) .in { transform: rotate(-2deg); }
  .in { display: grid; gap: 1.3rem; justify-items: start; width: min(37vw, 33rem); padding: clamp(1.5rem, 2.4vw, 2.4rem); border-radius: 2rem; background: var(--c); color: var(--k); transform: translateY(calc(var(--d) * -34vh)) rotate(calc(var(--d) * -5deg)); font-size: 1.14rem; line-height: 1.45; } .on .in > :global(*) { pointer-events: auto; }
  .in h2 { font-size: clamp(2.3rem, 4.1vw, 4.1rem); line-height: .94; letter-spacing: -.045em; }
  .s0 .in, .s6 .in { background: none; padding: 0; color: var(--tx); width: min(43vw, 46rem); --c: none; } .s0 h1, .xl { font-size: clamp(3.2rem, 6.3vw, 8rem) !important; line-height: .86 !important; letter-spacing: -.055em !important; } .s0 p, .s6 p { font-size: 1.28rem; max-width: 30ch; }
  .s1 { --c: #ffc53d; --k: #2b0b22; } .s2 { --c: #2f55e8; --k: #fff3e2; --bt: #ffc53d; --bf: #2b0b22; } .s3 { --c: #fff1dc; --k: #2b0b22; } .s4 { --c: #0f7a55; --k: #fff3e2; } .s5 { --c: #6b1d4e; --k: #ffe3ea; } .s1, .s3 { --bt: #2b0b22; --bf: #fff3e2; }
  .desliza { width: 100%; display: grid; gap: .6rem; font-weight: 600; } .desliza input { --ribbon: #ffc53d; --line: rgb(255 255 255 / .28); --surface: #2f55e8; height: 3.2rem; } .num { font-variant-numeric: tabular-nums; }
  .quijote { font: 400 clamp(1.1rem, 1.5vw, 1.35rem) / 1.55 var(--read); user-select: none; -webkit-user-select: none; touch-action: pan-y; } .quijote [role=button] { cursor: pointer; background: #ffc53d; border-radius: .3em; padding: .05em .25em; }
  .nota { display: grid; gap: .5rem; width: 100%; padding: 1.1rem 1.3rem; background: #fff1dc; color: #2b0b22; border-radius: 1.2rem; transition: transform .35s var(--spring); } .nota:active { transform: scale(.97); } .q { font: italic 400 1.15rem / 1.4 var(--read); filter: blur(7px); transition: filter .4s var(--out); } .unveiled .q { filter: none; } .nota > :last-child { font-weight: 700; font-size: .95rem; }
  /* La navegación es una fila de lomos: el de donde estás sobresale */
  nav { position: fixed; z-index: 5; left: 50%; bottom: calc(1rem + env(safe-area-inset-bottom)); translate: -50%; display: flex; align-items: flex-end; gap: 3px; padding: 0 .6rem .5rem; } nav::after { content: ''; position: absolute; inset: auto 0 0; height: .5rem; border-radius: 1rem; background: #2b0b22; } .dark nav::after { background: #ef4a2d; }
  nav button { position: relative; width: 1.7rem; height: 2.5rem; border-radius: .3rem .3rem 0 0; background: #ef4a2d; transform-origin: 50% 100%; transition: height .45s var(--spring); } nav button:nth-child(2) { background: #ffc53d; } nav button:nth-child(3) { background: #2f55e8; } nav button:nth-child(4) { background: #fff1dc; } nav button:nth-child(5) { background: #0f7a55; } nav button:nth-child(6) { background: #6b1d4e; } nav button:nth-child(7) { background: #ff7a2f; } nav button[aria-current] { height: 3.8rem; } nav button::after { content: ''; position: absolute; inset: -.6rem -2px 0; }
  nav span { position: absolute; left: 50%; bottom: calc(100% + .5rem); translate: -50%; padding: .25rem .8rem; border-radius: 2rem; background: #2b0b22; color: #fff3e2; font-size: .88rem; font-weight: 700; white-space: nowrap; opacity: 0; transition: opacity .2s; pointer-events: none; } nav button:focus-visible span { opacity: 1; } @media (hover: hover) { nav button:hover { height: 3.3rem; } nav button:hover span { opacity: 1; } }
  .etq { position: fixed; z-index: 6; translate: 1rem -2.6rem; padding: .3rem .9rem; border-radius: 2rem; background: #2b0b22; color: #fff3e2; font-weight: 700; font-size: .95rem; pointer-events: none; white-space: nowrap; }
  .dice, .pista { position: fixed; z-index: 6; right: clamp(1.2rem, 4vw, 3.4rem); bottom: 1.6rem; padding: .7rem 1.3rem; border-radius: 2rem; background: #fff6ec; color: #2b0b22; font-weight: 700; pointer-events: none; animation: sube .5s var(--spring); } .dice { bottom: 5.4rem; } @keyframes sube { from { transform: translateY(1.5rem); opacity: 0; } }
  .ficha { position: fixed; z-index: 7; right: clamp(1.2rem, 4vw, 3.4rem); bottom: 6rem; width: min(22rem, calc(100vw - 2.4rem)); display: grid; gap: .35rem; padding: 1.4rem 1.5rem; border-radius: 1.6rem; background: #fff6ec; color: #2b0b22; animation: sube .5s var(--spring); } .ficha b { font: 800 1.9rem / 1 var(--display); letter-spacing: -.04em; } .ficha q { font: italic 400 1.1rem / 1.4 var(--read); margin: .5rem 0; } .ficha .row { margin-top: .6rem; } .ficha .solid { --bt: #ef4a2d; --bf: #2b0b22; }
  .mov { position: fixed; z-index: 5; left: clamp(1.2rem, 4vw, 3.4rem); bottom: 1.5rem; font-size: .88rem; font-weight: 600; min-height: 2.3rem; padding: .2rem 1rem; border-radius: 3rem; background: #fff6ec; color: #2b0b22; }
  .plain .in { box-shadow: 0 0 0 100vmax var(--c); }
  @media (max-width: 859px), (max-aspect-ratio: 4/5) {
    .stop { align-items: start; padding: calc(5rem + env(safe-area-inset-top)) 1rem 0; } .in { width: 100%; padding: 1.3rem 1.4rem; gap: .85rem; font-size: 1.02rem; line-height: 1.38; border-radius: 1.6rem; } .in h2 { font-size: clamp(1.9rem, 9vw, 2.7rem); } .s0 .in, .s6 .in { width: 100%; padding: 0 .3rem; } .s0 h1, .xl { font-size: clamp(3.1rem, 16vw, 5.4rem) !important; } .s0 p, .s6 p { font-size: 1.08rem; } .pill.big { min-height: 3.1rem; padding-inline: 1.4rem; font-size: 1rem; } .quijote { font-size: 1.02rem; line-height: 1.5; }
    .mov { position: absolute; bottom: auto; top: calc(100svh - 7rem); left: 0; right: 0; text-align: center; display: none; } .s6.on ~ .mov { display: block; position: fixed; width: max-content; margin-inline: auto; } .pista { right: 50%; translate: 50%; bottom: 5.6rem; white-space: nowrap; font-size: .92rem; padding: .5rem 1.1rem; } .ficha { left: 1.2rem; bottom: 5.6rem; width: auto; } .etq { display: none; }
  }
  @media (max-height: 640px) and (min-width: 860px) { .in { gap: .8rem; font-size: 1rem; } .in h2 { font-size: 2.3rem; } .s0 h1, .xl { font-size: 4.4rem !important; } }
</style>
