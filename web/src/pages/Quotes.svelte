<script>
  import { S, bookById } from '../lib/state.svelte.js'
  import { quotes } from '../lib/quotes.svelte.js'
  import { shareQuote } from '../lib/share.js'
  import { fold, pct, plural } from '../lib/format.js'
  import { back } from '../lib/router.svelte.js'
  import Icon from '../ui/Icon.svelte'
  let q = $state(''), only = $state('')
  const all = $derived((quotes.list ?? []).map(n => ({ ...n, book: bookById(n.book_id) })).filter(n => n.book && n.quote))
  const books = $derived([...new Map(all.map(n => [n.book_id, n.book.title]))])
  const list = $derived(all.filter(n => (!only || n.book_id === only) && (!q || fold(n.quote + n.body + n.book.title).includes(fold(q)))))
</script>
<div class="pagebox"><div class="row"><button class="icon" onclick={() => back('biblioteca')} aria-label="Volver"><Icon name="back" /></button><h1>Tus citas</h1></div>
  {#if all.length}<div class="row wrap tools"><input class="grow" type="search" bind:value={q} placeholder="Buscar en tus citas" aria-label="Buscar en tus citas" /><select bind:value={only} aria-label="Libro"><option value="">Todos los libros</option>{#each books as [id, t]}<option value={id}>{t}</option>{/each}</select></div>
    <div class="list">{#each list as n (n.id)}<article><blockquote>{n.quote}</blockquote>{#if n.body}<p>{n.body}</p>{/if}
      <div class="row wrap foot"><a class="link" href="#/libro/{n.book_id}">{n.book.title}</a><span class="soft num">{pct(n.progress)} %</span><span class="grow"></span>{#if n.cfi && n.book.file_name}<a class="link" href="#/leer/{n.book_id}/{encodeURIComponent(n.cfi)}">Ir al texto</a>{/if}<button class="link" onclick={() => shareQuote({ quote: n.quote, title: n.book.title, author: n.book.author })}>Compartir como imagen</button></div></article>{:else}<p class="soft">Ninguna cita coincide.</p>{/each}</div>
  {:else if quotes.list}<div class="empty"><h2>Todavía no hay citas</h2><p>Mientras lees, selecciona una frase y toca Subrayar. Se guardará aquí, y de vez en cuando volverá a aparecer en tu inicio.</p></div>{/if}</div>
<style>
  .tools { margin: 1.50rem 0 1rem; } select { width: auto; border-radius: 3rem; max-width: 100%; } .tools input { min-width: 12rem; } .list { max-width: 50rem; }
  article { display: grid; gap: 1rem; padding: 2.20rem 0; border-bottom: 1px solid var(--line); } blockquote { font: italic 400 clamp(1.25rem, 1rem + 1vw, 1.70rem) / 1.450 var(--display); overflow-wrap: anywhere; } .foot { gap: .4rem 1.10rem; }
</style>
