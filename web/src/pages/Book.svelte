<script>
  import { S, addBook, attachFile, bookById, fail, openFile, removeBook, saveBook, setCover, toast } from '../lib/state.svelte.js'
  import { get, request } from '../lib/api.js'
  import { ACCEPT, shrink } from '../lib/convert.js'
  import { kv } from '../lib/idb.js'
  import { pct, shortDay, size, STATUS, fold, ago } from '../lib/format.js'
  import { back, go } from '../lib/router.svelte.js'
  import Cover from '../ui/Cover.svelte'
  import Volume from '../ui/Volume.svelte'
  import Balda from '../ui/Balda.svelte'
  import Objeto from '../ui/Objeto.svelte'
  import Stars from '../ui/Stars.svelte'
  import Icon from '../ui/Icon.svelte'
  import Range from '../ui/Range.svelte'
  import Sheet from '../ui/Sheet.svelte'
  import LogSheet from '../ui/LogSheet.svelte'
  import NoteSheet from '../ui/NoteSheet.svelte'
  import Avatar from '../ui/Avatar.svelte'
  let { args } = $props()
  const id = $derived(args[0])
  const own = $derived(bookById(id))
  let other = $state(null), gone = $state(''), notes = $state([]), readers = $state([])
  const b = $derived(own ?? other), mine = $derived(!!own)
  $effect(() => { S.tick.feed; if (!own) get(`/books/${id}`).then(v => { other = v; gone = '' }).catch(e => { if (!other) gone = e.status ? 'Este libro ya no está disponible' : 'Necesitas conexión para ver este libro' }) })
  $effect(() => { S.tick.notes; const key = `notes:${id}`; get(`/books/${id}/notes`).then(v => { notes = v; kv.set(key, v).catch(() => {}) }).catch(async () => { if (!notes.length) notes = (await kv.get(key)) ?? [] }) })
  $effect(() => { S.tick.feed; get(`/books/${id}/readers`).then(v => readers = v).catch(() => {}) })
  let log = $state(false), note = $state(false), editing = $state(null), edit = $state(null), editOpen = $state(false), rev = $state(false), text = $state(''), spoil = $state(false), del = $state(false), shown = $state({}), p = $state(0)
  $effect(() => { p = Math.round((b?.progress ?? 0) * 100) })
  let shelf = $state(''), far = $state(false)
  const names = $derived([...new Set(S.books.flatMap(x => x.shelves ?? []))].filter(n => !b?.shelves?.includes(n)).sort((x, y) => x.localeCompare(y, 'es')))
  const putOn = l => saveBook(id, { shelves: [...new Set(l)] })
  const had = $derived(!mine && b && S.books.find(x => fold(x.title) === fold(b.title) && fold(x.author) === fold(b.author)))
  const hidden = n => !mine && !shown[n.id] && (n.spoiler || had && had.progress < 1 && n.progress > had.progress + .01)
  const status = k => { if (k === b.status) return; saveBook(id, { status: k }); if (k === 'read') toast('Libro terminado. ¿Qué te pareció?', { label: 'Reseñar', action: openReview }) }
  const openReview = () => { text = b.review; spoil = b.review_spoiler; rev = true }
  const openEdit = () => { edit = { title: b.title, author: b.author, pages: b.pages, year: b.year, cover: b.cover.startsWith('https') ? b.cover : '', description: b.description, started_on: b.started_on ?? '', finished_on: b.finished_on ?? '' }; editOpen = true }
  function saveEdit(shut) {
    if (!edit.title.trim()) return toast('Escribe el título del libro', { error: true })
    if (edit.cover && !edit.cover.startsWith('https://')) return toast('El enlace de la portada debe empezar por https://', { error: true })
    const { cover, ...r } = edit
    saveBook(id, { ...r, pages: r.pages || null, year: r.year || null, started_on: r.started_on || null, finished_on: r.finished_on || null, ...(cover ? { cover } : {}) })
    shut(); toast('Cambios guardados')
  }
  async function pickCover(e) { const f = e.currentTarget.files[0]; if (f) try { await setCover(id, await shrink(f)); toast('Portada cambiada') } catch { toast('No se pudo leer la imagen. Usa JPG, PNG o WebP', { error: true }) } }
  async function pickFile(e) { const f = e.currentTarget.files[0]; if (f) try { await attachFile(id, f); toast('Archivo listo para leer', { label: 'Leer', action: () => go(`leer/${id}`) }) } catch (x) { fail(x) } }
  async function download() { try { const f = await openFile(b), a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: b.file_name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000) } catch (e) { fail(e) } }
  const delNote = n => { notes = notes.filter(x => x.id !== n.id); request('DELETE', `/notes/${n.id}`).catch(e => { fail(e); S.tick.notes++ }) }
  const like = n => { n.liked = !n.liked; n.likes += n.liked ? 1 : -1; request(n.liked ? 'POST' : 'DELETE', `/events/${encodeURIComponent(n.event_id)}/like`).catch(fail) }
  const copy = async () => { const nid = await addBook({ title: b.title, author: b.author, pages: b.pages, year: b.year, cover: b.cover.startsWith('https') ? b.cover : '', description: b.description, status: 'want' }); toast('Añadido a Por leer', { label: 'Ver', action: () => go(`libro/${nid}`) }) }
