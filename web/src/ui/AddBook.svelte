<script>
  import Sheet from './Sheet.svelte'
  import Cover from './Cover.svelte'
  import Icon from './Icon.svelte'
  import { S, addBook, bookById, fail, toast, attachFile, setCover } from '../lib/state.svelte.js'
  import { get } from '../lib/api.js'
  import { ACCEPT, inspect } from '../lib/convert.js'
  import { fold, STATUS } from '../lib/format.js'
  import { toBooks } from '../lib/importer.js'
  import { go } from '../lib/router.svelte.js'
  let { open = $bindable(false), drop = null } = $props()
  let q = $state(''), found = $state(null), busy = $state(false), msg = $state(''), form = $state(null), work = $state(''), over = $state(false)
  $effect(() => { if (open) { q = ''; found = null; msg = ''; form = null; work = '' } })
  $effect(() => { if (open && drop?.length) { const f = drop; drop = null; importFiles(f) } })
  $effect(() => {
    const t = q.trim()
    if (t.length < 2) { found = null; busy = false; return }
    const ac = new AbortController()
    busy = true
    const h = setTimeout(() => get(`/search?q=${encodeURIComponent(t)}`, { signal: ac.signal }).then(v => { found = v; msg = ''; busy = false }).catch(e => { if (!ac.signal.aborted) { msg = e.message; busy = false } }), 380)
    return () => { clearTimeout(h); ac.abort() }
  })
  const blank = o => ({ title: '', author: '', pages: null, year: null, cover: '', status: 'want', ...o })
  const same = b => S.books.find(x => fold(x.title) === fold(b.title) && fold(x.author) === fold(b.author))
  async function importFiles(list) {
    const fs = [...list]
    let last
    for (const [i, f] of fs.entries()) {
      work = fs.length > 1 ? `Añadiendo ${i + 1} de ${fs.length}: ${f.name}` : `Abriendo ${f.name}`
      try {
        const { cover, ...m } = await inspect(f)
        const had = same(m)
        if (had && !had.file_name) { await attachFile(had.id, f); if (cover && !had.cover) await setCover(had.id, cover); last = had.id }
        else if (had) { toast(`Ya tienes ${m.title}`); last = had.id }
        else last = await addBook({ ...m, status: 'want' }, f, cover)
      } catch (e) { fail(e) }
    }
    work = ''
    if (last) { open = false; toast(fs.length > 1 ? 'Libros añadidos' : `${bookById(last).title} está en tu biblioteca`, { label: 'Leer', action: () => go(`leer/${last}`) }) }
  }
  async function importList(f) {
    if (!f) return
    try {
      const all = toBooks(await f.text()), fresh = all.filter(b => !same(b))
      // La cola guarda y envía en segundo plano; se puede seguir usando la app.
      for (const b of fresh) await addBook({ ...b, quiet: true })
      open = false
      toast(fresh.length ? `${fresh.length} ${fresh.length === 1 ? 'libro importado' : 'libros importados'}${all.length > fresh.length ? `. ${all.length - fresh.length} ya estaban` : ''}` : 'Ya tenías todos esos libros')
    } catch (e) { fail(e) }
  }
  async function save() {
    const { title, author, pages, year, cover, status } = form
    if (!title.trim()) return toast('Escribe el título del libro', { error: true })
    const id = await addBook({ title: title.trim(), author: author.trim(), pages: pages || null, year: year || null, cover, status }).catch(fail)
    open = false
    if (id) go(`libro/${id}`)
  }
