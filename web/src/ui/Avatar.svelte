<script module>
  export const TONES = [['#a8392b', '#fbe9d0'], ['#dd9a33', '#3d230a'], ['#2f5f73', '#eef1e4'], ['#4a7048', '#f3f0d8'], ['#5b3350', '#f8dfcc'], ['#c9705a', '#33120c'], ['#22504a', '#efe6c4'], ['#c9ae6a', '#35260a']]</script>
<script>
  let { user, size = 40 } = $props()
  const [bg, fg] = $derived(TONES[user?.color ?? 0] ?? TONES[0])
</script>
<span style:width="{size}px" style:height="{size}px" style:font-size="{size * .48}px" style:background={bg} style:color={fg} aria-hidden="true">{[...(user?.name ?? '?')][0]?.toUpperCase()}</span>
<style>span { display: inline-grid; place-items: center; flex: none; font-family: var(--display); line-height: 1; border-radius: .35em; }</style>
