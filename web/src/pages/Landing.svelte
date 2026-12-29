<script>
  // Portada: un estante dibujado. Al bajar, la cámara va de un compartimento a otro y el panel cuenta qué hay en él.
  // Cada cuadro solo cambia `transform` y `opacity`, que el navegador compone sin volver a pintar.
  import Logo from '../ui/Logo.svelte'
  import Estante, { BOX, ROOMS } from '../ui/Estante.svelte'
  import WordCard from '../ui/WordCard.svelte'
  import { longPress, wordAt } from '../lib/words.js'
  import { booksInYear } from '../lib/shelf.js'
  import { clamp, damper, gentle, llega, mix, smooth, travel } from '../lib/motion.js'
  import { chooseMotion, moves } from '../lib/moving.svelte.js'
  const STOPS = [
    { key: 'sync', tag: 'En todas partes', rows: [['Tus libros', 'Se copian solos'], ['Tu página', 'Justo donde la dejaste'], ['Sin conexión', 'Lees igual y se junta al volver']] },
    { key: 'meta', tag: 'Tu meta diaria', rows: [['El tiempo', 'Se cuenta solo mientras lees'], ['Si es de papel', 'Cronómetro o anotado a mano'], ['Tu racha', 'Días seguidos con lectura']] },
    { key: 'palabra', tag: 'El lector', rows: [['Subrayar y comentar', 'Sobre el mismo texto'], ['Escuchar', 'El libro en voz alta'], ['Letra y fondo', 'Como te acomode']] },
    { key: 'amigos', tag: 'Tus amigos', rows: [['Avance', 'Por dónde va cada quien'], ['Comentarios', 'Tapados si van más adelante que tú']] },
    { key: 'anio', tag: 'Tu año', rows: [['Un cuadro', 'Un día de lectura'], ['Más intenso', 'Más minutos ese día'], ['El diario', 'Qué leíste y cuándo']] },
    { key: 'perfil', tag: 'Tu estante', rows: [['Leyendo ahora', 'De frente, con su avance'], ['Leídos', 'Un estante que crece con cada libro'], ['Por leer', 'Los que vienen después'], ['Goodreads', 'Importas tu historial']] },
  ], N = STOPS.length
  let root, stage, cam, floor, intro, panel, mark, step = $state(0), mins = $state(20), sent = $state(1), card = $state(null), unveiled = $state(false)
  const year = $derived(booksInYear(mins)), moving = $derived(moves())
  $effect(() => {
    document.title = 'nnnbook'
    const still = !moving, arts = [...root.querySelectorAll('.stop')], veils = [...root.querySelectorAll('.veil')], bars = [...root.querySelectorAll('.pasos button i')]
    let vw, vh, bar, tall, base, native = 3, views = []
    const measure = () => {
      vw = stage.clientWidth; vh = stage.clientHeight; bar = parseFloat(getComputedStyle(stage).top) || 0; tall = matchMedia('(max-width: 899px) and (max-aspect-ratio: 1/1)').matches
      base = tall ? vw * 1.08 : Math.min(vw * .64, vh * .9 * BOX.w / BOX.h); const k = base / BOX.w
      views = [{ s: 1, cx: .5, cy: 1, fx: tall ? vw / 2 : vw - base / 2 - vw * .015, fy: vh - (tall ? 8 : 22) }, ...STOPS.map(({ key }) => { const r = ROOMS[key], w = tall ? vw : vw * .56, h = tall ? vh * .38 : vh; return { s: Math.min(w * (tall ? .95 : .84) / (r.w * k), h * (tall ? .92 : .74) / (r.h * k)), cx: (r.x + r.w / 2 - BOX.x) / BOX.w, cy: (r.y + r.h / 2 - BOX.y) / BOX.h, fx: w / 2, fy: h / 2 } })]
      // El dibujo se pinta una vez a gran tamaño y se reduce: el acercamiento no pierde nitidez ni obliga a repintar.
      native = Math.min(Math.max(...views.map(v => v.s)), 3000 / (base * Math.min(2, devicePixelRatio))); cam.style.width = base * native + 'px'; read(true)
    }
    const draw = p => {
      if (still) p = Math.round(p)
      const i = Math.min(N - 1, Math.floor(p)), t = gentle((p - i - .12) / .76), a = views[i], b = views[i + 1], H = base * BOX.h / BOX.w
      const s = Math.exp(mix(Math.log(a.s), Math.log(b.s), t)) * (i ? 1 - .24 * Math.sin(Math.PI * t) : 1), fx = mix(a.fx, b.fx, t), fy = mix(a.fy, b.fy, t), cx = mix(a.cx, b.cx, t), cy = mix(a.cy, b.cy, t), pos = i + t
      cam.style.transform = `translate3d(${fx - cx * s * base}px, ${fy - cy * s * H}px, 0) scale(${s / native})`
      floor.style.transform = `translate3d(0, ${Math.min(vh, fy + (1 - .010 - cy) * s * H)}px, 0)`
      const out = smooth(pos * 2.4), into = smooth(pos * 1.5 - .35)
      intro.style.opacity = 1 - out; intro.style.transform = `translate3d(0, ${-46 * out}px, 0)`; intro.style.visibility = out > .99 ? 'hidden' : 'visible'
      panel.style.transform = tall ? `translate3d(0, ${(1 - into) * 100}%, 0)` : `translate3d(${(1 - into) * 100}%, 0, 0)`
      // El panel y los velos quedan pintados desde la carga, casi transparentes: así no hay tirón cuando aparecen.
      // El texto entra por el lado hacia el que viaja la cámara.
      const dx = Math.sign(views[i + 1].cx - views[i].cx) * 46, dy = Math.sign(views[i + 1].cy - views[i].cy) * 34
      arts.forEach((n, k) => { const d = pos - k - 1, o = smooth(1 - (Math.abs(d) - .04) * 2.3); n.style.opacity = o; n.style.transform = i || d > 0 ? `translate3d(${-d * dx}px, ${-d * dy}px, 0)` : 'none'; n.style.visibility = o < .01 ? 'hidden' : 'visible' })
      veils.forEach((n, k) => { n.style.opacity = Math.max(.003, .55 * smooth(pos) * (1 - smooth(1 - Math.abs(pos - k - 1)))) }); bars.forEach((n, k) => { n.style.transform = `scaleX(${clamp(pos - k)})` })
      const ra = ROOMS[STOPS[Math.max(0, i - 1)].key], rb = ROOMS[STOPS[i].key]; mark.style.transform = `translate(${mix(ra.x, rb.x, t)}px, ${mix(ra.y, rb.y, t)}px) scale(${mix(ra.w, rb.w, t) / 100}, ${mix(ra.h, rb.h, t) / 100})`
      const near = Math.round(pos); if (near !== step) step = near
    }
    const d = damper(7, draw), read = now => { const r = root.getBoundingClientRect(); d.to(clamp((bar - r.top) / (r.height - stage.offsetHeight)) * N, now === true || still) }, scroll = () => read()
    measure(); root.dataset.listo = ''; const ro = new ResizeObserver(measure); ro.observe(stage); addEventListener('scroll', scroll, { passive: true })
    return () => { d.stop(); ro.disconnect(); removeEventListener('scroll', scroll) }
  })
  const go = to => { const bar = parseFloat(getComputedStyle(stage).top) || 0, span = root.offsetHeight - stage.offsetHeight, top = scrollY + root.getBoundingClientRect().top - bar + span * to / N; travel(top, 900 + 450 * Math.abs(top - scrollY) / span * N) }
  const jump = id => travel(document.getElementById(id).getBoundingClientRect().top + scrollY - 90, 1400)
  const D = { hidalgo: ['Persona de la nobleza más baja de Castilla, con linaje pero a menudo sin fortuna.', 'Sustantivo'], astillero: ['Percha donde se colgaban las lanzas en las casas nobles.', 'Sustantivo'], adarga: ['Escudo de cuero, de forma ovalada o de corazón.', 'Sustantivo'], rocín: ['Caballo de mala raza, flaco y de poca altura.', 'Sustantivo'] }
  const show = w => { const k = w.toLowerCase(), d = D[k]; card = { word: k, entry: { word: k, senses: d ? [{ pos: d[1], text: d[0] }] : [{ text: 'Dentro de la app verás aquí su definición. En esta muestra prueba con hidalgo, adarga o rocín.' }] } } }
  const demo = el => longPress(el, (x, y) => { const h = wordAt(document, x, y); if (!h) return false; getSelection()?.removeAllRanges(); show(h.word) }).destroy
  const words = '…vivía un hidalgo de los de lanza en astillero, adarga antigua, rocín flaco y galgo corredor.'.split(' ')
  const PASOS = [['Crea tu cuenta', 'Un nombre y una contraseña. Sin correo y sin tarjeta.'], ['Pon tus libros', 'Sube tus archivos, busca los de papel o trae tu lista de Goodreads.'], ['Lee un poco', 'Elige tus minutos del día. El estante hace el resto.']]
  const FORMATOS = [['EPUB', 88], ['PDF', 74], ['MOBI', 82], ['AZW3', 92], ['FB2', 70], ['CBZ', 86], ['DOCX', 78], ['TXT', 68], ['HTML', 84], ['MD', 72]]
  const FAQ = [['¿Cuánto cuesta?', 'Nada. Tampoco te pide una tarjeta.'], ['¿Quién puede ver mis libros?', 'Los archivos que subes solo los abres tú. Tus amigos ven qué lees y tu avance, y puedes ocultarlo en Ajustes.'], ['¿Puedo leer sin conexión?', 'Sí. Lo que ya abriste en un dispositivo sigue ahí, y tu avance se junta cuando vuelve la conexión.'], ['¿Y si leo en papel?', 'Añades el libro buscándolo por su título y anotas tus minutos, a mano o con el cronómetro.'], ['¿Qué pasa si olvido mi contraseña?', 'Todavía no se puede recuperar, así que guárdala bien.']]
