<script>
  import { fly } from 'svelte/transition'
  import { flip } from 'svelte/animate'
  import { S, dismiss } from '../lib/state.svelte.js'
</script>
<!-- popover: queda por encima de los diálogos abiertos -->
<div class="toasts" role="status" popover="manual" {@attach el => { S.toasts.length; if (S.toasts.length) { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover() } else if (el.matches(':popover-open')) el.hidePopover() }}>
  {#each S.toasts as t (t.id)}
    <div class={['t', { error: t.error }]} in:fly={{ y: 30, duration: 300 }} animate:flip={{ duration: 250 }}>
      <span>{t.text}</span>
      {#if t.action}<button class="link" onclick={() => { t.action(); dismiss(t.id) }}>{t.label}</button>{/if}
    </div>
  {/each}
</div>
<style>
  .toasts { border: 0; background: none; padding: 0; margin: 0; overflow: visible; position: fixed; inset: auto auto calc(6.6rem + env(safe-area-inset-bottom)) 50%; translate: -50%; width: max-content; max-width: min(30rem, 92vw); }
  .toasts { pointer-events: none; } .link { pointer-events: auto; }
  .toasts:popover-open { display: grid; gap: .5rem; justify-items: center; }
  .t { display: flex; align-items: center; gap: 1rem; background: var(--ink); color: var(--on-ink); padding: .75rem 1.15rem; border-radius: 1.6rem; font-weight: 600; box-shadow: 0 .8rem 2rem -.6rem rgb(30 12 30 / .5); }
  .t.error { background: var(--ribbon); color: var(--on-ribbon); }
  .link { white-space: nowrap; min-height: 2rem; }
  @media (min-width: 860px) { .toasts { bottom: 2rem; } }
  /* Leyendo, abajo están la ficha y los controles */
  :global(body:has(.reader)) .toasts { inset: calc(4rem + env(safe-area-inset-top)) auto auto 50%; }
</style>
