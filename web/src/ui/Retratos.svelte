<script>
  // Tus amigos en el mueble: cada retrato, junto a lo que está leyendo.
  import Balda from './Balda.svelte'
  import Marco from './Marco.svelte'
  import Cover from './Cover.svelte'
  import { openBook } from '../lib/router.svelte.js'
  import { pct } from '../lib/format.js'
  let { friends, name, plate, max = 99 } = $props()
  let w = $state(0)
  const small = $derived(w < 640), per = $derived(small ? 2 : Math.max(2, Math.floor((w - 170) / 235)))
  const rows = $derived(w ? Array.from({ length: Math.ceil(Math.min(max, friends.length) / per) }, (_, i) => friends.slice(i * per, Math.min(max, i * per + per))) : [])
</script>
<div bind:clientWidth={w}>{#each rows as r, i}<Balda name={i ? '' : name} plate={i ? undefined : plate} h={small ? '13rem' : '16rem'}><div class={['r', { small }]}>
  {#each r as f (f.id)}<div class="pal"><Marco user={f} size={small ? 70 : 104} href="#/u/{f.username}" label />{#each (f.reading ?? []).slice(0, 1) as b (b.id)}<button onclick={e => openBook(b.id, e.currentTarget.firstElementChild)} aria-label="{f.name} lee {b.title}, {pct(b.progress)} %"><Cover book={b} /></button>{/each}</div>{/each}</div></Balda>{/each}</div>
<style>
  .r { display: flex; align-items: flex-end; gap: clamp(1.6rem, 4vw, 3.4rem); width: 100%; } .small { gap: .6rem; justify-content: space-between; } .pal { display: flex; align-items: flex-end; gap: .7rem; } button { width: 6.6rem; transition: transform .25s var(--out); } .small button { width: 4.4rem; } @media (hover: hover) { button:hover { transform: translateY(-5px); } }
</style>
