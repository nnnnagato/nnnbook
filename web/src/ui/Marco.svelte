<script>
  // Un retrato enmarcado: así están tus amigos en el mueble.
  import { TONES } from './Avatar.svelte'
  let { user, size = 120, href, label = false } = $props()
  const [bg, fg] = $derived(TONES[user?.color ?? 0] ?? TONES[0])
</script>
<svelte:element this={href ? 'a' : 'span'} {href} class={['m', { label }]} style:--s="{size}px"><span class="p" style:background={bg} style:color={fg} aria-hidden="true"><i style:background="color-mix(in oklab, {bg}, black 22%)"></i><b>{[...(user?.name ?? '?')][0]?.toUpperCase()}</b></span>{#if label}<span class="n">{user.name.split(' ')[0]}</span>{:else if href}<span class="sr">{user.name}</span>{/if}</svelte:element>
<style>
  .m { display: block; flex: none; width: var(--s); aspect-ratio: 5 / 6; padding: calc(var(--s) * .06); background: #fff6ec; box-shadow: 0 .7rem 1.1rem -.5rem rgb(43 11 34 / .6); border-radius: calc(var(--s) * .5) calc(var(--s) * .5) calc(var(--s) * .12) calc(var(--s) * .12); transition: transform .4s var(--spring); } @media (hover: hover) { a.m:hover { transform: translateY(-8px) rotate(-2deg); } }
  .label { aspect-ratio: auto; } .label .p { height: calc(var(--s) * 1.05); } .n { display: block; text-align: center; padding-top: calc(var(--s) * .05); color: #2b0b22; font: 700 .92rem / 1.2 var(--display); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .p { position: relative; display: block; height: 100%; overflow: hidden; border-radius: calc(var(--s) * .45) calc(var(--s) * .45) calc(var(--s) * .08) calc(var(--s) * .08); } i { position: absolute; inset: 62% -10% -40%; border-radius: 50%; opacity: .45; } b { position: absolute; inset: 0; display: grid; place-items: center; font: 800 calc(var(--s) * .5) / 1 var(--display); }</style>
