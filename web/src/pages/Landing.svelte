<script>
  // Portada: un estante enorme. Al bajar, la cámara viaja de compartimento en compartimento (derecha, abajo, izquierda, diagonal, arriba)
  // y cada uno es una tarjeta con algo que hacer. En cada cuadro solo cambia `transform`: nada se vuelve a pintar.
  import Logo from '../ui/Logo.svelte'
  import Lomo from '../ui/Lomo.svelte'
  import Cover from '../ui/Cover.svelte'
  import Objeto from '../ui/Objeto.svelte'
  import { untrack } from 'svelte'
  import WordCard from '../ui/WordCard.svelte'
  import { CLASICOS, LOMOS } from '../lib/clasicos.js'
  import { longPress, wordAt } from '../lib/words.js'
  import { booksInYear } from '../lib/shelf.js'
  import { plural } from '../lib/format.js'
  import { clamp, damper, gentle, llega, mix, ola, smooth, travel } from '../lib/motion.js'
  import { chooseMotion, moves } from '../lib/moving.svelte.js'
  // Columna y fila de cada parada dentro del estante de 3 × 3
  const STOPS = [['inicio', 'Inicio', 0, 0], ['sync', 'En todas partes', 1, 0], ['meta', 'Tu meta', 1, 1], ['palabra', 'El lector', 0, 1], ['amigos', 'Tus amigos', 1, 2], ['anio', 'Tu año', 2, 2], ['perfil', 'Tu estante', 2, 1], ['empezar', 'Tu primer libro', 2, 0]]
  const N = STOPS.length
  let root, stage, mundo, step = $state(0), activa = $state.raw(0), todo = $state(false), zoom, viaja, card = $state(null)
  const moving = $derived(moves())
  $effect(() => {
    document.title = 'nnnbook'
    const still = !moving; return untrack(() => recorrido(still))
  })
  const recorrido = still => {
    const rooms = [...mundo.querySelectorAll('.cuarto')], parts = rooms.slice(0, N).map(r => [...r.querySelectorAll('[data-v]')].map(n => [n, ...n.dataset.v.split(',').map(Number)]))
    let cual = -1 // copia de `step`: leerlo aquí reiniciaría el recorrido en cada cambio de tarjeta
    const caras = rooms.slice(0, N).map(r => ({ n: [...r.querySelectorAll('.dice, .juego')], d: 0 }))
    let vw, vh, rw, rh, gap, off, W, H, pos = [0, 0], vel = 0, far = 0, meta = 0
    const measure = () => {
      vw = stage.clientWidth; vh = stage.clientHeight; const small = vw < 860, top = small ? 62 : 76, bottom = small ? 62 : 26; gap = small ? 14 : 24
      rw = Math.round(small ? vw - 28 : vw * .9); rh = vh - top - bottom; off = (top - bottom) / 2; W = rw * 3 + gap * 4; H = rh * 3 + gap * 4
      mundo.style.cssText = `width:${W}px;height:${H}px;--rw:${rw}px;--rh:${rh}px;--g:${gap}px`; read(true)
    }
    const paint = () => {
      const [c, r] = pos, X = c => gap + c * (rw + gap) + rw / 2, Y = r => gap + r * (rh + gap) + rh / 2, z = Math.min(vw * .96 / W, (vh - 150) / H)
      // Se aleja un poco según la velocidad: al arrancar y al llegar vuelve sola a su tamaño.
      const s = Math.exp(mix(Math.log(1 - .15 * gentle(vel / 1.25)), Math.log(z), far)), cx = mix(X(c), W / 2, far), cy = mix(Y(r), H / 2, far)
      mundo.style.transform = `translate3d(${vw / 2 - cx * s}px, ${vh / 2 + off - cy * s}px, 0) scale(${s})`; mundo.dataset.quieta = +(far === 0 && vel === 0)
      // Lo que hay en cada tarjeta aparece y se acomoda poco a poco a medida que la cámara se acerca.
      parts.forEach((l, k) => { const d = Math.min(1, Math.hypot(c - STOPS[k][2], r - STOPS[k][3])) * (1 - far), cara = caras[k]; if (cara.d === d) return; cara.d = d; const o = Math.max(.004, 1 - smooth(d * 1.15)); cara.n.forEach(n => { n.style.opacity = o }); for (const [n, x, y] of l) n.style.transform = d ? `translate3d(${d * x * rw / 220}px, ${d * y * rh / 220}px, 0)` : 'none' })
      if (cual !== meta && Math.hypot(c - STOPS[meta][2], r - STOPS[meta][3]) < .55) step = cual = meta
      // Activar los controles de la tarjeta cuesta un instante: se hace al llegar, no a mitad del viaje.
      if (vel < .06 && activa !== cual) activa = cual
    }
    const cam = damper(3.7, [0, 0], (v, u) => { pos = v; vel = u; paint() }), z = damper(5, [0], v => { far = v[0]; paint() }); zoom = v => z.to([v], still)
    // La página solo dice hacia dónde se quiere ir; la cámara va sola hasta esa tarjeta, siempre a un ritmo tranquilo.
    // Basta un gesto pequeño, y nunca regresa a la anterior si no se sube.
    let antes = scrollY, solo = false, dedo = false, calma = 0
    const lugar = () => { const r = root.getBoundingClientRect(), span = r.height - vh; return { p: -r.top / span * (N - 1), y: k => scrollY + r.top + span * k / (N - 1) } }
    const ve = (k, now) => { meta = clamp(k, 0, N - 1); const [, , c, r] = STOPS[meta], de = cam.now; cam.tope = Math.max(1.2, Math.hypot(c - de[0], r - de[1]) * .75); cam.to([c, r], now === true || still) }
    // Al terminar el gesto, la página se pone a la altura de la tarjeta elegida (no se ve: la escena está fija).
    const cuadra = () => { const { p, y } = lugar(); if (dedo || solo || p <= 0 || p >= N - 1 || Math.abs(p - meta) < .004) return; solo = true; travel(y(meta), 420, corte => { solo = false; if (corte) luego() }) }
    const luego = () => { clearTimeout(calma); calma = setTimeout(cuadra, 170) }
    viaja = k => { ve(k); solo = true; travel(lugar().y(k), 420, corte => { solo = false; if (corte) luego() }) }
    const read = now => { ve(Math.round(clamp(lugar().p, 0, N - 1)), now) }
    const scroll = () => {
      const y = scrollY, baja = y > antes, igual = y === antes; antes = y; if (solo || igual) return
      if (todo) mapa(false); else z.to([0], still)
      const p = clamp(lugar().p, 0, N - 1); ve(baja ? Math.ceil(p - .02) : Math.floor(p + .02)); luego()
    }
    const toca = e => { dedo = e.touches.length > 0; if (!dedo) luego() }, DEDO = ['touchstart', 'touchend', 'touchcancel']; for (const n of DEDO) addEventListener(n, toca, { passive: true })
    // Se abre con el estante entero y se acerca a la primera tarjeta. De paso queda todo dibujado antes de empezar a bajar.
    let abre = 0; const intro = !still && scrollY < 40; if (intro) z.to([1], true); measure()
    const entra = () => { root.dataset.listo = ''; if (intro) abre = setTimeout(() => { if (!todo) z.to([0]) }, 650) }
    const espera = setTimeout(entra, intro ? 380 : 0); const ro = new ResizeObserver(measure); ro.observe(stage); addEventListener('scroll', scroll, { passive: true })
    return () => { clearTimeout(espera); clearTimeout(abre); clearTimeout(calma); for (const n of DEDO) removeEventListener(n, toca); cam.stop(); z.stop(); ro.disconnect(); removeEventListener('scroll', scroll) }
  }
  const mapa = v => { todo = v; zoom(v ? 1 : 0) }
  const go = k => { if (todo) mapa(false); viaja(k) }

  // Inicio: sacar un libro
  let out = $state(null)
  // En todas partes: arrastrar un libro a cualquier dispositivo
  const NUEVOS = [CLASICOS[2], CLASICOS[7], CLASICOS[6], CLASICOS[0]]
  let sent = $state(0), drag = $state(null), over = $state(-1), dev
  const suelta = () => { if (sent < NUEVOS.length) sent++; drag = null; over = -1 }
  const toma = e => {
    hecho = false; if (sent === NUEVOS.length || e.button) return; const el = e.currentTarget, x0 = e.clientX, y0 = e.clientY, boxes = [...dev.children].map(n => n.getBoundingClientRect()); el.setPointerCapture(e.pointerId)
    const mv = m => { drag = { x: m.clientX - x0, y: m.clientY - y0 }; over = boxes.findIndex(r => m.clientX > r.left - 20 && m.clientX < r.right + 20 && m.clientY > r.top - 20 && m.clientY < r.bottom + 20) }
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', no); if (over >= 0) { hecho = true; suelta() } else { const { x = 0, y = 0 } = drag ?? {}; if (Math.hypot(x, y) > 8) hecho = true; drag = null; over = -1; if (e.pointerType !== 'mouse' && Math.abs(y) > 45 && Math.abs(y) > Math.abs(x)) go(y < 0 ? step + 1 : step - 1) } }, no = () => { over = -1; up() }
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', no)
  }
  let hecho = false
  const pulsa = () => { if (hecho) { hecho = false; return } suelta() }
  // Meta
  let mins = $state(20); const year = $derived(booksInYear(mins))
  // Lector
  const PAPEL = [['Crema', '#fffbe8', '#3a2a22'], ['Salvia', '#dbe8bd', '#23382d'], ['Lila', '#e6dcfa', '#34264f'], ['Noche', '#23382d', '#f3ecd0']]
  let papel = $state(0), letra = $state(100)
  const D = { hidalgo: ['Persona de la nobleza más baja de Castilla, con linaje pero a menudo sin fortuna.', 'Sustantivo'], astillero: ['Percha donde se colgaban las lanzas en las casas nobles.', 'Sustantivo'], adarga: ['Escudo de cuero, de forma ovalada o de corazón.', 'Sustantivo'], rocín: ['Caballo de mala raza, flaco y de poca altura.', 'Sustantivo'] }
  const show = w => { const k = w.toLowerCase(), d = D[k]; card = { word: k, entry: { word: k, senses: d ? [{ pos: d[1], text: d[0] }] : [{ text: 'Dentro de la app verás aquí su definición. En esta muestra prueba con hidalgo, adarga o rocín.' }] } } }
  const demo = el => longPress(el, (x, y) => { const h = wordAt(document, x, y); if (!h) return false; getSelection()?.removeAllRanges(); show(h.word) }).destroy
  const words = 'En un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha mucho tiempo que vivía un hidalgo de los de lanza en astillero, adarga antigua, rocín flaco y galgo corredor.'.split(' ')
  // Amigos: una pila de tarjetas que se pasan con el dedo
  const NOTAS = [['Inés', 88, 'Drácula', '«Nunca mires dos veces a la misma ventana del castillo.»', true, 1], ['Tomás', 41, 'Moby Dick', '«Van cien páginas y ya quiero embarcarme.»', false, 2], ['Vera', 100, 'Emma', '«Lo terminé anoche. Cinco estrellas y mucho sueño.»', false, 3]]
  let top = $state(0), tiro = $state(0), sale = $state(0), abierta = $state(false)
  const pila = $derived([2, 1, 0].map(z => ({ z, id: top + z, d: NOTAS[(top + z) % 3] })))
  const pasa = dir => { if (sale) return; sale = dir; setTimeout(() => { top++; sale = 0; tiro = 0; abierta = false }, 260) }
  const pasar = e => {
    if (e.button || e.target.closest('button') || sale) return; const el = e.currentTarget, x0 = e.clientX; el.setPointerCapture(e.pointerId)
    const mv = m => tiro = m.clientX - x0, up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); Math.abs(tiro) > 70 ? pasa(Math.sign(tiro)) : tiro = 0 }
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
  }
  // Año: pintar días
  let dias = $state(Array.from({ length: 126 }, (_, i) => i * 7919 % 13 < 3 + i / 18 ? 1 + i * 31 % 3 : 0)), brocha = 0
  const leidos = $derived(dias.filter(Boolean).length), racha = $derived.by(() => { let m = 0, c = 0; for (const d of dias) { c = d ? c + 1 : 0; m = Math.max(m, c) } return m })
  const dia = e => { const i = document.elementFromPoint(e.clientX, e.clientY)?.dataset?.i; return i === undefined ? -1 : +i }
  const pinta = e => { const i = dia(e); if (i < 0) return; if (e.type === 'pointerdown') { brocha = dias[i] ? -1 : 3; e.currentTarget.setPointerCapture(e.pointerId) } if (brocha) { if (e.type === 'pointerdown') primero = [i, dias[i]]; dias[i] = brocha > 0 ? 3 : 0 } }
  let primero = null
  const nopinta = () => { if (primero) dias[primero[0]] = primero[1]; primero = null } // era un gesto para bajar
  // Estante: separar los libros por estado
  let filtro = $state('todos'); const MIOS = LOMOS.slice(0, 18).map((b, i) => ({ ...b, k: i % 9 === 2 ? 'leyendo' : i % 3 === 1 ? 'porleer' : 'leidos' }))
  const FILTROS = [['todos', 'Todos'], ['leyendo', 'Leyendo'], ['leidos', 'Leídos'], ['porleer', 'Por leer']]
  // Primer libro: la portada se dibuja mientras se escribe
  let titulo = $state(''), autoria = $state('')
  const CARTAS = [['EPUB, PDF y 13 más', 'Sube el archivo que ya tienes: también MOBI, AZW3, FB2, CBZ, Word, texto o Markdown.', 'tomos', .62], ['¿Lees en papel?', 'Busca el libro por su título y anota tus minutos a mano o con el cronómetro.', 'taza', 1.5], ['En el metro, sin señal', 'Lo que ya abriste se queda en tu dispositivo. Tu avance se junta cuando vuelve la conexión.', 'globo', 1.1], ['Que te lo lean', 'El lector lee en voz alta y va marcando por dónde va.', 'reloj', 1.1], ['Solo tú abres tus archivos', 'Tus amigos ven qué lees y tu avance. Si prefieres, lo ocultas en Ajustes.', 'cactus', 1.2], ['No cuesta nada', 'Tampoco pide correo ni tarjeta. Solo guarda bien tu contraseña: todavía no se puede recuperar.', 'planta', 1]]
  let vuelta = $state(-1)
