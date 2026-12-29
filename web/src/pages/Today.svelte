<script>
  import { S, goalSeconds, set, settings } from '../lib/state.svelte.js'
  import { addDays, minutes, parseDay, pct, plural, today } from '../lib/format.js'
  import { go, openBook } from '../lib/router.svelte.js'
  import { quotes } from '../lib/quotes.svelte.js'
  import { isDark, appTheme } from '../lib/themes.js'
  import Lomo from '../ui/Lomo.svelte'
  import Objeto from '../ui/Objeto.svelte'
  import Avatar from '../ui/Avatar.svelte'
  import { llega, ola } from '../lib/motion.js'
  import Volume from '../ui/Volume.svelte'
  import Cover from '../ui/Cover.svelte'
  import Activity from '../ui/Activity.svelte'
  import Feed from '../ui/Feed.svelte'
  import Icon from '../ui/Icon.svelte'
  import LogSheet from '../ui/LogSheet.svelte'
  import GoalSheet from '../ui/GoalSheet.svelte'
  import { installed, isIOS } from '../lib/device.svelte.js'
  import AddBook from '../ui/AddBook.svelte'
  const secs = $derived(S.stats?.seconds ?? 0), goal = $derived(goalSeconds())
  const left = $derived(Math.max(0, Math.ceil((goal - secs) / 60)))
  const reading = $derived(S.books.filter(b => b.status === 'reading').sort((a, b) => b.progress_at - a.progress_at || b.updated - a.updated))
  const book = $derived(reading.find(b => b.id === pick) ?? reading[0])
  const days = $derived([...(S.stats?.days ?? []).filter(d => d[0] !== today()), ...(secs ? [[today(), secs, goal / 60]] : [])])
  const week = $derived.by(() => {
    const t = today(), dow = (parseDay(t).getDay() + 6) % 7, m = new Map(days.map(([d, s, g]) => [d, [s, s / (g * 60)]]))
    return ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'].map((n, i) => { const d = addDays(t, i - dow), [s, v] = m.get(d) ?? [0, 0]; return { n, now: d === t, s, v: Math.min(1.25, v), future: d > t } })
  })
  const met = $derived(week.filter(d => d.v >= 1).length)
  const done = $derived(S.books.filter(b => b.status === 'read' && b.finished_on?.startsWith(today().slice(0, 4))).sort((a, b) => a.finished_on.localeCompare(b.finished_on)))
  const aim = $derived(S.me.goal_books), holes = $derived(Math.max(0, Math.min(40, aim - done.length)))
  const pals = $derived((S.friends?.friends ?? []).filter(f => f.reading?.length).slice(0, 4))
  const hour = new Date().getHours(), hello = hour < 5 ? 'Buenas noches' : hour < 12 ? 'Buenos días' : hour < 20 ? 'Buenas tardes' : 'Buenas noches'
  const lit = $derived(isDark(appTheme(settings()).bg))
  const cites = $derived(quotes.list?.filter(q => q.quote && q.quote.length < 320) ?? [])
  const cite = $derived(cites.length ? cites[Math.floor(parseDay(today()).getTime() / 864e5) % cites.length] : null)
  const from = $derived(cite && S.books.find(b => b.id === cite.book_id))
  let log = $state(false), target = $state(null), goalOpen = $state(false), add = $state(false), w = $state(900), pick = $state(''), tip = $state(isIOS && !installed && !localStorage.getItem('sin-aviso-instalar'))
  const seen = $derived(done.slice(-Math.max(4, Math.floor((w - 110) / 44))))
