<script>
  // Un retrato enmarcado: así están tus amigos en el mueble.
  import { TONES } from './Avatar.svelte'
  let { user, size = 120, href, label = false } = $props()
  const [bg, fg] = $derived(TONES[user?.color ?? 0] ?? TONES[0])
</script>
<svelte:element this={href ? 'a' : 'span'} {href} class={['m', { label }]} style:--s="{size}px"><span class="p" style:background={bg} style:color={fg} aria-hidden="true"><i style:background="color-mix(in oklab, {bg}, black 22%)"></i><b>{[...(user?.name ?? '?')][0]?.toUpperCase()}</b></span>{#if label}<span class="n">{user.name.split(' ')[0]}</span>{:else if href}<span class="sr">{user.name}</span>{/if}</svelte:element>
<style>
  .m { display: block; flex: none; width: var(--s); aspect-ratio: 5 / 6; padding: calc(var(--s) * .075); background: linear-gradient(135deg, #e6c680, #a67a34 55%, #d2a957); box-shadow: 0 .5rem .9rem -.3rem rgb(20 8 2 / .6), inset 0 0 0 1px rgb(60 35 5 / .4); border-radius: .15rem; transition: transform .25s var(--out); } @media (hover: hover) { a.m:hover { transform: translateY(-5px); } }
  .label { aspect-ratio: auto; } .label .p { height: calc(var(--s) * 1.05); } .n { display: block; text-align: center; padding-top: calc(var(--s) * .05); color: #38260b; font: 400 .92rem / 1.2 var(--display); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .p { position: relative; display: block; height: 100%; overflow: hidden; box-shadow: inset 0 0 0 calc(var(--s) * .045) #f8f0dd, inset 0 0 .6rem rgb(20 8 2 / .5); } i { position: absolute; inset: 14% 13%; border-radius: 50%; box-shadow: 0 0 0 1.5px color-mix(in oklab, currentColor, transparent 45%); } b { position: absolute; inset: 0; display: grid; place-items: center; font: 400 calc(var(--s) * .42) / 1 var(--display); }</style>
