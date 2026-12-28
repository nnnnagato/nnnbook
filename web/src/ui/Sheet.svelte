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
  dialog::backdrop { background: rgb(20 8 2 / .5); backdrop-filter: blur(3px); animation: fade .3s backwards; } .closing::backdrop { opacity: 0; transition: opacity .2s; }
  .in { overflow-y: auto; overscroll-behavior: contain; padding: 1.4rem 1.5rem calc(1.6rem + env(safe-area-inset-bottom)); display: grid; gap: 1.1rem; }
  header { display: flex; align-items: center; gap: 1rem; touch-action: none; }
  @media (max-width: 699px) {
    dialog { width: 100%; margin: auto 0 0; border-radius: 1.1rem 1.1rem 0 0; animation: up .45s var(--drawer); transition: translate .05s; } header::before { content: ''; position: absolute; top: .55rem; left: 50%; width: 2.6rem; height: .3rem; translate: -50%; border-radius: 1rem; background: var(--line); }
    .in { max-height: calc(92dvh - env(safe-area-inset-top)); } .closing { transform: translateY(100%); transition: transform .21s var(--out); } @keyframes up { from { transform: translateY(100%); } }
  }
  @media (min-width: 700px) {
    dialog { width: min(33rem, 92vw); margin: auto; border-radius: 1rem; animation: pop .3s var(--out); } dialog.wide { width: min(50rem, 94vw); } .in { max-height: 86dvh; padding: 1.7rem 2rem 2rem; }
    .closing { opacity: 0; transform: scale(.97); transition: opacity .18s var(--out), transform .18s var(--out); } @keyframes pop { from { opacity: 0; transform: scale(.95) translateY(10px); } }
  }
  @keyframes fade { from { opacity: 0; } }
</style>
