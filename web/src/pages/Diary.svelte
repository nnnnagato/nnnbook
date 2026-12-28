<script>
  import { get } from '../lib/api.js'
  import { kv } from '../lib/idb.js'
  import { S, bookById } from '../lib/state.svelte.js'
  import { addDays, dayOf, longDay, minutes, parseDay, plural, today } from '../lib/format.js'
  import { openBook } from '../lib/router.svelte.js'
  import Cover from '../ui/Cover.svelte'
  import Icon from '../ui/Icon.svelte'
  import LogSheet from '../ui/LogSheet.svelte'
  let month = $state(today().slice(0, 7)), rows = $state([]), day = $state(today()), log = $state(false)
  const first = $derived(month + '-01'), next = $derived(dayOf(new Date(+month.slice(0, 4), +month.slice(5), 1))), end = $derived(addDays(next, -1))
  $effect(() => {
    S.stats?.seconds; S.tick.feed
    const m = month, key = `diary:${m}`
    get(`/diary?from=${first}&to=${end}`).then(v => { if (m === month) rows = v; kv.set(key, v).catch(() => {}) }).catch(async () => { const v = (await kv.get(key)) ?? []; if (m === month) rows = v })
  })
  const by = $derived(rows.reduce((m, r) => { const d = m.get(r.day) ?? { secs: 0, list: [] }; d.secs += r.seconds; d.list.push(r); return m.set(r.day, d) }, new Map()))
  const ended = $derived(S.books.reduce((m, b) => { if (b.status === 'read' && b.finished_on?.startsWith(month)) m.set(b.finished_on, [...(m.get(b.finished_on) ?? []), b]); return m }, new Map()))
  const cells = $derived([...Array((parseDay(first).getDay() + 6) % 7).fill(null), ...Array.from({ length: +end.slice(8) }, (_, i) => addDays(first, i))])
  const title = $derived.by(() => { const t = parseDay(first).toLocaleDateString('es', { month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1) })
  const go = n => { month = dayOf(new Date(+month.slice(0, 4), +month.slice(5) - 1 + n, 1)).slice(0, 7); day = month === today().slice(0, 7) ? today() : '' }
  const face = d => ended.get(d)?.[0] ?? by.get(d)?.list.map(r => bookById(r.book_id)).find(Boolean)
  const total = $derived(rows.reduce((n, r) => n + r.seconds, 0))
  const sel = $derived(day ? by.get(day) : null)
</script>
<div class="pagebox">
  <header class="row"><h1 class="grow">{title}</h1><button class="icon" onclick={() => go(-1)} aria-label="Mes anterior"><Icon name="back" /></button><button class="icon" onclick={() => go(1)} disabled={month >= today().slice(0, 7)} aria-label="Mes siguiente"><Icon name="next" /></button></header>
  <p class="soft num">{total ? `${minutes(total)} en ${plural(by.size, 'día', 'días')}` : 'Sin lecturas anotadas'}{ended.size ? `. ${plural([...ended.values()].flat().length, 'libro terminado', 'libros terminados')}` : ''}</p>
  <div class="cols">
    <div class="cal"><div class="wk" aria-hidden="true">{#each 'LMMJVSD' as d}<span>{d}</span>{/each}</div>
      {#key month}<div class="days">{#each cells as d, i}{#if d}{@const b = face(d)}<button disabled={d > today()} aria-pressed={day === d} class={[{ now: d === today(), has: by.get(d) || ended.get(d) }]} style:--v="{by.get(d) ? Math.min(100, 25 + by.get(d).secs / S.me.goal_minutes / 60 * 75) : 0}%" onclick={() => day = d} aria-label="{longDay(d)}{by.get(d) ? `, ${minutes(by.get(d).secs)}` : ''}{ended.get(d) ? ', terminaste un libro' : ''}">
        {#if by.get(d) && !b}<span class="m num">{Math.max(1, Math.round(by.get(d).secs / 60))}<small> min</small></span>{/if}{#if b}<span class="cv"><Cover book={b} ribbon={false} /></span>{/if}<span class="n num">{+d.slice(8)}</span>{#if ended.get(d)}<i></i>{/if}</button>{:else}<span></span>{/if}{/each}</div>{/key}</div>
    <aside class="stack">{#if day}<h2>{day === today() ? 'Hoy' : longDay(day)}</h2>
      {#each ended.get(day) ?? [] as b (b.id)}<button class="row it" onclick={e => openBook(b.id, e.currentTarget.firstElementChild)}><span class="mini"><Cover book={b} ribbon={false} /></span><span>Terminaste <b>{b.title}</b></span></button>{/each}
      {#each sel?.list ?? [] as r}{@const b = bookById(r.book_id)}<button class="row it" disabled={!b} onclick={e => openBook(b.id, e.currentTarget.firstElementChild)}>{#if b}<span class="mini"><Cover book={b} ribbon={false} /></span>{/if}<span class="grow">{b?.title ?? 'Sin libro'}</span><span class="num">{minutes(Math.max(60, r.seconds))}</span></button>{:else}{#if !ended.get(day)}<p class="soft">No anotaste ninguna lectura este día.</p>{/if}{/each}
      <div><button class="btn" onclick={() => log = true}>Anotar lectura</button></div>{:else}<p class="soft">Elige un día para ver qué leíste.</p>{/if}</aside>
  </div>
</div>
<LogSheet bind:open={log} book={null} day={day || today()} pick />
<style>
  header h1 { flex: 1 1 0; min-width: 0; font-size: clamp(1.700rem, 1rem + 3.400vw, 3.600rem); } .cols { display: grid; gap: 2.500rem; margin-top: 1.800rem; } .cal { max-width: 46rem; width: 100%; }
  .wk, .days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: clamp(.25rem, .8vw, .6rem); } .wk { color: var(--soft); text-align: center; font-weight: 500; margin-bottom: .5rem; }
  .days { animation: turn .4s var(--out); } @keyframes turn { from { opacity: 0; } }
  .days button { position: relative; aspect-ratio: 2 / 3; background: var(--sunk); } .days button:disabled { background: none; opacity: .45; } .cv { position: absolute; inset: 0; } .cv :global(.cover) { height: 100%; }
  .days .has { background: color-mix(in oklab, var(--ink) var(--v), var(--sunk)); } .m { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; font: 400 clamp(1rem, 2.200vw, 1.700rem) / 1 var(--display); color: var(--bg); } .m small { font: 400 .8rem var(--body); }
  .n { position: absolute; left: 0; bottom: 0; min-width: 1.600rem; padding: .05rem .35rem; font-weight: 500; } .has .n { background: var(--bg); } .now .n { background: var(--ink); color: var(--on-ink); } .days [aria-pressed=true] { outline: 2px solid var(--brass); outline-offset: 2px; }
  .days i { position: absolute; top: -3px; right: 12%; width: 18%; height: 45%; background: var(--v2); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%); }
  .it { text-align: left; width: 100%; } .mini { width: 3rem; flex: none; }
  @media (min-width: 1000px) { .cols { grid-template-columns: 1.500fr 1fr; gap: 5rem; } aside { position: sticky; top: 6rem; align-self: start; } }
</style>
