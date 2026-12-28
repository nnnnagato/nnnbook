<script>
  import { S, fail } from '../lib/state.svelte.js'
  import { get, request } from '../lib/api.js'
  import { kv } from '../lib/idb.js'
  import { fold } from '../lib/format.js'
  import { back } from '../lib/router.svelte.js'
  import Icon from '../ui/Icon.svelte'
  let list = $state(null), q = $state(''), flipped = $state({})
  $effect(() => { S.tick.words; get('/words').then(v => { list = v; kv.set('words', v).catch(() => {}) }).catch(async () => { list ??= (await kv.get('words')) ?? [] }) })
  const shown = $derived((list ?? []).filter(w => fold(w.word).includes(fold(q))))
  const del = w => { list = list.filter(x => x.id !== w.id); request('DELETE', `/words/${w.id}`).catch(fail) }
</script>
<div class="pagebox stack"><div class="row"><button class="icon" onclick={() => back('biblioteca')} aria-label="Volver"><Icon name="back" /></button><h1>Mis palabras</h1></div>
  {#if list?.length}<input type="search" bind:value={q} placeholder="Buscar palabra" aria-label="Buscar palabra" /><p class="soft">Intenta recordar qué significa y dale la vuelta.</p>
    <div class="grid">{#each shown as w (w.id)}<div class={['flip', { on: flipped[w.id] }]}><button class="face" onclick={() => flipped[w.id] = true} inert={flipped[w.id]} aria-label="{w.word}. Ver significado"><h2>{w.word}</h2>{#if w.context}<p>{w.context}</p>{/if}<span class="small">{w.book_title}</span></button>
      <div class="face backf" inert={!flipped[w.id]}><h3>{w.word}</h3><p class="d">{w.definition}</p><div class="row"><button class="link small" onclick={() => flipped[w.id] = false}>Volver</button><button class="link small" onclick={() => del(w)}>Quitar</button></div></div></div>{/each}</div>
  {:else if list}<div class="empty"><h2>Todavía no guardas palabras</h2><p>Mientras lees, mantén pulsada una palabra que no conozcas. En la ficha que aparece, toca el signo más para guardarla aquí.</p></div>{/if}</div>
<style>
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(15.5rem, 1fr)); gap: 1.2rem; } input { max-width: 24rem; }
  .flip { position: relative; height: 13.5rem; perspective: 1000px; } .face { position: absolute; inset: 0; padding: 1.4rem 1.5rem; display: flex; flex-direction: column; gap: .5rem; background: var(--sunk); border-radius: .9rem 2.8rem .9rem .9rem; backface-visibility: hidden; transition: transform .6s var(--move); overflow: hidden; width: 100%; }
  .face p { flex: 1; overflow: hidden; color: var(--soft); } .face .d { overflow: auto; color: inherit; } .backf { transform: rotateY(180deg); background: var(--ink); color: var(--on-ink); border-radius: 2.8rem .9rem .9rem .9rem; } .on .face { transform: rotateY(-180deg); } .on .backf { transform: none; } h2 { font-size: 1.8rem; }
</style>
