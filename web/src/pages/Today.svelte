<script>
  import { S, goalSeconds } from '../lib/state.svelte.js'
  import { addDays, longDay, minutes, parseDay, pct, plural, today } from '../lib/format.js'
  import { go, openBook } from '../lib/router.svelte.js'
  import { quotes } from '../lib/quotes.svelte.js'
  import Trio from '../ui/Trio.svelte'
  import Cover from '../ui/Cover.svelte'
  import Feed from '../ui/Feed.svelte'
  import Icon from '../ui/Icon.svelte'
  import LogSheet from '../ui/LogSheet.svelte'
  import GoalSheet from '../ui/GoalSheet.svelte'
  import AddBook from '../ui/AddBook.svelte'
  const secs = $derived(S.stats?.seconds ?? 0), goal = $derived(goalSeconds())
  const left = $derived(Math.max(0, Math.ceil((goal - secs) / 60)))
  const reading = $derived(S.books.filter(b => b.status === 'reading').sort((a, b) => b.progress_at - a.progress_at || b.updated - a.updated))
  const book = $derived(reading[0])
  const week = $derived.by(() => {
    const t = today(), dow = (parseDay(t).getDay() + 6) % 7, m = new Map((S.stats?.days ?? []).map(([d, s, g]) => [d, [s, s / (g * 60)]]))
    m.set(t, [secs, secs / goal])
    return ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'].map((n, i) => { const d = addDays(t, i - dow), [s, v] = m.get(d) ?? [0, 0]; return { n, now: d === t, s, v: Math.min(1, v), future: d > t } })
  })
  const met = $derived(week.filter(d => d.v >= 1).length)
  const done = $derived(S.books.filter(b => b.status === 'read' && b.finished_on?.startsWith(today().slice(0, 4))).sort((a, b) => b.finished_on.localeCompare(a.finished_on)))
  const aim = $derived(S.me.goal_books)
  let pick = $state(0)
  const vols = $derived([
    { name: 'Hoy', note: `${Math.floor(secs / 60)} de ${Math.round(goal / 60)} min`, value: secs / goal, label: `Hoy: ${minutes(secs)} de ${minutes(goal)}` },
    { name: 'Semana', note: `${met} de 7 días`, value: week.reduce((n, d) => n + d.v, 0) / 7, label: `Tu semana: cumpliste ${met} de 7 días` },
    { name: 'Año', note: `${done.length} de ${aim} libros`, value: done.length / aim, label: `Tu año: ${done.length} de ${aim} libros` },
  ])
  // Cada día vuelve una frase distinta de las que subrayaste.
  const cites = $derived(quotes.list?.filter(q => q.quote && q.quote.length < 320) ?? [])
  const cite = $derived(cites.length ? cites[Math.floor(parseDay(today()).getTime() / 864e5) % cites.length] : null)
  const from = $derived(cite && S.books.find(b => b.id === cite.book_id))
  let log = $state(false), target = $state(null), goalOpen = $state(false), add = $state(false)
  const pages = b => b.pages ? `Página ${Math.round(b.progress * b.pages)} de ${b.pages}` : `${pct(b.progress)} % leído`
