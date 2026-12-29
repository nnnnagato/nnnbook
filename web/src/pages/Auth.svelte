<script>
  import { enter } from '../lib/state.svelte.js'
  import { request, isNative, session } from '../lib/api.js'
  import { route } from '../lib/router.svelte.js'
  import { findServer } from '../lib/mudar.js'
  import Logo from '../ui/Logo.svelte'
  import Lomo from '../ui/Lomo.svelte'
  import { CLASICOS, LOMOS } from '../lib/clasicos.js'
  import { ola } from '../lib/motion.js'
  const TODOS = [...LOMOS, ...CLASICOS]
  let make = $state(route.now.page === 'crear'), username = $state(''), password = $state(''), name = $state(''), invite = $state(''), needInvite = $state(false), err = $state(''), busy = $state(false), show = $state(false)
  // La cuenta compartida es lo normal; guardar solo en este PC se elige a propósito.
  const own = import.meta.env.VITE_NNNBOOK_SERVER ?? '', here = session.server.startsWith('http://127.0.0.1')
  let where = $state(here ? 'here' : 'other'), server = $state(here ? own : session.server || own), desktop = $state(false)
  $effect(() => { if (!isNative) make = route.now.page === 'crear' })
  const call = async (cmd, a) => (await import('@tauri-apps/api/core')).invoke(cmd, a)
  if (isNative) call('host_info').then(() => desktop = true).catch(() => where = 'other')
  async function pickServer() {
    if (!isNative) return
    if (where === 'here') { session.server = (await call('host_start')).local; return }
    const s = await findServer(server)
    session.server = s
  }
  async function submit(e) {
    e.preventDefault(); err = ''; busy = true
    try { await pickServer(); await enter(await request('POST', make ? '/register' : '/login', { username, password, ...(make ? { name, invite: invite || undefined } : {}) })); location.hash = '#/' }
    catch (x) { err = x.message ?? String(x); if (x.status === 403) needInvite = true }
    busy = false
  }
</script>
<div class="auth"><div class="art" aria-hidden="true">{#each [0, 1, 2] as r}<div class="rep r{r}" {@attach ola}>{#each TODOS.slice(r * 13, r * 13 + 13) as b (b.title)}<Lomo book={b} tag="span" />{/each}</div>{/each}</div><div class="side"><a href="#/" class="home"><Logo h={30} /></a>
    <form class="stack" onsubmit={submit}><h1>{make ? 'Crea tu cuenta' : 'Entra a tu biblioteca'}</h1>
      {#if isNative}{#if desktop}<div class="tabs" role="group" aria-label="Dónde guardar"><button type="button" aria-pressed={where === 'other'} onclick={() => where = 'other'}>En todos mis dispositivos</button><button type="button" aria-pressed={where === 'here'} onclick={() => where = 'here'}>Solo en este PC</button></div>
          <p class="soft small">{where === 'other' ? 'Usa la misma dirección y la misma cuenta que en la web y en tu celular: lo que añadas en uno aparece en los demás.' : 'Los libros no llegarán a tu celular ni a la web. Más adelante puedes llevarlos a tu cuenta desde Ajustes.'}</p>{/if}
        {#if where === 'other'}<label class="field">Dirección del servidor<input bind:value={server} placeholder="https://" autocapitalize="off" autocorrect="off" spellcheck="false" /></label>{/if}{/if}
      {#if make}<label class="field">Nombre<input bind:value={name} maxlength="50" autocomplete="name" required /></label>{/if}
      <label class="field">Usuario{#if make}<small>Así te encuentran tus amigos</small>{/if}<input bind:value={username} autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" required minlength="3" maxlength="24" /></label>
      <label class="field">Contraseña{#if make}<small>Al menos 8 caracteres. Guárdala bien: no hay recuperación por correo</small>{/if}<span class="pw"><input type={show ? 'text' : 'password'} bind:value={password} autocomplete={make ? 'new-password' : 'current-password'} required minlength={make ? 8 : 1} /><button type="button" class="link small" onclick={() => show = !show}>{show ? 'Ocultar' : 'Ver'}</button></span></label>
      {#if make && needInvite}<label class="field">Código de invitación<input bind:value={invite} /></label>{/if}
      {#if err}<p class="err" role="alert">{err}</p>{/if}
      <button class="btn main" disabled={busy}>{make ? 'Crear cuenta' : 'Entrar'}</button>
      <p>{make ? '¿Ya tienes cuenta?' : '¿Primera vez aquí?'} <button type="button" class="link" onclick={() => { err = ''; isNative ? make = !make : location.hash = make ? '#/entrar' : '#/crear' }}>{make ? 'Entrar' : 'Crear cuenta'}</button></p></form></div></div>
<style>
  .auth { min-height: 100dvh; display: grid; } .side { display: grid; grid-template-rows: auto 1fr; padding: calc(1.5rem + env(safe-area-inset-top)) clamp(1.3rem, 6vw, 5rem) 2rem; } .home { text-decoration: none; justify-self: start; } form { align-content: center; width: min(100%, 25rem); } h1 { margin-bottom: .6rem; }
  .pw { position: relative; display: block; } .pw input { padding-right: 5rem !important; } .pw button { position: absolute; right: 1.1rem; top: .75rem; }
  .art { display: none; position: sticky; top: 0; height: 100dvh; grid-template-rows: repeat(3, 1fr); gap: 1rem; padding: 1rem; background: #7a4a35; } .rep { display: flex; align-items: flex-end; gap: 4px; padding: 2.4rem 1.6rem 0; border-radius: 1.4rem; overflow: clip; min-width: 0; min-height: 0; } .r0 { background: #a9d8dc; } .r1 { background: #ffd457; justify-content: flex-end; } .r2 { background: #ffb59e; } @media (min-width: 900px) { .auth { grid-template-columns: 1.15fr 1fr; } .art { display: grid; } .side { padding-left: clamp(3rem, 7vw, 7rem); } }
</style>
