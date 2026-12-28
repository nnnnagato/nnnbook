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
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(15.500rem, 1fr)); gap: 1.200rem; } input { max-width: 24rem; }
  .flip { position: relative; height: 13rem; perspective: 900px; } .face { position: absolute; inset: 0; padding: 1rem 1.200rem; display: flex; flex-direction: column; gap: .5rem; background: #fffdf4; color: #1d2445; border-radius: 4px 2rem 4px 4px; border-top: 6px solid #e8637f; backface-visibility: hidden; transition: transform .7s var(--out); overflow: hidden; width: 100%; }
  .face p { flex: 1; overflow: hidden; line-height: 1.450; color: #4c557e; } .face .d { overflow: auto; color: inherit; } .backf { transform: rotateY(180deg); } .on .face { transform: rotateY(-180deg); } .on .backf { transform: none; } h2 { font-size: 1.700rem; }
</style>
