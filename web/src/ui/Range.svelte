<script>
  let { value = $bindable(0), min = 0, max = 100, step = 1, label, oninput, onchange } = $props()
</script>
<input type="range" {min} {max} {step} bind:value aria-label={label} style:--v="{(value - min) / (max - min) * 100}%" oninput={() => oninput?.(value)} onchange={() => onchange?.(value)} />