</script>
<section class="wall stage"><div class="in">
  <header><p class="soft">{longDay(today())}</p>
    <h1>{secs >= goal ? 'Meta de hoy cumplida' : secs ? `Te ${left === 1 ? 'queda' : 'quedan'} ${plural(left, 'minuto', 'minutos')} por hoy` : `Hoy, ${plural(left, 'minuto', 'minutos')}`}</h1></header>
  <div class="trio"><Trio items={vols} bind:chosen={pick} /></div>
  <div class="now wide">
    {#if book}<button class="cover" onclick={e => openBook(book.id, e.currentTarget)} aria-label="Ver {book.title}"><Cover {book} eager /></button>
    {:else}<button class="slot" onclick={() => add = true} aria-label="Añadir un libro"><Icon name="plus" size={30} /></button>{/if}
  </div></div>
  <div class="board"></div></section>

<div class="under">
  <section class="vols">
    <div class="names">{#each vols as v, i}<button aria-pressed={pick === i} onclick={() => pick = i}><b>{v.name}</b><span class="num">{v.note}</span></button>{/each}</div>
    {#key pick}<div class="open">
      {#if pick === 0}
        {#if S.stats?.sessions?.length}<ul class="log">{#each S.stats.sessions as s (s.id)}<li class="row"><span class="grow clip">{s.title ?? 'Sin libro'}</span><span class="num">{minutes(Math.max(60, s.seconds))}</span></li>{/each}</ul>
        {:else}<p>El primer tomo gana hojas con cada minuto que lees. Cuando esté completo, habrás cumplido tu meta de hoy.</p>{/if}
        <div class="row wrap"><button class="btn" onclick={() => goalOpen = true}>Cambiar meta</button>{#if S.stats?.streak}<span class="soft">{S.stats.streak === 1 ? 'Llevas 1 día cumpliendo' : `Llevas ${S.stats.streak} días seguidos`}</span>{/if}</div>
      {:else if pick === 1}
        <ul class="week">{#each week as d}<li class={[{ today: d.now, future: d.future }]}><span class="col" role="img" aria-label="{d.n}: {Math.round(d.v * 100)} % de la meta"><i style:height="{Math.max(d.v ? 8 : 0, d.v * 100)}%" class={[{ full: d.v >= 1 }]}></i></span><span aria-hidden="true">{d.n[0].toUpperCase()}</span></li>{/each}</ul>
        <div class="row wrap"><a class="btn" href="#/diario">Abrir el diario</a>{#if S.stats?.best}<span class="soft">Tu mejor racha: {plural(S.stats.best, 'día', 'días')}</span>{/if}</div>
      {:else}
        {#if done.length}<div class="year">{#each done.slice(0, 12) as b (b.id)}<button onclick={e => openBook(b.id, e.currentTarget)} aria-label={b.title}><Cover book={b} /></button>{/each}</div>{:else}<p>Aquí se irán juntando los libros que termines este año.</p>{/if}
        <div class="row wrap"><a class="btn" href="#/anio">Ver tu año en libros</a></div>
      {/if}</div>{/key}
  </section>
  <section class="info">
    {#if book}<div class="bk"><button class="thumb" onclick={e => openBook(book.id, e.currentTarget)} aria-label="Abrir la ficha de {book.title}"><Cover {book} eager /></button><div class="stack"><h2>{book.title}</h2><p class="soft">{book.author}</p><p class="num">{pages(book)}</p></div></div>
      <div class="row wrap">{#if book.file_name}<button class="btn main" onclick={() => go(`leer/${book.id}`)}>Seguir leyendo</button>{/if}
        <button class={['btn', { main: !book.file_name }]} onclick={() => { target = book; log = true }}>Anotar lectura</button></div>
      {#if reading.length > 1}<div class="also"><h3>También leyendo</h3><div class="rail">{#each reading.slice(1, 6) as b (b.id)}<button onclick={e => openBook(b.id, e.currentTarget)} aria-label={b.title}><Cover book={b} /></button>{/each}</div></div>{/if}
    {:else}<h2>¿Qué vas a leer?</h2><p>Sube un archivo EPUB o PDF para leerlo aquí, o busca el libro en papel que tienes en la mesa.</p><div class="row wrap"><button class="btn main" onclick={() => add = true}>Añadir un libro</button><button class="btn" onclick={() => { target = null; log = true }}>Anotar lectura</button></div>{/if}
  </section>
</div>

{#if cite && from}<section class="cite"><blockquote>{cite.quote}</blockquote><p><a class="link" href="#/libro/{from.id}">{from.title}</a>{from.author ? `, ${from.author}` : ''}</p></section>{/if}

<div class="pagebox feed"><h2>Entre amigos</h2><Feed limit={6}>{#snippet empty()}<p class="soft">Aquí verás lo que tú y tus amigos van leyendo. <a class="link" href="#/amigos">Buscar amigos</a></p>{/snippet}</Feed></div>

<LogSheet bind:open={log} book={target} />
<GoalSheet bind:open={goalOpen} />
<AddBook bind:open={add} />
<style>
  .in, .under { max-width: 82rem; margin-inline: auto; padding-inline: var(--gutter); display: grid; }
  .stage { overflow-x: clip; } .in { padding-top: calc(1.400rem + env(safe-area-inset-top)); row-gap: 1.800rem; align-items: end; } .wide { display: none; } header p { margin-bottom: .3rem; } .bk { display: flex; gap: 1.200rem; align-items: flex-end; } .bk .stack { gap: .35rem; min-width: 0; } .thumb { width: 6.200rem; flex: none; } header { grid-column: 1 / -1; }
  .trio { min-width: 0; padding-right: 1.500rem; } .cover { display: block; width: 100%; transform: rotate(5deg); transform-origin: 100% 100%; transition: transform .5s var(--out); margin-bottom: -1px; } .cover:hover { transform: rotate(0); }
  .slot { width: 100%; aspect-ratio: 2 / 3; border: 1px dashed var(--soft); border-bottom: 0; display: grid; place-items: center; }
  .under { gap: 2.600rem; padding-block: 1.300rem 3.500rem; }
  .names { display: grid; grid-template-columns: repeat(3, 1fr); gap: clamp(.2rem, 1.500vw, 1.400rem); padding-right: 1.500rem; } .names button { display: grid; color: var(--soft); min-height: 2.750rem; align-content: start; transition: color .2s; } .names b { font: 400 1.250rem / 1.200 var(--display); } .names button:hover, .names [aria-pressed=true] { color: var(--ink); } .names span { font-size: .95rem; }
  .open { display: grid; gap: 1.300rem; margin-top: 1.400rem; animation: show .35s; } @keyframes show { from { opacity: 0; } } .open p { max-width: 48ch; } .log li { padding: .45rem 0; border-bottom: 1px solid var(--line); }
  .week { display: flex; gap: clamp(.4rem, 2vw, 1rem); } .week li { display: grid; gap: .4rem; justify-items: center; flex: 1; max-width: 3.200rem; color: var(--soft); font-weight: 500; } .col { display: flex; align-items: flex-end; width: 100%; height: 6.500rem; background: var(--sunk); } .col i { width: 100%; background: color-mix(in oklab, var(--ink), var(--bg) 45%); transition: height .8s var(--out); } .col .full { background: var(--ink); border-top: 3px solid var(--brass); } .week .today { color: var(--ink); } .future .col { opacity: .5; }
  .year { display: grid; grid-template-columns: repeat(auto-fill, minmax(3.600rem, 1fr)); gap: .7rem; }
  .info { display: grid; gap: .7rem; align-content: start; min-width: 0; } .info .row { margin-top: .5rem; } .also { margin-top: 1.600rem; min-width: 0; } .rail { display: flex; gap: .9rem; margin-top: .8rem; } .rail button { width: 4.600rem; }
  .cite { background: var(--sunk); padding: clamp(3rem, 8vw, 6.500rem) var(--gutter); display: grid; justify-items: center; gap: 1.400rem; } .cite blockquote { font: italic 400 clamp(1.400rem, 1rem + 1.900vw, 2.300rem) / 1.400 var(--display); max-width: 34ch; text-wrap: balance; }
  .feed { max-width: 52rem; } .feed h2 { margin-bottom: 1rem; }
  @media (min-width: 1000px) {
    .in { grid-template-columns: 1.850fr 1fr; column-gap: 5rem; row-gap: 1.800rem; padding-top: 1rem; } .wide { display: block; } .thumb { display: none; } .now { padding-left: 1rem; } .now > * { width: min(13rem, 100%); }
    .under { grid-template-columns: 1.850fr 1fr; column-gap: 5rem; } .open { max-width: 40rem; }
  }
  @media (max-width: 480px) { .info .btn { width: 100%; } }
</style>
