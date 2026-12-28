<script>
  import { isNative, session } from '../lib/api.js'
  import Qr from './Qr.svelte'
  import { fail, toast } from '../lib/state.svelte.js'
  // Solo en la app de escritorio cuando este PC es el servidor.
  let info = $state(null)
  const call = async (cmd, a) => (await import('@tauri-apps/api/core')).invoke(cmd, a)
  if (isNative && session.server.startsWith('http://127.0.0.1')) call('host_info').then(v => info = v).catch(() => {})
  async function share(on) { try { info = await call('host_share', { on }); toast(on ? 'Tu red ya puede conectarse a este PC' : 'Solo este PC tiene acceso') } catch (e) { info = { ...info }; fail({ message: String(e) }) } }
</script>
{#if info}<label class="row"><input type="checkbox" checked={info.share} onchange={e => share(e.currentTarget.checked)} /><span>Usar este PC como servidor en mi wifi<br /><span class="soft small">Tu celular podrá sincronizar mientras la app esté abierta. Actívalo solo en redes de confianza.</span></span></label>
{#if info.share}<p>En el celular, abre {#if info.address}<b class="num">{info.address}</b>{:else}la dirección IP de este PC con el puerto 4317{/if}</p>{#if info.address}<Qr text={info.address} />{/if}{/if}{/if}
