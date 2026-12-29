<script>
  // Un libro de frente, con el canto de sus hojas: más grueso cuantas más páginas.
  import Cover from './Cover.svelte'
  let { book, eager = false } = $props()
  const t = $derived(Math.round(Math.max(4, Math.min(12, (book.pages ?? 260) / 60))))
</script>
<span class="v" style:--t="{t}px"><Cover {book} {eager} /></span>
<style>
  .v { display: block; padding-right: var(--t); background: repeating-linear-gradient(to right, #fffdf4 0 1px, #dccdb0 1px 2px) right / calc(var(--t) + 3px) calc(100% - 6px) no-repeat; border-radius: .2rem; } .v :global(.cover) { box-shadow: none; }
</style>
