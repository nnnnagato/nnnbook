<script module>
  let prompt = $state(null)
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e })
  addEventListener('appinstalled', () => { prompt = null })
</script>
<script>
  import { isNative } from '../lib/api.js'
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone
  const ios = /iphone|ipad/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1 && /mac/i.test(navigator.userAgent)
</script>
{#if isNative || installed}<p>Estás usando la app instalada.</p>
{:else if prompt}<div><button class="btn main" onclick={() => prompt.prompt()}>Instalar nnnbook aquí</button></div>
{:else if ios}<p>Para instalarla en tu iPhone o iPad, toca Compartir y luego «Agregar a inicio» en Safari.</p>
{:else}<p>Para instalarla, abre el menú de tu navegador y elige «Instalar app» o «Agregar a pantalla de inicio».</p>{/if}
