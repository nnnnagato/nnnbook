<script>
  import { get, request } from '../lib/api.js'
  import { S, fail, loadFriends, logout, toast } from '../lib/state.svelte.js'
  import { kv } from '../lib/idb.js'
  import { minutes, plural, STATUS, today } from '../lib/format.js'
  import { openBook } from '../lib/router.svelte.js'
  import Avatar from '../ui/Avatar.svelte'
  import Cover from '../ui/Cover.svelte'
  import Activity from '../ui/Activity.svelte'
  import Feed from '../ui/Feed.svelte'
  import Icon from '../ui/Icon.svelte'
  import Sheet from '../ui/Sheet.svelte'
  import Stars from '../ui/Stars.svelte'
  let { args } = $props()
  const name = $derived(args[0]), me = $derived(name === S.me.username)
  let other = $state(null), err = $state(''), tab = $state('reading'), bye = $state(false)
  $effect(() => { S.tick.friends; S.tick.feed; if (!me) get(`/users/${encodeURIComponent(name)}?day=${today()}`).then(v => { other = v; err = ''; kv.set('u:' + name, v).catch(() => {}) }).catch(async e => { other ??= e.status ? null : (await kv.get('u:' + name)) ?? null; if (!other) err = e.message }) })
  const u = $derived(me ? { ...S.me, relation: 'me', books: S.books, stats: S.stats } : other)
  const tabs = $derived(u?.books ? Object.entries(STATUS).map(([k, v]) => [k, v, u.books.filter(b => b.status === k)]).filter(t => t[2].length) : [])
  const now = $derived(tabs.find(t => t[0] === tab) ?? tabs[0])
  const favs = $derived(u?.books?.filter(b => b.fav).slice(0, 4) ?? [])
  const act = async (m, p, b, ok) => { try { await request(m, p, b); await loadFriends(); S.tick.friends++; toast(ok) } catch (e) { fail(e) } }
</script>
<div class="pagebox stack">
  {#if err}<div class="empty"><h1>{err}</h1><a class="btn main" href="#/amigos">Buscar amigos</a></div>
  {:else if u}
    <header class="row wrap who"><Avatar user={u} size={92} /><div class="grow"><h1>{u.name}</h1><p class="soft">@{u.username}</p></div>
      {#if me}<a class="btn" href="#/ajustes"><Icon name="settings" /> Ajustes</a>
      {:else if u.relation === 'none'}<button class="btn main" onclick={() => act('POST', '/friends', { username: u.username }, 'Solicitud enviada')}>Agregar</button>
      {:else if u.relation === 'incoming'}<button class="btn main" onclick={() => act('POST', `/friends/${u.id}/accept`, undefined, 'Solicitud aceptada')}>Aceptar solicitud</button>
      {:else if u.relation === 'sent'}<button class="btn" onclick={() => act('DELETE', `/friends/${u.id}`, undefined, 'Solicitud cancelada')}>Cancelar solicitud</button>
      {:else}<button class="btn" onclick={() => bye = true}>Dejar de ser amigos</button>{/if}</header>
    {#if u.bio}<p class="bio">{u.bio}</p>{/if}
    {#if me}<nav class="mine" aria-label="Lo tuyo">{#each [['anio', 'Tu año en libros'], ['diario', 'Diario'], ['citas', 'Citas'], ['palabras', 'Palabras']] as [p, l]}<a href="#/{p}">{l}</a>{/each}</nav>{/if}
    {#if u.stats}
      <p class="facts num"><span><b>{u.stats.read}</b> {u.stats.read === 1 ? 'libro leído' : 'libros leídos'}</span><span><b>{minutes(u.stats.total)}</b> de lectura</span><span><b>{u.stats.streak}</b> {u.stats.streak === 1 ? 'día seguido' : 'días seguidos'}</span><span><b>{u.stats.best}</b> mejor racha</span></p>
      <Activity days={u.stats.days} mine={me} since={me ? S.me.created : null} />
      {#if favs.length}<h2>Favoritos</h2><div class="favs">{#each favs as b (b.id)}<button onclick={e => openBook(b.id, e.currentTarget)} aria-label={b.title}><Cover book={b} ribbon={false} /></button>{/each}</div>{/if}
      {#if now}<div class="tabs" role="group" aria-label="Libros">{#each tabs as [k, v, l]}<button aria-pressed={now[0] === k} onclick={() => tab = k}>{v} <span class="num">{l.length}</span></button>{/each}</div>
        <div class="grid">{#each now[2] as b (b.id)}<button onclick={e => openBook(b.id, e.currentTarget.firstElementChild)} aria-label={b.title}><span><Cover book={b} /></span>{#if b.rating}<Stars value={b.rating} readonly size={16} />{/if}</button>{/each}</div>{/if}
      <h2>Novedades</h2><div class="feed"><Feed user={u.id}>{#snippet empty()}<p class="soft">Sin actividad por ahora.</p>{/snippet}</Feed></div>
    {:else if !me}<p class="soft">{u.relation === 'friends' ? `${u.name} tiene su actividad en privado.` : `Cuando sean amigos verás qué lee ${u.name}, sus porcentajes y sus comentarios.`}</p>{/if}
    <Sheet bind:open={bye} title="¿Dejar de ser amigos?">{#snippet children(shut)}<p>Ninguno de los dos verá la actividad del otro. Pueden volver a agregarse cuando quieran.</p><div class="row wrap"><button class="btn main" onclick={() => { act('DELETE', `/friends/${u.id}`, undefined, 'Ya no son amigos'); shut() }}>Dejar de ser amigos</button><button class="btn" onclick={shut}>Volver</button></div>{/snippet}</Sheet>
  {/if}
</div>
<style>
  .stack { gap: 2.2rem; } .stack > :global(*) { min-width: 0; } .who { gap: 1.3rem; } .who > .grow { min-width: 9rem; } .bio { max-width: 60ch; font-size: 1.1rem; } .facts { display: flex; flex-wrap: wrap; gap: .8rem 2.8rem; } .facts span { display: grid; color: var(--soft); } .facts b { font: 400 2.3rem / 1.1 var(--display); color: var(--ink); }
  .mine { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: .7rem; } .mine a { font: 400 1.2rem var(--display); text-decoration: none; padding: 1.1rem 1.3rem; background: var(--sunk); border-radius: .8rem 2.2rem .8rem .8rem; transition: background-color .2s, transform .16s var(--out); } .mine a:hover { background: color-mix(in oklab, var(--bg), var(--ribbon) 22%); } .mine a:active { transform: scale(.98); }
  .favs { display: grid; grid-template-columns: repeat(4, minmax(0, 9rem)); gap: 1rem; } .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(5.2rem, 8.5rem)); gap: 1.5rem 1.1rem; } .grid button { display: grid; gap: .5rem; align-content: start; } .feed { max-width: 46rem; } h2 { margin-bottom: -.9rem; }
</style>
