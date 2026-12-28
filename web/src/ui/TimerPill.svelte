<script>
  import { S, bookById, setTimer } from '../lib/state.svelte.js'
  import { clock } from '../lib/format.js'
  import Icon from './Icon.svelte'
  import LogSheet from './LogSheet.svelte'
  let now = $state(Date.now()), open = $state(false)
  $effect(() => { const t = setInterval(() => now = Date.now(), 1000); return () => clearInterval(t) })
  const secs = $derived((now - S.timer.start) / 1000)
  const book = $derived(bookById(S.timer.book))
</script>
<div class="pill"><button class="row" onclick={() => open = true}><span class="dot"></span><span class="num">{clock(Math.max(0, secs))}</span><span class="clip">{book?.title ?? 'Leyendo'}</span><b>Terminar</b></button></div>
<LogSheet bind:open {book} seconds={secs} />
<style>
  .pill { position: fixed; z-index: 39; left: calc(50% + var(--nav) / 2); translate: -50%; bottom: calc(5.200rem + env(safe-area-inset-bottom)); max-width: min(26rem, 92vw); background: var(--ink); color: var(--on-ink); border-radius: var(--page); }
  button { padding: .7rem 1.1rem; min-height: 2.900rem; max-width: 100%; } b { white-space: nowrap; } .num { font-weight: 700; }
  .dot { width: .6rem; height: .6rem; border-radius: 50%; background: var(--ribbon); animation: beat 2s infinite; flex: none; }
  @keyframes beat { 50% { opacity: .3; } }
  @media (min-width: 860px) { .pill { bottom: 1.500rem; } }
</style>
