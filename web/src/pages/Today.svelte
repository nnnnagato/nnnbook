<script>
  import { S, goalSeconds } from '../lib/state.svelte.js'
  import { addDays, minutes, parseDay, pct, plural, today } from '../lib/format.js'
  import { go, openBook } from '../lib/router.svelte.js'
  import { quotes } from '../lib/quotes.svelte.js'
  import { calm, scrub } from '../lib/motion.js'
  import Stage from '../ui/Stage.svelte'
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
  const week = $derived.by(() => {
    const t = today(), dow = (parseDay(t).getDay() + 6) % 7, m = new Map(days.map(([d, s, g]) => [d, [s, s / (g * 60)]]))
    return ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'].map((n, i) => { const d = addDays(t, i - dow), [s, v] = m.get(d) ?? [0, 0]; return { n, now: d === t, s, v: Math.min(1, v), future: d > t } })
  })
  const met = $derived(week.filter(d => d.v >= 1).length)
  const done = $derived(S.books.filter(b => b.status === 'read' && b.finished_on?.startsWith(today().slice(0, 4))).sort((a, b) => b.finished_on.localeCompare(a.finished_on)))
  const aim = $derived(S.me.goal_books)
  let pick = $state(0), scroll = $state(0), wide = $state(innerWidth > 859)
  const vols = $derived([
    { name: 'Hoy', note: `${Math.floor(secs / 60)} de ${Math.round(goal / 60)} min`, value: secs / goal },
    { name: 'Semana', note: `${met} de 7 días`, value: week.reduce((n, d) => n + d.v, 0) / 7 },
    { name: 'Año', note: `${done.length} de ${plural(aim, 'libro', 'libros')}`, value: done.length / aim },
  ])
  // El sol de la escena está donde está el de tu ventana; de noche queda encendida la lámpara.
  const hour = new Date().getHours() + new Date().getMinutes() / 60, dark = $derived((S.me.settings, document.documentElement.style.colorScheme === 'dark'))
  const sun = Math.max(.08, Math.min(.92, (hour - 6) / 14)), hello = hour < 5 ? 'Buenas noches' : hour < 12 ? 'Buenos días' : hour < 20 ? 'Buenas tardes' : 'Buenas noches'
  const view = $derived({ frame: 'trio', zoom: wide ? .55 : 1, shift: wide ? [.23, .08] : [0, .13], sun, night: dark ? .8 : 0, thick: vols.map(v => Math.min(1, v.value)), open: [0, 1, 2].map(i => (pick === i ? .34 : 0) + scroll * .35), yaw: -.42 + scroll * .9, pitch: .13 + scroll * .25 })
  const cites = $derived(quotes.list?.filter(q => q.quote && q.quote.length < 320) ?? [])
  const cite = $derived(cites.length ? cites[Math.floor(parseDay(today()).getTime() / 864e5) % cites.length] : null)
  const from = $derived(cite && S.books.find(b => b.id === cite.book_id))
  let log = $state(false), target = $state(null), goalOpen = $state(false), add = $state(false)
