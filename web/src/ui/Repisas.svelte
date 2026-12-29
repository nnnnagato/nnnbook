<script>
  import { untrack } from 'svelte'
  // Una lista de libros repartida en todas las repisas que hagan falta.
  import Balda from './Balda.svelte'
  import Lomo from './Lomo.svelte'
  import Objeto from './Objeto.svelte'
  import Volume from './Volume.svelte'
  import Cover from './Cover.svelte'
  import Stars from './Stars.svelte'
  import { openBook } from '../lib/router.svelte.js'
  import { pct, STATUS } from '../lib/format.js'
  import { pack } from '../lib/shelf.js'
  import { ola } from '../lib/motion.js'
  /** face: los libros se muestran de frente, con su avance. deco: por qué objeto empezar a decorar. */
  let { list, name = '', id, face = false, deco = 0, empty, actions, plate, note = b => b.pages ? `Página ${Math.round(b.progress * b.pages)} de ${b.pages}` : `${pct(b.progress)} % leído` } = $props()
  const DECO = ['planta', 'taza', 'gato', 'globo', 'reloj', 'cactus']
  let w = $state(0), tip = $state(null)
  // El ancho útil descuenta lo que la perspectiva encoge la fila.
  const room = $derived(Math.max(200, w - Math.min(innerWidth * .026, 36) - Math.min(innerWidth * .064, 96) - 8 - (innerWidth >= 1200 ? 42 : 0)))
  const rows = $derived(face || !w ? [] : pack(list, room))
  const wide = $derived(Math.max(1, Math.floor(room / 300))), text = $derived(list.length <= wide), per = $derived(text ? wide : Math.max(2, Math.floor(room / 148)))
  const fronts = $derived(face && w ? Array.from({ length: Math.ceil(list.length / per) }, (_, i) => list.slice(i * per, i * per + per)) : [])
  // Al desplazarse la tarjeta se quita; si el puntero sigue sobre el libro al parar, vuelve.
  let at, wait
  const hide = () => { if (!at) return; tip = null; clearTimeout(wait); wait = setTimeout(() => { if (at?.el.isConnected && at.el.matches(':hover')) over(at.el, at.b) }, 140) }
  $effect(() => () => clearTimeout(wait))
  const over = (el, b) => { at = el ? { el, b } : null; if (!el || !matchMedia('(hover: hover)').matches) return tip = null; const r = el.getBoundingClientRect(), up = r.top > 270; tip = { b, x: Math.max(96, Math.min(innerWidth - 96, r.left + r.width / 2)), y: up ? r.top - 22 : r.bottom + 14, up } }
  const open = (e, b) => { at = tip = null; openBook(b.id, e.currentTarget.querySelector('.cover')) }
  $effect(() => { list; untrack(hide) })
</script>
<svelte:window onscroll={hide} />
<div class="repisas" bind:clientWidth={w}>
  {#if !list.length}<Balda {name} {id} {plate} tone={deco} h="15rem"><div class="nada">{@render empty?.()}</div></Balda>
  {:else if face}{#each fronts as row, i}<Balda name={i ? '' : name} id={i ? undefined : id} plate={i ? undefined : plate} tone={deco + i} h={text ? '20rem' : '16.5rem'}><div class={['caras', { text }]}>
      {#each row as b (b.id)}<div class="cara"><button class="vol" onclick={e => open(e, b)} aria-label="{b.title}{b.author ? `, de ${b.author}` : ''}. {STATUS[b.status]}, {pct(b.progress)} %"><Volume book={b} yaw={-18} /></button>
        {#if text}<div class="info"><h3>{b.title}</h3><p class="soft small">{b.author}</p>{#if b.progress > 0}<span class="bar"><i style:transform="scaleX({b.progress})"></i></span><p class="small num">{note(b)}</p>{/if}{@render actions?.(b)}</div>{/if}</div>{/each}
      {#if row.length < per && i === fronts.length - 1 && room > 700}<span class="obj"><Objeto name={DECO[deco % DECO.length]} /></span>{/if}</div></Balda>{/each}
  {:else}{#each rows as row, i}<Balda name={i ? '' : name} id={i ? undefined : id} plate={i ? undefined : plate} tone={deco + i} h="17.5rem"><div class="fila" {@attach ola}>
      {#each row.units as u, j}{#if Array.isArray(u)}<span class="pila">{#each u as b (b.id)}<Lomo book={b} flat onclick={e => open(e, b)} onover={over} />{/each}</span>{:else}<Lomo book={u} last={j === row.units.length - 1 && j > 3 && row.free > 60} onclick={e => open(e, u)} onover={over} />{/if}{/each}
      {#if row.free > 190}<span class="obj"><Objeto name={DECO[(deco + i) % DECO.length]} /></span>{#if row.free > 620}<span class="obj lejos"><Objeto name={DECO[(deco + i + 3) % DECO.length]} /></span>{/if}{/if}</div></Balda>{/each}{/if}
</div>
{#if tip}<div class={['tip', { up: tip.up }]} style:left="{tip.x}px" style:top="{tip.y}px" role="presentation"><span class="c"><Cover book={tip.b} eager /></span><b>{tip.b.title}</b>{#if tip.b.rating}<Stars value={tip.b.rating} readonly size={15} />{/if}</div>{/if}
<style>
  .fila { display: flex; align-items: flex-end; gap: 3px; width: 100%; height: 14rem; } .pila { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; width: 172px; margin: 0 3px; gap: 1px; }
  .obj { margin-left: 2.4rem; flex: none; } .lejos { margin-left: auto; margin-right: 2rem; }
  .caras { display: flex; align-items: flex-end; gap: clamp(1.4rem, 3vw, 2.6rem); width: 100%; padding-top: 1.6rem; } .cara { display: flex; align-items: center; gap: 1.5rem; min-width: 0; } .text .cara { flex: 0 1 26rem; } .vol { width: 7.4rem; flex: none; align-self: flex-end; transition: transform .25s var(--out); } .text .vol { width: clamp(7.6rem, 13vw, 9.8rem); } @media (hover: hover) { .vol:hover { transform: translateY(-6px); } }
  .info { min-width: 0; display: grid; gap: .35rem; padding-bottom: 1rem; } .info h3 { display: -webkit-box; -webkit-line-clamp: 3; line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; } .bar { display: block; height: .5rem; border-radius: .2rem; background: var(--line); overflow: hidden; margin-top: .3rem; } .bar i { display: block; height: 100%; background: var(--ribbon); transform-origin: 0 0; transition: transform .8s var(--out); }
  .nada { align-self: center; display: grid; gap: .8rem; justify-items: start; max-width: 32rem; padding-block: 2.6rem 1.6rem; }
  .tip { position: fixed; z-index: 60; translate: -50% 0; width: 10.5rem; padding: .7rem; display: grid; gap: .45rem; justify-items: center; text-align: center; font-size: .88rem; line-height: 1.25; background: var(--surface); border-radius: var(--page-lg); box-shadow: 0 1rem 2.4rem -.6rem rgb(20 8 2 / .6); pointer-events: none; animation: asoma .18s var(--out); } .tip.up { translate: -50% -100%; } .tip .c { width: 7rem; } @keyframes asoma { from { opacity: 0; } }
</style>
