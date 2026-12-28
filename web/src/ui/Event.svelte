<script>
  import { slide } from 'svelte/transition'
  import { get, request } from '../lib/api.js'
  import { S, fail } from '../lib/state.svelte.js'
  import { ago, pct } from '../lib/format.js'
  import { openBook } from '../lib/router.svelte.js'
  import Avatar from './Avatar.svelte'
  import Cover from './Cover.svelte'
  import Stars from './Stars.svelte'
  import Icon from './Icon.svelte'
  let { e, start = false } = $props()
  const mine = $derived(e.user.id === S.me.id)
  const who = $derived(mine ? 'Tú' : e.user.name)
  const said = $derived({
    start: mine ? 'empezaste' : 'empezó', fin: mine ? 'terminaste' : 'terminó', drop: mine ? 'dejaste' : 'dejó', want: mine ? 'quieres leer' : 'quiere leer', review: mine ? 'reseñaste' : 'reseñó', note: mine ? 'comentaste' : 'comentó',
    progress: `${mine ? 'avanzaste' : 'avanzó'} del ${pct(e.data.from)} al ${pct(e.data.to)} % de`, goal: `${mine ? 'cumpliste tu' : 'cumplió su'} meta: ${e.data.minutes} minutos`,
  }[e.kind])
  // Un comentario más adelante de donde vas se tapa solo.
  const ahead = $derived(e.kind === 'note' && e.my_progress != null && e.my_progress < 1 && e.at > e.my_progress + .01)
  let shown = $state(false), liked = $state(false), likes = $state(0), open = $state(false), list = $state(null), text = $state(''), n = $state(0)
  $effect(() => { liked = e.liked; likes = e.likes; n = e.replies })
  $effect(() => { if (start) { open = true } })
  $effect(() => { S.tick.notes; if (open) load() })
  const load = () => get(`/events/${encodeURIComponent(e.id)}/replies`).then(v => { list = v; n = v.length }).catch(x => { if (x.status) fail(x) })
  async function like() {
    liked = !liked; likes += liked ? 1 : -1
    try { await request(liked ? 'POST' : 'DELETE', `/events/${encodeURIComponent(e.id)}/like`) } catch (x) { liked = !liked; likes += liked ? 1 : -1; fail(x) }
  }
  async function reply(ev) {
    ev.preventDefault()
    if (!text.trim()) return
    try { await request('POST', `/events/${encodeURIComponent(e.id)}/replies`, { body: text.trim() }); text = ''; load() } catch (x) { fail(x) }
  }
  const del = r => request('DELETE', `/replies/${r.id}`).then(load).catch(fail)
</script>
<article>
  <a href="#/u/{e.user.username}" aria-label={e.user.name}><Avatar user={e.user} size={42} /></a>
  <div class="grow stack">
    <p><a class="name" href="#/u/{e.user.username}">{who}</a> {said} {#if e.book}<button class="name" onclick={() => openBook(e.book.id)}>{e.book.title}</button>{/if} <span class="soft small">{ago(e.created)}</span></p>
    {#if e.rating}<Stars value={e.rating} readonly size={20} />{/if}
    {#if (e.body || e.quote) && (e.spoiler || ahead) && !mine && !shown}
      <button class="veil" onclick={() => shown = true}>{ahead ? `Habla del ${pct(e.at)} %. Tú vas por el ${pct(e.my_progress)} %.` : 'Cuenta algo de la trama.'} <b class="link">Mostrar</b></button>
    {:else}
      {#if e.quote}<blockquote>{e.quote}</blockquote>{/if}
      {#if e.body}<p class="body">{e.body}</p>{/if}
    {/if}
    <div class="row acts">
      <button class={['act', { liked }]} onclick={like} aria-pressed={liked} aria-label="Me gusta"><Icon name="heart" size={20} fill={liked} /><span class="num">{likes || ''}</span></button>
      <button class="act" onclick={() => open = !open} aria-expanded={open}><Icon name="reply" size={20} /><span class="num">{n ? n : 'Responder'}</span></button>
    </div>
    {#if open}<div class="stack replies" transition:slide={{ duration: 250 }}>
      {#each list ?? [] as r (r.id)}<div class="row top"><Avatar user={r.user} size={28} /><p class="grow"><a class="name" href="#/u/{r.user.username}">{r.user.name}</a> {r.body} <span class="soft small">{ago(r.created)}</span></p>{#if r.user.id === S.me.id || mine}<button class="soft small link" onclick={() => del(r)}>Borrar</button>{/if}</div>{/each}
      <form class="row" onsubmit={reply}><input bind:value={text} maxlength="2000" placeholder="Escribe una respuesta" aria-label="Respuesta" /><button class="btn main">Responder</button></form>
    </div>{/if}
  </div>
  {#if e.book}<button class="cov" onclick={ev => openBook(e.book.id, ev.currentTarget)} aria-label="Ver {e.book.title}"><Cover book={e.book} ribbon={false} /></button>{/if}
</article>
<style>
  article { display: flex; gap: .9rem; padding: 1.300rem 0; border-top: 1.500px solid var(--line); }
  .stack { gap: .55rem; } .name { font-weight: 700; text-decoration: none; display: inline; } .name:hover { text-decoration: underline; }
  .cov { width: 4rem; flex: none; align-self: start; transition: transform .4s var(--out); } .cov:hover { transform: rotate(-3deg) scale(1.04); }
  .body { white-space: pre-wrap; overflow-wrap: anywhere; } blockquote { background: linear-gradient(var(--mark), var(--mark)) no-repeat; color: #1d1d1d; padding: .5rem .8rem; border-radius: var(--page); font-family: 'Literata Variable', serif; overflow-wrap: anywhere; }
  .veil { background: var(--sunk); padding: .7rem 1rem; border-radius: var(--page); }
  .acts { gap: .4rem; margin-left: -.5rem; } .act { display: inline-flex; align-items: center; gap: .4rem; padding: 0 .6rem; min-height: 2.500rem; border-radius: 2rem; color: var(--soft); font-weight: 600; font-size: .9rem; } .act:hover { background: var(--sunk); }
  .liked { color: var(--ribbon); } .liked :global(svg) { animation: thump .5s var(--spring); } @keyframes thump { 0% { transform: scale(.5); } }
  .replies { gap: .8rem; padding-top: .3rem; } .top { align-items: flex-start; }
</style>
