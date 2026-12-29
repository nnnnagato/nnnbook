<script>
  import { install, installed, isIOS } from '../lib/device.svelte.js'
</script>
{#if installed}<p>Estás usando la app instalada.</p>
{:else if install.prompt}<div><button class="btn main" onclick={() => install.prompt.prompt()}>Instalar nnnbook aquí</button></div>
{:else}<div><a class="btn main" href="#/instalar">{isIOS ? 'Instalar en este iPhone' : 'Cómo instalar nnnbook'}</a></div>{/if}