</script>
<div class="land">
  <section class="tour" bind:this={root} style:--n={N - 1} aria-label="Recorrido por el estante"><div class="escena" bind:this={stage}>
    <div class="mundo" bind:this={mundo}>
      {#each STOPS as [key, name, c, r], i}<section class={['cuarto', 'q-' + key]} style:--c={c} style:--r={r} aria-label={name} inert={activa !== i || todo}>
        {#if key === 'inicio'}<div class="dice" data-v="-14,0"><h1>Lee un poco. <span>Todos los días.</span></h1><p>Un estante para tus libros, tus minutos de lectura y la gente con la que lees.</p><div class="row wrap"><a class="btn luz" href="#/crear">Armar mi estante</a><button class="btn oscuro" onclick={() => go(1)}>Recorrerlo</button></div></div>
          <div class="juego saca" data-v="22,0"><div class="hoja" aria-live="polite">{#key out}{#if out}<div class="abre"><span><Cover book={out} /></span><p><b>Así empieza</b><q>{out.line}</q></p></div>{:else}<p class="pista">Saca un libro y lee cómo empieza</p>{/if}{/key}</div>
            <div class="fila" {@attach ola}>{#each CLASICOS as b (b.title)}<div class={['tomo', { fuera: out === b }]} style:--w="{Math.max(27, Math.min(60, 19 + b.pages / 15))}px"><Lomo book={b} onclick={() => out = out === b ? null : b} /></div>{/each}</div><i class="tabla"></i></div>
        {:else if key === 'sync'}<div class="dice" data-v="0,-16"><h2>Lo pones aquí, aparece allá</h2><p>Arrastra el libro a cualquier dispositivo. Tu página viaja con él.</p></div>
          <div class="juego aparatos"><div class="origen">{#if sent < NUEVOS.length}{#key sent}<button class={['nuevo', { drag }]} style:transform={drag ? `translate(${drag.x}px, ${drag.y}px) rotate(-5deg)` : undefined} onpointerdown={toma} onclick={pulsa} aria-label="Añadir un libro"><Cover book={NUEVOS[sent]} /></button>{/key}{:else}<button class="btn" onclick={() => sent = 0}>Empezar de nuevo</button>{/if}</div>
            <div class="tres" bind:this={dev}>{#each [['Celular', 'cel', '14,30'], ['PC', 'pc', '0,40'], ['Web', 'web', '-14,30']] as [n, k, v], j}<div class={['ap', k, { over: over === j }]}><div data-v={v}><div class="pant">{#each Array(4) as _, m}<i>{#if m < sent}<span style:--j={j}><Cover book={NUEVOS[m]} /></span>{/if}</i>{/each}</div><b>{n}</b></div></div>{/each}</div></div>
        {:else if key === 'meta'}<div class="dice" data-v="-12,10"><h2><span class="num">{mins}</span> minutos al día, <span class="num">{year}</span> libros al año</h2><p>Mueve los minutos y mira cómo se llena tu repisa.</p><input type="range" min="5" max="60" step="5" bind:value={mins} style:--v="{(mins - 5) / 55 * 100}%" aria-label="Minutos al día" /></div>
          <div class="juego cuenta"><span class="arena" data-v="-30,0"><Objeto name="arena" value={mins / 60} size={1.5} /></span><div class="monton" data-v="24,14">{#each Array(49) as _, i}<i class={{ hay: i < year }} style:--k={i % 7} style:--h="{74 + i * 37 % 26}%"></i>{/each}</div></div>
        {:else if key === 'palabra'}<div class="dice" data-v="0,-14"><h2>Toca una palabra, cambia la página</h2><p>Mantén pulsada cualquier palabra para ver qué significa.</p>
            <div class="mandos"><div class="papeles" role="group" aria-label="Color de la página">{#each PAPEL as [n, bg], i}<button style:background={bg} aria-label={n} aria-pressed={papel === i} onclick={() => papel = i}></button>{/each}</div><button class="btn" onclick={() => letra = Math.max(80, letra - 10)} aria-label="Letra más pequeña">A−</button><button class="btn" onclick={() => letra = Math.min(140, letra + 10)} aria-label="Letra más grande">A+</button></div></div>
          <div class="juego libro" data-v="-20,6" style:--pg={PAPEL[papel][1]} style:--tx={PAPEL[papel][2]}><div class="pag"><p style:font-size="{letra}%" {@attach demo}>{#each words as t}{@const w = t.replace(/[.,…]/g, '')}{#if D[w]}<span role="button" tabindex="0" onclick={() => show(w)} onkeydown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(w) } }}>{w}</span>{t.slice(w.length)}{:else}{t}{/if}{' '}{/each}</p></div></div>
        {:else if key === 'amigos'}<div class="dice" data-v="-14,-8"><h2>Lean juntos, sin spoilers</h2><p>Pasa las tarjetas. Si alguien va más adelante que tú, su comentario llega tapado.</p><button class="btn" onclick={() => pasa(1)}>Siguiente tarjeta</button></div>
          <div class="juego" data-v="18,14"><div class="pila">{#each pila as { z, id, d: [who, pc, bk, say, spoil, tone] } (id)}<!-- svelte-ignore a11y_no_static_element_interactions --><div class={['nota', 't' + tone, { suelta: !tiro || sale, ve: abierta }]} style:--z={z} style:transform={z ? undefined : sale ? `translateX(${sale * 130}%) rotate(${sale * 18}deg)` : tiro ? `translateX(${tiro}px) rotate(${tiro / 22}deg)` : undefined} inert={z > 0} onpointerdown={z ? undefined : pasar}><header><i>{who[0]}</i><b>{who}</b><span class="num">{pc} % de {bk}</span></header>
              {#if spoil}<p class={['tapa', { ve: abierta && !z }]}><span>{say}</span></p><button class="btn" onclick={() => abierta = !abierta}>{abierta ? 'Volver a tapar' : 'Mostrar igualmente'}</button>{:else}<p>{say}</p>{/if}<span class="av"><i style:width="{pc}%"></i></span></div>{/each}</div></div>
        {:else if key === 'anio'}<div class="dice" data-v="12,-12"><h2>Cada día leído deja su marca</h2><p>Pasa el dedo o el ratón por los cuadros y pinta tus días.</p></div>
          <div class="juego anio" data-v="20,16"><!-- svelte-ignore a11y_no_static_element_interactions --><div class="cuadros" onpointerdown={pinta} onpointercancel={nopinta} onpointermove={e => { if (e.buttons) pinta(e) }}>{#each dias as d, i}<i data-i={i} class="n{d}"></i>{/each}</div><p class="num"><b>{leidos}</b> {leidos === 1 ? 'día leído' : 'días leídos'} <b>{racha}</b> {racha === 1 ? 'seguido' : 'seguidos'}</p></div>
        {:else if key === 'perfil'}<div class="dice" data-v="0,14"><h2>Lo que lees y todo lo que has leído</h2><div class="mandos" role="group" aria-label="Filtrar el estante">{#each FILTROS as [k, n]}<button class={['btn', { main: filtro === k }]} aria-pressed={filtro === k} onclick={() => filtro = k}>{n}</button>{/each}</div></div>
          <div class="juego saca" data-v="0,-18"><div class="fila mios" {@attach ola}>{#each MIOS as b, i (b.title)}<div class={['tomo', { baja: filtro !== 'todos' && filtro !== b.k }]} style:--w="{Math.max(27, Math.min(60, 19 + b.pages / 15))}px" style:--i={i}><Lomo book={b} tag="span" /></div>{/each}</div><i class="tabla"></i></div>
        {:else}<div class="dice" data-v="-10,14"><h2>¿Cuál es tu primer libro?</h2><p>Escríbelo y mira su portada.</p><input bind:value={titulo} placeholder="Título" aria-label="Título del libro" maxlength="60" autocomplete="off" /><input bind:value={autoria} placeholder="Quién lo escribió" aria-label="Quién lo escribió" maxlength="50" autocomplete="off" /><a class="btn luz" href="#/crear">Crear mi estante</a></div>
          <div class="juego portada" data-v="16,-14"><div><Cover book={{ title: titulo.trim() || 'Tu primer libro', author: autoria.trim() || 'Escrito por alguien' }} /></div></div>{/if}</section>{/each}
      <div class="cuarto q-siesta" style:--c="0" style:--r="2" aria-hidden="true" inert><Objeto name="planta" size={2} /><Objeto name="gato" size={2.4} /></div>
      {#if todo}{#each STOPS as [key, name, c, r], i}<button class="salto" style:--c={c} style:--r={r} onclick={() => go(i)}><span>{name}</span></button>{/each}{/if}
    </div>
    <header class="alto"><a class="marca" href="#/" aria-label="nnnbook, inicio"><Logo h={28} /></a><span class="grow"></span><a class="ent" href="#/entrar">Entrar</a><a class="btn luz" href="#/crear">Crear cuenta</a></header>
    <nav class="plano" aria-label="Repisas"><div>{#each STOPS as [key, name, c, r], i}<button style:grid-area="{r + 1} / {c + 1}" aria-label={name} title={name} aria-current={step === i ? 'step' : undefined} onclick={() => go(i)}></button>{/each}</div><button class="ver" aria-pressed={todo} onclick={() => mapa(!todo)}>{todo ? 'Volver' : 'Ver todo'}</button></nav>
  </div></section>

  <section class="mas"><h2>Lo demás, en tarjetas</h2><p>Toca una para darle la vuelta.</p><div class="cartas">{#each CARTAS as [t, x, o, z], i}<button class={['carta', 't' + (i % 5 + 1), { vuelta: vuelta === i }]} aria-expanded={vuelta === i} onclick={() => vuelta = vuelta === i ? -1 : i} {@attach llega(['izquierda', 'abajo', 'derecha'][i % 3])}><span class="cara"><b>{t}</b><span class="ob"><Objeto name={o} size={z} /></span></span><span class="dorso" aria-hidden={vuelta !== i}>{x}</span></button>{/each}</div></section>
  <section class="cierre"><div {@attach llega('izquierda')}><h2>Hay sitio para tus libros</h2><p>En la web, en tu PC y en tu celular.</p><a class="btn luz" href="#/crear">Armar mi estante</a></div><div class="canto" aria-hidden="true" {@attach ola} {@attach llega('derecha')}>{#each LOMOS.slice(8, 24) as b (b.title)}<Lomo book={b} tag="span" />{/each}</div></section>
  <footer><Logo h={26} /><button class="link" onclick={() => chooseMotion(!moving)}>{moving ? 'Quitar animaciones' : 'Activar animaciones'}</button></footer>
</div>
{#if card}{#key card}<WordCard {...card} onclose={() => card = null} />{/key}{/if}
<style>
  .land { --bg: #f1f5e4; --ink: #23382d; --soft: #4b6054; --ribbon: #b52d53; --line: #c9d3b3; --surface: #fffdf4; --sunk: #e2e9cc; --lift: white; --on-ink: #fff3c9; --w1: #c98b62; --w2: #7a4a35; --w3: #3d221a; --mark: #ffe08a; --honey: #f2b632; background: #f1f5e4; color: #23382d; overflow-x: clip; }
  .btn { background: #fffdf4; color: #23382d; --canto: rgb(35 56 45 / .28); } .btn.main { background: #23382d; color: #fff3c9; --canto: #101c16; } .btn.luz { background: #ffd457; color: #3d221a; --canto: #c08a14; } .btn.oscuro { background: #23483a; color: #fff3c9; --canto: #132a21; }
  .tour { height: calc(100svh + var(--n) * 80svh); background: #7a4a35; } .escena { position: sticky; top: 0; height: 100svh; min-height: 30rem; overflow: clip; background: #7a4a35; }
  .mundo { position: absolute; left: 0; top: 0; transform-origin: 0 0; background: #7a4a35; opacity: .004; transition: opacity .5s; will-change: transform; } .tour:global([data-listo]) .mundo { opacity: 1; }
  .cuarto, .salto { position: absolute; left: calc(var(--g) + var(--c) * (var(--rw) + var(--g))); top: calc(var(--g) + var(--r) * (var(--rh) + var(--g))); width: var(--rw); height: var(--rh); border-radius: clamp(1.3rem, 2.4vw, 2.4rem); }
  .cuarto { overflow: clip; display: grid; grid-template-columns: 1fr 1.25fr; gap: clamp(1.5rem, 4vw, 4.5rem); padding: clamp(1.5rem, 4vw, 4.5rem); background: var(--bg); } .cuarto > * { min-width: 0; min-height: 0; } [data-v] { will-change: transform; } .dice, .juego { will-change: transform, opacity; }
  .q-inicio { --bg: #2f6b4f; color: #fff3c9; } .q-sync { --bg: #a9d8dc; } .q-meta { --bg: #ffd457; } .q-palabra { --bg: #ffb59e; } .q-amigos { --bg: #c9b8f2; } .q-anio { --bg: #dbe8bd; } .q-perfil { --bg: #ffb3c6; } .q-empezar { --bg: #8e2448; color: #ffe9dd; } .q-siesta { --bg: #f2b632; display: flex; align-items: flex-end; justify-content: space-around; padding-bottom: 0; }
  .dice { align-self: center; display: grid; justify-items: start; gap: 1.2rem; } h1 { font-size: clamp(2.7rem, 5.6vw, 6.4rem); font-weight: 850; line-height: .94; letter-spacing: -.035em; } h1 span { display: block; } h2 { font-size: clamp(2rem, 3.9vw, 4.2rem); font-weight: 800; line-height: .98; letter-spacing: -.03em; } .dice p { font-size: clamp(1.02rem, .9rem + .5vw, 1.35rem); line-height: 1.4; max-width: 32ch; } .dice input:not([type=range]) { --line: transparent; background: #fffdf4; color: #23382d; max-width: 24rem; } .dice input[type=range] { max-width: 26rem; --ribbon: #b52d53; --line: rgb(61 34 26 / .22); --surface: #fffdf4; } .mandos { display: flex; flex-wrap: wrap; align-items: center; gap: .7rem; }
  .juego { position: relative; display: flex; flex-direction: column; justify-content: center; } .tabla { flex: none; height: 1rem; margin-inline: -.6rem; background: #c98b62; border-radius: .3rem; border-bottom: .35rem solid #9b6242; }
  .saca { justify-content: flex-end; } .fila { flex: 0 1 19rem; min-height: 8rem; display: flex; align-items: flex-end; gap: 4px; padding-inline: .6rem; } .tomo { flex: 0 1 var(--w); min-width: 0; height: 100%; display: flex; align-items: flex-end; transition: transform .5s var(--spring); } .tomo :global(.spine) { flex: 1; } .fuera { transform: translateY(-2.6rem); }
  .hoja { flex: 1; min-height: 0; display: grid; align-items: center; padding-bottom: 3rem; } .pista { justify-self: center; align-self: end; background: #23483a; padding: .7rem 1.2rem; border-radius: 1rem; font-weight: 650; } .abre { display: grid; grid-template-columns: clamp(6rem, 11vw, 11rem) 1fr; gap: 1.6rem; align-items: center; background: #fffdf4; color: #3d221a; border-radius: 1.6rem; padding: 1.3rem; animation: sale .5s var(--spring); } @keyframes sale { from { transform: translateY(5rem) scale(.9); opacity: 0; } } .abre p { display: grid; gap: .5rem; } .abre b { color: #b52d53; } q { font: 400 clamp(1.1rem, 1.6vw, 1.6rem) / 1.3 var(--read); quotes: none; }
  .aparatos { flex-direction: row; align-items: flex-end; } .q-sync { grid-template: auto 1fr / 1fr; gap: 1.5rem; } .origen { flex: 0 0 22%; align-self: center; display: grid; place-items: center; position: relative; z-index: 3; } .nuevo { width: clamp(5.5rem, 14vw, 15rem); cursor: grab; touch-action: none; animation: sale .5s var(--spring); transition: transform .5s var(--spring); } .nuevo:hover { transform: rotate(-4deg) translateY(-6px); } .nuevo.drag { transition: none; cursor: grabbing; } .nuevo :global(.cover) { pointer-events: none; }
  .tres { flex: 1; display: flex; align-items: flex-end; justify-content: center; gap: clamp(.7rem, 2vw, 2rem); height: 100%; } .ap { flex: 0 1 auto; transition: transform .4s var(--spring); } .ap.over { transform: translateY(-1rem) scale(1.04); } .ap b { display: block; text-align: center; margin-top: .6rem; } .pant { display: grid; gap: 6%; padding: .7rem; background: #fffdf4; border: .55rem solid #23382d; border-radius: 1.2rem; align-content: start; } .cel .pant { width: clamp(6rem, 12vw, 14rem); aspect-ratio: 1 / 1.9; grid-template-columns: 1fr 1fr; gap: .5rem; } .web .pant { width: clamp(7rem, 14vw, 16rem); aspect-ratio: 1 / 1.25; grid-template-columns: 1fr 1fr; gap: .5rem; border-top-width: 1.5rem; } .pc .pant { width: clamp(11rem, 31vw, 36rem); aspect-ratio: 1.55; grid-template-columns: repeat(4, 1fr); gap: .5rem; border-bottom-width: 1.4rem; } .pant i { display: block; aspect-ratio: 2 / 3; background: #dfe9dc; border-radius: .3rem; } .pant span { display: block; animation: cae .6s var(--spring) both; animation-delay: calc(var(--j) * 130ms); } @keyframes cae { from { transform: translateY(-60%) scale(.6); opacity: 0; } }
  .cuenta { flex-direction: row; align-items: flex-end; gap: 1.6rem; } .arena { flex: none; } .monton { flex: 1; align-self: flex-end; display: grid; grid-template-columns: repeat(17, 1fr); grid-auto-rows: clamp(4rem, 17vh, 10rem); gap: .55rem 3px; } .monton i { align-self: end; height: var(--h); border-radius: .3rem .3rem 0 0; background: #b52d53; transform: scaleY(.8); opacity: .16; transform-origin: 50% 100%; transition: transform .5s var(--spring) calc(var(--k) * 25ms), opacity .3s; } .monton i:nth-child(3n) { background: #2f6b4f; } .monton i:nth-child(4n) { background: #7a4a35; } .monton i:nth-child(5n) { background: #fffdf4; } .monton .hay { transform: none; opacity: 1; }
  .papeles { display: flex; gap: .5rem; } .papeles button { width: 2.75rem; height: 2.75rem; border-radius: 50%; border: 3px solid #fffdf4; transition: transform .35s var(--spring); } .papeles [aria-pressed=true] { transform: scale(1.18); border-color: #47202b; } .libro { justify-content: center; } .pag { background: var(--pg); color: var(--tx); border-radius: .6rem 1.8rem 1.8rem .6rem; border-left: 1.1rem solid #b52d53; padding: clamp(1.3rem, 3.4vw, 3.6rem); font: 400 clamp(1.1rem, 2.25vw, 2.5rem) / 1.45 var(--read); max-height: 100%; overflow: auto; scrollbar-width: none; transition: background-color .4s, color .4s; user-select: none; -webkit-user-select: none; touch-action: pan-y; } .pag [role=button] { cursor: pointer; background: #ffd457; color: #3d221a; border-radius: .25em; padding: .02em .22em; transition: background-color .2s; } .pag [role=button]:hover { background: #ff9fb4; }
  .pila { position: relative; width: min(100%, 38rem); height: min(90%, 27rem); margin: auto; } .nota { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 1rem; padding: 1.7rem; border-radius: 1.8rem; background: #fffdf4; box-shadow: 0 5px 0 rgb(52 38 79 / .2); cursor: grab; touch-action: pan-y; user-select: none; transform: translateY(calc(var(--z) * 1.3rem)) scale(calc(1 - var(--z) * .06)) rotate(calc(var(--z) * -2.4deg)); z-index: calc(3 - var(--z)); } .suelta { transition: transform .38s var(--out); } .nota.t2 { background: #ffe59a; } .nota.t3 { background: #ffd3c2; } .nota header { display: flex; align-items: center; gap: .7rem; width: 100%; } .nota header i { display: grid; place-items: center; width: 2.8rem; height: 2.8rem; border-radius: 50%; background: #34264f; color: #fff; font: 800 1.2rem var(--display); } .nota header span { margin-left: auto; font-size: .95rem; } .nota p { flex: 1; font: 400 clamp(1.2rem, 1.9vw, 1.7rem) / 1.4 var(--read); } .tapa span { color: transparent; background: #ddd2f5; border-radius: .3rem; transition: color .3s, background-color .3s; } .tapa.ve span { color: inherit; background: transparent; } .nota .btn { background: #34264f; color: #fff; --canto: #1c1330; } .av { width: 100%; height: .6rem; border-radius: 1rem; background: rgb(52 38 79 / .15); overflow: hidden; } .av i { display: block; height: 100%; background: #b52d53; border-radius: inherit; }
  .anio { gap: 1.4rem; } .cuadros { display: grid; grid-template-columns: repeat(18, 1fr); gap: clamp(3px, .5vw, 8px); touch-action: pan-y; cursor: crosshair; } .cuadros i { aspect-ratio: 1; border-radius: 28%; background: #c5d69d; transition: background-color .25s; } .cuadros .n1 { background: #8fbf86; } .cuadros .n2 { background: #559a6b; } .cuadros .n3 { background: #b52d53; } .cuadros i:hover { background: #ffd457; } .anio p { font-size: 1.2rem; } .anio b { font: 800 2.2rem var(--display); margin-left: 1.2rem; } .anio b:first-child { margin-left: 0; }
  .q-perfil { grid-template: 1fr auto / 1fr; gap: 1.2rem; } .q-perfil .dice { order: 2; } .q-perfil h2 { font-size: clamp(1.8rem, 3.2vw, 3.4rem); } .mios { flex: 1; max-height: 24rem; } .mios .tomo { transition: transform .55s var(--out) calc(var(--i) * 14ms); } .q-perfil .saca { overflow: clip; } .baja { transform: translateY(108%); } .q-perfil .tabla { position: relative; z-index: 1; margin-inline: 0; }
  .portada { align-items: center; } .portada > div { width: min(100%, 21rem, 46vh); rotate: 3deg; transition: rotate .5s var(--spring); } .portada > div:hover { rotate: -2deg; }
  .salto { z-index: 5; display: grid; place-items: center; background: rgb(61 34 26 / .35); transition: background-color .2s; } .salto span { background: #fffdf4; color: #3d221a; border-radius: 3rem; padding: 1.4rem 3rem; font: 800 clamp(2.4rem, 4.4vw, 4.6rem) / 1 var(--display); } .salto:hover { background: rgb(61 34 26 / 0); }
  .alto { position: absolute; inset: 0 0 auto; z-index: 6; display: flex; align-items: center; gap: 1.3rem; height: 70px; padding: 0 5vw; background: #7a4a35; color: #ffe9c9; --v1: #ff9fb4; --v2: #cfe3a0; --v3: #ffd457; } .alto .btn { min-height: 2.6rem; padding-block: .35rem; } .marca { color: inherit; } .ent { font-weight: 700; text-decoration: none; }
  .plano { position: absolute; z-index: 6; left: 50%; top: 12px; translate: -50%; display: flex; align-items: center; gap: .9rem; color: #ffe9c9; } .plano div { display: grid; grid-template: repeat(3, 15px) / repeat(3, 34px); gap: 3px; } .plano div button { border-radius: 4px; background: #a87455; transition: background-color .25s; } .plano div button:hover { background: #e0b08e; } .plano [aria-current] { background: #ffd457 !important; } .ver { font-weight: 700; min-height: 2.75rem; }
  .mas { max-width: 82rem; margin-inline: auto; padding: clamp(4.5rem, 9vw, 8rem) var(--gutter); } .mas > p { margin: .8rem 0 2.4rem; font-size: 1.15rem; } .cartas { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.1rem; } .carta { position: relative; height: 19rem; border-radius: 1.8rem; overflow: hidden; background: var(--c1); } .carta.t1 { --c1: #ffd457; } .carta.t2 { --c1: #ffb59e; } .carta.t3 { --c1: #a9d8dc; } .carta.t4 { --c1: #c9b8f2; } .carta.t5 { --c1: #c3d992; } .cara { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between; padding: 1.5rem 1.5rem 0; transition: transform .5s var(--out); } .cara b { font: 800 clamp(1.5rem, 2.2vw, 2.1rem) / 1 var(--display); letter-spacing: -.02em; } .ob { align-self: flex-end; pointer-events: none; transition: transform .5s var(--spring); } .dorso { position: absolute; inset: 0; display: grid; align-content: end; padding: 1.6rem; background: #23382d; color: #fff3c9; font-size: 1.22rem; font-weight: 550; line-height: 1.35; transform: translateY(101%); transition: transform .5s var(--out); } .vuelta .dorso { transform: none; } .vuelta .cara { transform: translateY(-30%); } @media (hover: hover) { .carta:hover .ob { transform: translateY(-.7rem) rotate(-3deg); } }
  .cierre { background: #2f6b4f; color: #fff3c9; border-bottom: 1.1rem solid #7a4a35; display: grid; grid-template-columns: 1fr 1.3fr; gap: 3rem; align-items: end; padding: 0 var(--gutter); overflow: clip; } .cierre > :first-child { display: grid; justify-items: start; gap: 1.1rem; padding-block: 5rem; } .canto { display: flex; align-items: flex-end; gap: 4px; height: 19rem; } footer { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 2rem var(--gutter); background: #3d221a; color: #ffe9c9; --v1: #ff9fb4; --v2: #cfe3a0; --v3: #ffd457; }
  @media (max-width: 859px) { .cuarto { grid-template: auto minmax(0, 1fr) / 1fr; gap: 1.1rem; padding: 1.4rem 1.2rem; } .dice { gap: .75rem; align-self: start; width: 100%; } h1 { font-size: clamp(2.5rem, 12.4vw, 4rem); } h2 { font-size: clamp(1.75rem, 8vw, 2.8rem); } .dice p { font-size: 1rem; } .dice .btn, .juego .btn { min-height: 2.7rem; padding-inline: 1rem; } .hoja { padding-bottom: 2.8rem; } .fila { flex-basis: 9.5rem; min-height: 7rem; } .abre { padding: .8rem; gap: .9rem; grid-template-columns: 4.6rem 1fr; } q { font-size: 1rem; }
    .alto { height: 62px; padding: 0 14px; gap: .8rem; } .ent { margin-left: auto; } .plano { top: auto; bottom: 0; left: 0; right: 0; translate: none; justify-content: center; height: 62px; background: #7a4a35; } .aparatos { flex-direction: column; align-items: stretch; } .origen { flex: 1; align-self: center; } .nuevo { width: min(7.5rem, 17vh); } .tres { flex: none; height: auto; gap: .5rem; } .cel .pant { width: 20vw; } .web .pant { width: 23vw; border-top-width: 1rem; } .pc .pant { width: 34vw; border-bottom-width: .9rem; } .pant { padding: .35rem; border-width: .35rem; border-radius: .8rem; } .pant { gap: .25rem !important; } .ap b { margin-top: .3rem; font-size: .9rem; }
    .arena :global(svg) { width: 4.6rem !important; } .cuenta { gap: .9rem; } .monton { grid-template-columns: repeat(10, 1fr); grid-auto-rows: clamp(2.6rem, 8vh, 5rem); } .libro { justify-content: flex-start; } .pag { padding: 1.1rem 1.2rem; font-size: 1.12rem; border-left-width: .7rem; } .nota { padding: 1.2rem; gap: .7rem; } .pila { height: min(92%, 19rem); margin: 0 auto auto; } .cuadros { grid-template-columns: repeat(14, 1fr); gap: 4px; } .anio { justify-content: center; } .anio b { font-size: 1.6rem; margin-left: .5rem; } .anio p { font-size: 1rem; } .q-perfil { grid-template: minmax(0, 1fr) auto / 1fr; } .mios .tomo:nth-child(n + 10) { display: none; } .mios { max-height: 17rem; } .mandos { gap: .55rem; } .portada > div { width: min(62%, 26vh); }
    .cartas { grid-template-columns: 1fr 1fr; gap: .7rem; } .carta { height: 15.5rem; border-radius: 1.3rem; } .cara { padding: 1rem 1rem 0; } .cara b { font-size: 1.3rem; } .ob :global(svg) { max-width: 7rem; max-height: 8rem; } .dorso { padding: 1rem; font-size: 1rem; } .cierre { grid-template-columns: 1fr; gap: 0; } .cierre > :first-child { padding-block: 3.5rem 2rem; } .canto { height: 12rem; } .canto > :global(:nth-child(n + 9)) { display: none; } }
  @media (max-height: 640px) and (min-width: 860px) { .cuarto { padding-block: 1.4rem; } h1 { font-size: 3.4rem; } h2 { font-size: 2.3rem; } }
</style>
