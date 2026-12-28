<script>
  import Logo from '../ui/Logo.svelte'
  import Tomo from '../ui/Tomo.svelte'
  import Cover from '../ui/Cover.svelte'
  import Avatar from '../ui/Avatar.svelte'
  import Range from '../ui/Range.svelte'
  import Spine from '../ui/Spine.svelte'
  import WordCard from '../ui/WordCard.svelte'
  import { longPress, wordAt } from '../lib/words.js'
  // Todo el movimiento sale de dos cosas: por dónde va la página y dónde está el puntero.
  let y = $state(0), h = $state(800), lean = $state(0), drop = $state(0), card = $state(null), mins = $state(8)
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const pass = $derived(calm ? 0 : Math.min(1, y / (h * .8)))
  let secs = $state([0, 0, 0]), els = []
  const measure = () => { y = scrollY; h = innerHeight; secs = els.map(e => { if (!e) return 0; const r = e.getBoundingClientRect(); return calm ? .6 : Math.max(0, Math.min(1, (h * .92 - r.top) / (h * .85))) }) }
  $effect(() => {
    measure()
    if (calm) { drop = 1; return }
    const t0 = performance.now(); let id
    const run = t => { drop = Math.min(1, (t - t0) / 1500); if (drop < 1) id = requestAnimationFrame(run) }
    id = requestAnimationFrame(run)
    return () => cancelAnimationFrame(id)
  })
  const ease = t => 1 - (1 - Math.max(0, Math.min(1, t))) ** 4
  const fall = i => ease((drop * 1.5 - i * .16) / .9)
  const D = {
    hidalgo: ['Persona de la nobleza más baja de Castilla, con linaje pero a menudo sin fortuna.', 'Sustantivo'], astillero: ['Percha donde se colgaban las lanzas en las casas nobles.', 'Sustantivo'], adarga: ['Escudo de cuero, de forma ovalada o de corazón.', 'Sustantivo'],
    rocín: ['Caballo de mala raza, flaco y de poca altura.', 'Sustantivo'], galgo: ['Perro muy veloz, de cuerpo delgado y patas largas, usado para cazar liebres.', 'Sustantivo'], corredor: ['Que corre mucho.', 'Adjetivo'], flaco: ['De pocas carnes.', 'Adjetivo'], lanza: ['Arma formada por un asta larga con una punta de hierro.', 'Sustantivo'],
  }
  const show = w => { const k = w.toLowerCase(), d = D[k]; card = { word: k, entry: d ? { word: k, senses: [{ pos: d[1], text: d[0] }] } : { word: k, senses: [{ text: 'Dentro de la app verás aquí su definición. En esta muestra prueba con hidalgo, adarga o rocín.' }] } } }
  const demo = el => { const lp = longPress(el, (x, y) => { const h = wordAt(document, x, y); if (!h) return false; getSelection()?.removeAllRanges(); show(h.word) }); return lp.destroy }
  const text = ['En un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha mucho tiempo que vivía un ', '*hidalgo', ' de los de ', '*lanza', ' en ', '*astillero', ', ', '*adarga', ' antigua, ', '*rocín', ' flaco y ', '*galgo', ' corredor.']
  const shelf = [['Don Quijote', 1100, .4], ['La Regenta', 700, 1], ['Niebla', 220, 1], ['Martín Rivas', 480, 1], ['Emma', 420, 0], ['Drácula', 460, .62], ['Marianela', 230, 1], ['María', 330, 1], ['Frankenstein', 280, 0], ['Moby Dick', 820, .2], ['Doña Bárbara', 400, 1], ['Persuasión', 300, 0], ['Los pazos de Ulloa', 380, 1], ['Azul', 160, 1]]
