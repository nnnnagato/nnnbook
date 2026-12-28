<script>
  // La portada es un solo mueble. Se baja repisa a repisa y en cada una hay algo que se puede tocar.
  import Logo from '../ui/Logo.svelte'
  import Balda from '../ui/Balda.svelte'
  import Lomo from '../ui/Lomo.svelte'
  import Objeto from '../ui/Objeto.svelte'
  import Marco from '../ui/Marco.svelte'
  import Cover from '../ui/Cover.svelte'
  import Activity from '../ui/Activity.svelte'
  import WordCard from '../ui/WordCard.svelte'
  import Recorrido from '../ui/Recorrido.svelte'
  import { longPress, wordAt } from '../lib/words.js'
  import { addDays, hash, today } from '../lib/format.js'
  import { booksInYear } from '../lib/shelf.js'
  import { calm } from '../lib/motion.js'
  import { M, chooseMotion, moves } from '../lib/moving.svelte.js'
  import { APP_THEMES, themeVars } from '../lib/themes.js'
  let lamp = $state(true), mins = $state(20), card = $state(null), sent = $state(1), landed = $state([1, 1, 1]), unveiled = $state(false)
  const vars = $derived(Object.entries(themeVars(APP_THEMES[lamp ? 'noche' : 'roble'])).map(([k, v]) => `--${k}:${v}`).join(';'))
  const D = {
    hidalgo: ['Persona de la nobleza más baja de Castilla, con linaje pero a menudo sin fortuna.', 'Sustantivo'], astillero: ['Percha donde se colgaban las lanzas en las casas nobles.', 'Sustantivo'], adarga: ['Escudo de cuero, de forma ovalada o de corazón.', 'Sustantivo'],
    rocín: ['Caballo de mala raza, flaco y de poca altura.', 'Sustantivo'], galgo: ['Perro muy veloz, de cuerpo delgado y patas largas, usado para cazar liebres.', 'Sustantivo'], corredor: ['Que corre mucho.', 'Adjetivo'], flaco: ['De pocas carnes.', 'Adjetivo'], lanza: ['Arma formada por un asta larga con una punta de hierro.', 'Sustantivo'],
  }
  const show = w => { const k = w.toLowerCase(), d = D[k]; card = { word: k, entry: d ? { word: k, senses: [{ pos: d[1], text: d[0] }] } : { word: k, senses: [{ text: 'Dentro de la app verás aquí su definición. En esta muestra prueba con hidalgo, adarga o rocín.' }] } } }
  const demo = el => { const lp = longPress(el, (x, y) => { const h = wordAt(document, x, y); if (!h) return false; getSelection()?.removeAllRanges(); show(h.word) }); return lp.destroy }
  const text = 'En un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha mucho tiempo que vivía un hidalgo de los de lanza en astillero, adarga antigua, rocín flaco y galgo corredor.'.split(' ')
  const T = [['Don Quijote', 863], ['Niebla', 280], ['Emma', 470], ['Drácula', 418], ['Marianela', 240], ['Frankenstein', 280], ['Moby Dick', 640], ['Doña Bárbara', 350], ['Persuasión', 250], ['Azul', 180], ['María', 330], ['La Regenta', 800], ['Martín Rivas', 420], ['Cumbres Borrascosas', 400], ['Los pazos de Ulloa', 310], ['El matadero', 90], ['Jane Eyre', 530], ['Walden', 330], ['Fortunata y Jacinta', 900], ['Tristana', 210], ['La vorágine', 340], ['Mujercitas', 480], ['El jugador', 200], ['Ana Karenina', 860], ['Cándido', 150], ['Pepita Jiménez', 220], ['La isla del tesoro', 260], ['Orgullo y prejuicio', 390], ['Los miserables', 950], ['El Lazarillo', 110], ['Bola de sebo', 90], ['Ivanhoe', 520], ['Germinal', 510], ['Oliver Twist', 500], ['La Celestina', 300], ['El gato negro', 120]].map(([title, pages]) => ({ title, pages }))
  const year = $derived(booksInYear(mins))
  // Al elegir más minutos, los libros nuevos bajan a su sitio uno tras otro.
  let from = 0
  const choose = m => { from = booksInYear(mins); mins = m }
  const settle = (_, { i }) => calm() ? { duration: 0 } : { duration: 420, delay: Math.max(0, i - from) * 24, easing: t => 1 - (1 - t) ** 4, css: t => `transform: translateY(${(1 - t) * -46}px); opacity: ${Math.min(1, t * 1.6)}` }
  const NEW = [['Rayuela', 'Julio Cortázar'], ['Platero y yo', 'Juan Ramón Jiménez'], ['Ficciones', 'Jorge Luis Borges'], ['Los ríos profundos', 'José María Arguedas']].map(([title, author]) => ({ title, author, pages: 260 }))
  // Se añade en el celular y aparece en los otros dos, como en la app de verdad.
  function add() { if (sent >= NEW.length) { sent = 1; landed = [1, 1, 1]; return } const n = ++sent; landed[0] = n; setTimeout(() => landed[1] = n, 380); setTimeout(() => landed[2] = n, 620) }
  const drop = () => calm() ? { duration: 0 } : { duration: 380, easing: t => 1 - (1 - t) ** 4, css: t => `transform: scale(${.86 + .14 * t}); opacity: ${t}` }
  const sample = Array.from({ length: 365 }, (_, i) => { const d = addDays(today(), i - 364), h = hash('n' + i * 7), grow = i / 365; return h % 100 < 38 + grow * 50 ? [d, 300 + (h >> 7) % 1500 + grow * 900, 20] : null }).filter(Boolean)
  const row = (a, b) => T.slice(a, b)
  // Dónde está cada repisa en la pared: derecha, abajo, diagonal, izquierda, arriba y diagonal.
  const PATH = [[0, 0], [1, 0], [1, 1], [0, 2], [-1, 2], [-1, 1], [-2, 2]], HUECOS = [[0, 1, 9, 24, 'globo'], [1, 2, 14, 30, 'cactus'], [-2, 1, 3, 18, 'reloj']]
  let tour