</script>
<div class="hoy">
  {#if tip}<aside class="carta t2 aviso"><img src="/icon-192.png" alt="" width="56" height="56" /><p><b>Pon nnnbook en tu pantalla de inicio</b><br />Se abre como una app y funciona sin conexión.</p><span class="row"><a class="btn main" href="#/instalar">Ver cómo</a><button class="btn" onclick={() => { tip = false; localStorage.setItem('sin-aviso-instalar', 1) }}>Ahora no</button></span></aside>{/if}
  <section class="carta ahora t1" aria-label="Lo que lees ahora">
    {#if book}{#key book.id}<button class="vol" onclick={e => openBook(book.id, e.currentTarget.querySelector('.cover'))} aria-label="Ver {book.title}"><Volume {book} eager /></button>{/key}
      <div class="datos"><p>{hello}, {S.me.name.split(' ')[0]}. Vas por aquí:</p><h2>{book.title}</h2><p>{book.author}</p><span class="bar"><i style:transform="scaleX({book.progress})"></i></span><p class="num">{book.pages ? `Página ${Math.round(book.progress * book.pages)} de ${book.pages}` : `${pct(book.progress)} % leído`}</p>
        <div class="row wrap">{#if book.file_name}<button class="btn main" onclick={() => go(`leer/${book.id}`)}>Seguir leyendo</button>{/if}<button class={['btn', { main: !book.file_name }]} onclick={() => { target = book; log = true }}>Anotar lectura</button></div>
        {#if reading.length > 1}<div class="otros" role="group" aria-label="También estás leyendo">{#each reading.slice(0, 6) as b (b.id)}<button aria-pressed={b.id === book.id} aria-label={b.title} title={b.title} onclick={() => pick = b.id}><Cover book={b} ribbon={false} /></button>{/each}</div>{/if}</div>
    {:else}<button class="slot" onclick={() => add = true} aria-label="Añadir un libro"><Icon name="plus" size={36} /></button>
      <div class="datos"><p>{hello}, {S.me.name.split(' ')[0]}</p><h2>¿Qué vas a leer?</h2><p>Sube un EPUB o PDF, o busca el libro de papel que tienes en la mesa.</p><div class="row wrap"><button class="btn main" onclick={() => add = true}>Añadir un libro</button><button class="btn" onclick={() => { target = null; log = true }}>Anotar lectura</button></div></div>{/if}</section>

  <section class="carta meta t3" aria-label="Tu meta de hoy"><div><h1>{secs >= goal ? 'Meta de hoy cumplida' : secs ? `Te ${left === 1 ? 'queda' : 'quedan'} ${plural(left, 'minuto', 'minutos')} por hoy` : `Hoy, ${plural(left, 'minuto', 'minutos')}`}</h1><p class="num">{Math.floor(secs / 60)} de {S.me.goal_minutes} min. <button class="link" onclick={() => goalOpen = true}>Cambiar meta</button></p></div>
    <div class="cosas"><button class="arena" onclick={() => goalOpen = true} aria-label="Llevas {Math.floor(secs / 60)} de {S.me.goal_minutes} minutos. Ajustar la meta"><Objeto name="arena" value={secs / goal} /></button><span class="lamp"><Objeto name="lampara" {lit} onclick={() => set({ theme: lit ? 'roble' : 'noche' })} label={lit ? 'Apagar la lámpara: tema claro' : 'Encender la lámpara: tema oscuro'} /></span></div></section>

  <section class="carta semana t5" {@attach llega('izquierda')}><header><h2>{met === 7 ? 'Semana completa' : S.stats?.streak > 1 ? `${S.stats.streak} días seguidos` : met ? plural(met, 'día cumplido', 'días cumplidos') : 'Tu semana'}</h2><a class="link" href="#/diario">Diario</a></header>
    <ul>{#each week as d, i}<li class={{ now: d.now, full: d.v >= 1 }}><span class="tomo" role="img" aria-label="{d.n}: {minutes(d.s)}">{#if d.v}<i style:height="{Math.min(100, d.v * 80)}%" style:--i={i}></i>{/if}</span><b aria-hidden="true">{d.n.slice(0, 3)}</b></li>{/each}</ul></section>
  <section class="carta pals t4" {@attach llega('derecha')}><header><h2>Qué leen tus amigos</h2><a class="link" href="#/amigos">Ver a todos</a></header>
    {#if pals.length}<div class="gente">{#each pals as f (f.id)}{@const b = f.reading[0]}<div><button onclick={e => openBook(b.id, e.currentTarget.firstElementChild)} aria-label="{f.name} lee {b.title}, {pct(b.progress)} %"><Cover book={b} /></button><a href="#/u/{f.username}"><Avatar user={f} size={28} /><span class="clip">{f.name.split(' ')[0]}</span></a></div>{/each}</div>{:else}<div class="solo"><p>Cuando tengas amigos, aquí verás por dónde van. <a class="link" href="#/amigos">Buscar amigos</a></p><Objeto name="gato" /></div>{/if}</section>

  <section class="carta ano t2" {@attach llega('abajo')}><header><h2><span class="num">{done.length}</span> de {plural(aim, 'libro', 'libros')} este año</h2><a class="link" href="#/anio">Ver tu año en libros</a></header>
    <div class="fila" bind:clientWidth={w} {@attach ola}>{#each seen as b (b.id)}<Lomo book={b} onclick={e => openBook(b.id, e.currentTarget)} />{/each}{#each Array(holes) as _, i}<i class="hueco" style:height="{66 + i * 37 % 19}%"></i>{/each}{#if pals.length}<span class="gato"><Objeto name="gato" /></span>{/if}</div></section>
  <section class="carta act" {@attach llega('izquierda')}><Activity {days} mine since={S.me.created} /></section>
  {#if cite && from}<section class="carta cite" {@attach llega('derecha')}><blockquote>{cite.quote}</blockquote><p><a class="link" href="#/libro/{from.id}">{from.title}</a>{from.author ? `, ${from.author}` : ''}</p></section>{/if}
  <section class="carta feed" class:ancha={!(cite && from)}><h2>Novedades</h2><Feed limit={6}>{#snippet empty()}<p class="soft">Aquí verás lo que tú y tus amigos van leyendo.</p>{/snippet}</Feed></section>
</div>

<LogSheet bind:open={log} book={target} />
<GoalSheet bind:open={goalOpen} />
<AddBook bind:open={add} />
<style>
  .hoy { --g: clamp(.6rem, 1.2vw, 1.1rem); display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: var(--g); max-width: 88rem; margin-inline: auto; padding: calc(var(--g) + env(safe-area-inset-top)) var(--g) 1rem; }
  .carta { min-width: 0; border-radius: clamp(1.3rem, 2.4vw, 2.2rem); padding: clamp(1.2rem, 2.4vw, 2.2rem); background: var(--surface); overflow: clip; } .t1 { background: var(--t1); } .t2 { background: var(--t2); } .t3 { background: var(--t3); } .t4 { background: var(--t4); } .t5 { background: var(--t5); }
  h2 { font-size: clamp(1.5rem, 1.1rem + 1.2vw, 2.3rem); } header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: .3rem 1.2rem; margin-bottom: 1.4rem; }
  .aviso { grid-column: span 12; display: flex; flex-wrap: wrap; align-items: center; gap: .9rem 1.2rem; padding-block: 1.1rem; order: -2; } .aviso img { border-radius: 14px; } .aviso p { flex: 1; min-width: 14rem; }
  .ahora { grid-column: span 8; min-height: min(33rem, 68svh); display: flex; align-items: center; gap: clamp(1.4rem, 4vw, 4rem); } .vol, .slot { width: clamp(9rem, 20vw, 18.5rem); flex: none; } .vol { animation: pone .6s var(--spring); transition: transform .5s var(--spring); } @keyframes pone { from { transform: translateX(-4rem) rotate(-6deg); opacity: 0; } } .slot { aspect-ratio: 2 / 3; border: 3px dashed var(--ink); border-radius: 1.2rem; display: grid; place-items: center; transition: background-color .25s, transform .4s var(--spring); } .slot :global(svg) { transition: transform .5s var(--spring); }
  .datos { min-width: 0; display: grid; gap: .7rem; font-size: 1.08rem; } .datos h2 { font-size: clamp(2.2rem, 4.4vw, 4.8rem); font-weight: 850; line-height: .94; letter-spacing: -.035em; display: -webkit-box; -webkit-line-clamp: 4; line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; padding-bottom: .1em; } .bar { height: .8rem; border-radius: 1rem; overflow: hidden; background: color-mix(in oklab, var(--ink), transparent 84%); } .bar i { display: block; height: 100%; border-radius: 1rem; background: var(--ribbon); transform-origin: 0 0; transition: transform .8s var(--out); } .datos .row { margin-top: .5rem; }
  .otros { display: flex; gap: .7rem; margin-top: .7rem; } .otros button { width: 3rem; opacity: .6; transition: transform .4s var(--spring), opacity .25s; } .otros [aria-pressed=true] { opacity: 1; transform: translateY(-.45rem) rotate(-3deg); }
  .meta { grid-column: span 4; display: flex; flex-direction: column; justify-content: space-between; gap: 1rem; padding-bottom: 0; } .meta > div:first-child { display: grid; gap: .8rem; } .meta h1 { font-size: clamp(2rem, 3.3vw, 3.6rem); font-weight: 850; line-height: .95; letter-spacing: -.03em; } .cosas { display: flex; align-items: flex-end; justify-content: space-between; } .arena { transition: transform .5s var(--spring); } .lamp :global(svg) { width: clamp(7rem, 11vw, 10.5rem) !important; }
  .semana { grid-column: span 5; } ul { display: grid; grid-template-columns: repeat(7, 1fr); gap: .5rem; } li { display: grid; gap: .5rem; text-align: center; } .tomo { height: 10rem; display: flex; align-items: flex-end; border-radius: .7rem; overflow: hidden; background: color-mix(in oklab, var(--ink), transparent 90%); } .tomo i { width: 100%; border-radius: .7rem .7rem 0 0; background: var(--v2); transform-origin: 50% 100%; animation: crece .7s var(--spring) both; animation-delay: calc(var(--i) * 60ms); } .full .tomo i { background: var(--v1); } @keyframes crece { from { transform: scaleY(0); } } li b { font-weight: 650; font-size: .95rem; } .now b { background: var(--ink); color: var(--bg); border-radius: 1rem; }
  .pals { grid-column: span 7; } .gente { display: flex; gap: clamp(.9rem, 2vw, 1.6rem); } .gente > div { flex: 0 1 7rem; min-width: 0; display: grid; gap: .6rem; } .gente button { transition: transform .45s var(--spring); } .gente a { display: flex; align-items: center; gap: .45rem; font-weight: 700; text-decoration: none; min-width: 0; } .solo { display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; } .solo p { align-self: flex-start; max-width: 28ch; font-size: 1.1rem; } .solo :global(svg) { width: 13rem !important; max-width: 38vw; }
  .ano { grid-column: span 12; padding-bottom: 0; } .fila { display: flex; align-items: flex-end; gap: 4px; height: 14rem; padding-top: 1.4rem; } .hueco { flex: 0 1 2.1rem; min-width: 0; border-radius: .35rem .35rem 0 0; background: color-mix(in oklab, var(--ink), transparent 90%); } .gato { margin-left: auto; padding-left: 1rem; }
  .act { grid-column: span 12; } .cite { grid-column: span 5; background: var(--v2); color: #fff3c9; display: grid; align-content: center; gap: 1.1rem; } :global([data-dark]) .cite { color: #16241d; } .cite blockquote { font: italic 400 clamp(1.3rem, 1rem + 1vw, 1.9rem) / 1.35 var(--read); text-wrap: balance; } .feed { grid-column: span 7; } .ancha { grid-column: span 12; } .feed h2 { margin-bottom: .8rem; }
  @media (hover: hover) { .vol:hover { transform: rotate(-3deg) translateY(-.6rem); } .slot:hover { transform: rotate(-2deg); background: var(--surface); } .slot:hover :global(svg) { transform: rotate(90deg) scale(1.3); } .otros button:hover { opacity: 1; transform: translateY(-.45rem); } .arena:hover { transform: rotate(-10deg) translateY(-4px); } .gente button:hover { transform: translateY(-.5rem) rotate(-2deg); } }
  @media (max-width: 1080px) { .ahora, .meta, .semana, .pals, .cite, .feed { grid-column: span 12; } .meta { flex-direction: row; order: -1; } .cosas { gap: 1rem; } }
  @media (max-width: 859px) { .ahora { min-height: 0; gap: 1.1rem; align-items: flex-start; } .vol, .slot { width: min(33vw, 11rem); } .datos { font-size: .98rem; gap: .5rem; } .datos h2 { font-size: clamp(1.6rem, 7.6vw, 3rem); } .datos .btn { padding-inline: 1rem; } .lamp { display: none; } .meta { padding-bottom: 0; } .meta h1 { font-size: clamp(1.8rem, 8vw, 3rem); } .arena :global(svg) { width: 4.6rem !important; } .fila { height: 11rem; } .gato { display: none; } .tomo { height: 7.5rem; } }
</style>
