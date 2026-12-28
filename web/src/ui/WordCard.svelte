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
  <span class="hole"></span>
</section>
<style>
  .card { --paper: #fffdf4; --rule: #bcd3ee; position: fixed; z-index: 60; inset: auto 0 0; margin: auto; width: min(34rem, 100%); max-height: 56dvh; display: flex; flex-direction: column; background: var(--paper); color: #1d2445; border-radius: var(--page-lg) var(--page-lg) 0 0; border-radius: 4px 2.400rem 0 0; box-shadow: 0 -2px 0 rgb(0 0 0 / .08), 0 -18px 50px -10px rgb(0 0 20 / .35); animation: pull .55s var(--out); padding-bottom: env(safe-area-inset-bottom); }
  @keyframes pull { from { transform: translateY(105%) rotate(3deg); } }
  header { display: flex; align-items: center; padding: .9rem 1rem .5rem 1.400rem; border-bottom: 2.500px solid #e8637f; }
  h2 { flex: 1; font-size: 1.900rem; }
  .icon:hover { background: rgb(29 36 69 / .08); }
  .body { overflow-y: auto; padding: 0 1.400rem 2.900rem; line-height: 1.75rem; background: repeating-linear-gradient(transparent 0 calc(1.75rem - 1px), var(--rule) calc(1.75rem - 1px) 1.75rem) local; }
  ol { display: grid; } li { display: flex; gap: .8rem; } .n { color: #b3264a; font-weight: 700; }
  em { font-style: normal; font-weight: 700; font-size: .92rem; } .ex { color: #4c557e; font-size: .95rem; } .form { font-weight: 600; } .src { font-size: .82rem; color: #5b6386; }
  .hole { position: absolute; bottom: calc(.7rem + env(safe-area-inset-bottom)); left: 50%; width: 1.300rem; height: 1.300rem; translate: -50%; border-radius: 50%; background: #1d2445; opacity: .82; box-shadow: inset 0 2px 3px #000; }
  .wait { width: 45%; animation: beat 1.100s infinite alternate; } .wait.b { width: 80%; }
  @keyframes beat { to { opacity: .4; } }
  @media (min-width: 860px) { .card { bottom: 1.500rem; border-radius: 4px 2.400rem 4px 4px; } }
</style>
