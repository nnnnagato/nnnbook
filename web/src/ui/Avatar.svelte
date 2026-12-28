<script module>
  export const TONES = [['#1f4d41', '#efd79a'], ['#8f2234', '#fbe3c0'], ['#b98d35', '#2c1d06'], ['#2c4a6b', '#e9dcb8'], ['#5b2d4e', '#f3d5b0'], ['#6d7f3c', '#fbf3cf'], ['#a8543f', '#fdeccf'], ['#38423f', '#e3cd94']]
</script>
<script>
  let { user, size = 40 } = $props()
  const [bg, fg] = $derived(TONES[user?.color ?? 0] ?? TONES[0])
</script>
<span style:width="{size}px" style:height="{size}px" style:font-size="{size * .5}px" style:background={bg} style:color={fg} aria-hidden="true">{[...(user?.name ?? '?')][0]?.toUpperCase()}</span>
<style>span { display: inline-grid; place-items: center; flex: none; font-family: var(--display); line-height: 1; border-radius: 2px 46% 2px 2px; }</style>