</script>
<svelte:window onscroll={measure} onresize={measure} onpointermove={e => { if (e.pointerType === 'mouse' && !calm) lean = (e.clientX / innerWidth - .5) * 2 }} />
<div class="wall hero">
  <header class="row"><Logo h={24} /><a class="btn" href="#/entrar">Entrar</a></header>
  <div class="name" aria-hidden="true">
    {#each ['var(--v1)', 'var(--v2)', 'var(--v3)'] as c, i}<span class="n" style:transform="translateY({(1 - fall(i)) * -70}vh) rotate({(1 - fall(i)) * (i - 1) * 16}deg)"><Tomo cloth={c} gilt={i === 0 ? '#17382f' : i === 2 ? '#fff3cf' : 'var(--brass)'} thick={.35 + fall(i) * .65} yaw={24 + lean * 12} open={Math.max(0, Math.min(1, pass * 1.7 - i * .3)) * .5} /></span>{/each}
    <span class="word" style:opacity={ease((drop - .55) / .45)}>book</span>
  </div>
  <div class="board"></div>
</div>
<section class="open"><h1>Lee un poco. Todos los días.</h1><div class="stack"><p>Tu biblioteca, un lector para tus libros y lo que van leyendo tus amigos. En el celular, en el PC y en la web.</p><div class="row wrap"><a class="btn main" href="#/crear">Empezar a leer</a><a class="link" href="#/entrar">Ya tengo cuenta</a></div></div></section>

<section class="vol a" bind:this={els[0]}><div class="book"><Tomo cloth="var(--ink)" thick={mins / 20} yaw={26} leaves={20} open={secs[0] * .16} /></div>
  <div class="txt stack"><h2>Cada minuto pone una hoja</h2><p>Eliges cuánto quieres leer al día. Mientras lees, tu tomo engorda; cuando está completo, cumpliste. Pruébalo:</p>
    <label class="try"><span class="num">{mins} de 20 minutos</span><Range bind:value={mins} min={0} max={20} label="Minutos leídos en la muestra" /></label><p class="soft">{mins >= 20 ? 'Meta de hoy cumplida.' : mins ? 'El tiempo se cuenta solo mientras lees en la app.' : 'Un tomo sin hojas. Todo empieza así.'}</p></div></section>

<section class="wall quij" bind:this={els[1]}><div class="txt stack"><h2>Mantén pulsada una palabra</h2><p>Si no la conoces, aparece su ficha con la definición y sigues leyendo sin salir del libro. Aquí también funciona.</p></div>
  <p class="quijote" {@attach demo}>{#each text as t}{#if t[0] === '*'}<span role="button" tabindex="0" onclick={() => show(t.slice(1))} onkeydown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(t.slice(1)) } }}>{t.slice(1)}</span>{:else}{t}{/if}{/each}</p></section>

<section class="vol pals" bind:this={els[2]}><div class="txt stack"><h2>Lee acompañado, sin que te cuenten el final</h2><p>Mira por qué página van tus amigos y qué comentan. Lo que habla de una parte a la que no has llegado se tapa solo.</p>
    <div class="sample" aria-label="Ejemplo de actividad"><p class="row"><Avatar user={{ name: 'Ana', color: 2 }} /> <span><b>Ana</b> comentó <b>Drácula</b></span></p><p class="veil">Habla del 62 %. Tú vas por el 40 %.</p></div></div>
  <div class="pair"><div class="cv" style:transform="rotate({-7 + secs[2] * 5}deg)"><Cover book={{ title: 'Drácula', author: 'Bram Stoker', progress: .4 }} /><b>Tú</b></div><div class="cv" style:transform="rotate({9 - secs[2] * 5}deg)"><Cover book={{ title: 'Drácula', author: 'Bram Stoker', progress: .62 }} /><b>Ana</b></div></div></section>

<section class="wall lib"><div class="txt stack"><h2>Un estante para todo lo que has leído</h2><p>Sube tus EPUB, PDF, MOBI o DOCX, busca los libros en papel o trae tu historial de Goodreads. Lo que añades en un dispositivo aparece en los demás.</p></div>
  <div class="shelf" inert aria-hidden="true">{#each shelf as [title, pages, progress], i}<Spine book={{ title, author: '', pages, progress, status: 'reading' }} {i} last={i === shelf.length - 1} />{/each}</div><div class="board"></div></section>

<section class="end"><h2>El primer tomo está en blanco</h2><a class="btn main" href="#/crear">Crear cuenta</a></section>
<footer><Logo h={20} /><span class="soft">Lee un poco. Todos los días.</span></footer>
{#if card}{#key card}<WordCard {...card} onclose={() => card = null} />{/key}{/if}
<style>
  section { padding: clamp(5rem, 11vw, 10rem) var(--gutter); } h2 { font-size: clamp(2rem, 1.300rem + 2.900vw, 3.800rem); max-width: 17ch; } section p { max-width: 44ch; font-size: 1.200rem; }
  .hero { min-height: min(84svh, 62rem); display: grid; grid-template: auto 1fr auto / minmax(0, 1fr); overflow: clip; } header { justify-content: space-between; padding: calc(1rem + env(safe-area-inset-top)) var(--gutter); position: relative; z-index: 2; }
  /* El nombre es la ilustración: tres tomos y cuatro letras sobre la misma tabla */
  .name { display: flex; align-items: baseline; align-self: end; padding-inline: var(--gutter); font-size: min(16vw, 46svh, 21rem); line-height: 0; } .n { flex: none; width: .815em; margin-right: -.06em; transform-origin: 30% 100%; } .n :global(svg) { overflow: visible; } .word { font: 400 1.420em / 0 var(--display); margin-left: .1em; letter-spacing: -.02em; }
  .open { display: grid; gap: 2rem; padding-block: clamp(2.500rem, 5vw, 4.500rem) clamp(4rem, 8vw, 7rem); } .open h1 { font-size: clamp(2.500rem, 1.500rem + 4vw, 5rem); max-width: 12ch; line-height: 1.05; }
  .vol { display: grid; gap: 3rem; align-items: center; } .txt { gap: 1.300rem; } .book { width: min(62vw, 21rem); margin-inline: auto; } .try { display: grid; gap: .3rem; max-width: 24rem; font: 400 1.500rem var(--display); }
  .quij { display: grid; gap: 3rem; } .quijote { font: 400 clamp(1.600rem, 1rem + 2.500vw, 2.900rem) / 1.420 var(--read); max-width: 27ch; user-select: none; -webkit-user-select: none; touch-action: pan-y; } .quijote span { cursor: pointer; background: linear-gradient(var(--brass), var(--brass)) 0 92% / 100% 2px no-repeat; transition: background-size .3s, color .2s; } .quijote span:hover { background-size: 100% 90%; color: #17382f; }
  .veil { background: var(--sunk); padding: .9rem 1.100rem; font-size: 1.050rem; } .sample { display: grid; gap: .8rem; max-width: 26rem; margin-top: 1rem; } .pair { display: flex; justify-content: center; gap: clamp(1.500rem, 5vw, 4rem); } .cv { width: clamp(8rem, 21vw, 15rem); text-align: center; display: grid; gap: .8rem; }
  .lib { padding-inline: 0; padding-bottom: 0; } .lib .txt { padding-inline: var(--gutter); } .shelf { display: flex; align-items: flex-end; gap: 3px; padding: 4rem var(--gutter) 0; zoom: 1.25; overflow: clip; }
  .end { display: grid; justify-items: center; gap: 1.800rem; text-align: center; } footer { display: flex; flex-wrap: wrap; gap: .6rem 1.500rem; align-items: baseline; justify-content: space-between; padding: 1.500rem var(--gutter) calc(1.500rem + env(safe-area-inset-bottom)); border-top: 1px solid var(--line); }
  @media (min-width: 900px) { .open { grid-template-columns: 1.300fr 1fr; align-items: end; } .vol { grid-template-columns: 1fr 1.100fr; gap: 6rem; } .pals { grid-template-columns: 1.150fr 1fr; } .quij { grid-template-columns: 1fr 1.500fr; align-items: center; } }
  @media (max-width: 699px) { .hero { min-height: 62svh; } }
</style>
