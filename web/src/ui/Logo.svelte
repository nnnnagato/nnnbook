<script>
  import Mark from './Mark.svelte'
  let { h = 30, draw = false } = $props()
</script>
<span class="logo" style:font-size="{h}px" role="img" aria-label="nnnbook"><Mark size={h * 1.9} {draw} /><span aria-hidden="true">book</span></span>
<style>
  .logo { display: inline-flex; align-items: baseline; gap: .06em; font-family: var(--display); line-height: 1; }
  .logo span { font-size: 1.2em; letter-spacing: -.01em; }
</style>
