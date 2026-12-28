<script>
  import { S, goalSeconds, set, settings } from '../lib/state.svelte.js'
  import { addDays, minutes, parseDay, pct, plural, today } from '../lib/format.js'
  import { go, openBook } from '../lib/router.svelte.js'
  import { quotes } from '../lib/quotes.svelte.js'
  import { isDark, appTheme } from '../lib/themes.js'
  import Balda from '../ui/Balda.svelte'
  import Lomo from '../ui/Lomo.svelte'
  import Objeto from '../ui/Objeto.svelte'
  import Retratos from '../ui/Retratos.svelte'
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
  let log = $state(false), target = $state(null), goalOpen = $state(false), add = $state(false), w = $state(900)
  const seen = $derived(done.slice(-Math.max(4, Math.floor((w - 130) / 44))))
</script>
<div class="mueble" bind:clientWidth={w}>
  <Balda h="clamp(33rem, 82svh, 43rem)" name="Hoy" glow={{ x: 88, on: lit && w > 830 }}>
    {#snippet wall()}<header><p>{hello}, {S.me.name.split(' ')[0]}</p>
      <h1>{secs >= goal ? 'Meta de hoy cumplida' : secs ? `Te ${left === 1 ? 'queda' : 'quedan'} ${plural(left, 'minuto', 'minutos')} por hoy` : `Hoy, ${plural(left, 'minuto', 'minutos')}`}</h1></header>{/snippet}
    <div class="mesa">
      <button class="arena" onclick={() => goalOpen = true} aria-label="Llevas {Math.floor(secs / 60)} de {S.me.goal_minutes} minutos. Ajustar la meta"><Objeto name="arena" value={secs / goal} size={1.15} /></button>
      {#if book}<button class="vol" onclick={e => openBook(book.id, e.currentTarget.querySelector('.cover'))} aria-label="Ver {book.title}"><Volume {book} yaw={-20} eager /></button>
        <div class="info"><h2>{book.title}</h2><p class="soft clip">{book.author}</p><span class="bar"><i style:transform="scaleX({book.progress})"></i></span><p class="num small">{book.pages ? `Página ${Math.round(book.progress * book.pages)} de ${book.pages}` : `${pct(book.progress)} % leído`}</p>
          <div class="row wrap">{#if book.file_name}<button class="btn main" onclick={() => go(`leer/${book.id}`)}>Seguir leyendo</button>{/if}<button class={['btn', { main: !book.file_name }]} onclick={() => { target = book; log = true }}>Anotar lectura</button></div></div>
      {:else}<button class="slot" onclick={() => add = true} aria-label="Añadir un libro"><Icon name="plus" size={32} /></button>
        <div class="info"><h2>¿Qué vas a leer?</h2><p>Sube un EPUB o PDF, o busca el libro de papel que tienes en la mesa.</p><div class="row wrap"><button class="btn main" onclick={() => add = true}>Añadir un libro</button><button class="btn" onclick={() => { target = null; log = true }}>Anotar lectura</button></div></div>{/if}
      <span class="lamp"><Objeto name="lampara" {lit} onclick={() => set({ theme: lit ? 'roble' : 'noche' })} label={lit ? 'Apagar la lámpara: tema claro' : 'Encender la lámpara: tema oscuro'} /></span>
    </div>
    {#snippet plate()}<span class="lip num">{Math.floor(secs / 60)} de {S.me.goal_minutes} min</span><button class="lip link" onclick={() => goalOpen = true}>Cambiar meta</button>{/snippet}
  </Balda>

  <Balda h="19rem" name="Tu semana">
    <div class="semana"><ul>{#each week as d, i}<li class={[{ now: d.now, future: d.future, full: d.v >= 1 }]} style:--t="{d.v ? 34 + d.v * 53 : 0}%"><span class="tomo" role="img" aria-label="{d.n}: {minutes(d.s)}">{#if d.v}<i style:--i={i}></i>{/if}</span><b aria-hidden="true">{d.n[0].toUpperCase()}</b></li>{/each}</ul>
      <div class="dice"><p class="big">{met === 7 ? 'Semana completa' : S.stats?.streak > 1 ? `${S.stats.streak} días seguidos` : met ? plural(met, 'día cumplido', 'días cumplidos') : 'La semana empieza aquí'}</p><p class="soft">{S.stats?.best > 1 ? `Tu mejor racha fue de ${S.stats.best} días.` : 'Cada tomo crece con lo que lees ese día. El dorado es meta cumplida.'}</p></div></div>
    {#snippet plate()}<a class="lip link" href="#/diario">Abrir el diario</a>{/snippet}
  </Balda>

  <Balda h="16rem" name="Tu año">
    <div class="ano">{#each seen as b (b.id)}<Lomo book={b} onclick={e => openBook(b.id, e.currentTarget)} />{/each}{#each Array(holes) as _, i}<i class="hueco" style:height="{70 + i * 37 % 19}%"></i>{/each}{#if !holes}<span class="premio"><Objeto name="planta" /></span>{/if}</div>
    {#snippet plate()}<span class="lip num">{done.length > aim ? `${plural(done.length, 'libro', 'libros')}, tu meta era ${aim}` : `${done.length} de ${plural(aim, 'libro', 'libros')}`}</span><a class="lip link" href="#/anio">Ver tu año en libros</a>{/snippet}
  </Balda>

  {#if pals.length}<Retratos friends={pals} max={4} name="Qué leen tus amigos">{#snippet plate()}<a class="lip link" href="#/amigos">Ver a todos</a>{/snippet}</Retratos>{/if}

  <div class="cajon">
    <div><Activity {days} mine since={S.me.created} /></div>
    {#if cite && from}<section class="cite"><blockquote>{cite.quote}</blockquote><p><a class="link" href="#/libro/{from.id}">{from.title}</a>{from.author ? `, ${from.author}` : ''}</p></section>{/if}
    <section class="feed"><h2>Entre amigos</h2><Feed limit={6}>{#snippet empty()}<p class="soft">Aquí verás lo que tú y tus amigos van leyendo. <a class="link" href="#/amigos">Buscar amigos</a></p>{/snippet}</Feed></section>
  </div>
  <Balda h="11rem"><div class="fin"><Objeto name="gato" /></div></Balda>
</div>

<LogSheet bind:open={log} book={target} />
<GoalSheet bind:open={goalOpen} />
<AddBook bind:open={add} />
<style>
  header { padding-top: calc(clamp(1.6rem, 5svh, 3.4rem) + env(safe-area-inset-top)); max-width: 48rem; } header p { font-size: 1.1rem; margin-bottom: .35rem; } header h1 { font-size: clamp(2.3rem, 1.3rem + 3.1vw, 4.1rem); line-height: 1.03; }
  .mesa { display: flex; align-items: flex-end; gap: clamp(1.2rem, 3vw, 2.8rem); width: 100%; } .arena { flex: none; transition: transform .16s var(--out); } .arena:active { transform: scale(.98); } .vol { width: clamp(7.6rem, 14vw, 12.5rem); flex: none; transition: transform .25s var(--out); } @media (hover: hover) { .vol:hover { transform: translateY(-6px); } }
  .info { flex: 0 1 25rem; min-width: 0; display: grid; gap: .45rem; padding-bottom: 1.3rem; } .info h2 { display: -webkit-box; -webkit-line-clamp: 3; line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; } .info .row { margin-top: .4rem; } .bar { display: block; height: .5rem; border-radius: .2rem; background: var(--line); overflow: hidden; margin-top: .3rem; } .bar i { display: block; height: 100%; background: var(--ribbon); transform-origin: 0 0; transition: transform .8s var(--out); } .lamp { margin-left: auto; }
  .slot { width: clamp(7.6rem, 14vw, 12.5rem); aspect-ratio: 2 / 3; border: 2px dashed var(--soft); border-bottom: 0; border-radius: var(--page) var(--page) 0 0; display: grid; place-items: center; flex: none; transition: border-color .2s; } .slot:hover { border-color: var(--ribbon); }
  .lip { color: var(--cream); font-weight: 600; font-size: .95rem; text-shadow: 0 1px 2px rgb(20 8 2 / .6); }
  .semana { display: flex; align-items: flex-end; gap: clamp(1.4rem, 5vw, 4.5rem); width: 100%; } ul { display: flex; gap: 4px; height: 15.5rem; flex: none; } li { position: relative; width: clamp(2.1rem, 4.6vw, 3.3rem); display: flex; align-items: flex-end; } .tomo { position: absolute; inset: 0; display: flex; align-items: flex-end; }
  .tomo::before { content: ''; position: absolute; inset: auto 0 0; height: 87%; border: 1.5px dashed color-mix(in oklab, var(--ink), transparent 68%); border-bottom: 0; border-radius: .2rem .2rem 0 0; } .tomo i { position: relative; width: 100%; height: var(--t); border-radius: .2rem .2rem 0 0; background: linear-gradient(to right, rgb(0 0 0 / .3), rgb(255 255 255 / .16) 24%, transparent 55%, rgb(0 0 0 / .28)), var(--v3); box-shadow: .25rem 0 .5rem -.1rem rgb(20 8 2 / .4); transform-origin: 50% 100%; animation: crece .5s var(--out) both; animation-delay: calc(var(--i) * 40ms); } .full .tomo i { background: linear-gradient(to right, rgb(0 0 0 / .28), rgb(255 255 255 / .3) 24%, transparent 55%, rgb(0 0 0 / .24)), var(--v2); } @keyframes crece { from { transform: scaleY(.6); opacity: 0; } }
  li b { position: relative; width: 100%; text-align: center; padding-bottom: .7rem; font: 400 1.15rem var(--display); color: var(--soft); } li:not(.future):has(i) b { color: #fff8ea; } .full:has(i) b { color: #38260b !important; } .now::after { content: ''; position: absolute; left: 50%; top: calc(13% - 1.1rem); width: .55rem; height: .9rem; margin-left: -.27rem; background: var(--ribbon); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%); }
  .dice { align-self: center; display: grid; gap: .3rem; max-width: 24rem; } .big { font: 400 clamp(1.4rem, 1rem + 1.4vw, 2.1rem) / 1.12 var(--display); }
  .ano { display: flex; align-items: flex-end; gap: 3px; height: 13.4rem; width: 100%; } .hueco { flex: 0 1 2.1rem; min-width: 0; border: 1.5px dashed color-mix(in oklab, var(--ink), transparent 66%); border-bottom: 0; border-radius: .2rem .2rem 0 0; } .premio { margin-left: 2rem; }
  .cajon { display: grid; gap: 4rem; } .cajon > * { width: 100%; min-width: 0; } .cite { display: grid; justify-items: center; text-align: center; gap: 1rem; } .cite blockquote { font: italic 400 clamp(1.4rem, 1rem + 1.6vw, 2.2rem) / 1.4 var(--read); text-wrap: balance; max-width: 48rem; } .feed h2 { margin-bottom: .8rem; } .feed { max-width: 46rem; margin-inline: 0; } .fin { margin-left: auto; margin-right: 8%; }
  @media (max-width: 1099px) { .lamp { display: none; } }
  @media (max-width: 859px) { .mesa { display: grid; grid-template-columns: auto 1fr; align-items: end; gap: .8rem 1.2rem; } .arena { grid-row: 2; justify-self: end; } .arena :global(svg) { width: 4.6rem !important; } .vol, .slot { grid-row: 2; width: min(40vw, 9.5rem); } .info { grid-column: 1 / -1; grid-row: 1; padding-bottom: .4rem; } .info h2 { -webkit-line-clamp: 2; line-clamp: 2; font-size: 1.45rem; }
    .semana { gap: 1.1rem; } .dice { max-width: none; } ul { gap: 3px; } li { width: clamp(1.5rem, 7.2vw, 2.4rem); } }
</style>
