<script>
  import { route } from '../lib/router.svelte.js'
  import { S, goalSeconds } from '../lib/state.svelte.js'
  import Icon from './Icon.svelte'
  import Logo from './Logo.svelte'
  import Avatar from './Avatar.svelte'
  const items = [['', 'today', 'Hoy'], ['biblioteca', 'library', 'Biblioteca'], ['diario', 'diary', 'Diario'], ['amigos', 'friends', 'Amigos']]
  const unseen = $derived(S.notifs.filter(n => !n.seen).length)
  const here = $derived(({ libro: 'biblioteca', palabras: 'u', citas: 'u', anio: 'u', ajustes: 'u', avisos: 'amigos' })[route.now.page] ?? route.now.page)
  const secs = $derived(S.stats?.seconds ?? 0)
</script>
<nav aria-label="Principal"><div class="in">
  <a class="brand" href="#/" aria-label="nnnbook, inicio"><Logo h={28} /></a>
  {#each items as [path, icon, label]}<a class="it" href="#/{path}" aria-current={here === path ? 'page' : undefined}><span class="i"><Icon name={icon} size={23} /></span><span class="l">{label}</span>{#if icon === 'friends' && unseen}<b class="num" aria-label="{unseen} avisos sin ver">{unseen > 9 ? '9+' : unseen}</b>{/if}</a>{/each}
  <a class="goal" href="#/" aria-label="Hoy llevas {Math.floor(secs / 60)} de {S.me.goal_minutes} minutos"><span class="num">{Math.floor(secs / 60)} de {S.me.goal_minutes} min</span><i><u style:transform="scaleX({Math.min(1, secs / goalSeconds())})"></u></i></a>
  <a class="it yo" href="#/u/{S.me.username}" aria-current={here === 'u' ? 'page' : undefined}><span class="i"><Avatar user={S.me} size={26} /></span><span class="l">Tú</span></a></div>
  {#if !S.online || S.pending}<span class="sync" role="status">{S.online ? 'Guardando' : S.pending ? `Sin conexión. ${S.pending} por enviar` : 'Sin conexión'}</span>{/if}
</nav>
<style>
  nav { position: fixed; z-index: 40; view-transition-name: nav; inset: 0 0 auto; background: var(--surface); border-bottom: 1px solid var(--line); padding-top: env(safe-area-inset-top); } a { text-decoration: none; color: var(--ink); }
  .in { display: flex; align-items: center; gap: clamp(1.1rem, 2.4vw, 2.1rem); height: var(--bar); max-width: 80rem; margin-inline: auto; padding-inline: var(--gutter); } .brand { margin-right: auto; }
  .it { position: relative; display: flex; align-items: center; gap: .5rem; min-height: 2.75rem; font-weight: 550; } .it::after { content: ''; position: absolute; inset: auto 0 .1rem; height: 3px; background: var(--honey); transform: scaleX(0); transform-origin: left; transition: transform .35s var(--out); } .it[aria-current]::after { transform: scaleX(1); } @media (hover: hover) { .it:hover::after { transform: scaleX(1); } } .i { display: grid; place-items: center; }
  .goal { display: grid; gap: .3rem; font-size: .88rem; font-weight: 600; width: 6.6rem; } .goal i { height: 3px; background: var(--line); overflow: hidden; } u { display: block; height: 100%; background: var(--honey); transform-origin: left; transition: transform .8s var(--out); }
  b { min-width: 1.25rem; padding: 0 .35rem; border-radius: 1rem; background: var(--honey); color: #0f2440; font-size: .74rem; line-height: 1.25rem; text-align: center; } .sync { position: absolute; top: calc(100% + .5rem); left: 50%; translate: -50%; background: var(--mark); color: #0f2440; border-radius: .4rem; padding: .25rem .8rem; font-size: .82rem; font-weight: 600; white-space: nowrap; }
  @media (min-width: 860px) { .it:not(.yo) .i { display: none; } }
  @media (max-width: 859px) { nav { inset: auto 0 0; border: 0; border-top: 1px solid var(--line); padding: 0 0 env(safe-area-inset-bottom); } .in { height: 3.9rem; padding: 0 .4rem; gap: 0; } .brand, .goal { display: none; } .it { flex: 1; min-width: 0; height: 100%; flex-direction: column; justify-content: center; gap: .1rem; font-size: .74rem; line-height: 1.2; } .i { height: 1.7rem; } .it::after { inset: -1px 22% auto; } .it:not([aria-current]) { color: var(--soft); } b { position: absolute; top: .3rem; left: 56%; } .sync { top: auto; bottom: calc(100% + .5rem); } }
</style>
