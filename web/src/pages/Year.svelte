<script>
  import { S } from '../lib/state.svelte.js'
  import { minutes, pct, plural, today } from '../lib/format.js'
  import { back, openBook } from '../lib/router.svelte.js'
  import { shareYear } from '../lib/share.js'
  import Balda from '../ui/Balda.svelte'
  import Objeto from '../ui/Objeto.svelte'
  import Repisas from '../ui/Repisas.svelte'
  import Cover from '../ui/Cover.svelte'
  import Stars from '../ui/Stars.svelte'
  import Icon from '../ui/Icon.svelte'
  const now = +today().slice(0, 4)
  let year = $state(now)
  const years = $derived([...new Set([now, ...S.books.filter(b => b.status === 'read' && b.finished_on).map(b => +b.finished_on.slice(0, 4))])].sort((a, b) => b - a))
  const read = $derived(S.books.filter(b => b.status === 'read' && b.finished_on?.startsWith(year + '-')).sort((a, b) => a.finished_on.localeCompare(b.finished_on)))
  const days = $derived((S.stats?.days ?? []).filter(d => d[0].startsWith(year + '-')))
  const secs = $derived(days.reduce((n, d) => n + d[1], 0)), pages = $derived(read.reduce((n, b) => n + (b.pages ?? 0), 0)), met = $derived(days.filter(d => d[1] >= d[2] * 60).length)
  const M = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], F = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
  const months = $derived(M.map((m, i) => ({ m, name: F[i], list: read.filter(b => +b.finished_on.slice(5, 7) === i + 1) })))
  const best = $derived(read.filter(b => b.rating).sort((a, b) => b.rating - a.rating).slice(0, 4))
  const thick = $derived(read.filter(b => b.pages).sort((a, b) => b.pages - a.pages)[0])
  const author = $derived([...read.reduce((m, b) => b.author ? m.set(b.author.split(';')[0], (m.get(b.author.split(';')[0]) ?? 0) + 1) : m, new Map())].sort((a, b) => b[1] - a[1])[0])
  // Las horas solo se conocen del último año: en años anteriores no se inventan.
  const facts = $derived([[String(read.length), read.length === 1 ? 'libro terminado' : 'libros terminados'], ...(pages ? [[pages.toLocaleString('es'), 'páginas']] : []), ...(secs ? [[minutes(secs), 'de lectura']] : []), ...(met ? [[String(met), met === 1 ? 'día con la meta cumplida' : 'días con la meta cumplida']] : [])])
</script>
<div class="mueble"><Balda tone={1} h="clamp(22rem, 54svh, 30rem)" name={String(year)}>
  {#snippet wall()}<div class="row bar"><button class="icon" onclick={() => back('')} aria-label="Volver"><Icon name="back" /></button><span class="grow"></span>{#if years.length > 1}<select bind:value={year} aria-label="Año">{#each years as y}<option value={y}>{y}</option>{/each}</select>{/if}</div>
    <div class="hero"><h1>Tu {year} en libros</h1><button class="btn main" onclick={() => shareYear({ year, name: S.me.name, facts, titles: best.map(b => b.title) })}><Icon name="share" /> Compartir como imagen</button></div>{/snippet}
  <div class="tres"><Objeto name="tomos" size={.95} /></div></Balda>
  {#if read.length}<Repisas list={read} name="Lo que leíste" deco={3} />{/if}</div><div class="pagebox">
  <dl class="facts">{#each facts as [n, t]}<div><dt class="num">{n}</dt><dd>{t}</dd></div>{/each}</dl>
  {#if read.length}
    <section><h2>Mes a mes</h2><div class="months">{#each months as x}<div role="img" aria-label="{x.name}: {plural(x.list.length, 'libro', 'libros')}"><div class="pile">{#each x.list as b, i}<i style:--i={i} style:height="{Math.max(8, Math.min(34, (b.pages ?? 260) / 22))}px" title={b.title}></i>{/each}</div><span aria-hidden="true">{x.m}</span></div>{/each}</div></section>
    {#if best.length}<section><h2>Los que más te gustaron</h2><div class="best">{#each best as b (b.id)}<button onclick={e => openBook(b.id, e.currentTarget.firstElementChild)} aria-label={b.title}><span><Cover book={b} /></span><Stars value={b.rating} readonly size={18} /></button>{/each}</div></section>{/if}
    {#if thick || author?.[1] > 1}<section class="notes">{#if thick}<p>El más largo fue <b>{thick.title}</b>, con {thick.pages.toLocaleString('es')} páginas.</p>{/if}{#if author?.[1] > 1}<p>A quien más leíste: <b>{author[0]}</b>, {author[1]} libros.</p>{/if}</section>{/if}
  {:else}<div class="empty"><h2>Ningún libro terminado en {year}</h2><p>Cuando termines uno, aparecerá aquí con su mes, sus páginas y tu valoración.</p></div>{/if}
</div>

<style>
  .bar { padding-top: calc(1.2rem + env(safe-area-inset-top)); } .bar select { width: auto; } .hero h1 { font-size: clamp(2.3rem, 1.4rem + 3vw, 4rem); max-width: 9ch; line-height: 1; margin: .6rem 0 1.4rem; } .tres { margin-left: auto; max-width: 60%; } .tres :global(svg) { width: min(22rem, 44vw) !important; }  .facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(13.5rem, 1fr)); gap: 1.6rem 2rem; margin: 0; } dt { font: 620 clamp(2.2rem, 1.4rem + 1.7vw, 3rem) / 1.15 var(--display); white-space: nowrap; } dd { margin: 0; color: var(--soft); } .pagebox section { margin-top: 4.5rem; } h2 { margin-bottom: 1.3rem; }
  /* Cada libro es un tomo tumbado en la pila de su mes, tan grueso como sus páginas */
  .months { display: grid; grid-template-columns: repeat(12, 1fr); gap: clamp(.25rem, 1vw, 1rem); align-items: end; } .months > div { display: grid; gap: .4rem; text-align: center; font-size: .92rem; color: var(--soft); } .pile { display: flex; flex-direction: column-reverse; gap: 3px; min-height: 6rem; border-bottom: 3px solid var(--line); padding-bottom: 3px; } .pile i { background: var(--v1); border-radius: .25rem .5rem .5rem .25rem; animation: land .6s var(--out) both; animation-delay: calc(var(--i) * 60ms); } .pile i:nth-child(even) { margin-left: 8%; background: var(--v2); } .pile i:nth-child(3n) { margin-right: 10%; background: var(--v3); } @keyframes land { from { transform: translateY(-4rem); opacity: 0; } }
  .best { display: grid; grid-template-columns: repeat(auto-fill, minmax(8rem, 11rem)); gap: 1.5rem; } .best button { display: grid; gap: .7rem; } .notes { display: grid; gap: .5rem; font-size: 1.2rem; }
  @media (max-width: 500px) { .months { grid-template-columns: repeat(6, 1fr); row-gap: 1.2rem; } }
</style>
