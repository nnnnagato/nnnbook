<script>
  import { route } from '../lib/router.svelte.js'
  import { S } from '../lib/state.svelte.js'
  import Icon from './Icon.svelte'
  import Mark from './Mark.svelte'
  import Avatar from './Avatar.svelte'
  const items = [['', 'today', 'Hoy'], ['biblioteca', 'library', 'Biblioteca'], ['amigos', 'friends', 'Amigos'], ['ajustes', 'settings', 'Ajustes']]
  const unseen = $derived(S.notifs.filter(n => !n.seen).length)
  const here = $derived(({ libro: 'biblioteca', palabras: 'biblioteca', avisos: 'amigos' })[route.now.page] ?? route.now.page)
</script>
<nav aria-label="Principal">
  <a class="brand" href="#/" aria-label="nnnbook, inicio"><Mark size={56} /></a>
  {#each items as [path, icon, label]}
    <a href="#/{path}" aria-current={here === path ? 'page' : undefined}>
      <span class="i"><Icon name={icon} size={24} />{#if icon === 'friends' && unseen}<b class="num" aria-label="{unseen} avisos sin ver">{unseen > 9 ? '9+' : unseen}</b>{/if}</span>{label}
    </a>
  {/each}
  <a class="me" href="#/u/{S.me.username}" aria-current={here === 'u' && route.now.args[0] === S.me.username ? 'page' : undefined}><span class="i"><Avatar user={S.me} size={28} /></span>Tú</a>
  {#if !S.online || S.pending}<span class="sync" role="status">{S.online ? 'Guardando' : S.pending ? `Sin conexión. ${S.pending} por enviar` : 'Sin conexión'}</span>{/if}
</nav>
<style>
  nav { position: fixed; z-index: 40; background: var(--bg); display: flex; view-transition-name: nav; }
  a { display: grid; justify-items: center; gap: .15rem; font-size: .8rem; font-weight: 600; text-decoration: none; color: var(--soft); padding: .35rem .2rem; transition: color .2s; flex: 1; }
  a:hover, a[aria-current] { color: var(--ink); }
  .i { position: relative; display: grid; place-items: center; width: 3.4rem; height: 2rem; border-radius: 3px 1rem 3px 3px; transition: background .3s, transform .5s var(--spring); }
  a[aria-current] .i { background: var(--sunk); }
  a:active .i { transform: scale(.86); }
  .brand { display: none; }
  b { position: absolute; top: -.2rem; right: .4rem; min-width: 1.15rem; padding: 0 .25rem; border-radius: 1rem; background: var(--ribbon); color: var(--on-ribbon); font-size: .7rem; line-height: 1.15rem; text-align: center; }
  .sync { position: absolute; bottom: calc(100% + .4rem); left: 50%; translate: -50%; background: var(--ink); color: var(--on-ink); border-radius: 3px .7rem 3px 3px; padding: .2rem .7rem; font-size: .78rem; font-weight: 600; white-space: nowrap; }
  @media (max-width: 859px) { nav { inset: auto 0 0; padding: .3rem .4rem calc(.3rem + env(safe-area-inset-bottom)); border-top: 1.5px solid var(--line); } }
  @media (min-width: 860px) {
    nav { inset: 0 auto 0 0; width: var(--nav); flex-direction: column; gap: .5rem; padding: 1.4rem .6rem; }
    a { flex: none; }
    .brand { display: grid; color: var(--ink); margin-bottom: 1.8rem; }
    .me { margin-top: auto; }
    .sync { white-space: normal; width: 6rem; bottom: 6rem; text-align: center; }
  }
</style>
