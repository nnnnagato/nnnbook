<script>
  import { install, installed, system } from '../lib/device.svelte.js'
  import { S, toast } from '../lib/state.svelte.js'
  import Logo from '../ui/Logo.svelte'
  let which = $state(system)
  const SYSTEMS = [['iphone', 'iPhone y iPad'], ['android', 'Android'], ['windows', 'Windows'], ['mac', 'Mac'], ['linux', 'Linux']]
  const STEPS = {
    iphone: [['safari', 'Abre esta página en Safari', 'Si llegaste desde WhatsApp o Instagram, copia el enlace y pégalo en Safari.'], ['share', 'Toca Compartir', 'Si no ves el botón, toca primero los tres puntos junto a la dirección.'], ['add', 'Elige «Agregar a Inicio»', 'Baja un poco en la lista. Si aparece «Abrir como app web», déjalo activado.'], ['icon', 'Abre nnnbook desde tu pantalla de inicio', 'Entra con tu cuenta la primera vez. Después abre directo, también sin conexión.']],
    android: [['safari', 'Abre esta página en Chrome', ''], ['dots', 'Toca los tres puntos', 'Están arriba a la derecha.'], ['add', 'Elige «Agregar a la pantalla principal»', 'Luego confirma con «Instalar».'], ['icon', 'Abre nnnbook desde tu pantalla de inicio', '']],
    windows: [['safari', 'Abre esta página en Edge o Chrome', ''], ['add', 'Pulsa el icono de instalar', 'Está al final de la barra de direcciones. También en el menú, como «Instalar nnnbook».'], ['icon', 'Ábrela desde el menú Inicio', 'Puedes anclarla a la barra de tareas.']],
    mac: [['safari', 'Abre esta página en Safari', 'Necesitas macOS Sonoma o posterior. En Chrome y Edge, usa el icono de instalar de la barra de direcciones.'], ['add', 'Elige Archivo, «Agregar al Dock»', ''], ['icon', 'Ábrela desde el Dock', '']],
    linux: [['safari', 'Abre esta página en Chrome o Chromium', ''], ['add', 'Pulsa el icono de instalar', 'Está al final de la barra de direcciones.'], ['icon', 'Ábrela desde tus aplicaciones', '']],
  }
  const copy = async () => { try { await navigator.clipboard.writeText(location.origin); toast('Enlace copiado') } catch { toast(location.origin) } }
  $effect(() => { document.title = 'Instalar nnnbook' })
</script>
{#snippet art(k)}<svg viewBox="0 0 72 72" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
  {#if k === 'safari'}<circle cx="36" cy="36" r="25" /><path d="M46 26l-6 14l-14 6l6 -14z" fill="currentColor" />
  {:else if k === 'share'}<path d="M24 30h-7v29h38V30h-7M36 44V12M26 21l10 -10l10 10" />
  {:else if k === 'dots'}<g fill="currentColor" stroke="none"><circle cx="36" cy="16" r="5" /><circle cx="36" cy="36" r="5" /><circle cx="36" cy="56" r="5" /></g>
  {:else if k === 'add'}<rect x="13" y="13" width="46" height="46" rx="11" /><path d="M36 26v20M26 36h20" />
  {:else}<image href="/icon-192.png" x="6" y="6" width="60" height="60" clip-path="inset(0 round 14px)" />{/if}</svg>{/snippet}
<div class="pagebox"><header>{#if !S.me}<a href="#/" aria-label="nnnbook, inicio"><Logo h={28} /></a>{/if}<h1>Instala nnnbook</h1><p>Es gratis y ocupa muy poco. Queda como una app más, con su icono y a pantalla completa.</p></header>
  <div class="tabs" role="group" aria-label="Dispositivo">{#each SYSTEMS as [k, n]}<button aria-pressed={which === k} onclick={() => which = k}>{n}</button>{/each}</div>
  {#if installed && which === system}<p class="ok">Ya la tienes instalada en este dispositivo.</p>{:else if install.prompt && which === system}<div class="ok"><button class="btn main" onclick={() => install.prompt.prompt()}>Instalar ahora</button></div>{/if}
  <ol>{#each STEPS[which] as [k, t, x], i}<li class="t{i % 5 + 1}">{@render art(k)}<div><h2>{i + 1}. {t}</h2>{#if x}<p>{x}</p>{/if}</div></li>{/each}</ol>
  <div class="row wrap"><button class="btn" onclick={copy}>Copiar enlace</button>{#if !S.me}<a class="btn main" href="#/crear">Crear cuenta</a>{/if}</div></div>
<style>
  header { display: grid; gap: .8rem; margin-bottom: 1.6rem; } header a { justify-self: start; margin-bottom: 1rem; } header p { font-size: 1.15rem; max-width: 48ch; } .ok { margin-top: 1.2rem; font-weight: 650; }
  ol { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: 1rem; margin: 1.4rem 0 1.8rem; } li { display: grid; align-content: space-between; gap: 2.4rem; padding: 1.6rem; border-radius: 1.8rem; } li div { display: grid; gap: .5rem; } h2 { font-size: 1.55rem; } svg { width: 4.5rem; }
  .t1 { background: var(--t1); } .t2 { background: var(--t2); } .t3 { background: var(--t3); } .t4 { background: var(--t4); } .t5 { background: var(--t5); }
  .tabs { flex-wrap: wrap; }   @media (max-width: 599px) { li { grid-template-columns: auto 1fr; gap: 1.1rem; align-items: center; padding: 1.2rem; } svg { width: 3.6rem; } h2 { font-size: 1.3rem; } }
</style>
