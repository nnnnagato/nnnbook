<script>
  import { flip } from 'svelte/animate'
  import { S, set, settings } from '../lib/state.svelte.js'
  import { fold, pct, plural, STATUS } from '../lib/format.js'
  import { openBook } from '../lib/router.svelte.js'
  import Spine from '../ui/Spine.svelte'
  import Cover from '../ui/Cover.svelte'
  import Stars from '../ui/Stars.svelte'
  import Icon from '../ui/Icon.svelte'
  import AddBook from '../ui/AddBook.svelte'
  let st = $state('all'), q = $state(''), sort = $state('recent'), add = $state(false), dropped = $state(null), over = $state(false)
  const view = $derived(settings().libView)
  const count = $derived(S.books.reduce((m, b) => (m[b.status] = (m[b.status] ?? 0) + 1, m), { fav: S.books.filter(b => b.fav).length }))
  const by = { recent: (a, b) => b.updated - a.updated || b.added - a.added, title: (a, b) => a.title.localeCompare(b.title, 'es'), author: (a, b) => a.author.localeCompare(b.author, 'es'), rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0), progress: (a, b) => b.progress - a.progress }
  const list = $derived(S.books.filter(b => (st === 'all' || (st === 'fav' ? b.fav : b.status === st)) && (!q || fold(b.title + ' ' + b.author).includes(fold(q)))).sort(by[sort]))
  const views = [['shelf', 'library', 'Estante'], ['covers', 'image', 'Portadas'], ['list', 'list', 'Lista']]
</script>
<svelte:window ondragover={e => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); over = true } }} ondragleave={e => { if (!e.relatedTarget) over = false }} ondrop={e => { if (e.dataTransfer?.files.length && !add) { e.preventDefault(); dropped = e.dataTransfer.files; add = true } over = false }} />
<div class={['pagebox stack', { over }]}>
  <div class="row wrap"><h1 class="grow">Biblioteca</h1><a class="btn" href="#/palabras"><Icon name="word" /> Mis palabras</a><button class="btn main" onclick={() => add = true}><Icon name="plus" /> Añadir</button></div>
  {#if S.books.length}
    <div class="tabs" role="group" aria-label="Filtrar">{#each [['all', 'Todos'], ...Object.entries(STATUS), ['fav', 'Favoritos']] as [k, v]}{#if k === 'all' || count[k]}<button aria-pressed={st === k} onclick={() => st = k}>{v} <span class="num">{k === 'all' ? S.books.length : count[k]}</span></button>{/if}{/each}</div>
    <div class="row wrap tools"><input class="grow" type="search" bind:value={q} placeholder="Buscar en tu biblioteca" aria-label="Buscar en tu biblioteca" />
      <select bind:value={sort} aria-label="Ordenar"><option value="recent">Recientes</option><option value="title">Título</option><option value="author">Autor</option><option value="rating">Valoración</option><option value="progress">Progreso</option></select>
      <div class="row views" role="group" aria-label="Vista">{#each views as [k, i, l]}<button class="icon" aria-pressed={view === k} aria-label={l} title={l} onclick={() => set({ libView: k })}><Icon name={i} /></button>{/each}</div></div>
    {#if !list.length}<p class="soft">Ningún libro coincide. <button class="link" onclick={() => { q = ''; st = 'all' }}>Ver todos</button></p>
    {:else if view === 'shelf'}<div class="shelf">{#each list as b, i (b.id)}<Spine book={b} {i} last={i === list.length - 1 && list.length > 2} />{/each}</div>
    {:else if view === 'covers'}<div class="grid">{#each list as b (b.id)}<button class="item" animate:flip={{ duration: 350 }} onclick={e => openBook(b.id, e.currentTarget.firstElementChild)}><span class="cv"><Cover book={b} /></span><b class="t">{b.title}</b><span class="soft small clip">{b.author}</span></button>{/each}</div>
    {:else}<ul class="lines">{#each list as b (b.id)}<li animate:flip={{ duration: 350 }}><button onclick={e => openBook(b.id, e.currentTarget.firstElementChild)}><span class="mini"><Cover book={b} ribbon={false} /></span><span class="grow"><b>{b.title}</b><br /><span class="soft">{b.author}</span></span>{#if b.rating}<Stars value={b.rating} readonly size={17} />{/if}<span class="num st">{b.status === 'reading' ? `${pct(b.progress)} %` : STATUS[b.status]}</span></button></li>{/each}</ul>{/if}
    <p class="soft small">{plural(S.stats?.read ?? count.read ?? 0, 'libro leído', 'libros leídos')}, {S.stats?.year_read ?? 0} este año. Tu meta es {S.me.goal_books}.</p>
  {:else}
    <div class="empty"><h2>Tu estante está vacío</h2><p>Añade los libros que ya leíste, el que tienes a medias o un archivo para leerlo aquí mismo. También puedes arrastrar archivos a esta página.</p><button class="btn main" onclick={() => add = true}>Añadir un libro</button></div>
  {/if}
</div>
<AddBook bind:open={add} bind:drop={dropped} />
<style>
  .stack { gap: 1.300rem; transition: outline-color .2s; outline: 3px dashed transparent; outline-offset: -.8rem; } .over { outline-color: var(--ribbon); }
  .tools input { min-width: 12rem; } select { width: auto; } .views { gap: .1rem; } .views [aria-pressed=true] { background: var(--sunk); }
  .shelf { --row: 252px; display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0 3px; padding: 0 .6rem; }
  .shelf :global(.spine) { margin-top: calc(var(--row) - var(--h) - 8px); margin-bottom: 8px; }
  .shelf { background: repeating-linear-gradient(transparent 0 calc(var(--row) - 8px), var(--ink) calc(var(--row) - 8px) calc(var(--row) - 1px), transparent calc(var(--row) - 1px) var(--row)); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(clamp(6.500rem, 26vw, 9.500rem), 1fr)); gap: 2rem 1.300rem; padding-top: .4rem; }
  .item { display: grid; align-content: start; gap: .15rem; min-width: 0; } .cv { display: block; margin-bottom: .6rem; transition: transform .45s var(--out); } .item:hover .cv { transform: translateY(-7px) rotate(-1deg); } .t { line-height: 1.25; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; }
  @supports (animation-timeline: view()) { .item { animation: rise linear both; animation-timeline: view(); animation-range: entry 0% entry 70%; } @keyframes rise { from { transform: translateY(50px) scale(.94); opacity: .2; } } }
  .lines button { display: flex; width: 100%; gap: 1rem; align-items: center; padding: .7rem .3rem; border-top: 1.500px solid var(--line); } .lines button:hover { background: var(--sunk); } .mini { width: 2.700rem; flex: none; } .st { min-width: 5rem; text-align: right; font-weight: 600; }
  @media (max-width: 480px) { .lines :global([role=img]) { display: none; } }
</style>
