<script>
  import { addDays, minutes, parseDay, shortDay, today } from '../lib/format.js'
  // Un año de lectura: cada día es una «n» que se rellena según la meta de ese día.
  let { days, weeks = 26 } = $props()
  const map = $derived(new Map(days.map(([d, s, g]) => [d, [s, g]])))
  const cells = $derived.by(() => {
    const end = today(), dow = (parseDay(end).getDay() + 6) % 7
    return Array.from({ length: weeks * 7 }, (_, i) => addDays(end, i - (weeks * 7 - 7) - dow)).map(d => { const [s = 0, g = 20] = map.get(d) ?? []; return { d, s, future: d > end, v: s ? Math.max(.25, Math.min(1, s / (g * 60))) : 0 } })
  })
  const total = $derived(cells.filter(c => c.s).length)
</script>
<div class="wrap" role="img" aria-label="Leíste {total} días en las últimas {weeks} semanas" {@attach el => { el.scrollLeft = el.scrollWidth }}>
  <div class="heat" style:--weeks={weeks}>{#each cells as c (c.d)}<i class={[{ future: c.future }]} style:--v={c.v} title="{shortDay(c.d)}: {c.s ? minutes(c.s) : 'sin lectura'}"></i>{/each}</div>
</div>
<style>
  .wrap { overflow-x: auto; scrollbar-width: none; }
  .heat { display: grid; grid-auto-flow: column; grid-template-rows: repeat(7, 1fr); grid-template-columns: repeat(var(--weeks), minmax(.85rem, 1fr)); gap: 4px; max-width: calc(var(--weeks) * 1.700rem); }
  i { aspect-ratio: 1; border-radius: 2px 45% 2px 2px; background: color-mix(in oklab, var(--ink) calc(var(--v) * 100%), var(--sunk)); }
  .future { visibility: hidden; }
</style>