</script>
<svelte:window onresize={() => wide = innerWidth > 859} />
<section class="stage" {@attach scrub(v => { if (!calm()) scroll = Math.max(0, (v - .5) * 2) })}>
  <i class="sun" class:moon={dark} style:left="{wide ? 50 + sun * 38 : 8 + sun * 66}%" style:top="{8 + Math.abs(sun - .5) * 44}%"></i>
  <div class="st"><Stage {view} onpick={i => pick = i} /></div>
  <header><p>{hello}, {S.me.name.split(' ')[0]}</p>
    <h1>{secs >= goal ? 'Meta de hoy cumplida' : secs ? `Te ${left === 1 ? 'queda' : 'quedan'} ${plural(left, 'minuto', 'minutos')} por hoy` : `Hoy, ${plural(left, 'minuto', 'minutos')}`}</h1></header>
  <div class="vols" role="group" aria-label="Tus tres tomos"><i style:--k={pick}></i>{#each vols as v, i}<button aria-pressed={pick === i} onclick={() => pick = i}><b>{v.name}</b><span class="num">{v.note}</span></button>{/each}</div>
</section>

<div class="in">
  <section class="book">
    {#if book}<button class="vol" onclick={e => openBook(book.id, e.currentTarget.querySelector('.cover'))} aria-label="Ver {book.title}"><Volume {book} eager /></button>
      <div class="stack"><div><h2>{book.title}</h2><p class="soft">{book.author}</p></div>
        <div class="pr"><span class="bar"><i style:transform="scaleX({book.progress})"></i></span><span class="num">{book.pages ? `Página ${Math.round(book.progress * book.pages)} de ${book.pages}` : `${pct(book.progress)} % leído`}</span></div>
        <div class="row wrap">{#if book.file_name}<button class="btn main" onclick={() => go(`leer/${book.id}`)}>Seguir leyendo</button>{/if}<button class={['btn', { main: !book.file_name }]} onclick={() => { target = book; log = true }}>Anotar lectura</button></div>
        {#if reading.length > 1}<div class="also"><span class="soft small">También leyendo</span><div class="rail">{#each reading.slice(1, 6) as b (b.id)}<button onclick={e => openBook(b.id, e.currentTarget)} aria-label={b.title}><Cover book={b} ribbon={false} /></button>{/each}</div></div>{/if}</div>
    {:else}<button class="slot" onclick={() => add = true} aria-label="Añadir un libro"><Icon name="plus" size={32} /></button>
      <div class="stack"><h2>¿Qué vas a leer?</h2><p>Sube un archivo EPUB o PDF para leerlo aquí, o busca el libro en papel que tienes en la mesa.</p><div class="row wrap"><button class="btn main" onclick={() => add = true}>Añadir un libro</button><button class="btn" onclick={() => { target = null; log = true }}>Anotar lectura</button></div></div>{/if}
  </section>

  <section class="detail">{#key pick}<div class="stack show">
    {#if pick === 0}<h2>Hoy</h2>
      {#if S.stats?.sessions?.length}<ul class="log">{#each S.stats.sessions as s (s.id)}<li class="row"><span class="grow clip">{s.title ?? 'Sin libro'}</span><span class="num">{minutes(Math.max(60, s.seconds))}</span></li>{/each}</ul>
      {:else}<p>Tu primer tomo gana hojas con cada minuto. Cuando esté completo, habrás cumplido la meta de hoy.</p>{/if}
      <div class="row wrap"><button class="btn" onclick={() => goalOpen = true}>Cambiar meta</button>{#if S.stats?.streak}<span class="soft">{S.stats.streak === 1 ? 'Llevas 1 día cumpliendo' : `Llevas ${S.stats.streak} días seguidos`}</span>{/if}</div>
    {:else if pick === 1}<h2>Tu semana</h2>
      <ul class="week">{#each week as d, i}<li class={[{ today: d.now, future: d.future }]}><span class="col" role="img" aria-label="{d.n}: {Math.round(d.v * 100)} % de la meta"><i style:--i={i} style:height="{Math.max(d.v ? 14 : 0, d.v * 100)}%" class={[{ full: d.v >= 1 }]}></i></span><span aria-hidden="true">{d.n[0].toUpperCase()}</span></li>{/each}</ul>
      {#if S.stats?.best}<p class="soft">Tu mejor racha: {plural(S.stats.best, 'día', 'días')}</p>{/if}
    {:else}<h2>Tu año</h2>
      {#if done.length}<div class="year">{#each done.slice(0, 8) as b (b.id)}<button onclick={e => openBook(b.id, e.currentTarget)} aria-label={b.title}><Cover book={b} /></button>{/each}</div>{:else}<p>Aquí se irán juntando los libros que termines este año.</p>{/if}
      <div><a class="btn" href="#/anio">Ver tu año en libros</a></div>{/if}
  </div>{/key}</section>
</div>

<div class="in one"><Activity {days} mine since={S.me.created} /></div>
{#if cite && from}<section class="cite"><blockquote>{cite.quote}</blockquote><p><a class="link" href="#/libro/{from.id}">{from.title}</a>{from.author ? `, ${from.author}` : ''}</p></section>{/if}
<div class="in one"><section class="feed"><h2>Entre amigos</h2><Feed limit={6}>{#snippet empty()}<p class="soft">Aquí verás lo que tú y tus amigos van leyendo. <a class="link" href="#/amigos">Buscar amigos</a></p>{/snippet}</Feed></section></div>

<LogSheet bind:open={log} book={target} />
<GoalSheet bind:open={goalOpen} />
<AddBook bind:open={add} />
<style>
  .stage { position: relative; height: clamp(27rem, 66svh, 41rem); overflow: clip; margin-left: calc(var(--side) * -1); padding-left: var(--side); background: linear-gradient(var(--sky-a), var(--sky-b) 62%, var(--bg) 96%); } .st { position: absolute; inset: 0; }
  .sun { position: absolute; width: clamp(4.5rem, 9vw, 8rem); aspect-ratio: 1; border-radius: 50%; background: #fff1d4; box-shadow: 0 0 7rem 3.5rem rgb(255 226 180 / .5); animation: rise 1.4s var(--out) both; } .moon { background: #f4e7d8; scale: .7; box-shadow: 0 0 6rem 2rem rgb(244 220 214 / .22); } @keyframes rise { from { transform: translateY(12rem); opacity: 0; } }
  header { position: relative; width: fit-content; padding: calc(3.2rem + env(safe-area-inset-top)) var(--gutter) 0; pointer-events: none; max-width: 46rem; } header p { font-size: 1.1rem; margin-bottom: .5rem; } header h1 { font-size: clamp(2.3rem, 1.4rem + 3.3vw, 4.3rem); max-width: 6.3em; line-height: 1.02; }
  .vols { position: absolute; bottom: 1.6rem; left: calc(var(--side) + var(--gutter)); display: grid; grid-template-columns: repeat(3, 1fr); padding: .35rem; border-radius: 2rem; background: color-mix(in oklab, var(--surface), transparent 14%); backdrop-filter: blur(16px); } .vols > i { position: absolute; inset: .35rem auto .35rem .35rem; width: calc((100% - .7rem) / 3); border-radius: 1.7rem; background: var(--ink); transform: translateX(calc(var(--k) * 100%)); transition: transform .42s var(--spring); }
  .vols button { position: relative; display: grid; padding: .5rem 1.4rem; text-align: center; line-height: 1.3; transition: color .2s; } .vols button b { font: 400 1.2rem / 1.2 var(--display); } .vols span { font-size: .85rem; white-space: nowrap; } .vols [aria-pressed=true] { color: var(--on-ink); }
  .in { max-width: 76rem; margin-inline: auto; padding: 2.4rem var(--gutter) 0; display: grid; gap: 3rem; } .in > * { min-width: 0; } .one { padding-top: 4rem; }
  .book { display: grid; grid-template-columns: clamp(7.5rem, 30vw, 12.5rem) minmax(0, 1fr); gap: clamp(1.6rem, 4vw, 3rem); align-items: center; } .vol { display: block; width: 100%; transition: transform .16s var(--out); } .vol:active { transform: scale(.98); } .pr { display: grid; gap: .5rem; } .bar { display: block; height: .55rem; border-radius: 1rem; background: var(--line); overflow: hidden; } .bar i { display: block; height: 100%; border-radius: inherit; background: var(--ribbon); transform-origin: 0 0; transition: transform 1s var(--out); }
  .slot { width: 100%; aspect-ratio: 2 / 3; border: 2px dashed var(--line); border-radius: var(--page); display: grid; place-items: center; transition: border-color .2s; } .slot:hover { border-color: var(--ribbon); } .also { display: grid; gap: .5rem; margin-top: .4rem; } .rail { display: flex; gap: .7rem; } .rail button { width: 3.4rem; transition: transform .25s var(--out); } @media (hover: hover) { .rail button:hover, .year button:hover { transform: translateY(-5px); } }
  .detail :global(.btn) { background: var(--surface); } .detail { background: var(--sunk); border-radius: var(--page-lg); padding: clamp(1.3rem, 2.6vw, 2rem); align-self: stretch; } .show { animation: fade .3s; } @keyframes fade { from { opacity: 0; } } .log li { padding: .5rem 0; border-bottom: 1px solid var(--line); } .log li:last-child { border: 0; }
  .week { display: flex; gap: clamp(.4rem, 1.2vw, .8rem); } .week li { display: grid; gap: .45rem; justify-items: center; flex: 1; color: var(--soft); font-weight: 600; font-size: .9rem; } .col { display: flex; align-items: flex-end; width: 100%; max-width: 2.8rem; height: 8.5rem; background: var(--line); border-radius: .8rem 1.3rem .5rem .5rem; overflow: hidden; } .col i { width: 100%; background: color-mix(in oklab, var(--ribbon), var(--bg) 45%); border-radius: inherit; transform-origin: 0 100%; animation: grow .6s var(--out) both; animation-delay: calc(var(--i) * 40ms); } .col .full { background: var(--ribbon); } @keyframes grow { from { transform: scaleY(0); } } .week .today { color: var(--ink); } .future .col { opacity: .45; }
  .year { display: grid; grid-template-columns: repeat(4, minmax(0, 5rem)); gap: .8rem; } .year button { transition: transform .25s var(--out); }
  .cite { margin: 5rem auto 1rem; padding: 0 var(--gutter); max-width: 58rem; display: grid; justify-items: center; text-align: center; gap: 1.2rem; } .cite blockquote { font: italic 400 clamp(1.5rem, 1rem + 2vw, 2.6rem) / 1.35 var(--display); text-wrap: balance; } .feed { max-width: 46rem; padding-bottom: 5rem; } .feed h2 { margin-bottom: .8rem; }
  @media (min-width: 1080px) { .in:not(.one) { grid-template-columns: 1.35fr 1fr; gap: 4rem; } }
  @media (max-width: 859px) { .stage { margin: 0; padding: 0; height: clamp(29rem, 68svh, 35rem); } header { padding-top: calc(1.6rem + env(safe-area-inset-top)); } .vols { left: var(--gutter); right: var(--gutter); bottom: .8rem; } .vols button { padding-inline: .2rem; } .vols span { font-size: .8rem; } .in { padding-top: 1.8rem; } }
</style>
