<script>
  import { flip } from 'svelte/animate'
  import { S, saveBook, set, settings, toast } from '../lib/state.svelte.js'
  import { fold, pct, plural, STATUS } from '../lib/format.js'
  import { openBook } from '../lib/router.svelte.js'
  import Repisas from '../ui/Repisas.svelte'
  import Escalera from '../ui/Escalera.svelte'
  import Cover from '../ui/Cover.svelte'
  import Stars from '../ui/Stars.svelte'
  import Icon from '../ui/Icon.svelte'
  import Sheet from '../ui/Sheet.svelte'
  import AddBook from '../ui/AddBook.svelte'
  let st = $state('all'), on = $state(''), q = $state(''), sort = $state('recent'), add = $state(false), dropped = $state(null), over = $state(false), luck = $state(false), lot = $state(null)
  const view = $derived(settings().libView)
  const count = $derived(S.books.reduce((m, b) => (m[b.status] = (m[b.status] ?? 0) + 1, m), { fav: S.books.filter(b => b.fav).length }))
  const shelves = $derived([...S.books.reduce((m, b) => { for (const n of b.shelves ?? []) m.set(n, (m.get(n) ?? 0) + 1); return m }, new Map())].sort((a, b) => a[0].localeCompare(b[0], 'es')))
  const by = { recent: (a, b) => b.updated - a.updated || b.added - a.added, title: (a, b) => a.title.localeCompare(b.title, 'es'), author: (a, b) => a.author.localeCompare(b.author, 'es'), rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0), progress: (a, b) => b.progress - a.progress }
  const list = $derived(S.books.filter(b => (st === 'all' || (st === 'fav' ? b.fav : b.status === st)) && (!on || b.shelves?.includes(on)) && (!q || fold(b.title + ' ' + b.author).includes(fold(q)))).sort(by[sort]))
  $effect(() => { if (on && !shelves.some(s => s[0] === on)) on = '' })
  // Sin filtros, cada estado tiene sus repisas; al buscar o filtrar, queda una sola lista.
  const plain = $derived(st === 'all' && !on && !q)
  const groups = $derived(plain ? ['reading', 'want', 'read', 'dropped'].map(k => [k, { reading: 'Leyendo ahora', want: 'Por leer', read: 'Leídos', dropped: 'Abandonados' }[k], list.filter(b => b.status === k)]).filter(g => g[2].length) : [[st, on || (q ? 'Resultados' : st === 'fav' ? 'Favoritos' : STATUS[st] ?? 'Todos'), list]])
  const views = [['shelf', 'library', 'Estante'], ['covers', 'image', 'Portadas'], ['list', 'list', 'Lista']]
  const pool = $derived(S.books.filter(b => b.status === 'want'))
  const draw = () => { const p = pool.filter(b => b.id !== lot?.id); lot = p[Math.floor(Math.random() * p.length)] ?? pool[0]; luck = true }
