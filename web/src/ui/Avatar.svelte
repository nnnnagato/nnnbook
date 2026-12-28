<script module>
  export const TONES = [['#a93a62', '#ffe6da'], ['#eb9a52', '#43200a'], ['#5c79b5', '#f3f4ff'], ['#4d7a5f', '#f1f6de'], ['#5a2f63', '#ffdcc4'], ['#d57d80', '#3d1120'], ['#2f6470', '#e6f3ea'], ['#d9a53a', '#3f2a05']]
</script>
<script>
  let { user, size = 40 } = $props()
  const [bg, fg] = $derived(TONES[user?.color ?? 0] ?? TONES[0])
</script>
<span style:width="{size}px" style:height="{size}px" style:font-size="{size * .48}px" style:background={bg} style:color={fg} aria-hidden="true">{[...(user?.name ?? '?')][0]?.toUpperCase()}</span>
<style>span { display: inline-grid; place-items: center; flex: none; font-family: var(--display); line-height: 1; border-radius: 26% 50% 26% 26%; }</style>
