<script>
  import { route } from '../lib/router.svelte.js'
  import { S, goalSeconds } from '../lib/state.svelte.js'
  import Icon from './Icon.svelte'
  import Logo from './Logo.svelte'
  import Mark from './Mark.svelte'
  import Avatar from './Avatar.svelte'
  const items = [['', 'today', 'Hoy'], ['biblioteca', 'library', 'Biblioteca'], ['diario', 'diary', 'Diario'], ['amigos', 'friends', 'Amigos']]
  const unseen = $derived(S.notifs.filter(n => !n.seen).length)
  const here = $derived(({ libro: 'biblioteca', palabras: 'u', citas: 'u', anio: 'u', ajustes: 'u', avisos: 'amigos' })[route.now.page] ?? route.now.page)
  const k = $derived(here === 'u' ? 4 : items.findIndex(i => i[0] === here)), secs = $derived(S.stats?.seconds ?? 0)
</script>
<nav aria-label="Principal">
  <a class="brand" href="#/" aria-label="nnnbook, inicio"><Logo h={34} /></a>
  <div class="items"><i class="on" style:--k={k} class:none={k < 0}></i>
    {#each items as [path, icon, label]}
      <a href="#/{path}" aria-current={here === path ? 'page' : undefined}><span class="i"><Icon name={icon} size={23} /></span><span class="l">{label}{#if icon === 'friends' && unseen}<b class="num" aria-label="{unseen} avisos sin ver">{unseen > 9 ? '9+' : unseen}</b>{/if}</span></a>
    {/each}
    <a href="#/u/{S.me.username}" aria-current={here === 'u' ? 'page' : undefined}><span class="i"><Avatar user={S.me} size={25} /></span><span class="l">Tú</span></a>
  </div>
  <a class="goal" href="#/" aria-label="Hoy llevas {Math.floor(secs / 60)} de {S.me.goal_minutes} minutos"><Mark value={secs / goalSeconds()} size={112} /><span class="num">{Math.floor(secs / 60)} de {S.me.goal_minutes} min hoy</span></a>
  {#if !S.online || S.pending}<span class="sync" role="status">{S.online ? 'Guardando' : S.pending ? `Sin conexión. ${S.pending} por enviar` : 'Sin conexión'}</span>{/if}
</nav>
<style>
  nav { position: fixed; z-index: 40; view-transition-name: nav; } a { text-decoration: none; }
  .items { position: relative; display: grid; } .items a { position: relative; color: var(--soft); font-weight: 600; transition: color .2s; } .items a[aria-current] { color: var(--on-ink); } .items a:active .i { transform: scale(.9); } .i { display: grid; place-items: center; transition: transform .16s var(--out); }
  .on { position: absolute; background: var(--ink); transition: transform .42s var(--spring); } .none { opacity: 0; } .l { position: relative; } b { position: absolute; left: calc(100% + .35rem); top: 50%; translate: 0 -50%; min-width: 1.25rem; padding: 0 .35rem; border-radius: 1rem; background: var(--honey); color: #3b2138; font-size: .72rem; line-height: 1.25rem; text-align: center; }
  .sync { background: var(--mark); color: #3b2138; border-radius: 2rem; padding: .25rem .8rem; font-size: .8rem; font-weight: 600; white-space: nowrap; }
  @media (max-width: 859px) {
    nav { inset: auto .7rem calc(.7rem + env(safe-area-inset-bottom)); max-width: 27rem; margin: auto; } .brand, .goal { display: none; }
    .items { grid-template-columns: repeat(5, 1fr); padding: .35rem; background: color-mix(in oklab, var(--surface), transparent 3%); backdrop-filter: blur(18px); border-radius: 1.7rem; box-shadow: 0 .8rem 2.4rem -.6rem rgb(30 12 30 / .4), 0 0 0 1px color-mix(in oklab, var(--ink), transparent 92%); }
    .items a { display: grid; justify-items: center; gap: .1rem; padding: .45rem 0 .4rem; font-size: .72rem; line-height: 1.2; } .i { height: 1.6rem; } .on { inset: .35rem auto .35rem .35rem; width: calc((100% - .7rem) / 5); border-radius: 1.35rem; transform: translateX(calc(var(--k) * 100%)); } b { top: -1.1rem; left: 60%; }
    .sync { position: absolute; bottom: calc(100% + .5rem); left: 50%; translate: -50%; }
  }
  @media (min-width: 860px) {
    nav { inset: 0 auto 0 0; width: var(--side); display: flex; flex-direction: column; gap: 2.4rem; padding: 1.8rem 1.1rem 1.6rem; } .brand { padding-left: .8rem; } .brand :global(svg) { width: 9.4rem; height: auto; }
    .items { grid-auto-rows: 3.1rem; } .items a { display: flex; align-items: center; gap: .85rem; padding: 0 1rem; border-radius: 2rem; } .items a:hover { color: var(--ink); } .items a[aria-current]:hover { color: var(--on-ink); } .on { inset: 0 0 auto; height: 3.1rem; border-radius: 2rem; transform: translateY(calc(var(--k) * 100%)); }
    .goal { margin-top: auto; display: grid; gap: .7rem; padding: 0 .8rem; font-size: .92rem; color: var(--soft); } .sync { justify-self: start; align-self: flex-start; margin-left: .6rem; }
  }
</style>
