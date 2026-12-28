<script>
  import Logo from '../ui/Logo.svelte'
  import Mark from '../ui/Mark.svelte'
  import Stage from '../ui/Stage.svelte'
  import Cover from '../ui/Cover.svelte'
  import Avatar from '../ui/Avatar.svelte'
  import Activity from '../ui/Activity.svelte'
  import WordCard from '../ui/WordCard.svelte'
  import { longPress, wordAt } from '../lib/words.js'
  import { addDays, hash, today } from '../lib/format.js'
  import { calm, clamp, scrub, span } from '../lib/motion.js'
  // La página es una tarde: arriba hay sol, al final es de noche y sigues leyendo.
  const still = calm()
  let p = $state(0), read = $state(still ? 1 : 0), year = $state(still ? 1 : 0), you = $state(still ? .5 : .2), drift = $state(.5), night = $state(false), card = $state(null), tapped = $state(-1), wide = $state(innerWidth > 859)
  const mins = $derived(still ? 14 : Math.round(span(p, .3, .56) * 20)), a = $derived(1 - span(p, .1, .2)), b = $derived(still ? 1 : span(p, .22, .32) * (1 - span(p, .56, .64))), c = $derived(span(p, .66, .76))
  const chap = $derived(p < .2 ? 0 : p < .62 ? 1 : 2)
  const view = $derived.by(() => {
    const open = [0, 0, 0]; if (tapped >= 0) open[tapped] = .8
    if (chap === 0) return { frame: 'all', part: 0, zoom: wide ? 1 : 1.08, shift: wide ? [0, -.11] : [0, -.13], thick: [.75, .75, .75], open: open.map((o, i) => o || .13 + i * .035 + p), yaw: -.3 + p * .5, pitch: .13, sun: .2 + p * .4, night: 0 }
    if (chap === 1) return { frame: 'first', part: 1, zoom: wide ? .8 : .72, shift: wide ? [.22, 0] : [0, -.16], thick: [mins / 20, .75, .75], open: [open[0] || .1, 0, 0], yaw: -.75 + p * .5, pitch: .16, sun: .35 + p * .35, night: 0 }
    return { frame: 'trio', part: 1, zoom: wide ? .56 : .86, shift: wide ? [.23, 0] : [0, -.17], thick: [1, .6, .3], open: open.map((o, i) => o || span(p, .74 + i * .05, .9 + i * .04) * (.5 - i * .1)), yaw: -.35 + (p - .62) * .9, pitch: .2, sun: .6 + p * .3, night: span(p, .75, 1) * .8 }
  })
  const D = {
    hidalgo: ['Persona de la nobleza más baja de Castilla, con linaje pero a menudo sin fortuna.', 'Sustantivo'], astillero: ['Percha donde se colgaban las lanzas en las casas nobles.', 'Sustantivo'], adarga: ['Escudo de cuero, de forma ovalada o de corazón.', 'Sustantivo'],
    rocín: ['Caballo de mala raza, flaco y de poca altura.', 'Sustantivo'], galgo: ['Perro muy veloz, de cuerpo delgado y patas largas, usado para cazar liebres.', 'Sustantivo'], corredor: ['Que corre mucho.', 'Adjetivo'], flaco: ['De pocas carnes.', 'Adjetivo'], lanza: ['Arma formada por un asta larga con una punta de hierro.', 'Sustantivo'],
  }
  const show = w => { const k = w.toLowerCase(), d = D[k]; card = { word: k, entry: d ? { word: k, senses: [{ pos: d[1], text: d[0] }] } : { word: k, senses: [{ text: 'Dentro de la app verás aquí su definición. En esta muestra prueba con hidalgo, adarga o rocín.' }] } } }
  const demo = el => { const lp = longPress(el, (x, y) => { const h = wordAt(document, x, y); if (!h) return false; getSelection()?.removeAllRanges(); show(h.word) }); return lp.destroy }
  const text = 'En un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha mucho tiempo que vivía un hidalgo de los de lanza en astillero, adarga antigua, rocín flaco y galgo corredor.'.split(' ')
  const sample = Array.from({ length: 365 }, (_, i) => { const d = addDays(today(), i - 364), h = hash('n' + i * 7), grow = i / 365; return h % 100 < 38 + grow * 50 ? [d, 300 + (h >> 7) % 1500 + grow * 900, 20] : null }).filter(Boolean)
  const T = [['Don Quijote', 'Miguel de Cervantes'], ['Niebla', 'Miguel de Unamuno'], ['Emma', 'Jane Austen'], ['Drácula', 'Bram Stoker'], ['Marianela', 'Benito Pérez Galdós'], ['Frankenstein', 'Mary Shelley'], ['Moby Dick', 'Herman Melville'], ['Doña Bárbara', 'Rómulo Gallegos'], ['Persuasión', 'Jane Austen'], ['Azul', 'Rubén Darío'], ['María', 'Jorge Isaacs'], ['La Regenta', 'Clarín'], ['Martín Rivas', 'Alberto Blest Gana'], ['Cumbres Borrascosas', 'Emily Brontë'], ['Los pazos de Ulloa', 'Emilia Pardo Bazán'], ['El matadero', 'Esteban Echeverría'], ['Jane Eyre', 'Charlotte Brontë'], ['Walden', 'Henry David Thoreau']].map(([title, author]) => ({ title, author }))
