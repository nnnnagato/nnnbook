<script module>
  export const TONES = [['#ef4a2d', '#2b0b22'], ['#ffc53d', '#2b0b22'], ['#2f55e8', '#fff1dc'], ['#0f7a55', '#fff1dc'], ['#6b1d4e', '#ffe3ea'], ['#ff8fa8', '#2b0b22'], ['#1d2a5e', '#fff1dc'], ['#b7dd7a', '#12331f']]</script>
<script>
  let { user, size = 40 } = $props()
  const [bg, fg] = $derived(TONES[user?.color ?? 0] ?? TONES[0])
</script>
<span style:width="{size}px" style:height="{size}px" style:font-size="{size * .48}px" style:background={bg} style:color={fg} aria-hidden="true">{[...(user?.name ?? '?')][0]?.toUpperCase()}</span>
<style>span { display: inline-grid; place-items: center; flex: none; font-family: var(--display); line-height: 1; border-radius: 50%; font-weight: 800; }</style>
