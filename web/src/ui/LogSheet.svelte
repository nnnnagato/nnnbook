<script>
  import Sheet from './Sheet.svelte'
  import Range from './Range.svelte'
  import { S, bookById, addNote, logReading, saveBook, setTimer, toast, goalSeconds } from '../lib/state.svelte.js'
  import { newId } from '../lib/api.js'
  import { longDay, pct, today } from '../lib/format.js'
  // Para libros en papel: cuánto leíste, por dónde vas y qué te pareció.
  let { open = $bindable(false), book: given, seconds = null, day = today(), pick = false } = $props()
  let chosen = $state('')
  const book = $derived(pick ? bookById(chosen) : given)
  let mins = $state(20), p = $state(0), page = $state(0), note = $state(''), spoiler = $state(false), touched = false
  $effect(() => {
    if (!open) return
    mins = seconds === null ? (S.me.goal_minutes ?? 20) : Math.max(1, Math.round(seconds / 60))
    p = Math.round((book?.progress ?? 0) * 100); page = Math.round((book?.progress ?? 0) * (book?.pages ?? 0)); note = ''; spoiler = false; touched = false
  })
  $effect(() => { if (open && pick) chosen = S.books.find(b => b.status === 'reading')?.id ?? '' })
  function startTimer(shut) { setTimer({ book: book?.id ?? null, start: Date.now(), acc: 0 }); if (book && book.status !== 'reading') saveBook(book.id, { status: 'reading' }); shut(); toast('Contando tu lectura') }
  function save(shut) {
    if (!(mins >= 1 && mins <= 1440)) return toast('Indica entre 1 y 1440 minutos', { error: true })
    const before = S.stats?.seconds ?? 0
    const prog = book?.pages ? Math.min(1, page / book.pages) : p / 100
    if (book && touched) saveBook(book.id, prog >= 1 ? { status: 'read' } : { progress: prog, location: '' })
    if (book && note.trim()) addNote(book.id, { body: note.trim(), progress: prog, spoiler })
    logReading(newId(), book?.id ?? null, mins * 60, day)
    if (S.stats && day === today()) S.stats.seconds = before + mins * 60
    if (seconds !== null) setTimer({ book: null, start: 0, acc: 0 })
    shut()
    toast(day === today() && before < goalSeconds() && before + mins * 60 >= goalSeconds() ? 'Meta de hoy cumplida' : `Guardado: ${mins} min`)
  }
</script>
<Sheet bind:open title={seconds === null ? 'Anotar lectura' : 'Terminar lectura'}>
  {#snippet children(shut)}
    {#if pick}<p class="soft">{longDay(day)}</p><label class="field">Libro<select bind:value={chosen}><option value="">Sin libro</option>{#each S.books.filter(b => b.status !== 'want') as b (b.id)}<option value={b.id}>{b.title}</option>{/each}</select></label>{:else if book}<p class="soft">{book.title}</p>{/if}
    <label class="field">Minutos leídos<input type="number" inputmode="numeric" min="1" max="1440" bind:value={mins} /></label>
    {#if book}
      {#if book.pages}
        <label class="field">Página en la que vas <small class="num">de {book.pages} ({pct(Math.min(1, page / book.pages))} %)</small><input type="number" inputmode="numeric" min="0" max={book.pages} bind:value={page} oninput={() => touched = true} /></label>
      {:else}<label class="field"><span class="num">Vas por el {p} %</span><Range bind:value={p} max={100} oninput={() => touched = true} /></label>{/if}
      <label class="field">Comentario <small>Lo verán tus amigos</small><textarea bind:value={note} maxlength="5000" placeholder="¿Qué te dejó esta lectura?"></textarea></label>
      {#if note.trim()}<label class="row"><input type="checkbox" bind:checked={spoiler} /> Cuenta algo de la trama</label>{/if}
    {/if}
    <div class="row wrap">
      <button class="btn main grow" onclick={() => save(shut)}>Guardar lectura</button>
      {#if seconds === null}{#if !S.timer.start && day === today()}<button class="btn" onclick={() => startTimer(shut)}>Cronometrar ahora</button>{/if}
      {:else}<button class="btn danger" onclick={() => { setTimer({ book: null, start: 0, acc: 0 }); shut() }}>Descartar</button>{/if}
    </div>
  {/snippet}
</Sheet>
