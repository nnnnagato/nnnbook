<script>
  // Un año de lectura, día por día: cada cuadro se tiñe según cuánto de tu meta leíste.
  import { get } from '../lib/api.js'
  import { S, bookById } from '../lib/state.svelte.js'
  import { addDays, dayOf, longDay, minutes, parseDay, plural, today } from '../lib/format.js'
  import { openBook } from '../lib/router.svelte.js'
  import { calm, seen } from '../lib/motion.js'
  import Cover from './Cover.svelte'
  /** days: [día, segundos, meta en minutos]; mine: deja abrir cada día; reveal: 0..1 cuánto del año se ha encendido */
  let { days, mine = false, reveal = null, since = null, onpick, title = 'Actividad' } = $props()
  const now = today(), thisYear = +now.slice(0, 4)
  let year = $state(0), past = $state({}), day = $state(''), rows = $state([]), tip = $state(null), grid = $state(), at = $state(now)
  const years = $derived(mine && since ? Array.from({ length: thisYear - new Date(since).getFullYear() + 1 }, (_, i) => thisYear - i) : [])
  $effect(() => { const y = year; if (y && !past[y]) get(`/diary?from=${y}-01-01&to=${y}-12-31`).then(v => { const m = new Map(); for (const r of v) m.set(r.day, (m.get(r.day) ?? 0) + r.seconds); past[y] = [...m].map(([d, s]) => [d, s, S.me.goal_minutes]) }).catch(() => {}) })
  const map = $derived(new Map((year ? past[year] ?? [] : days).map(([d, s, g]) => [d, [s, g]])))
  const from = $derived(year ? `${year}-01-01` : addDays(now, -364)), to = $derived(year ? `${year}-12-31` : now)
  const level = (s, g) => { if (!s) return 0; const r = s / ((g || 20) * 60); return r < .5 ? 1 : r < 1 ? 2 : r < 2 ? 3 : 4 }
  const cells = $derived.by(() => {
    const start = addDays(from, -((parseDay(from).getDay() + 6) % 7)), out = []
    for (let d = start, i = 0; d <= to; d = addDays(d, 1), i++) { const [s = 0, g] = map.get(d) ?? []; out.push({ d, i, s, l: level(s, g), out: d < from, future: d > now }) }
    return out
  })
  const weeks = $derived(Math.ceil(cells.length / 7)), lit = $derived(reveal === null || reveal >= 1 ? cells.length : Math.floor(cells.length * reveal))
  // El nombre del mes va sobre la semana que contiene su día 1.
  const months = $derived.by(() => { const l = []; for (const c of cells) if (!c.out && c.d.endsWith('-01')) l.push({ w: Math.floor(c.i / 7), n: parseDay(c.d).toLocaleDateString('es', { month: 'short' }).replace('.', '') }); return l.filter((m, i) => m.w < weeks - 1 && (!i || m.w - l[i - 1].w > 2)) })
  const shown = $derived(cells.filter(c => !c.out && c.i < lit)), read = $derived(shown.filter(c => c.s)), total = $derived(read.reduce((n, c) => n + c.s, 0))
  const say = c => `${longDay(c.d)}: ${c.s ? minutes(Math.max(60, c.s)) : 'sin lectura'}`
  const sel = $derived(day ? cells.find(c => c.d === day) : null)
  $effect(() => { S.stats?.seconds; const d = day; rows = []; if (mine && d) get(`/diary?from=${d}&to=${d}`).then(v => { if (d === day) rows = v }).catch(() => {}) })

  const btn = i => grid?.children[i]
  function pick(c) {
    if (c.future) return
    at = c.d; day = day === c.d && !onpick ? '' : c.d; onpick?.(c.d)
    // La pulsación se propaga como una gota en el agua.
    if (calm()) return
    const w = Math.floor(c.i / 7), r = c.i % 7
    for (let dw = -5; dw <= 5; dw++) for (let k = 0; k < 7; k++) { const el = w + dw >= 0 && btn((w + dw) * 7 + k), far = Math.hypot(dw, k - r); if (el && far <= 5) el.animate([{ transform: 'scale(1)' }, { transform: `scale(${1 + .42 * (1 - far / 5.5)})` }, { transform: 'scale(1)' }], { duration: 420, delay: far * 38, easing: 'cubic-bezier(.77, 0, .175, 1)' }) }
  }
  function keys(e) {
    const n = { ArrowRight: 7, ArrowLeft: -7, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!n) return
    e.preventDefault(); const c = cells[(cells.findIndex(c => c.d === at)) + n]; if (c && !c.out && !c.future) { at = c.d; btn(c.i)?.focus() }
  }
  // Los cuadros cercanos al puntero crecen un poco, como hierba que se aparta.
  let warm = []
  function hover(e) {
    const el = e.target.closest('button'), c = el && cells[+el.dataset.i]
    if (!c || c.out || c.future) return leave()
    const r = el.getBoundingClientRect(); tip = { x: Math.max(135, Math.min(innerWidth - 135, r.left + r.width / 2)), y: r.top, text: say(c) }
    if (e.pointerType !== 'mouse' || calm()) return
    const next = []
    for (let dw = -2; dw <= 2; dw++) for (let k = -2; k <= 2; k++) { const row = c.i % 7 + k, b = row >= 0 && row < 7 && btn((Math.floor(c.i / 7) + dw) * 7 + row), f = 1 - Math.hypot(dw, k) / 2.6; if (b && f > 0) { b.style.scale = 1 + f * .34; next.push(b) } }
    for (const b of warm) if (!next.includes(b)) b.style.scale = ''
    warm = next
  }
  function leave() { tip = null; for (const b of warm) b.style.scale = ''; warm = [] }
