<script>
  import { enter } from '../lib/state.svelte.js'
  import { request, isNative, session } from '../lib/api.js'
  import { route } from '../lib/router.svelte.js'
  import Logo from '../ui/Logo.svelte'
  import Trio from '../ui/Trio.svelte'
  let make = $state(route.now.page === 'crear'), username = $state(''), password = $state(''), name = $state(''), invite = $state(''), needInvite = $state(false), err = $state(''), busy = $state(false), show = $state(false)
  let where = $state(session.server && !session.server.startsWith('http://127.0.0.1') ? 'other' : 'here'), server = $state(session.server.startsWith('http://127.0.0.1') ? '' : session.server), desktop = $state(false)
  $effect(() => { if (!isNative) make = route.now.page === 'crear' })
  const call = async (cmd, a) => (await import('@tauri-apps/api/core')).invoke(cmd, a)
  if (isNative) call('host_info').then(() => desktop = true).catch(() => where = 'other')
  async function pickServer() {
    if (!isNative) return
    if (where === 'here') { session.server = (await call('host_start')).local; return }
    let s = server.trim().replace(/\/+$/, '')
    if (!s) throw new Error('Escribe la dirección de tu servidor nnnbook')
    if (!/^https?:\/\//.test(s)) s = (/^(localhost|[\d.]+)(:|$)/.test(s) ? 'http://' : 'https://') + s
    const ok = await fetch(s + '/api/health', { signal: AbortSignal.timeout(8000) }).then(r => r.json()).catch(() => null)
    if (ok?.app !== 'nnnbook') throw new Error('Esa dirección no responde como un servidor nnnbook. Revísala')
    session.server = s
  }
  async function submit(e) {
    e.preventDefault(); err = ''; busy = true
    try { await pickServer(); await enter(await request('POST', make ? '/register' : '/login', { username, password, ...(make ? { name, invite: invite || undefined } : {}) })); location.hash = '#/' }
    catch (x) { err = x.message ?? String(x); if (x.status === 403) needInvite = true }
    busy = false
  }
</script>
<div class="auth"><div class="art wall" aria-hidden="true"><div class="tr" inert><Trio items={[1, 1, 1].map(v => ({ value: v, label: '' }))} /></div><div class="board"></div><p>Lee un poco. Todos los días.</p></div>
  <div class="side"><a href="#/" class="home"><Logo h={30} /></a>
    <form class="stack" onsubmit={submit}><h1>{make ? 'Crea tu cuenta' : 'Entra a tu biblioteca'}</h1>
      {#if isNative}{#if desktop}<div class="tabs" role="group" aria-label="Dónde guardar"><button type="button" aria-pressed={where === 'here'} onclick={() => where = 'here'}>En este PC</button><button type="button" aria-pressed={where === 'other'} onclick={() => where = 'other'}>En un servidor</button></div>{/if}
        {#if where === 'other'}<label class="field">Dirección del servidor<input bind:value={server} placeholder="https://" autocapitalize="off" autocorrect="off" spellcheck="false" /></label>{/if}{/if}
      {#if make}<label class="field">Nombre<input bind:value={name} maxlength="50" autocomplete="name" required /></label>{/if}
      <label class="field">Usuario{#if make}<small>Así te encuentran tus amigos</small>{/if}<input bind:value={username} autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" required minlength="3" maxlength="24" /></label>
      <label class="field">Contraseña{#if make}<small>Al menos 8 caracteres. Guárdala bien: no hay recuperación por correo</small>{/if}<span class="pw"><input type={show ? 'text' : 'password'} bind:value={password} autocomplete={make ? 'new-password' : 'current-password'} required minlength={make ? 8 : 1} /><button type="button" class="link small" onclick={() => show = !show}>{show ? 'Ocultar' : 'Ver'}</button></span></label>
      {#if make && needInvite}<label class="field">Código de invitación<input bind:value={invite} /></label>{/if}
      {#if err}<p class="err" role="alert">{err}</p>{/if}
      <button class="btn main" disabled={busy}>{make ? 'Crear cuenta' : 'Entrar'}</button>
      <p>{make ? '¿Ya tienes cuenta?' : '¿Primera vez aquí?'} <button type="button" class="link" onclick={() => { err = ''; isNative ? make = !make : location.hash = make ? '#/entrar' : '#/crear' }}>{make ? 'Entrar' : 'Crear cuenta'}</button></p></form></div></div>
<style>
  .auth { min-height: 100dvh; display: grid; } .side { display: grid; grid-template-rows: auto 1fr; padding: calc(1.500rem + env(safe-area-inset-top)) clamp(1.300rem, 6vw, 5rem) 2rem; } .home { text-decoration: none; justify-self: start; } form { align-content: center; width: min(100%, 25rem); } h1 { margin-bottom: .6rem; }
  .pw { position: relative; display: block; } .pw input { padding-right: 5rem !important; } .pw button { position: absolute; right: .9rem; top: .7rem; }
  .art { display: none; overflow: hidden; } .tr { padding: 0 14% 0 10%; align-self: end; } .art p { font: 400 1.700rem var(--display); padding: 2rem 10% 0; } @media (min-width: 900px) { .auth { grid-template-columns: 1fr 1fr; } .art { display: grid; grid-template-rows: 1fr auto 24vh; } }
</style>
