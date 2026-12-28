<script>
  import Sheet from './Sheet.svelte'
  import Range from './Range.svelte'
  import Mark from './Mark.svelte'
  import { S, saveMe, toast } from '../lib/state.svelte.js'
  import { request } from '../lib/api.js'
  import { minutes, plural } from '../lib/format.js'
  import { loadStats, fail } from '../lib/state.svelte.js'
  let { open = $bindable(false) } = $props()
  let m = $state(20), y = $state(12)
  $effect(() => { if (open) { m = S.me.goal_minutes; y = S.me.goal_books } })
  const save = shut => {
    if (!(m >= 1 && m <= 720 && y >= 1 && y <= 1000)) return toast('Revisa los números de tu meta', { error: true })
    saveMe({ goal_minutes: m, goal_books: y }); shut(); toast(`Tu meta: ${plural(m, 'minuto', 'minutos')} al día`)
  }
  // Un recordatorio que funciona en cualquier dispositivo: un evento diario para tu calendario.
  let hour = $state('21:00')
  function remind() {
    const d = new Date(), p = n => String(n).padStart(2, '0'), day = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//nnnbook//ES', 'BEGIN:VEVENT', 'UID:lectura-diaria@nnnbook', `DTSTAMP:${d.toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${day}T${hour.replace(':', '')}00`, `DURATION:PT${m}M`, 'RRULE:FREQ=DAILY', 'SUMMARY:Leer un poco', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Leer un poco', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: 'leer-un-poco.ics' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000)
    toast('Abre el archivo descargado para añadirlo a tu calendario')
  }
  const drop = s => request('DELETE', `/reading/${s.id}`).then(loadStats).catch(fail)
</script>
<Sheet bind:open title="Tu meta">
  {#snippet children(shut)}
    <Mark value={(S.stats?.seconds ?? 0) / 60 / (m || 1)} size={190} />
    <p class="big num">{m} <span>{m === 1 ? 'minuto' : 'minutos'} al día</span></p>
    <Range bind:value={m} min={5} max={120} step={5} label="Minutos al día" />
    <div class="row wrap">{#each [10, 20, 30, 45, 60] as n}<button class={['btn', { main: m === n }]} onclick={() => m = n}>{n}</button>{/each}
      <label class="row other">Otra<input type="number" inputmode="numeric" min="1" max="720" bind:value={m} /></label></div>
    <label class="field">Libros este año<input type="number" inputmode="numeric" min="1" max="1000" bind:value={y} /></label>
    <button class="btn main" onclick={() => save(shut)}>Guardar meta</button>
    <div class="row rem"><label class="field grow">Recordarme cada día a las<input type="time" bind:value={hour} /></label><button class="btn" onclick={remind} disabled={!hour}>Añadir al calendario</button></div>
    {#if S.stats?.sessions?.length}<div class="stack s"><h3>Lecturas de hoy</h3>{#each S.stats.sessions as s (s.id)}<div class="row"><span class="grow clip">{s.title ?? 'Sin libro'}</span><span class="num">{minutes(Math.max(60, s.seconds))}</span><button class="link small" onclick={() => drop(s)}>Quitar</button></div>{/each}</div>{/if}
  {/snippet}
</Sheet>
<style>.rem { align-items: flex-end; flex-wrap: wrap; } .big { font: 400 3.400rem / 1 var(--display); } .big span { font-size: 1.400rem; } .other input { width: 5.500rem !important; } .s { gap: .5rem; }</style>
