<script>
  // Una repisa del mueble, con fondo, piso, techo y costados de verdad. `children` se apoya en la tabla y
  // `wall` está pintado en el fondo. `glow`: { x, on } es el resplandor de una lámpara.
  import { eye } from '../lib/motion.js'
  import { hash } from '../lib/format.js'
  let { name = '', level = 2, h = '', id, children, wall, plate, glow = null, tone, class: cls = '' } = $props()
  const t = $derived((tone ?? hash(name)) % 5 + 1)
</script>
<section class={['balda', cls]} data-balda={id ? name : undefined} {id} aria-label={name || undefined}>
  <div class="caja tint" style:--bg="var(--t{t})" style:--h={h || undefined} {@attach eye}>
    <i class="fondo"></i>{#if glow}<i class={['luz', { on: glow.on }]} style:--x="{glow.x}%"></i>{/if}<i class="techo"></i><i class="lado"></i><i class="lado der"></i><i class="piso"></i>
    {#if wall}<div class="pared">{@render wall()}</div>{/if}
    <div class="cosas">{@render children?.()}</div>
  </div>
  <div class="tabla">{#if name}<svelte:element this={'h' + level} class="placa">{name}</svelte:element>{/if}{@render plate?.()}</div>
</section>
<style>
  .balda { position: relative; --d: 150px; }
  .caja { --in: calc(var(--post, 0rem) + clamp(.9rem, 3.2vw, 3rem)); position: relative; display: grid; grid-template-rows: auto 1fr; min-height: var(--h, 17rem); perspective: 1150px; perspective-origin: 50% 45%; overflow: clip; background: var(--w3); }
  .caja > i { position: absolute; pointer-events: none; backface-visibility: hidden; }
  .fondo { inset: 0; transform: translateZ(calc(var(--d) * -1)); background: linear-gradient(rgb(43 11 34 / .26), rgb(43 11 34 / .05) 4.5rem, transparent 8rem 88%, rgb(43 11 34 / .08)), linear-gradient(to right, rgb(43 11 34 / .1), transparent 5% 95%, rgb(43 11 34 / .1)), var(--bg); }
  .luz { inset: 0; transform: translateZ(calc(var(--d) * -1 + 1px)); background: radial-gradient(38rem 30rem at var(--x) 78%, rgb(255 196 104 / .34), rgb(255 196 104 / .12) 48%, transparent 72%); opacity: 0; transition: opacity .7s var(--out); } .luz.on { opacity: 1; }
  .piso { inset: auto 0 0; height: var(--d); transform-origin: 50% 100%; transform: rotateX(90deg); background: linear-gradient(rgb(20 8 2 / .62), rgb(20 8 2 / .18) 60%, transparent), var(--grain), var(--w1); }
  .techo { inset: 0 0 auto; height: var(--d); transform-origin: 50% 0; transform: rotateX(-90deg); background: linear-gradient(rgb(20 8 2 / .3), rgb(20 8 2 / .62)), var(--w3); }
  .lado { inset: 0 auto 0 0; width: var(--d); transform-origin: 0 50%; transform: rotateY(90deg); background: linear-gradient(to right, transparent, rgb(20 8 2 / .5)), var(--w2); }
  .der { inset: 0 0 0 auto; transform-origin: 100% 50%; transform: rotateY(-90deg); background: linear-gradient(to left, transparent, rgb(20 8 2 / .5)), var(--w2); }
  .pared, .cosas { min-width: 0; position: relative; padding-inline: var(--in); }
  .pared { transform: translateZ(calc(var(--d) * -1 + 2px)); padding-inline: calc(var(--post, 0rem) + 1rem); }
  .cosas { grid-row: 2; transform: translateZ(-42px); display: flex; align-items: flex-end; } @media (min-width: 1200px) { .cosas { padding-right: calc(var(--in) + 2.6rem); } }
  /* La capa de las cosas queda por delante de la pared: solo lo que se puede tocar atrapa el puntero */
  .cosas { pointer-events: none; } .cosas :global(:is(a, button, input, label, [role=button], .abierto)) { pointer-events: auto; }
  .tabla { position: relative; z-index: 2; min-height: 3.1rem; display: flex; flex-wrap: wrap; align-items: center; gap: .3rem .9rem; padding: .3rem var(--in, calc(var(--post, 0rem) + clamp(.9rem, 3.2vw, 3rem))); background: linear-gradient(rgb(255 240 210 / .3), transparent 3px calc(100% - 5px), rgb(20 8 2 / .4)), var(--grain), var(--w2); box-shadow: 0 .5rem .9rem rgb(20 8 2 / .3); }
  /* La placa de latón que dice qué hay en la repisa */
  .placa { font-size: 1.1rem; line-height: 1.2; letter-spacing: -.02em; padding: .3rem 1.1rem .38rem; color: #2b0b22; background: #fff6ec; border-radius: 3rem; }
</style>
