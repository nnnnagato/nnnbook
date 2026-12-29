<script module>
  export const TONES = [['#eb6625', '#0f2440'], ['#f4b48e', '#0f2440'], ['#1f3a5f', '#ffffff'], ['#3a5f88', '#ffffff'], ['#0f2440', '#c4d6e6'], ['#a63f10', '#ffffff'], ['#8fb0cb', '#0f2440'], ['#c4d6e6', '#1f3a5f']]</script>
<script>
  let { user, size = 40 } = $props()
  const [bg, fg] = $derived(TONES[user?.color ?? 0] ?? TONES[0])
</script>
<span style:width="{size}px" style:height="{size}px" style:font-size="{size * .48}px" style:background={bg} style:color={fg} aria-hidden="true">{[...(user?.name ?? '?')][0]?.toUpperCase()}</span>
<style>span { display: inline-grid; place-items: center; flex: none; font-family: var(--display); line-height: 1; border-radius: 50%; font-weight: 800; }</style>
