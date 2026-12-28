<script>
  import { S, goalSeconds } from '../lib/state.svelte.js'
  import { addDays, longDay, minutes, parseDay, pct, plural, today } from '../lib/format.js'
  import { go, openBook } from '../lib/router.svelte.js'
  import Mark from '../ui/Mark.svelte'
  import Cover from '../ui/Cover.svelte'
  import Feed from '../ui/Feed.svelte'
  import LogSheet from '../ui/LogSheet.svelte'
  import GoalSheet from '../ui/GoalSheet.svelte'
  import AddBook from '../ui/AddBook.svelte'
  const secs = $derived(S.stats?.seconds ?? 0), goal = $derived(goalSeconds())
  const left = $derived(Math.max(0, Math.ceil((goal - secs) / 60)))
  const reading = $derived(S.books.filter(b => b.status === 'reading').sort((a, b) => b.progress_at - a.progress_at || b.updated - a.updated))
  const book = $derived(reading[0])
  const week = $derived.by(() => {
    const t = today(), dow = (parseDay(t).getDay() + 6) % 7, m = new Map((S.stats?.days ?? []).map(([d, s, g]) => [d, s / (g * 60)]))
    m.set(t, secs / goal)
    return ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'].map((n, i) => { const d = addDays(t, i - dow); return { n, now: d === t, v: Math.min(1, m.get(d) ?? 0), future: d > t } })
  })
  let log = $state(false), target = $state(null), goalOpen = $state(false), add = $state(false)
  const pages = b => b.pages ? `Página ${Math.round(b.progress * b.pages)} de ${b.pages}` : `${pct(b.progress)} % leído`
</script>
<div class="pagebox">
  <section class="goal">
    <p class="soft">{longDay(today())}</p>
    <h1>{secs >= goal ? 'Meta de hoy cumplida' : secs ? `Te ${left === 1 ? 'queda' : 'quedan'} ${plural(left, 'minuto', 'minutos')}` : `Hoy, ${plural(left, 'minuto', 'minutos')}`}</h1>
    <button class="nnn" onclick={() => goalOpen = true} aria-label="Cambiar la meta diaria. Llevas {minutes(secs)} de {minutes(goal)}"><Mark value={secs / goal} size="100%" /></button>
    <div class="row wrap meta"><span class="num"><b>{minutes(secs)}</b> de {minutes(goal)}</span><button class="link" onclick={() => goalOpen = true}>Cambiar meta</button></div>
  </section>

  <section class="now">
    {#if book}
      <button class="cover" onclick={e => openBook(book.id, e.currentTarget)} aria-label="Ver {book.title}"><Cover {book} eager /></button>
      <div class="stack info"><div><h2>{book.title}</h2><p class="soft">{book.author}</p></div><p class="num">{pages(book)}</p>
        <div class="row wrap">
          {#if book.file_name}<button class="btn main" onclick={() => go(`leer/${book.id}`)}>Seguir leyendo</button>{/if}
          <button class={['btn', { main: !book.file_name }]} onclick={() => { target = book; log = true }}>Anotar lectura</button>
        </div></div>
    {:else}
      <div class="empty"><h2>¿Qué vas a leer?</h2><p>Sube un archivo EPUB o PDF para leerlo aquí, o busca el libro en papel que tienes en la mesa.</p><div class="row wrap"><button class="btn main" onclick={() => add = true}>Añadir un libro</button><button class="btn" onclick={() => { target = null; log = true }}>Anotar lectura</button></div></div>
    {/if}
  </section>

  <section class="week"><h3>{S.stats?.streak ? `${plural(S.stats.streak, 'día seguido', 'días seguidos')}` : 'Tu semana'}</h3>
    <ul>{#each week as d}<li class={[{ today: d.now, future: d.future }]}><svg viewBox="0 0 34 40" role="img" aria-label="{d.n}: {Math.round(d.v * 100)} % de la meta"><path d="M5 40V5H17a12 12 0 0 1 12 12V40" /><path class="v" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset={1 - d.v} style:opacity={d.v ? 1 : 0} d="M5 40V5H17a12 12 0 0 1 12 12V40" /></svg><span aria-hidden="true">{d.n[0].toUpperCase()}</span></li>{/each}</ul>
  </section>

  {#if reading.length > 1}<section class="also"><h3>También leyendo</h3><div class="rail">{#each reading.slice(1) as b (b.id)}<button onclick={e => openBook(b.id, e.currentTarget)} aria-label={b.title}><Cover book={b} /></button>{/each}</div></section>{/if}

  <section class="feed"><h2>Entre amigos</h2><Feed limit={5}>{#snippet empty()}<p class="soft">Aquí verás lo que tú y tus amigos van leyendo. <a class="link" href="#/amigos">Buscar amigos</a></p>{/snippet}</Feed></section>
</div>
<LogSheet bind:open={log} book={target} />
<GoalSheet bind:open={goalOpen} />
<AddBook bind:open={add} />
<style>
  .pagebox { display: grid; gap: 2.800rem; }
  .goal h1 { margin: .1rem 0 1.300rem; } .nnn { display: block; width: min(100%, 25rem); transition: transform .4s var(--out); } .nnn:hover { transform: translateY(-3px); } .meta { margin-top: 1rem; gap: 1.200rem; }
  .now { display: flex; gap: 1.400rem; align-items: center; } .cover { width: min(40vw, 11.500rem); flex: none; transition: transform .5s var(--out); } .cover:hover { transform: rotate(-1.500deg) translateY(-5px); }
  .info { align-content: center; min-width: 0; }
  .week ul { display: flex; gap: clamp(.5rem, 2.500vw, 1rem); margin-top: .9rem; } li { display: grid; justify-items: center; gap: .4rem; font-weight: 600; font-size: .85rem; color: var(--soft); flex: 1; max-width: 2.600rem; } li svg { width: 100%; fill: none; stroke: var(--line); stroke-width: 10; } .v { stroke: var(--ink); transition: stroke-dashoffset 1s var(--out); } li.today { color: var(--ink); } li.today .v { stroke: var(--ribbon); } .future { opacity: .55; }
  .rail { display: flex; gap: 1.100rem; overflow-x: auto; padding: .7rem .2rem 1.400rem; scroll-snap-type: x proximity; scrollbar-width: none; } .rail button { width: 7rem; flex: none; scroll-snap-align: start; }
  .feed { min-width: 0; } .feed h2 { margin-bottom: .9rem; }
  @media (min-width: 1080px) { .pagebox { grid-template-columns: 1.050fr 1fr; column-gap: 5rem; align-items: start; } .feed { grid-column: 1 / -1; max-width: 46rem; } .now { align-self: end; } .cover { width: 14rem; } }
  @media (max-width: 480px) { .now .btn { width: 100%; } }
</style>