</script>
<svelte:window ondragover={e => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); over = true } }} ondragleave={e => { if (!e.relatedTarget) over = false }} ondrop={e => { if (e.dataTransfer?.files.length && !add) { e.preventDefault(); dropped = e.dataTransfer.files; add = true } over = false }} />
<div class={['pagebox', { over }]}>
  <div class="row wrap"><h1 class="grow">Tu biblioteca</h1>{#if pool.length > 1}<button class="btn" onclick={draw}><Icon name="dice" /> Elige por mí</button>{/if}<button class="btn main" onclick={() => add = true}><Icon name="plus" /> Añadir</button></div>
  {#if S.books.length}
    <p class="soft">{plural(S.stats?.read ?? count.read ?? 0, 'libro leído', 'libros leídos')}, {S.stats?.year_read ?? 0} este año. <a class="link" href="#/citas">Tus citas</a> y <a class="link" href="#/palabras">tus palabras</a></p>
    <div class="tabs" role="group" aria-label="Filtrar">{#each [['all', 'Todos'], ...Object.entries(STATUS), ['fav', 'Favoritos']] as [k, v]}{#if k === 'all' || count[k]}<button aria-pressed={st === k} onclick={() => st = k}>{v} <span class="num">{k === 'all' ? S.books.length : count[k]}</span></button>{/if}{/each}</div>
    {#if shelves.length}<div class="chips" role="group" aria-label="Tus estantes">{#each shelves as [n, c]}<button aria-pressed={on === n} onclick={() => on = on === n ? '' : n}>{n} <span class="num">{c}</span></button>{/each}</div>{/if}
    <div class="row wrap tools"><input class="grow" type="search" bind:value={q} placeholder="Buscar en tu biblioteca" aria-label="Buscar en tu biblioteca" />
      <select bind:value={sort} aria-label="Ordenar"><option value="recent">Recientes</option><option value="title">Título</option><option value="author">Autor</option><option value="rating">Valoración</option><option value="progress">Progreso</option></select>
      <div class="row views" role="group" aria-label="Vista">{#each views as [k, i, l]}<button class="icon" aria-pressed={view === k} aria-label={l} title={l} onclick={() => set({ libView: k })}><Icon name={i} /></button>{/each}</div></div>
    {#if !list.length}<p class="soft">Ningún libro coincide. <button class="link" onclick={() => { q = ''; st = 'all'; on = '' }}>Ver todos</button></p>
    {:else if view === 'covers'}<div class="grid">{#each list as b (b.id)}<button class="item" animate:flip={{ duration: 350 }} onclick={e => openBook(b.id, e.currentTarget.firstElementChild)}><span class="cv"><Cover book={b} /></span><b class="t">{b.title}</b><span class="soft small clip">{b.author}</span></button>{/each}</div>
    {:else if view === 'list'}<ul class="lines">{#each list as b (b.id)}<li animate:flip={{ duration: 350 }}><button onclick={e => openBook(b.id, e.currentTarget.firstElementChild)}><span class="mini"><Cover book={b} ribbon={false} /></span><span class="grow"><b>{b.title}</b><br /><span class="soft">{b.author}</span></span>{#if b.rating}<Stars value={b.rating} readonly size={17} />{/if}<span class="num st">{b.status === 'reading' ? `${pct(b.progress)} %` : STATUS[b.status]}</span></button></li>{/each}</ul>{/if}
  {:else}
    <div class="empty"><h2>Tu estante está vacío</h2><p>Añade los libros que ya leíste, el que tienes a medias o un archivo para leerlo aquí mismo. También puedes arrastrar archivos a esta página.</p><button class="btn main" onclick={() => add = true}>Añadir un libro</button></div>
  {/if}
</div>
{#if view === 'shelf' && list.length}<div class="mueble">{#each groups as [k, name, l], i (k + name)}<Repisas list={l} {name} id="r-{k}" face={k === 'reading'} deco={i * 2} />{/each}</div><Escalera watch={groups} />{/if}
<AddBook bind:open={add} bind:drop={dropped} />
<Sheet bind:open={luck} title="Tu próxima lectura">{#snippet children(shut)}{#if lot}{#key lot.id}<div class="lot"><div class="lc"><Cover book={lot} /></div><div class="stack"><h3>{lot.title}</h3><p class="soft">{lot.author}{lot.pages ? `. ${lot.pages} páginas` : ''}</p></div></div>{/key}
  <div class="row wrap"><button class="btn main" onclick={() => { saveBook(lot.id, { status: 'reading' }); shut(); toast(`Empezaste ${lot.title}`) }}>Empezar este</button><button class="btn" onclick={draw}>Sacar otro</button></div>{/if}{/snippet}</Sheet>
<style>
  .pagebox { display: grid; gap: 1.2rem; padding-bottom: 1.4rem; outline: 3px dashed transparent; outline-offset: -.8rem; border-radius: 2rem; transition: outline-color .2s; } .pagebox > :global(*) { min-width: 0; } .over { outline-color: var(--ribbon); }
  .tools input { min-width: 12rem; } select { width: auto; border-radius: 3rem; } .views { gap: .1rem; } .views [aria-pressed=true] { background: var(--ink); color: var(--on-ink); }
  .chips { display: flex; flex-wrap: wrap; gap: .5rem; } .chips button { padding: .35rem 1rem; border-radius: .35rem; background: var(--sunk); min-height: 2.4rem; transition: background-color .2s, color .2s; } .chips [aria-pressed=true] { background: var(--ribbon); color: var(--bg); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(clamp(6.5rem, 26vw, 9.5rem), 1fr)); gap: 2.2rem 1.5rem; padding-top: .6rem; }
  .item { display: grid; align-content: start; gap: .1rem; min-width: 0; } .cv { display: block; margin-bottom: .6rem; transition: transform .3s var(--out); } @media (hover: hover) { .item:hover .cv { transform: translateY(-7px); } } .t { line-height: 1.25; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; font-weight: 600; }
  .lines button { display: flex; width: 100%; gap: 1rem; align-items: center; padding: .7rem .8rem; border-radius: var(--page); transition: background-color .2s; } .lines button:hover { background: var(--sunk); } .mini { width: 2.7rem; flex: none; } .st { min-width: 5rem; text-align: right; font-weight: 600; }
  .lot { display: flex; gap: 1.5rem; align-items: center; } .lc { width: 9rem; flex: none; animation: pull .6s var(--out); } @keyframes pull { from { transform: translateY(-30%) rotate(-10deg); opacity: 0; } } h3 { font-size: 1.6rem; }
  @media (max-width: 599px) { .tools input { flex-basis: 100%; } .views { margin-left: auto; } }
  @media (max-width: 480px) { .lines :global([role=img]) { display: none; } }
</style>
