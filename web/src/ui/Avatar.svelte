<script module>
  export const TONES = [['#c7345a', '#fff0ea'], ['#f2b632', '#3d221a'], ['#2f6b4f', '#fff3c9'], ['#b9a3ea', '#2b1f45'], ['#7a4a35', '#ffe9c9'], ['#ffb59e', '#47202b'], ['#8cc7cf', '#18363c'], ['#b9d48b', '#23382d']]</script>
<script>
  let { user, size = 40 } = $props()
  const [bg, fg] = $derived(TONES[user?.color ?? 0] ?? TONES[0])
</script>
<span style:width="{size}px" style:height="{size}px" style:font-size="{size * .48}px" style:background={bg} style:color={fg} aria-hidden="true">{[...(user?.name ?? '?')][0]?.toUpperCase()}</span>
<style>span { display: inline-grid; place-items: center; flex: none; font-family: var(--display); line-height: 1; border-radius: 50%; font-weight: 800; }</style>