</script>
<svelte:window onresize={() => wide = innerWidth > 859} />
<div class={['tint land', { night }]}>
  <header class={['top', { solid: p >= 1 }]}><a href="#/" class="lg" style:opacity={still ? 1 : 1 - a}><Logo h={26} /></a><a class="btn" href="#/entrar">Entrar</a></header>

  <div class="tale" {@attach scrub(v => { p = still ? 0 : v; if (v > .12) tapped = -1 }, { pin: true })}><div class="pin">
    <div class="sky" style:opacity={1 - c * .55}></div><i class="sun" style:transform="translate3d({p * -22}vw, {p * 46}vh, 0)"></i>
    <div class="st"><Stage word {view} onpick={i => tapped = tapped === i ? -1 : i} /></div>
    <section class="c0" style:opacity={a} inert={a < .3}><h1>Lee un poco. Todos los días.</h1><div><p>Un lugar tranquilo para tus libros, tu rato de lectura y lo que van leyendo tus amigos.</p><div class="row wrap"><a class="btn main" href="#/crear">Empezar a leer</a><a class="link" href="#/entrar">Ya tengo cuenta</a></div></div></section>
    {#if !still}<section class="side" style:opacity={b} inert={b < .3}><h2>Cada minuto pone una hoja</h2><p class="big num">{mins} <small>de 20 minutos</small></p><p>Eliges cuánto quieres leer al día. El tiempo se cuenta solo mientras lees, y tu tomo va engordando.</p></section>
    <section class="side" style:opacity={c} inert={c < .3}><h2>Tres tomos que escribes leyendo</h2><p>El primero es tu día. El segundo, tu semana. El tercero, el año entero. Tócalos y se abren.</p></section>{/if}
  </div></div>

  <section class="quij" {@attach scrub(v => { if (!still) read = clamp((v - .2) / .42) })}>
    <p class="quijote" {@attach demo}>{#each text as t, i}{@const w = t.replace(/[.,]/g, '')}{@const on = clamp(read * text.length - i + 1, .16, 1)}{#if D[w]}<span role="button" tabindex="0" style:opacity={on} onclick={() => show(w)} onkeydown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(w) } }}>{w}</span>{#if t.length > w.length}<span class="w" style:opacity={on}>{t.slice(w.length)}</span>{/if}{:else}<span class="w" style:opacity={on}>{t}</span>{/if}{' '}{/each}</p>
    <div class="note"><h2>Mantén pulsada una palabra</h2><p>Aparece su definición y sigues leyendo, sin salir del libro. Pruébalo aquí con <button class="link" onclick={() => show('adarga')}>adarga</button>.</p></div></section>

  <section class="year" {@attach scrub(v => { night = v > .3; if (!still) year = clamp((v - .24) / .3) })}><div class="mid"><h2 class="xl">Un año se enciende día por día</h2><p>Cada cuadro es un día. Mientras más lees, más intenso su color. Pasa por encima o toca uno.</p></div><div class="cal"><Activity title="Un año de ejemplo" days={sample} reveal={year} /></div></section>

  <section class="pals" {@attach scrub(v => { if (!still) you = clamp(.2 + (v - .25) * 1.15, .2, .74) })}><div class="mid"><h2 class="xl">Lean juntos, sin que te cuenten el final</h2><p>Ves por dónde va cada quien. Lo que hablan de una parte a la que no has llegado queda velado hasta que llegas.</p></div>
    <div class="race"><div class="talk" class:open={you >= .62} style:left="62%"><Avatar user={{ name: 'Ana', color: 1 }} size={38} /><p>«Nunca mires dos veces a la misma ventana del castillo.»</p></div>
      <div class="line"><i style:transform="scaleX({you})"></i></div><b class="pin2" style:left="62%">Ana</b><b class="pin2 me num" style:left="{you * 100}%">Tú, {Math.round(you * 100)} %</b></div></section>

  <section class="lib" {@attach scrub(v => { if (!still) drift = v })}><div class="mid"><h2 class="xl">Tus libros te siguen a todas partes</h2><p>Sube tus EPUB, PDF, MOBI o DOCX, busca los que tienes en papel o trae tu historial de Goodreads. Lo que añades en un dispositivo aparece en los demás.</p></div>
    <div class="rows" inert aria-hidden="true">{#each [T.slice(0, 9), T.slice(9)] as r, k}<div class="r" style:transform="translate3d({k ? -28 + drift * 22 : -4 - drift * 22}%, 0, 0)">{#each [...r, ...r.slice(0, 5)] as t}<span><Cover book={t} /></span>{/each}</div>{/each}</div></section>

  <section class="end"><Mark size={230} /><h2 class="xl">Esta noche, veinte minutos</h2><a class="btn main" href="#/crear">Crear cuenta</a></section>
</div>
{#if card}{#key card}<WordCard {...card} onclose={() => card = null} />{/key}{/if}
<style>
  .land { background: var(--bg); color: var(--ink); --bg: #f6e9e4; --ink: #3b2138; --ribbon: #a3305c; --lift: white; --lift-by: 60%; transition: background-color .55s, color .35s; } .night { --bg: #1f1629; --ink: #f6e6dd; --ribbon: #f391a6; --lift-by: 7%; }
  .top { position: fixed; inset: 0 0 auto; z-index: 20; display: flex; justify-content: space-between; align-items: center; padding: calc(.9rem + env(safe-area-inset-top)) var(--gutter); pointer-events: none; } .solid { background: color-mix(in oklab, var(--bg), transparent 14%); backdrop-filter: blur(14px); } .top a { pointer-events: auto; } .top .btn { background: var(--ink); color: var(--on-ink); }
  .tale { height: 430vh; } :global([data-motion=soft]) .tale { height: auto; } .pin { position: sticky; top: 0; height: 100svh; overflow: clip; } .sky { position: absolute; inset: 0; background: linear-gradient(#aebfe2, #d9c3d3 34%, #f3c6b4 62%, #f6e9e4 88%); }
  .sun { position: absolute; right: 12vw; top: 12vh; width: clamp(6rem, 13vw, 12rem); aspect-ratio: 1; border-radius: 50%; background: #fff1d4; box-shadow: 0 0 9rem 5rem rgb(255 226 180 / .55); } .st { position: absolute; inset: 0; }
  .pin section { position: absolute; } .c0 { inset: auto var(--gutter) clamp(1.6rem, 5vh, 4rem); display: grid; gap: 1.2rem 3rem; pointer-events: none; } .c0 a { pointer-events: auto; } .c0 h1 { font-size: clamp(2.5rem, 1.4rem + 4.3vw, 5.2rem); line-height: 1; } .c0 p { max-width: 38ch; font-size: 1.15rem; margin-bottom: 1.2rem; }
  .side { left: var(--gutter); top: 50%; translate: 0 -50%; width: min(29rem, 40vw); display: grid; gap: 1.2rem; font-size: 1.15rem; pointer-events: none; } .side h2 { font-size: clamp(2.1rem, 1.2rem + 3vw, 3.9rem); line-height: 1.04; } .big { font: 400 clamp(3.4rem, 7vw, 6rem) / 1 var(--display); color: var(--ribbon); } .big small { font-size: 1.4rem; color: var(--ink); }
  .xl { font-size: clamp(2.2rem, 1.3rem + 3.2vw, 4.2rem); line-height: 1.04; } .mid { max-width: 44rem; display: grid; gap: 1.2rem; font-size: 1.15rem; } .mid p { max-width: 50ch; }
  .land > section { padding: clamp(5.5rem, 11vw, 9.5rem) var(--gutter); overflow-x: clip; }
  .quij { display: grid; gap: 3.5rem; } .quijote { font: 400 clamp(1.75rem, 1rem + 3.2vw, 4rem) / 1.32 var(--read); max-width: 24em; letter-spacing: -.01em; user-select: none; -webkit-user-select: none; touch-action: pan-y; } .quijote span { } .quijote [role=button] { cursor: pointer; border-radius: .2em; background: var(--mark); color: #3b2138; padding: 0 .12em; margin: 0 -.12em; } .note { justify-self: end; max-width: 27rem; display: grid; gap: .7rem; font-size: 1.1rem; }
  .year { display: grid; gap: clamp(2.5rem, 6vw, 5rem); } .cal { max-width: 76rem; min-width: 0; }
  .race { position: relative; margin: clamp(11rem, 18vw, 14rem) 0 3rem; max-width: 76rem; } .line { height: .8rem; border-radius: 1rem; background: var(--line); overflow: hidden; } .line i { display: block; height: 100%; background: var(--ribbon); transform-origin: 0 0; border-radius: inherit; }
  .pin2 { position: absolute; top: 1.6rem; translate: -50%; white-space: nowrap; } .pin2::before { content: ''; position: absolute; left: 50%; bottom: calc(100% + .3rem); width: 1.5rem; height: 1.5rem; translate: -50%; border-radius: 26% 50% 26% 26%; background: #eb9a52; } .me { top: 3.4rem; color: var(--ribbon); } .me::before { bottom: calc(100% + 2.1rem); background: var(--ribbon); outline: 4px solid var(--bg); }
  .talk { position: absolute; bottom: calc(100% + 1.4rem); translate: -50%; width: min(20rem, 72vw); display: flex; gap: .8rem; align-items: center; padding: 1rem 1.2rem; border-radius: var(--page-lg); background: var(--sunk); } .talk p { filter: blur(7px); opacity: .7; transition: filter .6s var(--out), opacity .6s; } .talk.open p { filter: none; opacity: 1; }
  .lib .mid { margin-bottom: 4rem; } .rows { margin-inline: calc(var(--gutter) * -1); display: grid; gap: 1.8rem; } .r { display: flex; gap: 1.8rem; width: max-content; will-change: transform; } .r span { width: clamp(7rem, 13vw, 11.5rem); }
  .end { display: grid; justify-items: center; text-align: center; gap: 2rem; min-height: 80svh; align-content: center; }
  @media (min-width: 860px) { .c0 { grid-template-columns: 1.3fr 1fr; align-items: end; } }
  @media (max-width: 859px) { .side { top: auto; bottom: 5vh; translate: none; width: auto; right: var(--gutter); gap: .7rem; font-size: 1.05rem; } .talk { translate: -62%; } .sun { right: 6vw; top: 9vh; } .c0 p { font-size: 1.05rem; } }
</style>