</script>
<svelte:window onscroll={() => far = scrollY > 420} />
{#if gone}<div class="pagebox empty"><h1>{gone}</h1><button class="btn main" onclick={() => back('biblioteca')}>Volver</button></div>
{:else if b}
<div class={['stick', { on: far }]} aria-hidden="true" inert={!far}><span><Cover book={b} ribbon={false} /></span><b class="grow clip">{b.title}</b>{#if mine && b.file_name}<button class="btn main" tabindex="-1" onclick={() => go(`leer/${id}`)}>Leer ahora</button>{/if}</div>
<div class="mueble head"><Balda h="clamp(20rem, 54svh, 29rem)">
  {#snippet wall()}<div class="row bar"><button class="icon" onclick={() => back('biblioteca')} aria-label="Volver"><Icon name="back" /></button><span class="grow"></span>
    {#if mine}<button class={['icon', { fav: b.fav }]} onclick={() => saveBook(id, { fav: !b.fav })} aria-pressed={b.fav} aria-label="Favorito"><Icon name="heart" fill={b.fav} /></button><button class="icon" onclick={openEdit} aria-label="Editar libro"><Icon name="edit" /></button><button class="icon" onclick={() => del = true} aria-label="Eliminar libro"><Icon name="trash" /></button>{/if}</div>{/snippet}
  <div class="top"><div class="cover" style:view-transition-name="cover"><Volume book={b} eager /></div>
    <div class="stack ttl">
      {#if !mine && b.owner}<a class="row owner" href="#/u/{b.owner.username}"><Avatar user={b.owner} size={32} /> En la biblioteca de {b.owner.name}</a>{/if}
      <h1>{b.title}</h1>
      <p class="soft">{b.author}{b.year ? `${b.author ? ', ' : ''}${b.year}` : ''}</p></div><span class="ob"><Objeto name={['taza', 'planta', 'globo', 'cactus'][b.title.length % 4]} /></span></div></Balda></div>
<div class="pagebox"><div class="ctl"><div class="stack">
      {#if mine}
        <div class="tabs" role="group" aria-label="Estado">{#each Object.entries(STATUS) as [k, v]}<button aria-pressed={b.status === k} onclick={() => status(k)}>{v}</button>{/each}</div>
        {#if b.status !== 'want'}<Stars value={b.rating} size={36} onchange={rating => saveBook(id, { rating })} />{/if}
        {#if ['reading', 'dropped'].includes(b.status)}<label class="prog"><span class="num"><b>{p} %</b>{b.pages ? `, página ${Math.round(p / 100 * b.pages)} de ${b.pages}` : ''}</span><Range bind:value={p} label="Progreso" onchange={v => v >= 100 ? status('read') : saveBook(id, { progress: v / 100, location: '' })} /></label>{/if}
        <div class="row wrap">
          {#if b.file_name}<button class="btn main" onclick={() => go(`leer/${id}`)}>{b.progress > 0 && b.progress < 1 ? 'Seguir leyendo' : 'Leer'}</button>{:else}<label class="btn" tabindex="-1"><Icon name="file" /> Subir archivo<input class="sr" type="file" accept={ACCEPT} onchange={pickFile} /></label>{/if}
          <button class="btn" onclick={() => log = true}><Icon name="clock" /> Anotar lectura</button><button class="btn" onclick={() => { editing = null; note = true }}><Icon name="reply" /> Comentar</button>
        </div>
      {:else}
        <p class="num"><b>{STATUS[b.status]}</b>{b.status === 'reading' ? `, ${pct(b.progress)} %` : ''}</p>{#if b.rating}<Stars value={b.rating} readonly size={28} />{/if}
        <div>{#if had}<a class="btn" href="#/libro/{had.id}">Ver el tuyo</a>{:else}<button class="btn main" onclick={copy}><Icon name="plus" /> Quiero leerlo</button>{/if}</div>
      {/if}
      <p class="soft small">{[b.started_on && `Empezado el ${shortDay(b.started_on)}`, b.finished_on && `Terminado el ${shortDay(b.finished_on)}`].filter(Boolean).join('. ')}</p>
    </div>
    {#if mine}<div class="stack shelves"><h3>Estantes</h3><div class="chips">{#each b.shelves ?? [] as n}<button onclick={() => putOn(b.shelves.filter(x => x !== n))} aria-label="Quitar de {n}">{n} <Icon name="close" size={14} /></button>{/each}
      <form onsubmit={e => { e.preventDefault(); const n = shelf.trim(); if (n) putOn([...(b.shelves ?? []), n]); shelf = '' }}><input bind:value={shelf} list="shelves" maxlength="60" placeholder="Poner en un estante" aria-label="Poner en un estante" enterkeyhint="done" /><datalist id="shelves">{#each names as n}<option value={n}></option>{/each}</datalist>{#if shelf.trim()}<button class="btn">Poner</button>{/if}</form></div></div>{/if}
  </div>

  <div class="cols">
    <section class="stack">
      {#if mine || b.review}<h2>Reseña</h2>
        {#if b.review}{#if !mine && b.review_spoiler && !shown.rev}<button class="veil" onclick={() => shown.rev = true}>Cuenta algo de la trama. <b class="link">Mostrar</b></button>{:else}<p class="pre">{b.review}</p>{/if}{#if mine}<button class="link" onclick={openReview}>Editar reseña</button>{/if}
        {:else}<div><button class="btn" onclick={openReview}>Escribir reseña</button></div>{/if}{/if}
      <h2>Comentarios y citas</h2>
      {#each notes as n (n.id)}
        <article class="note"><span class="at num" style:--p={n.progress}>{pct(n.progress)}%</span><div class="grow stack">
          {#if hidden(n)}<button class="veil" onclick={() => shown[n.id] = true}>{n.spoiler ? 'Cuenta algo de la trama.' : 'Va más adelante que tú.'} <b class="link">Mostrar</b></button>
          {:else}{#if n.quote}<blockquote>{n.quote}</blockquote>{/if}{#if n.body}<p class="pre">{n.body}</p>{/if}{/if}
          <div class="row wrap small soft">{ago(n.created)}{#if n.private}<span class="row lock"><Icon name="lock" size={15} /> Solo para ti</span>{/if}
            {#if n.body && !n.private}<button class={['link', { fav: n.liked }]} onclick={() => like(n)} aria-pressed={n.liked}>Me gusta{n.likes ? ` ${n.likes}` : ''}</button>{/if}
            {#if n.replies}<a class="link" href="#/amigos/{encodeURIComponent(n.event_id)}">{n.replies} {n.replies === 1 ? 'respuesta' : 'respuestas'}</a>{/if}
            {#if mine}{#if n.cfi && b.file_name}<a class="link" href="#/leer/{id}/{encodeURIComponent(n.cfi)}">Ir al texto</a>{/if}<button class="link" onclick={() => { editing = n; note = true }}>Editar</button><button class="link" onclick={() => delNote(n)}>Borrar</button>{/if}</div></div></article>
      {:else}<p class="soft">{mine ? 'Todavía no hay comentarios. Mientras lees, selecciona una frase para subrayarla o comentarla.' : 'Todavía no hay comentarios.'}</p>{/each}
    </section>
    <aside class="stack">
      {#if readers.length}<h2>También lo leen</h2>{#each readers as r (r.id)}<a class="row reader" href="#/libro/{r.id}"><Avatar user={r.owner} /><span class="grow"><b>{r.owner.name}</b><br /><span class="soft num">{r.status === 'reading' ? `Va por el ${pct(r.progress)} %` : STATUS[r.status]}</span></span>{#if r.rating}<Stars value={r.rating} readonly size={16} />{/if}</a>{/each}{/if}
      {#if b.description}<h2>De qué va</h2><p class="pre desc">{b.description}</p>{/if}
      {#if mine && b.file_name}<h2>Archivo</h2><p class="small file">{b.file_name}<br /><span class="soft">{size(b.file_size)}. Solo tú puedes abrirlo.</span></p><div class="row wrap"><button class="btn" onclick={download}>Descargar</button><label class="btn">Cambiar<input class="sr" type="file" accept={ACCEPT} onchange={pickFile} /></label></div>{/if}
    </aside>
  </div>
</div>
{#if mine}
<LogSheet bind:open={log} book={b} /><NoteSheet bind:open={note} book={b} note={editing} />
<Sheet bind:open={rev} title="Tu reseña">{#snippet children(shut)}<Stars value={b.rating} size={40} onchange={rating => saveBook(id, { rating })} /><textarea bind:value={text} rows="8" maxlength="10000" aria-label="Reseña" placeholder="¿A quién se lo recomendarías?"></textarea><label class="row"><input type="checkbox" bind:checked={spoil} /> Cuenta algo de la trama</label><button class="btn main" onclick={() => { saveBook(id, { review: text.trim(), review_spoiler: spoil }); shut(); toast('Reseña guardada') }}>Guardar reseña</button>{/snippet}</Sheet>
<Sheet bind:open={editOpen} title="Editar libro">{#snippet children(shut)}{#if edit}
  <label class="field">Título<input bind:value={edit.title} maxlength="300" /></label><label class="field">Autor<input bind:value={edit.author} maxlength="300" /></label>
  <div class="row"><label class="field grow">Páginas<input type="number" min="1" bind:value={edit.pages} /></label><label class="field grow">Año<input type="number" bind:value={edit.year} /></label></div>
  <div class="row"><label class="field grow">Empezado<input type="date" bind:value={edit.started_on} /></label><label class="field grow">Terminado<input type="date" bind:value={edit.finished_on} /></label></div>
  <div class="row wrap"><label class="btn"><Icon name="image" /> Subir portada<input class="sr" type="file" accept="image/*" onchange={pickCover} /></label><label class="field grow">O enlace a la portada<input type="url" bind:value={edit.cover} placeholder="https://" /></label></div>
  <label class="field">Descripción<textarea bind:value={edit.description} maxlength="6000"></textarea></label><button class="btn main" onclick={() => saveEdit(shut)}>Guardar cambios</button>{/if}{/snippet}</Sheet>
<Sheet bind:open={del} title="¿Eliminar este libro?">{#snippet children(shut)}<p>Se borrarán su progreso, comentarios{b.file_name ? ', reseña y el archivo' : ' y reseña'} en todos tus dispositivos. El tiempo que leíste se conserva en tus estadísticas.</p><div class="row wrap"><button class="btn main" onclick={() => { removeBook(id); go('biblioteca'); toast('Libro eliminado') }}>Eliminar libro</button><button class="btn" onclick={shut}>Conservar</button></div>{/snippet}</Sheet>
{/if}
{/if}
<style>
  .bar { padding-top: calc(1rem + env(safe-area-inset-top)); gap: .2rem; } .ob { margin-left: auto; } @media (max-width: 1099px) { .ob { display: none; } } .fav { color: var(--ribbon); } .icon.fav :global(svg) { animation: beat .45s var(--spring); } @keyframes beat { from { transform: scale(.6); } }
  .top { display: flex; gap: clamp(1.4rem, 4vw, 3.6rem); align-items: flex-end; width: 100%; padding-top: 4.6rem; } .cover { width: clamp(7.5rem, 30vw, 14.5rem); flex: none; } .ttl { gap: .6rem; min-width: 0; align-self: center; } .ttl h1 { font-size: clamp(1.8rem, 1rem + 3.4vw, 4.2rem); line-height: 1.04; } .owner { text-decoration: none; font-weight: 600; }
  /* Al bajar, el título se queda arriba, pequeño, para no perder de vista qué libro es */
  .stick { position: fixed; z-index: 20; inset: 0 0 auto var(--side); display: flex; align-items: center; gap: .9rem; padding: calc(.6rem + env(safe-area-inset-top)) var(--gutter) .6rem; background: color-mix(in oklab, var(--bg), transparent 10%); backdrop-filter: blur(14px); transform: translateY(-110%); visibility: hidden; transition: transform .3s var(--out), visibility .3s; } .stick.on { transform: none; visibility: visible; } .stick > span { width: 2rem; flex: none; } .stick b { font: 400 1.2rem var(--display); } .stick .btn { min-height: 2.4rem; padding-block: .2rem; }
  .ctl { display: grid; gap: 2.5rem; } .ctl .stack { min-width: 0; } .chips { display: flex; flex-wrap: wrap; gap: .5rem; } .chips > button { display: inline-flex; align-items: center; gap: .4rem; padding: .35rem 1rem; background: var(--sunk); border-radius: .35rem; min-height: 2.5rem; } .chips form { display: flex; gap: .5rem; } .chips input { width: 13rem !important; min-height: 2.5rem !important; }
  .prog { display: grid; max-width: 30rem; } .prog b { font: 400 1.9rem var(--display); }
  .cols { display: grid; gap: 3rem; margin-top: 3.5rem; } .cols > * { min-width: 0; }
  .pre { white-space: pre-wrap; overflow-wrap: anywhere; max-width: 65ch; } .file { overflow-wrap: anywhere; } .desc { max-height: 22rem; overflow: auto; }
  .note { display: flex; gap: 1rem; padding: 1.2rem 0; } .note + .note { border-top: 1px solid var(--line); } .note .stack { gap: .5rem; } .at { flex: none; align-self: start; min-width: 3.2rem; padding: .3rem .4rem; border-radius: .3rem; text-align: center; font-weight: 700; font-size: .85rem; background: var(--sunk); color: var(--ribbon); }
  blockquote { background: var(--mark); color: #2a1a28; padding: .7rem 1.1rem; border-radius: var(--page); font-family: var(--read); overflow-wrap: anywhere; } .veil { background: var(--sunk); padding: .8rem 1.1rem; border-radius: var(--page); } .lock { gap: .25rem; } .reader { text-decoration: none; padding: .5rem; margin: -.5rem; border-radius: var(--page); transition: background-color .2s; } .reader:hover { background: var(--sunk); }
  @media (max-width: 859px) { .stick { left: 0; } } @media (min-width: 1000px) { .ctl, .cols { grid-template-columns: 1.7fr 1fr; gap: 5rem; } }
</style>
