<script>
  import Mark from './Mark.svelte'
  let { h = 30, draw = false } = $props()
</script>
<span class="logo" style:font-size="{h}px" role="img" aria-label="nnnbook"><Mark size={h * 1.72} {draw} /><span aria-hidden="true">book</span></span>
<style>
  .logo { display: inline-flex; align-items: baseline; gap: .1em; font-family: var(--display); font-weight: 700; line-height: 1; letter-spacing: -.02em; }
  .logo span { font-size: 1.27em; }
</style>