</script>
<Sheet bind:open title={form ? 'Añadir libro' : 'Añadir un libro'} wide>
  {#if work}<p class="work" role="status">{work}</p>
  {:else if form}
    <form class="form" onsubmit={e => { e.preventDefault(); save() }}>
      <div class="c"><Cover book={{ ...form, title: form.title || 'Sin título', progress: 0 }} /></div>
      <div class="stack grow">
        <label class="field">Título<input bind:value={form.title} maxlength="300" required /></label>
        <label class="field">Autor<input bind:value={form.author} maxlength="300" /></label>
        <div class="row"><label class="field grow">Páginas<input type="number" inputmode="numeric" min="1" bind:value={form.pages} /></label><label class="field grow">Año<input type="number" bind:value={form.year} /></label></div>
        <div class="tabs" role="group" aria-label="Estado">{#each Object.entries(STATUS) as [k, v]}<button type="button" aria-pressed={form.status === k} onclick={() => form.status = k}>{v}</button>{/each}</div>
        <div class="row wrap"><button class="btn main grow">Añadir a mi biblioteca</button><button type="button" class="btn" onclick={() => form = null}>Volver</button></div>
      </div>
    </form>
  {:else}
    <label class={['drop', { over }]} ondragover={e => { e.preventDefault(); over = true }} ondragleave={() => over = false} ondrop={e => { e.preventDefault(); over = false; importFiles(e.dataTransfer.files) }}>
      <input class="sr" type="file" multiple accept={ACCEPT} onchange={e => importFiles(e.currentTarget.files)} />
      <Icon name="file" size={30} /><span class="grow"><b>Subir archivos</b><br /><span class="soft small">EPUB, PDF, MOBI, AZW3, FB2, CBZ, DOCX, ODT, RTF, TXT, Markdown o HTML</span></span>
    </label>
    <label class="field">Buscar un libro en papel<input type="search" bind:value={q} placeholder="Título o autor" enterkeyhint="search" /></label>
    {#if msg}<p class="err">{msg}</p>{/if}
    <div class={['res', { busy }]}>
      {#each (found ?? []).map(b => ({ b, had: same(b) })) as { b, had } (b.key)}
        <button class="hit" onclick={() => had ? (open = false, go(`libro/${had.id}`)) : form = blank(b)}><span class="mini"><Cover book={{ ...b, progress: 0 }} /></span><span class="grow"><b>{b.title}</b><br /><span class="soft">{b.author}{b.year ? `, ${b.year}` : ''}</span>{#if had}<br /><span class="small">Ya está en tu biblioteca</span>{/if}</span></button>
      {:else}{#if found && !busy}<p class="soft">Nada con «{q.trim()}». Revisa el título o añádelo a mano.</p>{:else if busy}<p class="soft">Buscando</p>{/if}{/each}
    </div>
    <div class="row wrap more"><button class="link" onclick={() => form = blank({ title: q.trim() })}>Añadir a mano</button><label class="link">Importar de Goodreads o StoryGraph<input class="sr" type="file" accept=".csv,text/csv" onchange={e => importList(e.currentTarget.files[0])} /></label></div>
  {/if}
</Sheet>
<style>
  .drop { display: flex; gap: 1rem; align-items: center; padding: 1.200rem 1.300rem; border: 2px dashed var(--line); border-radius: var(--page-lg); cursor: pointer; transition: .25s; } .drop:hover, .drop.over, .drop:focus-within { border-color: var(--ink); background: var(--sunk); }
  .more { gap: .5rem 1.600rem; } .more label { position: relative; cursor: pointer; }
  .res { display: grid; gap: .3rem; transition: opacity .2s; } .busy { opacity: .5; } .hit { display: flex; gap: 1rem; align-items: center; padding: .5rem; border-radius: var(--page); } .hit:hover { background: var(--sunk); } .mini { width: 3rem; flex: none; }
  .form { display: flex; gap: 1.500rem; align-items: flex-start; } .c { width: 10rem; flex: none; } @media (max-width: 600px) { .form { flex-direction: column; } .c { width: 6.500rem; } .form .stack { width: 100%; } }
  .work { padding: 2rem 0; font-weight: 600; animation: b 1s infinite alternate; } @keyframes b { to { opacity: .5; } }
</style>
