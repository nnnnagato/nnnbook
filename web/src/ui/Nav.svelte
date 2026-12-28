<script>
  import { route } from '../lib/router.svelte.js'
  import { S } from '../lib/state.svelte.js'
  import Icon from './Icon.svelte'
  import Logo from './Logo.svelte'
  import Avatar from './Avatar.svelte'
  const items = [['', 'today', 'Hoy'], ['biblioteca', 'library', 'Biblioteca'], ['diario', 'diary', 'Diario'], ['amigos', 'friends', 'Amigos']]
  const unseen = $derived(S.notifs.filter(n => !n.seen).length)
  const here = $derived(({ libro: 'biblioteca', palabras: 'u', citas: 'u', anio: 'u', ajustes: 'u', avisos: 'amigos' })[route.now.page] ?? route.now.page)
  // En estas pantallas la barra se funde con la pared del estante.
  const wall = $derived(['', 'libro', 'anio'].includes(route.now.page))
</script>
<nav aria-label="Principal" class={[{ wall }]}>
  <a class="brand" href="#/" aria-label="nnnbook, inicio"><Logo h={23} /></a>
  <div class="items">
    {#each items as [path, icon, label]}
      <a href="#/{path}" aria-current={here === path ? 'page' : undefined}><span class="i"><Icon name={icon} size={23} /></span><span class="l">{label}{#if icon === 'friends' && unseen}<b class="num" aria-label="{unseen} avisos sin ver">{unseen > 9 ? '9+' : unseen}</b>{/if}</span></a>
    {/each}
    <a class="me" href="#/u/{S.me.username}" aria-current={here === 'u' ? 'page' : undefined}><span class="i"><Avatar user={S.me} size={26} /></span><span class="l">Tú</span></a>
  </div>
  {#if !S.online || S.pending}<span class="sync" role="status">{S.online ? 'Guardando' : S.pending ? `Sin conexión. ${S.pending} por enviar` : 'Sin conexión'}</span>{/if}
</nav>
<style>
  nav { z-index: 40; view-transition-name: nav; }
  a { text-decoration: none; }
  .items { display: flex; } .items a { display: grid; justify-items: center; color: var(--soft); font-weight: 500; transition: color .2s; } .items a:hover, a[aria-current] { color: var(--ink) !important; }
  .l { position: relative; } b { position: absolute; left: calc(100% - .1rem); top: -.45rem; min-width: 1.1rem; padding: 0 .25rem; border-radius: 1rem; background: var(--v2); color: #fff; font-size: .68rem; line-height: 1.1rem; text-align: center; }
  .sync { background: var(--ink); color: var(--on-ink); padding: .2rem .7rem; font-size: .8rem; font-weight: 500; white-space: nowrap; }
  @media (max-width: 859px) {
    nav { position: fixed; inset: auto 0 0; background: var(--bg); border-top: 1px solid var(--line); } .brand { display: none; }
    .items a { flex: 1; font-size: .8rem; padding: .45rem .1rem calc(.45rem + env(safe-area-inset-bottom)); position: relative; } .i { display: grid; place-items: center; height: 1.8rem; }
    /* La pestaña activa cuelga como una cinta de lectura */
    a[aria-current]::before { content: ''; position: absolute; top: -1px; width: 1.500rem; height: 5px; background: var(--ribbon); }
    .sync { position: absolute; bottom: calc(100% + .4rem); left: 50%; translate: -50%; }
  }
  @media (min-width: 860px) {
    nav { position: sticky; top: 0; display: flex; margin-bottom: -1px; align-items: center; justify-content: space-between; gap: 2rem; padding: .7rem var(--gutter); background: var(--bg); transition: background .3s; } .brand { color: var(--ink); }
    .items { gap: 2.200rem; align-items: center; } .i { display: none; } .items a { font-size: 1.05rem; padding: .5rem 0; background: linear-gradient(var(--brass), var(--brass)) 0 84% / 0 2px no-repeat; transition: background-size .4s var(--out), color .2s; } a[aria-current] { background-size: 100% 2px !important; } .me { display: flex !important; align-items: center; gap: .55rem; } .me .i { display: block; }
    .sync { position: absolute; top: 100%; right: var(--gutter); }
  }
</style>
