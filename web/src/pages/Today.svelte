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
  const book = $derived(reading.find(b => b.id === pick) ?? reading[0])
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
  let log = $state(false), target = $state(null), goalOpen = $state(false), add = $state(false), w = $state(900), pick = $state('')
  const seen = $derived(done.slice(-Math.max(4, Math.floor((w - 110) / 44))))
</script>
<div class="hoy">
  <header class="cab"><p>{hello}, {S.me.name.split(' ')[0]}</p><h1>{secs >= goal ? 'Meta de hoy cumplida' : secs ? `Te ${left === 1 ? 'queda' : 'quedan'} ${plural(left, 'minuto', 'minutos')} por hoy` : `Hoy, ${plural(left, 'minuto', 'minutos')}`}</h1></header>

  <section class="ahora" aria-label="Lo que lees ahora">
    <div class="nicho"><button class="arena" onclick={() => goalOpen = true} aria-label="Llevas {Math.floor(secs / 60)} de {S.me.goal_minutes} minutos. Ajustar la meta"><Objeto name="arena" value={secs / goal} /></button>
      {#if book}{#key book.id}<button class="vol" onclick={e => openBook(book.id, e.currentTarget.querySelector('.cover'))} aria-label="Ver {book.title}"><Volume {book} eager /></button>{/key}{:else}<button class="slot" onclick={() => add = true} aria-label="Añadir un libro"><Icon name="plus" size={36} /></button>{/if}
      <span class="lamp"><Objeto name="lampara" {lit} onclick={() => set({ theme: lit ? 'roble' : 'noche' })} label={lit ? 'Apagar la lámpara: tema claro' : 'Encender la lámpara: tema oscuro'} /></span></div>
    <div class="datos">{#if book}<p class="tag">Vas por aquí</p><h2>{book.title}</h2><p class="soft">{book.author}</p>
        <ul class="filas"><li><strong>Avance</strong><span class="num">{pct(book.progress)} %{book.pages ? `, página ${Math.round(book.progress * book.pages)} de ${book.pages}` : ''}</span></li><li><strong>Hoy</strong><span class="num">{Math.floor(secs / 60)} de {S.me.goal_minutes} min <button class="link" onclick={() => goalOpen = true}>Cambiar meta</button></span></li><li><strong>Racha</strong><span class="num">{S.stats?.streak ? plural(S.stats.streak, 'día seguido', 'días seguidos') : 'Empieza hoy'}</span></li></ul>
        <div class="row wrap">{#if book.file_name}<button class="btn main" onclick={() => go(`leer/${book.id}`)}>Seguir leyendo</button>{/if}<button class={['btn', { main: !book.file_name }]} onclick={() => { target = book; log = true }}>Anotar lectura</button></div>
        {#if reading.length > 1}<div class="otros" role="group" aria-label="También estás leyendo">{#each reading.slice(0, 6) as b (b.id)}<button aria-pressed={b.id === book.id} aria-label={b.title} title={b.title} onclick={() => pick = b.id}><Cover book={b} ribbon={false} /></button>{/each}</div>{/if}
      {:else}<p class="tag">Tu estante te espera</p><h2>¿Qué vas a leer?</h2><p>Sube un EPUB o PDF, o busca el libro de papel que tienes en la mesa.</p><ul class="filas"><li><strong>Hoy</strong><span class="num">{Math.floor(secs / 60)} de {S.me.goal_minutes} min <button class="link" onclick={() => goalOpen = true}>Cambiar meta</button></span></li></ul><div class="row wrap"><button class="btn main" onclick={() => add = true}>Añadir un libro</button><button class="btn" onclick={() => { target = null; log = true }}>Anotar lectura</button></div>{/if}</div>
  </section>

  <section class="bloque" {@attach llega('izquierda')}><header><h2><span class="num">{done.length}</span> de {plural(aim, 'libro', 'libros')} este año</h2><a class="link" href="#/anio">Ver tu año en libros</a></header>
    <div class="repisa" bind:clientWidth={w}><div class="fila" {@attach ola}>{#each seen as b (b.id)}<Lomo book={b} onclick={e => openBook(b.id, e.currentTarget)} />{/each}{#each Array(holes) as _, i}<i class="hueco" style:height="{66 + i * 37 % 19}%"></i>{/each}<span class="gato"><Objeto name="gato" /></span></div></div></section>

  <div class="dos">
    <section {@attach llega('abajo')}><header><h2>{met === 7 ? 'Semana completa' : S.stats?.streak > 1 ? `${S.stats.streak} días seguidos` : met ? plural(met, 'día cumplido', 'días cumplidos') : 'Tu semana'}</h2><a class="link" href="#/diario">Abrir el diario</a></header>
      <ul class="semana">{#each week as d, i}<li class={[{ now: d.now, full: d.v >= 1 }]}><span class="tomo" role="img" aria-label="{d.n}: {minutes(d.s)}">{#if d.v}<i style:height="{Math.min(100, d.v * 80)}%" style:--i={i}></i>{/if}</span><b aria-hidden="true">{d.n.slice(0, 3)}</b></li>{/each}</ul></section>
    <section {@attach llega('derecha')}><header><h2>Qué leen tus amigos</h2><a class="link" href="#/amigos">Ver a todos</a></header>
      {#if pals.length}<ul class="filas pals">{#each pals as f (f.id)}{@const b = f.reading[0]}<li><button onclick={e => openBook(b.id, e.currentTarget.firstElementChild)} aria-label="{f.name} lee {b.title}, {pct(b.progress)} %"><Cover book={b} ribbon={false} /></button><span><strong>{f.name.split(' ')[0]}</strong><br />{b.title}</span><b class="num">{pct(b.progress)} %</b></li>{/each}</ul>{:else}<p class="soft">Cuando tengas amigos, aquí verás por dónde van. <a class="link" href="#/amigos">Buscar amigos</a></p>{/if}</section>
  </div>
  <section class="bloque" {@attach llega('abajo')}><Activity {days} mine since={S.me.created} /></section>
  {#if cite && from}<section class="cite"><blockquote>{cite.quote}</blockquote><p><a class="link" href="#/libro/{from.id}">{from.title}</a>{from.author ? `, ${from.author}` : ''}</p></section>{/if}
  <section class="feed"><h2>Novedades</h2><Feed limit={6}>{#snippet empty()}<p class="soft">Aquí verás lo que tú y tus amigos van leyendo.</p>{/snippet}</Feed></section>
</div>

<LogSheet bind:open={log} book={target} />
<GoalSheet bind:open={goalOpen} />
<AddBook bind:open={add} />
<style>
  .hoy { max-width: 80rem; margin-inline: auto; padding: clamp(1.6rem, 4.5vh, 3rem) var(--gutter) 3rem; display: grid; grid-template-columns: minmax(0, 1fr); gap: clamp(3rem, 6vw, 5rem); } .hoy > * { min-width: 0; } .cab { margin-bottom: calc(clamp(3rem, 6vw, 5rem) * -1 + 1.8rem); display: grid; gap: .3rem; } .cab p { color: var(--soft); font-weight: 550; }
  .ahora { display: grid; grid-template-columns: 1.25fr 1fr; border: var(--tabla) solid var(--w2); background: var(--surface); } .nicho { display: flex; align-items: flex-end; justify-content: space-around; gap: 1rem; min-height: min(27rem, 58svh); padding: 2rem 1.4rem 0; background: linear-gradient(color-mix(in oklab, var(--w3), transparent 88%) .55rem, transparent .55rem), var(--t2); border-right: var(--tabla) solid var(--w2); } .vol { width: clamp(8rem, 17vw, 14.5rem); flex: none; animation: pone .7s var(--out); transition: transform .5s var(--out); } @keyframes pone { from { transform: translateX(-2.5rem); opacity: 0; } } @media (hover: hover) { .vol:hover { transform: translateY(-.5rem); } } .arena { flex: none; } .arena :global(svg) { width: clamp(4rem, 6.4vw, 6.2rem) !important; } .lamp :global(svg) { width: clamp(6rem, 10vw, 9.6rem) !important; }
  .slot { width: clamp(8rem, 17vw, 14.5rem); aspect-ratio: 2 / 3; border: 2px dashed var(--soft); border-bottom: 0; display: grid; place-items: center; flex: none; transition: background-color .3s; } .slot:hover { background: var(--surface); }
  .datos { padding: clamp(1.4rem, 3vw, 2.8rem); display: flex; flex-direction: column; justify-content: center; } .tag { color: var(--ribbon); font-weight: 600; } .datos h2 { font-size: clamp(1.7rem, 1.1rem + 1.8vw, 2.8rem); margin: .2rem 0 .4rem; display: -webkit-box; -webkit-line-clamp: 4; line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; } .filas { margin: 1.5rem 0; } .filas li { display: flex; justify-content: space-between; gap: .3rem 1.2rem; padding-block: .75rem; border-top: 1px solid var(--line); } .filas strong { font-weight: 600; } .datos .filas span { text-align: right; color: var(--soft); } .datos .link { color: var(--ink); margin-left: .5rem; }
  .otros { display: flex; gap: .6rem; margin-top: 1.6rem; } .otros button { width: 2.9rem; opacity: .55; border-bottom: 3px solid transparent; padding-bottom: .3rem; transition: opacity .3s, border-color .3s; } .otros button:hover, .otros [aria-pressed=true] { opacity: 1; } .otros [aria-pressed=true] { border-color: var(--honey); }
  h2 { font-size: clamp(1.45rem, 1.1rem + 1vw, 2.1rem); } section > header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: .3rem 1.4rem; margin-bottom: 1.3rem; }
  .repisa { padding: 3rem clamp(1rem, 2.6vw, 2.2rem) 0; background: linear-gradient(color-mix(in oklab, var(--w3), transparent 88%) .55rem, transparent .55rem), var(--t1); border: var(--tabla) solid var(--w2); } .fila { display: flex; align-items: flex-end; gap: 3px; height: 13rem; } .hueco { flex: 0 1 2.1rem; min-width: 0; border-radius: .2rem .2rem 0 0; background: var(--line); opacity: .7; } .gato { margin-left: auto; padding-left: 1rem; }
  .dos { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(2rem, 6vw, 5rem); } .dos > * { min-width: 0; } .semana { display: grid; grid-template-columns: repeat(7, 1fr); gap: .5rem; } .semana li { display: grid; gap: .5rem; text-align: center; } .tomo { height: 10.5rem; display: flex; align-items: flex-end; background: var(--t1); } .tomo i { width: 100%; background: var(--w1); transform-origin: 50% 100%; animation: crece .8s var(--out) both; animation-delay: calc(var(--i) * 60ms); } .full .tomo i { background: var(--honey); } @keyframes crece { from { transform: scaleY(0); } } .semana b { font-weight: 550; font-size: .92rem; color: var(--soft); } .now b { color: var(--ribbon); font-weight: 700; }
  .pals { margin: 0; } .pals li { align-items: center; justify-content: flex-start; } .pals button { width: 2.7rem; flex: none; } .pals b { margin-left: auto; }
  .cite { background: var(--w3); color: #e4ecf3; padding: clamp(2rem, 5vw, 4rem); display: grid; gap: 1.1rem; } .cite blockquote { font: italic 400 clamp(1.35rem, 1rem + 1.3vw, 2.1rem) / 1.4 var(--read); text-wrap: balance; max-width: 50rem; } .feed { max-width: 46rem; } .feed h2 { margin-bottom: .8rem; }
  @media (max-width: 859px) { .ahora { grid-template-columns: minmax(0, 1fr); } .ahora > * { min-width: 0; } .nicho { border-right: 0; border-bottom: var(--tabla) solid var(--w2); min-height: 0; padding-top: 1.6rem; } .vol, .slot { width: min(34vw, 9rem); } .dos { grid-template-columns: minmax(0, 1fr); gap: 3rem; } .fila { height: 11rem; } .gato { display: none; } .tomo { height: 8rem; } .repisa { padding-top: 2rem; } }
</style>
