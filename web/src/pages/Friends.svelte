<script>
  import { get, request, isNative, session } from '../lib/api.js'
  import { S, fail, loadFriends, monday, toast } from '../lib/state.svelte.js'
  import { openBook, go } from '../lib/router.svelte.js'
  import { minutes, pct } from '../lib/format.js'
  import Avatar from '../ui/Avatar.svelte'
  import Cover from '../ui/Cover.svelte'
  import Feed from '../ui/Feed.svelte'
  import Icon from '../ui/Icon.svelte'
  let { args } = $props()
  let q = $state(''), found = $state(null)
  const unseen = $derived(S.notifs.filter(n => !n.seen).length)
  $effect(() => { S.tick.friends; const t = q.trim(); if (t.length < 2) { found = null; return } const ac = new AbortController(), h = setTimeout(() => get(`/users?q=${encodeURIComponent(t)}`, { signal: ac.signal }).then(v => found = v).catch(e => { if (!ac.signal.aborted) fail(e) }), 250); return () => { clearTimeout(h); ac.abort() } })
  const act = async (m, p, body, ok) => { try { await request(m, p, body); await loadFriends(); S.tick.friends++; S.tick.feed++; toast(ok) } catch (e) { fail(e) } }
  const race = $derived([...(S.friends?.friends ?? []).filter(f => f.week != null), { ...S.me, me: true, week: (S.stats?.days ?? []).filter(d => d[0] >= monday() && d[0] !== S.stats.day).reduce((n, d) => n + d[1], S.stats?.seconds ?? 0) }].sort((a, b) => b.week - a.week))
  const invite = async () => {
    const link = isNative ? session.server || location.origin : location.origin, text = `Leamos juntos en nnnbook. Soy @${S.me.username}`
    if (navigator.share) return navigator.share({ title: 'nnnbook', text, url: link }).catch(() => {})
    try { await navigator.clipboard.writeText(`${text} ${link}`); toast('Invitación copiada') } catch { toast(`Tu usuario es @${S.me.username}`) }
  }
</script>
<div class="pagebox">
  <div class="row wrap head"><h1 class="grow">Amigos</h1><a class="btn" href="#/avisos"><Icon name="bell" /> Avisos{unseen ? ` (${unseen})` : ''}</a><button class="btn" onclick={invite}>Invitar</button></div>
  <div class="cols">
    <aside class="stack">
      <input type="search" bind:value={q} placeholder="Buscar por nombre o @usuario" aria-label="Buscar personas" autocapitalize="off" />
      {#if found}{#each found as u (u.id)}<div class="row"><a class="row grow p" href="#/u/{u.username}"><Avatar user={u} /><span class="grow"><b>{u.name}</b><br /><span class="soft">@{u.username}</span></span></a>
        {#if u.relation === 'none'}<button class="btn main" onclick={() => act('POST', '/friends', { username: u.username }, 'Solicitud enviada')}>Agregar</button>{:else if u.relation === 'incoming'}<button class="btn main" onclick={() => act('POST', `/friends/${u.id}/accept`, undefined, `Ahora ${u.name} y tú son amigos`)}>Aceptar</button>{:else}<span class="soft small">{u.relation === 'sent' ? 'Enviada' : 'Amigos'}</span>{/if}</div>{:else}<p class="soft">Nadie con ese nombre. Pídele su usuario exacto.</p>{/each}{/if}
      {#each S.friends?.incoming ?? [] as u (u.id)}<div class="ask stack"><div class="row"><Avatar user={u} /><span><b>{u.name}</b> quiere ser tu amigo o amiga</span></div><div class="row"><button class="btn main grow" onclick={() => act('POST', `/friends/${u.id}/accept`, undefined, `Ahora ${u.name} y tú son amigos`)}>Aceptar</button><button class="btn" onclick={() => act('DELETE', `/friends/${u.id}`, undefined, 'Solicitud rechazada')}>Rechazar</button></div></div>{/each}
      {#if race.length > 1}<h2>Esta semana</h2><ol class="race">{#each race as f (f.id)}<li><Avatar user={f} size={30} /><span class="grow"><span class="row"><b class="grow clip">{f.me ? 'Tú' : f.name}</b><span class="num">{minutes(f.week)}</span></span><span class="bar"><i style:width="{race[0].week ? f.week / race[0].week * 100 : 0}%"></i></span></span></li>{/each}</ol>{/if}
      <h2>Qué están leyendo</h2>
      {#each S.friends?.friends ?? [] as f (f.id)}<div class="friend"><a class="row p" href="#/u/{f.username}"><Avatar user={f} /><b class="grow">{f.name}</b></a>
        {#each f.reading ?? [] as b (b.id)}<button class="row rd" onclick={e => openBook(b.id, e.currentTarget.firstElementChild)}><span class="mini"><Cover book={b} ribbon={false} /></span><span class="grow"><span class="clip t">{b.title}</span><span class="bar"><i style:width="{b.progress * 100}%"></i></span></span><b class="num">{pct(b.progress)} %</b></button>{:else}<p class="soft small ind">{f.reading ? 'Ahora mismo, nada' : 'Tiene su actividad en privado'}</p>{/each}</div>
      {:else}<p class="soft">Busca a alguien por su usuario o envía una invitación. El tuyo es <b>@{S.me.username}</b>.</p>{/each}
      {#each S.friends?.sent ?? [] as u (u.id)}<div class="row soft small"><span class="grow">Esperando a {u.name}</span><button class="link" onclick={() => act('DELETE', `/friends/${u.id}`, undefined, 'Solicitud cancelada')}>Cancelar</button></div>{/each}
    </aside>
    <section><h2>Novedades</h2><Feed pick={args[0]}>{#snippet empty()}<p class="soft">Aún no hay movimiento. Empieza un libro y será la primera noticia.</p>{/snippet}</Feed></section>
  </div>
</div>
<style>
  .head { margin-bottom: 2rem; } .cols { display: grid; gap: 3rem; } .cols > * { min-width: 0; } section h2 { margin-bottom: 1rem; }
  .race { display: grid; gap: .8rem; margin-bottom: 1.20rem; } .race li { display: flex; gap: .8rem; align-items: center; } .race .bar i { background: var(--honey); }
  .p { text-decoration: none; } .ask { background: var(--sunk); padding: 1.10rem; border-radius: var(--page-lg); } .friend { display: grid; gap: .5rem; padding-bottom: .6rem; }
  .rd { padding: .4rem; border-radius: var(--page); width: 100%; } .rd:hover { background: var(--sunk); } .mini { width: 2.20rem; flex: none; } .t { display: block; } .bar { display: block; height: .5rem; border-radius: 1rem; overflow: hidden; margin-top: .3rem; background: var(--line);  } .bar i { display: block; height: 100%; background: var(--ribbon); border-radius: inherit; transition: width 1s var(--out); } .ind { padding-left: .4rem; }
  @media (min-width: 1000px) { .cols { grid-template-columns: 1.60fr 1fr; gap: 4.50rem; } aside { order: 2; } }
</style>