</script>
<div class="land">
  <header class="barra"><div class="ancho"><a href="#/" class="marca" aria-label="nnnbook, inicio"><Logo h={30} /></a><nav aria-label="Secciones"><button onclick={() => go(1)}>El estante</button><button onclick={() => jump('empezar')}>Cómo empezar</button><button onclick={() => jump('formatos')}>Formatos</button><button onclick={() => jump('preguntas')}>Preguntas</button></nav><a class="ent" href="#/entrar">Entrar</a><a class="btn main" href="#/crear">Crear cuenta</a></div></header>

  <section class="tour" bind:this={root} style:--n={N} aria-label="Recorrido por el estante"><div class="escena" bind:this={stage}>
    <div class="piso" bind:this={floor}></div>
    <div class="cam" bind:this={cam}><Estante {sent} {year} />{#each STOPS as s, i}{@const r = ROOMS[s.key]}<button class="veil" tabindex="-1" aria-hidden="true" style:left="{(r.x - BOX.x) / BOX.w * 100}%" style:top="{(r.y - BOX.y) / BOX.h * 100}%" style:width="{r.w / BOX.w * 100}%" style:height="{r.h / BOX.h * 100}%" onclick={() => go(i + 1)}></button>{/each}</div>
    <div class="copy" bind:this={intro} inert={step > 0}><div class="ancho"><h1>Lee un poco. <span>Todos los días.</span></h1><p class="lead">Tus libros, tu avance y lo que leen tus amigos, ordenados en un solo estante.</p><div class="row wrap"><a class="btn main" href="#/crear">Armar mi estante</a><button class="btn linea" onclick={() => go(1)}>Recorrer el estante</button></div></div></div>
    <div class="panel" bind:this={panel} inert={step === 0}>
      <div class="mapa"><Estante plano><rect bind:this={mark} class="marcado" width="100" height="100" /></Estante></div>
      <div class="stops">{#each STOPS as s, i}<article class="stop" id="p-{s.key}" inert={step !== i + 1}><p class="tag">{s.tag}</p>
        {#if s.key === 'sync'}<h2>Lo pones aquí, aparece allá</h2><p>Añade un libro en el celular y ya está en tu PC y en la web.</p><button class="btn linea" onclick={() => sent = sent % 4 + 1}>{sent === 4 ? 'Empezar de nuevo' : 'Añadir un libro'}</button>
        {:else if s.key === 'meta'}<h2><span class="num">{mins}</span> minutos al día, <span class="num">{year}</span> libros al año</h2><label class="desliza"><span>Mueve los minutos y mira el estante</span><input type="range" min="5" max="60" step="5" bind:value={mins} style:--v="{(mins - 5) / 55 * 100}%" aria-label="Minutos al día" /></label>
        {:else if s.key === 'palabra'}<h2>Mantén pulsada una palabra</h2><p class="quijote" {@attach demo}>{#each words as t}{@const w = t.replace(/[.,…]/g, '')}{#if D[w]}<span role="button" tabindex="0" onclick={() => show(w)} onkeydown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(w) } }}>{w}</span>{t.slice(w.length)}{:else}{t}{/if}{' '}{/each}</p>
        {:else if s.key === 'amigos'}<h2>Lean juntos, sin spoilers</h2><button class={['nota', { unveiled }]} onclick={() => unveiled = !unveiled} aria-pressed={unveiled}><b>Inés comentó en el 88 %</b><span class="q">«Nunca mires dos veces a la misma ventana del castillo.»</span><span class="dest">{unveiled ? 'Volver a tapar' : 'Mostrar igualmente'}</span></button>
        {:else if s.key === 'anio'}<h2>Cada día leído deja su marca</h2><p>Al final del año ves tu historia completa de un vistazo.</p>
        {:else}<h2>Lo que lees y todo lo que has leído</h2><p>Tu perfil es tu estante. Ábrelo para ti o para tus amigos.</p>{/if}
        <ul>{#each s.rows as [a, b]}<li><strong>{a}</strong><span>{b}</span></li>{/each}</ul></article>{/each}</div>
      <nav class="pasos" aria-label="Repisas">{#each STOPS as s, i}<button aria-label={s.tag} title={s.tag} aria-current={step === i + 1 ? 'step' : undefined} onclick={() => go(i + 1)}><i></i></button>{/each}<button class="saltar" onclick={() => jump('empezar')}>Saltar recorrido</button></nav>
    </div></div></section>

  <section class="ancho sec" id="empezar"><h2>Empieza en tres pasos</h2><ol class="tres">{#each PASOS as [t, x], i}<li {@attach llega(['izquierda', 'abajo', 'derecha'][i])}><b class="num">{i + 1}</b><h3>{t}</h3><p>{x}</p></li>{/each}</ol></section>
  <section class="formatos" id="formatos"><div class="ancho"><div {@attach llega('izquierda')}><h2>Lee los archivos que ya tienes</h2><p>Los subes una vez y se abren en el lector de nnnbook, con tu letra y tu fondo.</p></div><div class="lomos" {@attach llega('derecha')} role="img" aria-label="Formatos: {FORMATOS.map(f => f[0]).join(', ')}">{#each FORMATOS as [f, h], i}<span style:height="{h}%" class="c{i % 5}">{f}</span>{/each}</div></div></section>
  <section class="ancho sec faq" id="preguntas"><h2>Preguntas frecuentes</h2><div>{#each FAQ as [q, a]}<details name="faq"><summary>{q}<i aria-hidden="true"></i></summary><p>{a}</p></details>{/each}</div></section>
  <section class="cierre"><div class="ancho"><div><h2>Hay sitio para tus libros</h2><p>En la web, en tu PC y en tu celular.</p><a class="btn main" href="#/crear">Armar mi estante</a></div></div></section>
  <footer><div class="ancho"><Logo h={28} /><p>Lee un poco. Todos los días.</p><button class="link" onclick={() => chooseMotion(!moving)}>{moving ? 'Quitar animaciones' : 'Activar animaciones'}</button></div></footer>
</div>
{#if card}{#key card}<WordCard {...card} onclose={() => card = null} />{/key}{/if}
<style>
  .land { --bg: #fff; --ink: #1f3a5f; --soft: #4a5c73; --line: #d8e1e9; --sunk: #eef3f7; --surface: #fff; --ribbon: #c44a10; --v1: #eb6625; --v2: #1f3a5f; --v3: #8fb0cb; --bar: 72px; background: #fff; color: #4a5c73; overflow-x: clip; } h1, h2, h3 { color: #1f3a5f; }
  .ancho { width: 100%; max-width: 80rem; margin-inline: auto; padding-inline: clamp(1.25rem, 4vw, 2.5rem); } h1 { font-size: clamp(2.4rem, 1.2rem + 2.5vw, 4rem); } h1 span { display: block; white-space: nowrap; } h2 { font-size: clamp(1.75rem, 1.2rem + 1.9vw, 2.85rem); } .lead { font-size: clamp(1.08rem, 1rem + .4vw, 1.3rem); }
  .btn { min-height: 3.1rem; } .linea { background: transparent; box-shadow: inset 0 0 0 2px #a9bacb; color: #1f3a5f; } .linea:hover { background: #1f3a5f !important; color: #fff; box-shadow: none; }
  .barra { position: sticky; top: 0; z-index: 10; background: #fff; border-bottom: 1px solid var(--line); } .barra .ancho { display: flex; align-items: center; gap: clamp(1rem, 2.2vw, 1.9rem); height: var(--bar); } .marca { margin-right: auto; color: #1f3a5f; } .barra nav { display: flex; gap: clamp(1rem, 2.2vw, 1.9rem); } .barra nav button, .ent { position: relative; padding-block: .7rem; color: #1f3a5f; font-weight: 550; text-decoration: none; } .barra nav button::after, .ent::after { content: ''; position: absolute; inset: auto 0 .35rem; height: 3px; background: #eb6625; transform: scaleX(0); transform-origin: left; transition: transform .3s var(--out); } .barra nav button:hover::after, .ent:hover::after { transform: scaleX(1); } .barra .btn { min-height: 2.75rem; }
  .tour { position: relative; height: calc(100svh + var(--n) * 105svh); background: linear-gradient(#fff, #e4ecf3 70svh); } .escena { position: sticky; top: var(--bar); height: calc(100svh - var(--bar)); min-height: 27rem; overflow: clip; }
  .cam, .piso { opacity: 0; transition: opacity .9s var(--out); } .tour:global([data-listo]) :is(.cam, .piso) { opacity: 1; } .cam { position: absolute; left: 0; top: 0; transform-origin: 0 0; will-change: transform; } .piso { position: absolute; inset: 0; background: linear-gradient(#8fb0cb 5px, #c4d6e6 5px, #dbe6f0 40%); will-change: transform; }
  .veil { position: absolute; background: #0f2440; opacity: 0; }
  .copy { position: absolute; inset: 0; pointer-events: none; will-change: transform, opacity; } .copy .ancho { display: grid; gap: 1.3rem; padding-top: clamp(1.5rem, 11vh, 7rem); } .copy .ancho > * { max-width: min(35vw, 31rem); } .copy .btn { pointer-events: auto; }
  .panel { position: absolute; inset: 0 0 0 auto; width: 44%; display: flex; flex-direction: column; gap: clamp(.8rem, 3vh, 2rem); padding: clamp(1.25rem, 4.5vh, 3rem) clamp(1.75rem, 4vw, 4.5rem) clamp(.75rem, 2.5vh, 1.75rem); background: #fff; transform: translate3d(100%, 0, 0); will-change: transform; } .mapa { flex: none; width: clamp(6.5rem, 21vh, 12rem); color: #dbe6f0; } .marcado { fill: #eb6625; }
  .stops { position: relative; flex: 1; display: grid; min-height: 0; } .stop { grid-area: 1 / 1; min-height: 0; visibility: hidden; will-change: transform, opacity; } .tag { color: #c44a10; font-weight: 600; } .stop h2 { margin: .25rem 0 .8rem; font-size: clamp(1.5rem, 1.1rem + 1.5vw, 2.5rem); } .stop .btn { margin-top: 1rem; } .stop ul { margin-top: clamp(.8rem, 2.6vh, 1.6rem); } .stop li { display: flex; justify-content: space-between; gap: .25rem 1.25rem; padding-block: clamp(.4rem, 1.2vh, .75rem); border-top: 1px solid var(--line); line-height: 1.35; } .stop li strong { color: #1f3a5f; font-weight: 600; } .stop li span { text-align: right; }
  .desliza { display: grid; gap: .2rem; } .desliza input { --ribbon: #eb6625; } .quijote { font: 400 clamp(1.05rem, 1.4vw, 1.3rem) / 1.6 var(--read); color: #1f3a5f; user-select: none; -webkit-user-select: none; touch-action: pan-y; } .quijote [role=button] { cursor: pointer; background: #f9cdb3; border-radius: .2em; padding: .05em .2em; }
  .nota { display: grid; gap: .35rem; width: 100%; padding: 1rem 1.2rem; background: #eef3f7; border-radius: .4rem; } .nota b { color: #1f3a5f; } .q { font: italic 400 1.08rem / 1.4 var(--read); color: transparent; background: repeating-linear-gradient(transparent 0 .2em, #c4d6e6 .2em 1.2em, transparent 1.2em 1.4em) no-repeat; background-size: 100% 100%; width: fit-content; transition: color .3s, background-size .5s var(--out); } .unveiled .q { color: inherit; background-size: 0% 100%; } .dest { color: #c44a10; font-weight: 600; }
  .pasos { flex: none; display: flex; align-items: center; gap: .4rem; } .pasos button:not(.saltar) { position: relative; flex: 1; max-width: 3.5rem; height: 2.75rem; background: linear-gradient(var(--line) 0 0) center / 100% 3px no-repeat; } .pasos i { position: absolute; inset: calc(50% - 1.5px) 0 auto; height: 3px; background: #eb6625; transform: scaleX(0); transform-origin: left; } .saltar { margin-left: auto; padding: .6rem 0; color: #1f3a5f; font-weight: 550; text-decoration: underline; text-underline-offset: 5px; text-decoration-color: #a9bacb; }
  .sec { padding-block: clamp(4.5rem, 10vw, 8.5rem); } .tres { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2.2rem; margin-top: 3rem; } .tres li { border-top: 2px solid var(--line); padding-top: 1.2rem; display: grid; gap: .4rem; align-content: start; } .tres b { color: #eb6625; font-size: 1.5rem; font-weight: 700; }
  .formatos { background: #0f2440; color: #c4d6e6; } .formatos h2 { color: #fff; margin-bottom: 1rem; } .formatos .ancho { display: grid; grid-template-columns: 1fr 1.5fr; gap: 4rem; align-items: end; } .formatos .ancho > :first-child { padding-block: 5.5rem; align-self: center; } .lomos { display: flex; align-items: flex-end; gap: 4px; height: 19rem; border-bottom: 14px solid #3a5f88; } .lomos span { flex: 1; display: grid; place-items: center; writing-mode: vertical-rl; rotate: 180deg; border-radius: 0 0 3px 3px; font-weight: 700; font-size: clamp(.85rem, 1.5vw, 1.25rem); font-stretch: 112%; transition: translate .45s var(--out); } .lomos span:hover { translate: 0 -1rem; } .c0 { background: #eb6625; color: #0f2440; } .c1 { background: #c4d6e6; color: #0f2440; } .c2 { background: #3a5f88; color: #fff; } .c3 { background: #fff; color: #1f3a5f; } .c4 { background: #f4b48e; color: #0f2440; }
  .faq { display: grid; grid-template-columns: 1fr 1.8fr; gap: 3rem; } details { border-top: 1px solid var(--line); } details:last-child { border-bottom: 1px solid var(--line); } summary { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 1.1rem 0; color: #1f3a5f; font-weight: 600; font-size: 1.1rem; cursor: pointer; list-style: none; } summary::-webkit-details-marker { display: none; } summary i { flex: none; width: 1rem; height: 1rem; background: linear-gradient(#eb6625 0 0) center / 100% 3px no-repeat, linear-gradient(#eb6625 0 0) center / 3px 100% no-repeat; transition: rotate .35s var(--out); } [open] summary i { rotate: 135deg; } details p { padding: 0 2.5rem 1.3rem 0; max-width: 60ch; }
  .cierre { background: #e4ecf3; border-bottom: 14px solid #1f3a5f; } .cierre .ancho > div { display: grid; gap: 1.1rem; justify-items: start; padding-block: clamp(4rem, 9vw, 7rem); } footer { background: #0f2440; color: #c4d6e6; --v1: #eb6625; --v2: #fff; --v3: #8fb0cb; } footer .ancho { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem 2.5rem; padding-block: 2.6rem; } footer .link { margin-left: auto; }
  @media (max-width: 899px) { .barra nav, .ent { display: none; } .tres, .formatos .ancho, .faq { grid-template-columns: 1fr; } .tres { gap: 1.6rem; margin-top: 2rem; } .formatos .ancho { gap: 0; } .formatos .ancho > :first-child { padding-block: 4rem 2.5rem; } .lomos { height: 13rem; } .faq { gap: 1.5rem; } .land { --bar: 62px; } }
  @media (max-width: 899px) and (max-aspect-ratio: 1/1) { .barra .btn { min-height: 2.5rem; } .copy .ancho { padding-top: 2.2rem; gap: 1rem; } .copy .ancho > * { max-width: 34rem; } .copy .btn { flex: 1 1 auto; padding-inline: .8rem; }
    .panel { inset: auto 0 0; width: auto; height: 62%; padding: 1.1rem clamp(1.25rem, 4vw, 2.5rem) .3rem; gap: .25rem; } .mapa { position: absolute; right: clamp(1.25rem, 4vw, 2.5rem); top: 1.1rem; z-index: 1; width: 5.4rem; } .tag, .stop h2 { padding-right: 6.2rem; } .stop { font-size: .98rem; line-height: 1.45; } .stop .btn { min-height: 2.7rem; margin-top: .7rem; } .stop ul { margin-top: .8rem; } }
  @media (max-height: 700px) { .stop li:nth-child(n + 3) { display: none; } .mapa { width: 6rem; } } @media (max-height: 540px) and (min-aspect-ratio: 1/1) { .mapa { display: none; } }
</style>
