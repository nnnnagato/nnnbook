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
  import AddBook from '../ui/AddBook.svelte'
  const secs = $derived(S.stats?.seconds ?? 0), goal = $derived(goalSeconds())
  const left = $derived(Math.max(0, Math.ceil((goal - secs) / 60)))
  const reading = $derived(S.books.filter(b => b.status === 'reading').sort((a, b) => b.progress_at - a.progress_at || b.updated - a.updated))
  const book = $derived(reading[0])
  const days = $derived([...(S.stats?.days ?? []).filter(d => d[0] !== today()), ...(secs ? [[today(), secs, goal / 60]] : [])])
  // Siete tomos, uno por día: crecen con los minutos y se vuelven dorados al cumplir la meta.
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
  let log = $state(false), target = $state(null), goalOpen = $state(false), add = $state(false), w = $state(900), more = $derived(reading.slice(1, 4)), gap = $derived(12 - (more.length * 3 + (pals.length ? 6 : 0)) % 12)
  const seen = $derived(done.slice(-Math.max(4, Math.floor((w - 90) / 44))))
</script>
<div class="torre" bind:clientWidth={w}>
  <section class="cubo libro t3" aria-label="Lo que lees ahora">
    {#if book}<button class="vol" onclick={e => openBook(book.id, e.currentTarget.querySelector('.cover'))} aria-label="Ver {book.title}"><Volume {book} yaw={-26} eager /></button>
      <div class="info"><p>{hello}, {S.me.name.split(' ')[0]}. Vas por aquí:</p><h2>{book.title}</h2><p class="clip">{book.author}</p><span class="bar"><i style:transform="scaleX({book.progress})"></i></span><p class="num">{book.pages ? `Página ${Math.round(book.progress * book.pages)} de ${book.pages}` : `${pct(book.progress)} % leído`}</p>
        <div class="row wrap">{#if book.file_name}<button class="btn main" onclick={() => go(`leer/${book.id}`)}>Seguir leyendo</button>{/if}<button class={['btn', { main: !book.file_name }]} onclick={() => { target = book; log = true }}>Anotar lectura</button></div></div>
    {:else}<button class="slot" onclick={() => add = true} aria-label="Añadir un libro"><Icon name="plus" size={40} /></button>
      <div class="info"><p>{hello}, {S.me.name.split(' ')[0]}</p><h2>¿Qué vas a leer?</h2><p>Sube un EPUB o PDF, o busca el libro de papel que tienes en la mesa.</p><div class="row wrap"><button class="btn main" onclick={() => add = true}>Añadir un libro</button><button class="btn" onclick={() => { target = null; log = true }}>Anotar lectura</button></div></div>{/if}
    <i class="suelo"></i></section>

  <section class="cubo meta t2" aria-label="Tu meta de hoy"><div><h1>{secs >= goal ? 'Meta de hoy cumplida' : secs ? `Te ${left === 1 ? 'queda' : 'quedan'} ${plural(left, 'minuto', 'minutos')} por hoy` : `Hoy, ${plural(left, 'minuto', 'minutos')}`}</h1><p class="num">{Math.floor(secs / 60)} de {S.me.goal_minutes} min. <button class="link" onclick={() => goalOpen = true}>Cambiar meta</button></p></div>
    <button class="arena" onclick={() => goalOpen = true} aria-label="Llevas {Math.floor(secs / 60)} de {S.me.goal_minutes} minutos. Ajustar la meta"><Objeto name="arena" value={secs / goal} /></button><i class="suelo"></i></section>

  <section class="cubo semana t5" {@attach llega} aria-label="Tu semana"><h2>{met === 7 ? 'Semana completa' : S.stats?.streak > 1 ? `${S.stats.streak} días seguidos` : met ? plural(met, 'día cumplido', 'días cumplidos') : 'La semana empieza aquí'}</h2>
    <ul>{#each week as d, i}<li class={[{ now: d.now, future: d.future, full: d.v >= 1 }]} style:--t="{d.v ? 26 + d.v * 59 : 0}%"><span class="tomo" role="img" aria-label="{d.n}: {minutes(d.s)}">{#if d.v}<i style:--i={i}></i>{/if}</span><b aria-hidden="true">{d.n[0].toUpperCase()}</b></li>{/each}</ul><i class="suelo"></i></section>
  <button class="cubo luz" {@attach llega} onclick={() => set({ theme: lit ? 'roble' : 'noche' })} aria-label={lit ? 'Apagar la lámpara: tema claro' : 'Encender la lámpara: tema oscuro'}><Objeto name="lampara" {lit} size={.9} /><i class="suelo"></i></button>

  <section class="cubo ano t1" {@attach llega} aria-label="Tu año"><header><h2><span class="num">{done.length}</span> de {plural(aim, 'libro', 'libros')} este año</h2><a class="link" href="#/anio">Ver tu año en libros</a></header>
    <div class="fila" {@attach ola}>{#each seen as b (b.id)}<Lomo book={b} onclick={e => openBook(b.id, e.currentTarget)} />{/each}{#each Array(holes) as _, i}<i class="hueco" style:height="{66 + i * 37 % 19}%"></i>{/each}</div><i class="suelo"></i></section>

  {#each more as b, i (b.id)}<button class={['cubo otro', 't' + (4 + i) % 5]} {@attach llega} onclick={e => openBook(b.id, e.currentTarget.querySelector('.cover'))} aria-label="{b.title}, {pct(b.progress)} %"><span class="cv"><Volume book={b} yaw={-20} /></span><i class="suelo"></i></button>{/each}
  {#if pals.length}<section class="cubo pals t3" {@attach llega}><h2>Qué leen tus amigos</h2><div>{#each pals as f (f.id)}{@const b = f.reading[0]}<div class="pal"><button onclick={e => openBook(b.id, e.currentTarget.firstElementChild)} aria-label="{f.name} lee {b.title}, {pct(b.progress)} %"><Cover book={b} /></button><a href="#/u/{f.username}"><Avatar user={f} size={30} />{f.name.split(' ')[0]}</a></div>{/each}</div><i class="suelo"></i></section>{/if}
  <div class="cubo gato t4" style:--n={gap} style:--nm={more.length % 2 ? 6 : 12} {@attach llega}><Objeto name="gato" />{#if gap > 5}<span class="nnn"><Objeto name="tomos" size={.62} /></span>{/if}<i class="suelo"></i></div>
  {#if cite && from}<section class="cubo cite" {@attach llega}><blockquote>{cite.quote}</blockquote><p><a class="link" href="#/libro/{from.id}">{from.title}</a>{from.author ? `, ${from.author}` : ''}</p></section>{/if}
  <section class="cubo act" {@attach llega}><Activity {days} mine since={S.me.created} /></section>
  <section class="cubo feed" {@attach llega}><h2>Entre amigos</h2><Feed limit={6}>{#snippet empty()}<p class="soft">Aquí verás lo que tú y tus amigos van leyendo. <a class="link" href="#/amigos">Buscar amigos</a></p>{/snippet}</Feed></section>
</div>

<LogSheet bind:open={log} book={target} />
<GoalSheet bind:open={goalOpen} />
<AddBook bind:open={add} />
<style>
  /* Un estante modular: cada compartimento tiene su color, su tamaño y algo dentro */
  .torre { --g: clamp(.55rem, 1.1vw, .95rem); display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-auto-flow: dense; gap: var(--g); margin: calc(clamp(.5rem, 1.6vw, 1.4rem) + env(safe-area-inset-top)) clamp(.5rem, 1.6vw, 1.4rem) 0; padding: var(--g); background: var(--w2); border-radius: 2rem; }
  .cubo { position: relative; min-width: 0; overflow: hidden; border-radius: 1.2rem; padding: clamp(1.1rem, 2.2vw, 2rem); background: var(--bg); box-shadow: inset 0 1.4rem 1.6rem -1.3rem rgb(43 11 34 / .45), inset 1rem 0 1.4rem -1.3rem rgb(43 11 34 / .3); transition: transform .7s var(--out), opacity .5s; } .cubo:global([data-espera]) { transform: translateY(3.5rem) scale(.94) rotate(-1.2deg); opacity: 0; }
  .t0 { background: var(--t5); } .t1 { background: var(--t1); } .t2 { background: var(--t2); } .t3 { background: var(--t3); } .t4 { background: var(--t4); } .t5 { background: var(--t5); }
  .suelo { position: absolute; inset: auto 0 0; height: 1.5rem; background: linear-gradient(rgb(43 11 34 / .2), transparent 60%), rgb(255 255 255 / .22); pointer-events: none; } .cubo > :not(.suelo) { position: relative; z-index: 1; }
  .libro { grid-column: span 7; grid-row: span 2; min-height: min(41rem, 84svh); display: flex; align-items: flex-end; gap: clamp(1.4rem, 3.4vw, 3.4rem); padding-bottom: 1rem; } .vol { width: clamp(9rem, 19vw, 18rem); flex: none; cursor: grab; } .vol:active { cursor: grabbing; } .info { align-self: center; min-width: 0; display: grid; gap: .8rem; font-size: 1.08rem; } .info h2 { font-size: clamp(2.2rem, 4.6vw, 5rem); line-height: .9; display: -webkit-box; -webkit-line-clamp: 4; line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; padding-bottom: .1em; } .bar { height: .8rem; border-radius: 1rem; background: rgb(43 11 34 / .16); overflow: hidden; } .bar i { display: block; height: 100%; border-radius: 1rem; background: var(--ink); transform-origin: 0 0; transition: transform .8s var(--out); } .info .btn:not(.main) { background: rgb(255 255 255 / .4); }
  .slot { width: clamp(9rem, 19vw, 18rem); aspect-ratio: 2 / 3; border: 3px dashed var(--ink); border-bottom: 0; border-radius: 1rem 1rem 0 0; display: grid; place-items: center; flex: none; transition: background-color .2s; } .slot :global(svg) { transition: transform .5s var(--spring); } .slot:hover { background: rgb(255 255 255 / .3); } .slot:hover :global(svg) { transform: rotate(90deg) scale(1.3); }
  .meta { grid-column: span 5; display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; padding-bottom: .8rem; } .meta > div { align-self: flex-start; display: grid; gap: .9rem; } .meta h1 { font-size: clamp(2.1rem, 3.5vw, 3.9rem); line-height: .92; } .arena { flex: none; transition: transform .6s var(--spring); } @media (hover: hover) { .arena:hover { transform: rotate(-9deg) translateY(-4px); } .luz:hover :global(svg) { transform: rotate(3deg); } .otro:hover .cv { transform: translateY(-.6rem); } }
  .semana { grid-column: span 3; display: grid; grid-template-rows: auto 1fr; gap: 1rem; padding-bottom: .8rem; } h2 { font-size: clamp(1.4rem, 2vw, 2.1rem); } ul { display: flex; gap: 3px; min-height: 9rem; } li { position: relative; flex: 1; display: flex; align-items: flex-end; } .tomo { position: absolute; inset: 0; display: flex; align-items: flex-end; } .tomo::before { content: ''; position: absolute; inset: auto 0 0; height: 85%; border-radius: .35rem .35rem 0 0; background: rgb(43 11 34 / .1); } .tomo i { position: relative; width: 100%; height: var(--t); border-radius: .35rem .35rem 0 0; background: #2f55e8; transform-origin: 50% 100%; animation: crece .7s var(--spring) both; animation-delay: calc(var(--i) * 60ms); } .full .tomo i { background: #ef4a2d; } @keyframes crece { from { transform: scaleY(0); } }
  li b { position: relative; width: 100%; text-align: center; padding-bottom: .5rem; font: 800 1.05rem var(--display); opacity: .75; } li:has(i) b { color: #fff3e2; opacity: 1; } .full:has(i) b { color: #2b0b22; } .now::after { content: ''; position: absolute; left: 50%; top: calc(15% - .8rem); width: .55rem; height: .55rem; margin-left: -.27rem; border-radius: 50%; background: var(--ink); }
  .luz { grid-column: span 2; display: grid; place-items: end center; padding: 1rem .5rem .5rem; background: #ff8fa8; } :global([data-motion]) .luz :global(svg) { width: min(100%, 9.5rem) !important; transform-origin: 50% 100%; transition: transform .6s var(--spring); }
  .ano { grid-column: span 12; padding-bottom: .5rem; } .ano header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: .3rem 1.4rem; margin-bottom: 2.4rem; } .ano h2 { font-size: clamp(1.7rem, 3.2vw, 3.2rem); } .fila { display: flex; align-items: flex-end; gap: 3px; height: 14rem; } .hueco { flex: 0 1 2.1rem; min-width: 0; border-radius: .3rem .3rem 0 0; background: rgb(43 11 34 / .1); }
  .otro { grid-column: span 3; display: grid; place-items: end center; padding: 1.6rem 1rem .5rem; } .cv { width: min(9.5rem, 62%); transition: transform .5s var(--spring); } .pals { grid-column: span 6; display: grid; gap: 1.2rem; padding-bottom: 1.9rem; } .pals > div { display: flex; gap: clamp(1rem, 2vw, 1.8rem); } .pal { flex: 0 1 8rem; min-width: 0; display: grid; gap: .6rem; } .pal button { transition: transform .5s var(--spring); } .pal button:hover { transform: translateY(-.5rem) rotate(-2deg); } .pal a { display: flex; align-items: center; gap: .45rem; font-weight: 700; text-decoration: none; }
  .gato { grid-column: span var(--n); display: flex; align-items: flex-end; justify-content: space-around; gap: 1rem; min-height: 13rem; padding: 1rem 1rem .5rem; } .cite { grid-column: span 12; display: grid; align-content: center; gap: 1rem; background: #6b1d4e; color: #ffe3ea; } .cite blockquote { font: italic 400 clamp(1.4rem, 1rem + 1.4vw, 2.2rem) / 1.35 var(--read); text-wrap: balance; } .act { grid-column: span 12; } .feed { grid-column: span 12; } .feed > :global(*) { max-width: 46rem; } .feed h2 { margin-bottom: .8rem; }
  @media (max-width: 1099px) { .semana { grid-column: span 5; } .luz { display: none; } }
  @media (max-width: 859px) { .torre { border-radius: 1.6rem; } .cubo { border-radius: 1.05rem; } .libro, .meta, .ano, .pals, .cite { grid-column: span 12; } .libro { min-height: 0; gap: 1.2rem; padding-top: 1.8rem; align-items: flex-end; } .vol, .slot { width: min(36vw, 11rem); } .info { font-size: .98rem; gap: .55rem; padding-bottom: 1.3rem; } .info h2 { font-size: clamp(1.7rem, 8.4vw, 3rem); } .meta { grid-row: 1; } .semana { grid-column: span 7; } .luz { display: grid; grid-column: span 5; } .otro { grid-column: span 6; } .gato { grid-column: span var(--nm); } .nnn { display: none; } .gato { min-height: 9rem; } .gato :global(svg) { max-width: 100%; } .fila { height: 11rem; } .arena :global(svg) { width: 4.6rem !important; } .libro .btn { padding-inline: 1.1rem; } }
</style>
