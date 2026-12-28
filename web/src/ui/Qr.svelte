<script>
  import qrcode from 'qrcode-generator'
  let { text } = $props()
  const d = $derived.by(() => { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let p = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += `M${x} ${y}h1v1h-1z`; return { n, p } })
</script>
<svg viewBox="-3 -3 {d.n + 6} {d.n + 6}" role="img" aria-label="Código QR de {text}"><rect x="-3" y="-3" width="100%" height="100%" fill="#fff" /><path d={d.p} fill="#17382f" shape-rendering="crispEdges" /></svg>
<style>svg { width: 11rem; }</style>
