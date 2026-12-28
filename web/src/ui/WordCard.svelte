<script module>
  const memo = new Map()
</script>
<script>
  import { get, request } from '../lib/api.js'
  import { S, enqueue, toast } from '../lib/state.svelte.js'
  import Icon from './Icon.svelte'
  // Una ficha de biblioteca: aparece desde abajo con la definición de la palabra pulsada.
  let { word, lang = 'es', context = '', title = '', onclose, entry = null } = $props()
  let data = $state(null), error = $state(''), saved = $state(false), tries = $state(0), useLang = $state('')
  const l = $derived(useLang || lang)
  $effect(() => {
    tries
    data = entry; error = ''; saved = false
    if (entry) return
    const key = `${l}:${word}`, ac = new AbortController()
    if (memo.has(key)) { data = memo.get(key); return }
    get(`/define?word=${encodeURIComponent(word)}&lang=${l}`, { signal: ac.signal }).then(d => { memo.set(key, d); data = d }).catch(e => { if (!ac.signal.aborted) error = e.status === 0 ? 'Necesitas conexión para buscar una palabra nueva' : e.message })
    return () => ac.abort()
  })
  function save() {
    saved = true
    enqueue({ method: 'POST', path: '/words', body: { word: data.lemma ?? data.word, lang: l, definition: data.senses[0]?.text ?? '', context, book_title: title } }).then(() => S.tick.words++)
    toast('Guardada en tus palabras')
  }
</script>
<svelte:window onkeydown={e => { if (e.key === 'Escape') onclose() }} />
<section class="card" aria-label="Definición de {word}" aria-live="polite">
  <header><h2>{data?.lemma ?? data?.word ?? word}</h2>
    {#if data && !entry}<button class="icon" onclick={save} disabled={saved} aria-label="Guardar palabra"><Icon name={saved ? 'check' : 'plus'} /></button>{/if}
    <button class="icon" onclick={onclose} aria-label="Cerrar"><Icon name="close" /></button></header>
  <div class="body">
    {#if error}<p>{error}</p><p class="row wrap">
        <button class="link" onclick={() => tries++}>Volver a buscar</button>
        {#if l === 'es'}<button class="link" onclick={() => useLang = 'en'}>Buscar en inglés</button>{:else}<button class="link" onclick={() => useLang = 'es'}>Buscar en español</button>{/if}</p>
    {:else if !data}<p class="wait">Buscando</p><p class="wait b">&nbsp;</p>
    {:else}
      {#if data.form}<p class="form">{data.form}</p>{/if}
      <ol>{#each data.senses as s, i}<li><span class="n num">{i + 1}</span><div>{#if s.pos && s.pos !== data.senses[i - 1]?.pos}<em>{s.pos}</em>{/if}<p>{s.text}</p>{#if s.example}<p class="ex">{s.example}</p>{/if}{#if s.synonyms}<p class="ex">Parecidas: {s.synonyms}</p>{/if}</div></li>{/each}</ol>
      {#if data.etymology}<p class="ex">{data.etymology}</p>{/if}
      {#if data.source}<p class="src">Fuente: {data.source}, CC BY-SA</p>{/if}
    {/if}
  </div>
</section>
<style>
  .card { position: fixed; z-index: 60; inset: auto 0 0; margin: auto; width: min(34rem, 100%); max-height: 56dvh; display: flex; flex-direction: column; background: var(--surface); color: var(--ink); border-radius: var(--page-lg) var(--page-lg) 0 0; box-shadow: 0 -1rem 4rem -1rem rgb(20 8 24 / .45); animation: rise .5s var(--drawer); padding-bottom: env(safe-area-inset-bottom); }
  @keyframes rise { from { transform: translateY(105%); } }
  header { display: flex; align-items: center; padding: 1.1rem 1.1rem .5rem 1.7rem; } h2 { flex: 1; font-size: 2.2rem; }
  .body { overflow-y: auto; padding: .2rem 1.7rem 1.8rem; display: grid; gap: .7rem; line-height: 1.6; }
  ol { display: grid; gap: .9rem; } li { display: flex; gap: .9rem; } .n { flex: none; width: 1.7rem; height: 1.7rem; display: grid; place-items: center; border-radius: 26% 50% 26% 26%; background: var(--sunk); font-weight: 600; font-size: .85rem; }
  em { font-style: normal; font-weight: 600; font-size: .9rem; color: var(--ribbon); } .ex, .src { color: var(--soft); font-size: .95rem; } .form { font-weight: 600; } .src { font-size: .82rem; }
  .wait { width: 55%; height: 1.1rem; border-radius: 1rem; background: var(--sunk); color: transparent; animation: beat 1s infinite alternate; } .wait.b { width: 82%; }
  @keyframes beat { to { opacity: .4; } }
  @media (min-width: 860px) { .card { bottom: 1.6rem; border-radius: var(--page-lg); } }
</style>
