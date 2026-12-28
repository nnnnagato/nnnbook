<script module>
  export const TONES = [['#2b3f9e', '#ffe27a'], ['#e02d5b', '#fff'], ['#0e6b52', '#d2f7e3'], ['#f2b01e', '#3d2606'], ['#7a1f4b', '#ffd3e2'], ['#2f8fc4', '#fff'], ['#e8632b', '#fff'], ['#5b4bb5', '#eae6ff']]
</script>
<script>
  let { user, size = 40 } = $props()
  const [bg, fg] = $derived(TONES[user?.color ?? 0] ?? TONES[0])
</script>
<span style:width="{size}px" style:height="{size}px" style:font-size="{size * .5}px" style:background={bg} style:color={fg} aria-hidden="true">{[...(user?.name ?? '?')][0]?.toUpperCase()}</span>
<style>span { display: inline-grid; place-items: center; flex: none; font-family: var(--display); font-weight: 700; line-height: 1; border-radius: 12% 45% 12% 12%; }</style>