</script>
<svelte:window onscroll={() => tip = null} />
<section class="act" {@attach seen()}>
  <header><h2>{title}</h2><p class="soft num">{read.length ? `${minutes(total)} en ${plural(read.length, 'día', 'días')} ${year ? `de ${year}` : 'del último año'}` : year ? `Sin lecturas en ${year}` : 'Tu primer día de lectura encenderá un cuadro'}</p>
    {#if years.length > 1}<div class="tabs" role="group" aria-label="Período"><button aria-pressed={!year} onclick={() => { year = 0; day = '' }}>Último año</button>{#each years.slice(0, 5) as y}<button class="num" aria-pressed={year === y} onclick={() => { year = y; day = '' }}>{y}</button>{/each}</div>{/if}</header>
  <div class="scroll" {@attach el => { weeks; el.scrollLeft = el.scrollWidth }}>
    <div class="plot" style:--w={weeks}>
      <div class="months" aria-hidden="true">{#each months as m}<span style:grid-column={m.w + 1}>{m.n}</span>{/each}</div>
      <div class="dow" aria-hidden="true"><span>lun</span><span>mié</span><span>vie</span></div>
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <div class="grid" role="group" aria-label="Días de lectura" bind:this={grid} onkeydown={keys} onpointerover={hover} onpointerleave={leave} onfocusin={e => { if (e.target.matches(':focus-visible')) hover(e) }} onfocusout={leave}>
        {#each cells as c (c.d)}<button data-i={c.i} class={['l' + (c.i < lit ? c.l : 0), { off: c.out || c.future, now: c.d === now }]} style:--d="{reveal === null ? Math.floor(c.i / 7) * 14 + (c.i % 7) * 18 : 0}ms" tabindex={c.d === at ? 0 : -1} disabled={c.out || c.future} aria-label={say(c)} aria-pressed={day === c.d} onclick={() => pick(c)}></button>{/each}
      </div>
    </div>
  </div>
  <div class="key"><span class="soft small">Menos</span>{#each [['l0', 'Sin lectura'], ['l1', 'Menos de media meta'], ['l2', 'Más de media meta'], ['l3', 'Meta cumplida'], ['l4', 'El doble de la meta']] as [l, t]}<i class={l} title={t}></i>{/each}<span class="soft small">Más</span></div>
  {#if sel && !onpick}<div class="day">{#key day}<div class="in"><h3>{longDay(sel.d)}</h3>
    {#if !sel.s}<p class="soft">{sel.d === now ? 'Todavía no has leído hoy. Unos minutos bastan para encender este cuadro.' : 'Ese día no hubo lectura.'}</p>{:else}<p class="num">{minutes(Math.max(60, sel.s))} de lectura</p>{/if}
    {#if rows.length}<ul>{#each rows as r}{@const b = bookById(r.book_id)}<li><button class="row" disabled={!b} onclick={e => openBook(b.id, e.currentTarget.firstElementChild)}>{#if b}<span class="mini"><Cover book={b} ribbon={false} /></span>{/if}<span class="grow">{b?.title ?? 'Sin libro'}<br /><span class="soft num">{minutes(Math.max(60, r.seconds))}</span></span></button></li>{/each}</ul>{/if}</div>{/key}</div>{/if}
</section>
{#if tip}<div class="tip num" role="presentation" style:left="{tip.x}px" style:top="{tip.y}px">{tip.text}</div>{/if}
<style>
  .act { --l0: var(--sunk); --l1: color-mix(in oklab, var(--bg), var(--ribbon) 26%); --l2: color-mix(in oklab, var(--bg), var(--ribbon) 50%); --l3: color-mix(in oklab, var(--bg), var(--ribbon) 76%); --l4: color-mix(in oklab, var(--ribbon), var(--ink) 38%); display: grid; gap: 1rem; min-width: 0; }
  header { display: flex; flex-wrap: wrap; align-items: baseline; gap: .3rem 1rem; } header .tabs { margin-left: auto; } header .tabs button { min-height: 2.4rem; padding-block: .25rem; }
  .scroll { overflow-x: auto; scrollbar-width: none; padding: .5rem .4rem; margin: -.5rem -.4rem; } .plot { display: grid; grid-template: auto auto / 2.1rem 1fr; gap: .35rem .4rem; min-width: calc(var(--w) * 1.06rem + 2.5rem); }
  .months, .grid { display: grid; grid-template-columns: repeat(var(--w), minmax(0, 1fr)); column-gap: clamp(2px, .28vw, 4px); } .months { grid-column: 2; font-size: .8rem; color: var(--soft); } .months span { width: 0; white-space: nowrap; }
  .dow { display: grid; grid-template-rows: repeat(7, 1fr); font-size: .78rem; color: var(--soft); align-items: center; line-height: 1; } .dow span:nth-child(1) { grid-row: 1; } .dow span:nth-child(2) { grid-row: 3; } .dow span:nth-child(3) { grid-row: 5; }
  .grid { grid-auto-flow: column; grid-template-rows: repeat(7, auto); row-gap: clamp(2px, .28vw, 4px); }
  .grid button, .key i { aspect-ratio: 1; border-radius: 28%; background: var(--l0); } .grid button { width: 100%; transition: background-color .5s var(--d), scale .28s var(--out); }
  .l1 { background: var(--l1) !important; } .l2 { background: var(--l2) !important; } .l3 { background: var(--l3) !important; } .l4 { background: var(--l4) !important; }
  .off { visibility: hidden; } .now { box-shadow: 0 0 0 2px var(--honey); } .grid [aria-pressed=true] { box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--ink); z-index: 1; }
  .act:not(:global([data-seen])) .grid button { background: var(--l0) !important; }
  .key { display: flex; align-items: center; justify-content: flex-end; gap: .3rem; } .key i { width: .95rem; } .key span:first-child { margin-right: .3rem; } .key span:last-child { margin-left: .3rem; }
  .day { background: var(--sunk); border-radius: var(--page-lg); padding: 1.3rem 1.5rem; animation: open .35s var(--out); } .in { display: grid; gap: .5rem; animation: fade .3s; } ul { display: flex; flex-wrap: wrap; gap: 1rem 2rem; margin-top: .5rem; } .mini { width: 2.8rem; flex: none; }
  @keyframes open { from { opacity: 0; transform: translateY(-8px); } } @keyframes fade { from { opacity: 0; } }
  .tip { position: fixed; z-index: 70; translate: -50% calc(-100% - .7rem); background: var(--ink); color: var(--on-ink); padding: .35rem .8rem; border-radius: .7rem; font-size: .88rem; font-weight: 500; white-space: nowrap; pointer-events: none; }
  @media (max-width: 859px) { .plot { min-width: calc(var(--w) * 1.2rem + 2.5rem); } .grid, .months { column-gap: 3px; } .grid { row-gap: 3px; } }
</style>
