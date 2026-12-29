<script>
  import { route } from '../lib/router.svelte.js'
  import { S, goalSeconds } from '../lib/state.svelte.js'
  import Icon from './Icon.svelte'
  import Mark from './Mark.svelte'
  import Avatar from './Avatar.svelte'
  const items = [['', 'today', 'Hoy'], ['biblioteca', 'library', 'Biblioteca'], ['diario', 'diary', 'Diario'], ['amigos', 'friends', 'Amigos']]
  const unseen = $derived(S.notifs.filter(n => !n.seen).length)
  const here = $derived(({ libro: 'biblioteca', palabras: 'u', citas: 'u', anio: 'u', ajustes: 'u', avisos: 'amigos' })[route.now.page] ?? route.now.page)
  const secs = $derived(S.stats?.seconds ?? 0)
  // La marca amarilla viaja de un sitio a otro midiendo cada enlace.
  let box, mark = $state(null)
  const place = () => { const a = box?.querySelector('[aria-current]'); mark = a ? { x: a.offsetLeft, w: a.offsetWidth } : null }
  $effect(() => { here; place(); const o = new ResizeObserver(place); o.observe(box); return () => o.disconnect() })
</script>
<nav aria-label="Principal">
  <div class="dock"><a class="goal" href="#/" aria-label="Hoy llevas {Math.floor(secs / 60)} de {S.me.goal_minutes} minutos"><Mark value={secs / goalSeconds()} size={58} /><span class="num">{Math.floor(secs / 60)}/{S.me.goal_minutes}</span></a>
    <div class="items" bind:this={box}>{#if mark}<i style:width="{mark.w}px" style:transform="translateX({mark.x}px)"></i>{/if}
      {#each items as [path, icon, label]}<a href="#/{path}" aria-current={here === path ? 'page' : undefined}><span class="i"><Icon name={icon} size={22} /></span><span class="l">{label}</span>{#if icon === 'friends' && unseen}<b class="num" aria-label="{unseen} avisos sin ver">{unseen > 9 ? '9+' : unseen}</b>{/if}</a>{/each}
      <a href="#/u/{S.me.username}" aria-current={here === 'u' ? 'page' : undefined}><span class="i"><Avatar user={S.me} size={24} /></span><span class="l">Tú</span></a></div></div>
  {#if !S.online || S.pending}<span class="sync" role="status">{S.online ? 'Guardando' : S.pending ? `Sin conexión. ${S.pending} por enviar` : 'Sin conexión'}</span>{/if}
</nav>
<style>
  nav { position: fixed; z-index: 40; view-transition-name: nav; inset: auto 0 calc(1.1rem + env(safe-area-inset-bottom)); display: grid; justify-items: center; pointer-events: none; } nav > * { pointer-events: auto; } a { text-decoration: none; }
  .dock { display: flex; align-items: center; gap: .6rem; padding: .45rem; border-radius: 5rem; background: #2b0b22; color: #ffe9d2; box-shadow: 0 0 0 2px rgb(255 255 255 / .12), 0 1.2rem 2.4rem -.8rem rgb(43 11 34 / .7); --track: rgb(255 233 210 / .2); --v1: #ff6a48; --v2: #ffc53d; --v3: #9fc4ff; }
  .goal { display: flex; align-items: center; gap: .7rem; padding: 0 .7rem 0 1.2rem; font-weight: 700; font-size: .92rem; }
  .items { position: relative; display: flex; } .items a { position: relative; display: flex; align-items: center; gap: .55rem; min-height: 3.1rem; padding: 0 1.15rem; border-radius: 4rem; font-weight: 700; transition: color .25s; } .items a[aria-current] { color: #2b0b22; }
  .i { display: grid; place-items: center; transition: transform .45s var(--spring); } @media (hover: hover) { .items a:hover .i { transform: translateY(-5px) scale(1.18) rotate(-6deg); } } .items a:active .i { transform: scale(.85); }
  i { position: absolute; inset: 0 auto 0 0; border-radius: 4rem; background: #ffc53d; transition: transform .55s var(--spring), width .35s var(--out); } b { position: absolute; top: .3rem; right: .5rem; min-width: 1.25rem; padding: 0 .35rem; border-radius: 1rem; background: #ef4a2d; color: #2b0b22; font-size: .72rem; line-height: 1.25rem; text-align: center; }
  .sync { position: absolute; bottom: calc(100% + .5rem); background: var(--mark); color: #2b0b22; border-radius: 2rem; padding: .25rem .9rem; font-size: .82rem; font-weight: 700; white-space: nowrap; }
  @media (max-width: 859px) { nav { bottom: calc(.6rem + env(safe-area-inset-bottom)); } .goal { display: none; } .dock { width: calc(100% - 1.2rem); max-width: 30rem; padding: .35rem; } .items { flex: 1; } .items a { flex: 1; min-width: 0; flex-direction: column; justify-content: center; gap: .05rem; padding: 0; min-height: 3.4rem; font-size: .72rem; line-height: 1.2; } b { right: 15%; top: .1rem; } i { border-radius: 2.6rem; } }
</style>
