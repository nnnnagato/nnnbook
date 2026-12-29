<script>
  // Un compartimento del estante, plano: arriba el nombre y sus acciones, abajo las cosas apoyadas en la tabla.
  import { llega } from '../lib/motion.js'
  import { hash } from '../lib/format.js'
  let { name = '', level = 2, h = '', id, children, wall, plate, tone, class: cls = '' } = $props()
  const t = $derived((tone ?? hash(name)) % 3 + 1)
</script>
<section class={['balda', 'tint', cls]} style:--bg="var(--t{t})" style:--h={h || undefined} data-balda={id ? name : undefined} {id} aria-label={name || undefined}>
  {#if name || plate}<header>{#if name}<svelte:element this={'h' + level} class="placa">{name}</svelte:element>{/if}{@render plate?.()}</header>{/if}
  {#if wall}<div class="pared">{@render wall()}</div>{/if}
  <div class="cosas" {@attach llega(t % 2 ? 'derecha' : 'izquierda')}>{@render children?.()}</div>
</section>
<style>
  .balda { --in: clamp(1rem, 2.6vw, 2.2rem); position: relative; display: flex; flex-direction: column; min-height: var(--h, 17rem); background: linear-gradient(color-mix(in oklab, var(--w3), transparent 88%) .55rem, transparent .55rem), var(--bg); border-bottom: var(--tabla) solid var(--w2); overflow: clip; scroll-margin-top: calc(var(--bar) + 1rem); }
  header { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .2rem 1.4rem; padding: 1.7rem var(--in) 0; } .placa { font-size: clamp(1.25rem, 1rem + .8vw, 1.7rem); }
  .pared { padding-inline: var(--in); } .cosas { flex: 1; min-width: 0; display: flex; align-items: flex-end; padding: 1.4rem var(--in) 0; }
</style>
