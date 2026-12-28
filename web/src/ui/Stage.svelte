<script>
  // Envoltorio de la escena: carga three.js solo cuando hace falta y, si no hay WebGL, deja el logo plano.
  import { appTheme } from '../lib/themes.js'
  import { settings } from '../lib/state.svelte.js'
  import Mark from './Mark.svelte'
  let { word = false, view = {}, onpick, cloth = null, ink = null } = $props()
  let el = $state(), api = $state.raw(null), flat = $state(false)
  $effect(() => {
    let gone = false, s
    import('../lib/stage.js').then(m => { if (gone) return; s = api = m.stage(el, { word, onpick: i => onpick?.(i), calm: document.documentElement.dataset.motion === 'soft' }) }).catch(() => { flat = true })
    return () => { gone = true; api = null; s?.destroy() }
  })
  $effect(() => { const t = appTheme(settings()); api?.paint({ cloth: cloth ?? t.cloth, ink: ink ?? t.ink }) })
  $effect(() => { api?.set($state.snapshot(view)) })
</script>
{#if flat}<div class="flat"><Mark size={320} /></div>{:else}<canvas bind:this={el} class={[{ on: api }]} aria-hidden="true"></canvas>{/if}
<style>
  canvas { display: block; width: 100%; height: 100%; touch-action: pan-y; opacity: 0; transition: opacity .35s; } .on { opacity: 1; }
  .flat { display: grid; place-items: center; height: 100%; padding: 2rem; } .flat :global(svg) { width: min(100%, 30rem); }
</style>
