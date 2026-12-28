<script>
  // Solo en la app de escritorio, cuando la biblioteca vive en este PC y no llega a los demás dispositivos.
  import Sheet from './Sheet.svelte'
  import { S, enter, flush, toast } from '../lib/state.svelte.js'
  import { isNative, session } from '../lib/api.js'
  import { client, findServer, mudar } from '../lib/mudar.js'
  const local = isNative && session.server.startsWith('http://127.0.0.1')
  let open = $state(false), server = $state(import.meta.env.VITE_NNNBOOK_SERVER ?? ''), make = $state(true), username = $state(S.me.username), password = $state(''), invite = $state(''), askInvite = $state(false), err = $state(''), at = $state(null)
  async function go(e) {
    e.preventDefault(); err = ''; at = { n: 0, of: 0, title: '' }
    try {
      const base = await findServer(server); await flush()
      if (S.pending) throw new Error('Aún hay cambios guardándose en este PC. Espera un momento y vuelve a intentarlo')
      let auth
      try { auth = await client(base)('POST', make ? '/register' : '/login', { username, password, ...(make ? { name: S.me.name, invite: invite || undefined } : {}) }) } catch (x) { if (x.status === 403) askInvite = true; if (x.status === 409) make = false; throw x.status === 409 ? new Error('Ya hay una cuenta con ese usuario. Si es tuya, entra con su contraseña') : x }
      make = false // si algo se corta después, la cuenta ya existe
      const src = client(session.server, session.token), dst = client(base, auth.token)
      const out = await mudar(src, dst, (n, of, title) => at = { n, of, title })
      if (out.skipped.length) toast(`Sin archivo: ${out.skipped[0]}${out.skipped.length > 1 ? ` y ${out.skipped.length - 1} más` : ''}`, { error: true, ms: 12000 })
      session.server = base; await enter(auth); open = false
      toast('Tu biblioteca ya está en tu cuenta. Entra con ella en tus otros dispositivos', { ms: 9000 })
    } catch (x) { err = x.message ?? String(x) }
    at = null
  }
</script>
{#if local}<div class="aviso stack"><p><b>Esta biblioteca solo está en este PC.</b> Para verla también en tu celular y en la web, llévala a tu cuenta en un servidor nnnbook.</p><div><button class="btn main" onclick={() => open = true}>Llevarla a mi cuenta</button></div></div>
<Sheet bind:open title="Llevar mi biblioteca a mi cuenta">{#snippet children(shut)}
  {#if at}<div class="stack" role="status"><p>{at.title ? `Llevando ${at.title}` : 'Preparando la mudanza'}</p><span class="bar"><i style:transform="scaleX({at.of ? at.n / at.of : 0})"></i></span><p class="soft num">{at.n} de {at.of} libros. No cierres la app.</p></div>
  {:else}<form class="stack" onsubmit={go}><p>Se copian tus libros, archivos, progreso, notas y tiempo de lectura. Lo que hay en este PC no se borra.</p>
    <label class="field">Dirección del servidor<input bind:value={server} placeholder="https://" autocapitalize="off" autocorrect="off" spellcheck="false" required /></label>
    <div class="tabs" role="group" aria-label="Cuenta"><button type="button" aria-pressed={make} onclick={() => make = true}>Crear cuenta ahí</button><button type="button" aria-pressed={!make} onclick={() => make = false}>Ya tengo cuenta</button></div>
    <label class="field">Usuario<input bind:value={username} autocapitalize="off" spellcheck="false" required minlength="3" maxlength="24" /></label><label class="field">Contraseña<input type="password" bind:value={password} required minlength={make ? 8 : 1} autocomplete={make ? 'new-password' : 'current-password'} /></label>
    {#if make && askInvite}<label class="field">Código de invitación<input bind:value={invite} /></label>{/if}
    {#if err}<p class="err" role="alert">{err}</p>{/if}<div class="row wrap"><button class="btn main">Llevar mi biblioteca</button><button type="button" class="btn" onclick={shut}>Ahora no</button></div></form>{/if}{/snippet}</Sheet>{/if}
<style>
  .aviso { padding: 1.2rem 1.3rem; border-radius: var(--page-lg); background: var(--sunk); border-left: .4rem solid var(--honey); } .bar { display: block; height: .55rem; border-radius: .2rem; background: var(--line); overflow: hidden; } .bar i { display: block; height: 100%; background: var(--ribbon); transform-origin: 0 0; transition: transform .3s var(--out); }
</style>
