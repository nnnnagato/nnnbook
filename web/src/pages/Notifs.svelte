<script>
  import { S } from '../lib/state.svelte.js'
  import { request } from '../lib/api.js'
  import { ago } from '../lib/format.js'
  import Avatar from '../ui/Avatar.svelte'
  $effect(() => { if (S.notifs.some(n => !n.seen)) { const t = setTimeout(() => request('POST', '/notifications/seen').then(() => { S.notifs = S.notifs.map(n => ({ ...n, seen: true })) }).catch(() => {}), 1200); return () => clearTimeout(t) } })
  const what = n => ({ friend_request: 'quiere ser tu amigo o amiga', friend_accept: 'aceptó tu solicitud', like: `le gustó tu actividad${n.book_title ? ` de ${n.book_title}` : ''}`, reply: `te respondió${n.book_title ? ` sobre ${n.book_title}` : ''}` })[n.kind]
  const link = n => n.kind === 'friend_request' ? '#/amigos' : n.kind === 'friend_accept' ? `#/u/${n.user.username}` : n.book_id ? `#/libro/${n.book_id}` : `#/u/${S.me.username}`
</script>
<div class="pagebox stack"><h1>Avisos</h1>
  <ul>{#each S.notifs as n (n.id)}<li><a class={['row', { new: !n.seen }]} href={link(n)}><Avatar user={n.user} /><span class="grow"><b>{n.user.name}</b> {what(n)}<br /><span class="soft small">{ago(n.created)}</span></span></a></li>{:else}<li class="soft">Aquí llegan las solicitudes de amistad y las respuestas a lo que escribes.</li>{/each}</ul></div>
<style>ul { max-width: 42rem; } a { text-decoration: none; padding: .9rem; border-radius: var(--page); } a:hover { background: var(--sunk); } .new { box-shadow: inset 5px 0 var(--ribbon); }</style>
