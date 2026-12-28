<script>
  // La escalera de biblioteca: enseña en qué repisa estás y te lleva a las demás.
  import { calm } from '../lib/motion.js'
  let { watch, at: given, onpick } = $props()
  let steps = $state([]), found = $state(0)
  const at = $derived(given ?? found)
  $effect(() => {
    watch
    let id = 0
    const scan = () => { const els = [...document.querySelectorAll('[data-balda]')]; if (els.length !== steps.length || els.some((e, i) => e !== steps[i].el || e.dataset.balda !== steps[i].name)) steps = els.map(el => ({ el, name: el.dataset.balda })); place() }
    const place = () => { id = 0; let n = 0; steps.forEach((s, i) => { if (s.el.getBoundingClientRect().top < innerHeight * .55) n = i }); found = n }
    const ask = () => { id ||= requestAnimationFrame(place) }
    const m = setTimeout(scan, 60); addEventListener('scroll', ask, { passive: true })
    return () => { clearTimeout(m); cancelAnimationFrame(id); removeEventListener('scroll', ask) }
  })
</script>
{#if steps.length > 2}<nav aria-label="Repisas" style:--n={steps.length}><i style:transform="translateY(calc({at} * var(--paso)))"></i>{#each steps as s, i}<button aria-current={at === i ? 'true' : undefined} onclick={() => onpick ? onpick(i) : s.el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' })}><span>{s.name}</span></button>{/each}</nav>{/if}
<style>
  nav { --paso: 2.7rem; position: fixed; z-index: 25; right: 2.3rem; top: 50%; translate: 0 -50%; width: 2.6rem; display: none; border-inline: .42rem solid var(--w1); border-radius: .3rem; filter: drop-shadow(0 .3rem .5rem rgb(20 8 2 / .5)); } @media (min-width: 1200px) and (min-height: 560px) { nav { display: grid; } }
  button { position: relative; height: var(--paso); } button::before { content: ''; position: absolute; inset: calc(50% - .2rem) -.1rem auto; height: .4rem; background: var(--w2); box-shadow: inset 0 1px rgb(255 240 210 / .35); }
  span { position: absolute; right: calc(100% + .9rem); top: 50%; translate: 0 -50%; white-space: nowrap; padding: .25rem .8rem; border-radius: .2rem; font-size: .88rem; font-weight: 600; background: var(--surface); color: var(--ink); opacity: 0; transition: opacity .18s; pointer-events: none; box-shadow: 0 .3rem .8rem -.2rem rgb(20 8 2 / .5); } button:hover span, button:focus-visible span { opacity: 1; }
  i { pointer-events: none; position: absolute; z-index: 1; left: 50%; top: calc(var(--paso) / 2 - .2rem); width: .8rem; height: 1.35rem; margin-left: -.4rem; background: var(--ribbon); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 74%, 0 100%); transition: transform .4s var(--out); }
</style>
