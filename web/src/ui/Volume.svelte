<script>
  // Un libro con cuerpo: portada, canto de hojas y contratapa, según sus páginas.
  import Cover from './Cover.svelte'
  import { tilt } from '../lib/motion.js'
  let { book, yaw = -24, still = false, eager = false } = $props()
  const t = $derived(Math.max(9, Math.min(34, (book.pages ?? 260) / 22)))
</script>
<span class="v" style:--ry="{yaw}deg" style:--t="{t}px" {@attach still ? () => {} : tilt(yaw)}><span class="b"><span class="back"></span><span class="edge"></span><span class="spine"></span><span class="f"><Cover {book} {eager} /></span></span></span>
<style>
  .v { display: block; perspective: 1100px; } .b { position: relative; display: block; transform-style: preserve-3d; transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry)); }
  .f { display: block; transform: translateZ(calc(var(--t) / 2)); } .back { position: absolute; inset: 0; border-radius: .3rem; background: #4a2c45; transform: translateZ(calc(var(--t) / -2)); }
  .edge { position: absolute; top: .8%; bottom: .8%; right: calc(var(--t) / -2 + 3px); width: var(--t); background: repeating-linear-gradient(to right, #fbf1e4 0 2px, #dccabd 2px 3px); transform: rotateY(90deg); }
  .spine { position: absolute; top: 0; bottom: 0; left: calc(var(--t) / -2); width: var(--t); background: #4a2c45; transform: rotateY(-90deg); }
</style>