</script>
<div class="tint land mueble" style={vars}>
  <header class="top"><a href="#/" aria-label="nnnbook, inicio"><Logo h={27} /></a><a class="btn" href="#/entrar">Entrar</a></header>

  <Recorrido path={PATH} moving={moves()} bind:this={tour}>
  <div data-celda="0" style="--x:{PATH[0][0]};--y:{PATH[0][1]}"><Balda h="calc(100svh - 6.4rem)" id="arriba" name="Bienvenida" glow={{ x: 86, on: lamp }}>
    {#snippet wall()}<div class="hero"><h1>Lee un poco. Todos los días.</h1><p>Un mueble para todos tus libros, con un lector dentro y sitio para tus amigos. En la web, en tu PC y en el celular.</p><div class="row wrap"><a class="btn main" href="#/crear">Armar mi biblioteca</a><a class="link" href="#/entrar">Ya tengo cuenta</a></div></div>{/snippet}
    <div class="stand"><span class="hide">{#each row(0, 9) as b, i}<Lomo book={b} tag="span" last={i === 8} />{/each}</span><span class="nnn"><Objeto name="tomos" /></span><span class="lamp"><Objeto name="lampara" lit={lamp} onclick={() => lamp = !lamp} label={lamp ? 'Apagar la lámpara' : 'Encender la lámpara'} /></span></div>
    {#snippet plate()}<button class="lip link" onclick={() => tour.go(1)}>Baja para recorrer el estante</button>{#if M.os || M.choice === 'off'}<button class="activar" onclick={() => chooseMotion(!moves())}>{moves() ? 'Quitar animaciones' : 'Activar animaciones'}</button>{/if}{/snippet}
  </Balda></div>

  <div data-celda="1" style="--x:{PATH[1][0]};--y:{PATH[1][1]}"><Balda h="clamp(33rem, 78svh, 39rem)" id="dispositivos" name="En todas partes">
    {#snippet wall()}<div class="say"><h2>Lo pones en un estante y aparece en todos</h2><p>Sube tus EPUB, PDF o MOBI, busca los que tienes en papel o trae tu historial de Goodreads. Añádelo donde estés: tu cuenta lo lleva al resto de tus dispositivos, con la página por la que ibas.</p><button class="btn main" onclick={add}>{sent >= NEW.length ? 'Empezar de nuevo' : 'Añadir un libro desde el celular'}</button></div>{/snippet}
    <div class="devs" aria-hidden="true">{#each ['cel', 'pc', 'tab'] as d, k}<div class={['dev', d]}><div class="scr">{#each NEW.slice(0, landed[k]) as b (b.title)}<span in:drop><Cover book={b} /></span>{/each}</div>{#if d === 'pc'}<i></i>{/if}</div>{/each}</div>
  </Balda></div>

  <div data-celda="2" style="--x:{PATH[2][0]};--y:{PATH[2][1]}"><Balda h="clamp(33rem, 78svh, 39rem)" id="meta" name="Tu meta diaria">
    {#snippet wall()}<div class="say"><h2>{mins} minutos al día son unos {year} libros al año</h2><p>Eliges cuánto quieres leer y el tiempo se cuenta solo mientras lees. Si el libro es de papel, usas el cronómetro.</p><div class="opts" role="group" aria-label="Minutos al día">{#each [10, 20, 30, 45] as m}<button class="num" aria-pressed={mins === m} onclick={() => choose(m)}>{m} min</button>{/each}</div></div>{/snippet}
    <div class="ano"><span class="arena"><Objeto name="arena" value={mins / 60} /></span>{#each T.slice(0, year) as b, i (b.title)}<span class="sp" style:--h="{66 + hash(b.title) % 26}%" in:settle={{ i }}><Lomo book={b} tag="span" /></span>{/each}</div>
  </Balda></div>

  <div data-celda="3" style="--x:{PATH[3][0]};--y:{PATH[3][1]}"><Balda h="clamp(32rem, 76svh, 38rem)" id="palabras" name="Diccionario">
    {#snippet wall()}<div class="say"><h2>Mantén pulsada una palabra</h2><p>Su definición aparece sobre la página y sigues leyendo. Pruébalo aquí con <button class="link" onclick={() => show('adarga')}>adarga</button>.</p></div>{/snippet}
    <div class="lee"><div class="abierto"><div class="quijote" {@attach demo}>{#each [text.slice(0, 18), text.slice(18)] as half}<p>{#each half as t}{@const w = t.replace(/[.,]/g, '')}{#if D[w]}<span role="button" tabindex="0" onclick={() => show(w)} onkeydown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(w) } }}>{w}</span>{t.slice(w.length)}{:else}{t}{/if}{' '}{/each}</p>{/each}</div></div><span class="hide g"><Objeto name="taza" /></span><span class="hide g"><Objeto name="globo" size={1.3} /></span></div>
  </Balda></div>

  <div data-celda="4" style="--x:{PATH[4][0]};--y:{PATH[4][1]}"><Balda h="clamp(32rem, 76svh, 38rem)" id="amigos" name="Tus amigos">
    {#snippet wall()}<div class="say"><h2>Lean juntos, sin que te cuenten el final</h2><p>Ves por dónde va cada quien. Lo que alguien comenta de una parte a la que no has llegado queda tapado hasta que llegas, o hasta que quieras mirar.</p></div>{/snippet}
    <div class="pals">{#each [['Ana', 0, 62], ['Beto', 2, 35], ['Inés', 3, 88]] as [name, color, p], i}<div class="pal"><Marco user={{ name, color }} size={i ? 104 : 132} /><span class="bar"><i style:width="{p}%"></i></span><b class="num">{name}, {p} %</b></div>{/each}
      <button class={['nota', { unveiled }]} onclick={() => unveiled = !unveiled} aria-pressed={unveiled}><b>Ana comentó en el 62 %</b><span class="q">«Nunca mires dos veces a la misma ventana del castillo.»</span><span class="link">{unveiled ? 'Volver a tapar' : 'Mostrar igualmente'}</span></button></div>
  </Balda></div>

  <div data-celda="5" style="--x:{PATH[5][0]};--y:{PATH[5][1]}"><section class="cajon" id="actividad" data-balda="Tu año"><div class="mid"><h2 class="xl">Cada día que lees deja una marca</h2><p>Mientras más lees, más intenso su color. Toca un día para verlo.</p></div><div class="cal"><Activity title="Un año de ejemplo" days={sample} /></div></section></div>

  <div data-celda="6" style="--x:{PATH[6][0]};--y:{PATH[6][1]}"><Balda h="clamp(31rem, 82svh, 42rem)" id="abajo" name="La última repisa">
    {#snippet wall()}<div class="say fin"><h2>Aquí abajo hay sitio para tus libros</h2><p>El gato ya encontró el suyo.</p><a class="btn main" href="#/crear">Armar mi biblioteca</a></div>{/snippet}
    <div class="ultima"><Objeto name="gato" size={1.35} /><span class="hide">{#each row(20, 27) as b, i}<Lomo book={b} tag="span" last={i === 6} />{/each}</span><Objeto name="planta" size={1.15} /></div>
  </Balda></div>
  {#each HUECOS as [x, y, a, b, thing]}<div class="relleno" aria-hidden="true" inert style="--x:{x};--y:{y}"><Balda><div class="fondos">{#each row(a, b) as t, i}<Lomo book={t} tag="span" />{/each}<Objeto name={thing} /></div></Balda></div>{/each}
  </Recorrido>
  <div class="zocalo"></div>
</div>
{#if card}{#key card}<WordCard {...card} onclose={() => card = null} />{/key}{/if}
<style>
  .land { background: var(--w3); color: var(--ink); transition: --bg .8s var(--out), --ink .8s var(--out), --w1 .8s var(--out), --w2 .8s var(--out), --w3 .8s var(--out); }
  .land { --cabeza: calc(4rem + env(safe-area-inset-top)); } .fondos { display: flex; align-items: flex-end; gap: 3px; height: min(20rem, 46svh); width: 100%; } .fondos :global(svg:last-child) { margin-left: auto; }
  .activar { margin-left: auto; min-height: 2.1rem; padding: .2rem 1rem; border-radius: .3rem; background: var(--cream); color: #38260b; font-weight: 650; font-size: .95rem; }
  .top { position: sticky; top: 0; height: var(--cabeza); z-index: 4; display: flex; justify-content: space-between; align-items: center; min-height: 4rem; padding: calc(.5rem + env(safe-area-inset-top)) calc(var(--post) + clamp(.9rem, 3.2vw, 3rem)) .5rem; color: var(--cream); background: linear-gradient(rgb(255 240 210 / .28), transparent 4px calc(100% - 5px), rgb(20 8 2 / .45)), var(--grain), var(--w2); --v1: #f4dc9c; --v2: #f4dc9c; --v3: #f4dc9c; } .top .btn { background: var(--cream); color: #38260b; min-height: 2.5rem; }
  .hero { padding-top: clamp(2.4rem, 9svh, 6.5rem); display: grid; gap: 1.3rem; max-width: 46rem; } .hero h1 { font-size: clamp(2.7rem, 1.2rem + 4.9vw, 5.6rem); line-height: 1; } .hero p { font-size: 1.2rem; max-width: 40ch; }
  .stand { display: flex; align-items: flex-end; justify-content: flex-end; gap: clamp(1rem, 4vw, 3.6rem); width: 100%; } .stand > .hide { flex: none; display: flex; align-items: flex-end; gap: 3px; height: 14rem; margin-right: auto; } .nnn :global(svg) { width: clamp(11.5rem, 25vw, 23rem) !important; } .lamp :global(svg) { width: clamp(7rem, 17vw, 15.5rem) !important; }
  .say { padding-top: clamp(2.2rem, 6svh, 4.2rem); display: grid; gap: 1.1rem; max-width: 40rem; justify-items: start; font-size: 1.13rem; } .say h2, .xl { font-size: clamp(2rem, 1.2rem + 2.7vw, 3.5rem); line-height: 1.06; } .say p { max-width: 54ch; }
  .devs { display: flex; align-items: flex-end; justify-content: flex-end; gap: clamp(.8rem, 3vw, 2.6rem); width: 100%; } .dev { position: relative; background: #211c1a; padding: .5rem; border-radius: .9rem; box-shadow: .4rem 0 1rem -.2rem rgb(20 8 2 / .5); } .scr { display: grid; align-content: start; gap: .5rem; padding: .6rem; height: 100%; background: var(--surface); border-radius: .5rem; }
  .cel { width: clamp(5.6rem, 11vw, 8.2rem); aspect-ratio: 1 / 2; } .cel .scr { grid-template-columns: 1fr 1fr; } .pc { width: clamp(11rem, 36vw, 27rem); aspect-ratio: 1.62; border-radius: .9rem .9rem 0 0; } .pc .scr { grid-template-columns: repeat(4, 1fr); } .pc i { position: absolute; inset: 100% -7% auto; height: .7rem; background: #8f8780; border-radius: 0 0 .7rem .7rem; } .pc { margin-bottom: .7rem; margin-inline: 1rem; } .tab { width: clamp(6rem, 15vw, 11.5rem); aspect-ratio: 3 / 4; } .tab .scr { grid-template-columns: 1fr 1fr; }
  .opts { display: flex; gap: .4rem; flex-wrap: wrap; } .opts button { padding: .5rem 1.1rem; min-height: 2.75rem; border-radius: var(--page); background: var(--sunk); font-weight: 650; transition: background-color .2s, color .2s, transform .16s var(--out); } .opts button:active { transform: scale(.97); } .opts [aria-pressed=true] { background: var(--ribbon); color: var(--on-ribbon); }
  .ano { display: flex; align-items: flex-end; gap: 2px; width: 100%; height: 14.5rem; } .arena { margin-right: clamp(.8rem, 2.4vw, 2.2rem); } .arena :global(svg) { width: clamp(4.4rem, 8vw, 7rem) !important; } .sp { display: flex; align-items: flex-end; height: 100%; flex: 0 1 2.35rem; min-width: 3px; } .sp :global(.spine) { flex: 1; min-width: 0; }
  .lee { display: flex; align-items: flex-end; gap: 2.4rem; width: 100%; } .abierto { flex: 0 1 46rem; position: relative; padding: clamp(1.3rem, 3vw, 2.4rem) clamp(1.2rem, 3.4vw, 2.8rem); background: linear-gradient(to right, transparent 46%, rgb(60 30 10 / .16) 50%, transparent 55%), #fbf3e2; color: #2e241a; border-radius: .3rem .3rem 0 0; box-shadow: 0 -.35rem 0 -.1rem #e6d9bd, 0 0 0 .4rem #8e2f2a, .5rem 0 1.2rem rgb(20 8 2 / .4); margin: 0 .4rem .4rem; } .quijote { font: 400 clamp(1.05rem, .85rem + .75vw, 1.5rem) / 1.6 var(--read); display: grid; grid-template-columns: 1fr 1fr; gap: clamp(2rem, 6vw, 4.4rem); user-select: none; -webkit-user-select: none; touch-action: pan-y; } .quijote [role=button] { cursor: pointer; background: #f3d98b; border-radius: .15em; padding: 0 .1em; } .g { padding-bottom: .1rem; }
  .pals { display: flex; align-items: flex-end; gap: clamp(1rem, 3vw, 2.6rem); width: 100%; } .pal { display: grid; gap: .4rem; justify-items: center; padding-bottom: .7rem; font-size: .95rem; } .bar { width: 100%; height: .45rem; border-radius: .2rem; background: var(--line); overflow: hidden; } .bar i { display: block; height: 100%; background: var(--ribbon); }
  .nota { margin-left: auto; margin-bottom: 1.1rem; width: min(23rem, 100%); display: grid; gap: .5rem; padding: 1.2rem 1.4rem; background: #fbf3e2; color: #2e241a; border-radius: .2rem; box-shadow: 0 .6rem 1.2rem -.4rem rgb(20 8 2 / .6); rotate: -1.4deg; } .q { font: italic 400 1.15rem / 1.4 var(--read); filter: blur(7px); transition: filter .35s var(--out); } .unveiled .q { filter: none; }
  .mid { display: grid; gap: .9rem; font-size: 1.13rem; margin-bottom: 2.4rem !important; } .cal { min-width: 0; }
  .ultima { display: flex; align-items: flex-end; gap: clamp(1.2rem, 4vw, 3.6rem); width: 100%; justify-content: space-between; } .ultima > .hide { flex: none; display: flex; align-items: flex-end; gap: 3px; height: 13rem; }
  .zocalo { height: 4.5rem; background: linear-gradient(rgb(20 8 2 / .5), transparent 40%), var(--grain), var(--w2); }
  /* Pantallas bajitas: todo más junto, para que cada repisa siga cabiendo entera */
  @media (max-height: 840px) {
    .hero { padding-top: 1.5rem; gap: .9rem; } .hero h1 { font-size: clamp(2.3rem, 1rem + 3.6vw, 4rem); } .hero p { font-size: 1.05rem; } .say { padding-top: 1.4rem; gap: .7rem; font-size: 1rem; } .say h2, .xl { font-size: clamp(1.7rem, 1rem + 1.9vw, 2.5rem); }
    .stand > .hide, .ultima > .hide { height: 11rem; } .nnn :global(svg) { width: clamp(9rem, 20vw, 16rem) !important; } .lamp :global(svg) { width: clamp(5.5rem, 12vw, 10.5rem) !important; } .ano { height: 11rem; } .arena :global(svg) { width: clamp(3.6rem, 6vw, 5.4rem) !important; }
    .pc { width: clamp(9rem, 27vw, 21rem); } .cel { width: clamp(4.4rem, 8vw, 6.4rem); } .tab { width: clamp(5rem, 11vw, 9rem); } .abierto { padding-block: 1.1rem; } .quijote { font-size: clamp(.95rem, .8rem + .5vw, 1.2rem); line-height: 1.5; } .nota { padding: .8rem 1.1rem; } .mid { margin-bottom: 1.2rem !important; font-size: 1rem; }
  }
  @media (min-width: 860px) and (max-height: 640px) { .hero { padding-top: .7rem; } .stand > .hide { height: 9rem; } .lamp :global(svg) { width: 7rem !important; } .say { padding-top: .8rem; } .pc { width: 17rem; } .cel { width: 5rem; } .tab { width: 7rem; } }
  @media (max-width: 859px) and (max-height: 680px) { .nota { padding: .6rem .9rem; gap: .25rem; } .pals { row-gap: .6rem; } .pal :global(.m) { --s: min(19vw, 70px) !important; } .say h2, .xl { font-size: 1.55rem; } .say { font-size: .95rem; padding-top: 1rem; } .q { font-size: 1rem; } }
  @media (max-width: 859px) {
    .hide { display: none !important; } .stand { justify-content: space-between; gap: .5rem; } .hero { padding-top: 2.2rem; } .hero p { font-size: 1.08rem; }
    .dev { padding: .3rem; border-radius: .6rem; } .scr { padding: .35rem; gap: .3rem; border-radius: .35rem; } .pc { margin-inline: .4rem; } .cel { order: -1; } .cel .scr, .tab .scr { grid-template-columns: 1fr 1fr; }
    .pals { flex-wrap: wrap; justify-content: space-between; gap: 1rem .8rem; } .pal { flex: 1; min-width: 0; font-size: .84rem; } .pal :global(.m) { --s: min(26vw, 104px) !important; } .nota { order: -1; margin: 0 auto .4rem; } .quijote { display: block; } .quijote p { display: inline; } .abierto { background: #fbf3e2; }
    .ultima :global(svg) { width: min(38vw, 10rem) !important; } .ultima :global(.planta) { width: min(26vw, 7rem) !important; }
  }
</style>
