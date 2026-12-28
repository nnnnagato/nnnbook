<script>
  import Icon from './Icon.svelte'
  let { open = $bindable(false), title, children, wide = false, onclose } = $props()
  let el = $state(), closing = $state(false)
  $effect(() => { if (open && el && !el.open) { closing = false; el.showModal() } else if (!open && el?.open) shut() })
  function shut() {
    if (closing || !el?.open) return
    closing = true
    const end = () => { if (el?.open) el.close(); closing = false; open = false; onclose?.() }
    document.documentElement.dataset.motion === 'soft' ? end() : setTimeout(end, 210)
  }
  let from = 0, drag = $state(0)
</script>
{#if open || closing}
<dialog bind:this={el} class={[{ closing, wide }]} aria-label={title} oncancel={e => { e.preventDefault(); shut() }} onclose={() => { open = false }} onclick={e => { if (e.target === el) shut() }} style:translate="0 {drag}px">
  <div class="in">
    <header role="presentation" onpointerdown={e => { if (e.pointerType === 'touch') { from = e.clientY; e.currentTarget.setPointerCapture(e.pointerId) } }}
      onpointermove={e => { if (from) drag = Math.max(0, e.clientY - from) }} onpointerup={() => { if (drag > 90) shut(); from = 0; drag = 0 }} onpointercancel={() => { from = 0; drag = 0 }}>
      <h2 class="grow">{title}</h2><button class="icon" onpointerdown={e => e.stopPropagation()} onclick={shut} aria-label="Cerrar"><Icon name="close" /></button></header>
    {@render children(shut)}
  </div>
</dialog>
{/if}
<style>
  dialog { border: 0; padding: 0; background: var(--bg); color: var(--ink); max-width: none; max-height: none; overflow: visible; }
  dialog::backdrop { background: color-mix(in srgb, var(--ink), #000 60%); opacity: .5; animation: fade .3s backwards; }
  .closing::backdrop { opacity: 0; transition: opacity .2s; }
  .in { overflow-y: auto; overscroll-behavior: contain; padding: 1.1rem 1.4rem calc(1.6rem + env(safe-area-inset-bottom)); display: grid; gap: 1.1rem; }
  header { display: flex; align-items: center; gap: 1rem; touch-action: none; }
  @media (max-width: 699px) {
    dialog { width: 100%; margin: auto 0 0; border-radius: 4px 2.4rem 0 0; animation: up .5s var(--out); transition: translate .05s; }
    .in { max-height: calc(92dvh - env(safe-area-inset-top)); }
    .closing { transform: translateY(100%); transition: transform .21s ease-in; }
    @keyframes up { from { transform: translateY(100%); } }
  }
  @media (min-width: 700px) {
    dialog { width: min(32rem, 92vw); margin: auto; border-radius: var(--page-lg); animation: pop .45s var(--out); }
    dialog.wide { width: min(50rem, 94vw); }
    .in { max-height: 86dvh; padding: 1.6rem 2rem 2rem; }
    .closing { opacity: 0; transform: translateY(14px); transition: .2s ease-in; }
    @keyframes pop { from { opacity: 0; transform: translateY(26px) rotate(-1deg); } }
  }
  @keyframes fade { from { opacity: 0; } }
</style>
