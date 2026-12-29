<script>
  import { untrack } from 'svelte'
  import { route, go } from './lib/router.svelte.js'
  import { S, boot, settings, setTimer, bookById } from './lib/state.svelte.js'
  import { appTheme, faces, FONTS, isDark, themeVars } from './lib/themes.js'
  import { isNative, session } from './lib/api.js'
  import { moves } from './lib/moving.svelte.js'
  import Nav from './ui/Nav.svelte'
  import Toasts from './ui/Toasts.svelte'
  import Mark from './ui/Mark.svelte'
  import TimerPill from './ui/TimerPill.svelte'

  const pages = {
    '': () => import('./pages/Today.svelte'), biblioteca: () => import('./pages/Library.svelte'), libro: () => import('./pages/Book.svelte'),
    leer: () => import('./pages/Reader.svelte'), amigos: () => import('./pages/Friends.svelte'), u: () => import('./pages/User.svelte'),
    ajustes: () => import('./pages/Settings.svelte'), avisos: () => import('./pages/Notifs.svelte'), palabras: () => import('./pages/Words.svelte'),
    diario: () => import('./pages/Diary.svelte'), citas: () => import('./pages/Quotes.svelte'), anio: () => import('./pages/Year.svelte'),
  }
  const landing = () => import('./pages/Landing.svelte')
  const auth = () => import('./pages/Auth.svelte')

  boot()
  let dark = $state(0)
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => dark++)


  $effect(() => {
    dark
    const s = settings(), t = appTheme(s), root = document.documentElement, night = isDark(t.bg)
    for (const [k, v] of Object.entries(themeVars(t))) root.style.setProperty('--' + k, v)
    root.style.colorScheme = night ? 'dark' : 'light'
    root.style.setProperty('--scale', s.scale / 100)
    root.style.setProperty('--body', FONTS[s.font]?.css ?? FONTS.sans.css)
    root.dataset.motion = moves(s.motion) ? 'full' : 'soft'
    document.querySelector('meta[name=theme-color]').content = t.bg
    let el = document.getElementById('app-font')
    if (!el) document.head.append(el = Object.assign(document.createElement('style'), { id: 'app-font' }))
    // Declararlas no cuesta nada: el navegador solo descarga la que se usa.
    const css = ['bitter', 'dislexia', 'literata', 'atkinson'].map(faces).join('')
    if (el.textContent !== css) el.textContent = css
  })

  const page = $derived.by(() => {
    if (!S.me) return isNative || route.now.page === 'entrar' || route.now.page === 'crear' ? auth : landing
    return pages[route.now.page] ?? pages['']
  })
  // La pantalla y sus datos cambian en el mismo instante: la que se va no recibe los de la que llega.
  let loaded = $state.raw(new Map()), broken = $state(false)
  $effect(() => { const f = page; if (!untrack(() => loaded).has(f)) f().then(m => { loaded = new Map(loaded).set(f, m.default); broken = false }).catch(() => { broken = true }) })
  const C = $derived(loaded.get(page))
  const reading = $derived(S.me && route.now.page === 'leer')
  $effect(() => { if (S.me && ['entrar', 'crear'].includes(route.now.page)) go('') })
  // Adelanta la carga de las pantallas más usadas para que cambiar sea inmediato.
  $effect(() => { if (S.me) (globalThis.requestIdleCallback ?? setTimeout)(() => { pages[''](); pages.biblioteca(); pages.libro(); pages.amigos(); pages.diario() }) })
</script>

{#if !S.ready}
  <div class="splash"><Mark size={150} draw /></div>
{:else}
  {#if S.me && !reading}<Nav />{/if}
  <main class={[{ nav: S.me && !reading }]}>
    {#if C}
      {#key route.now.page + '/' + (['libro', 'leer', 'u'].includes(route.now.page) ? route.now.args[0] : '')}<C args={route.now.args} />{/key}
    {:else if broken}
      <div class="pagebox empty"><h1>No se pudo cargar esta pantalla</h1><p>Revisa tu conexión y vuelve a intentarlo.</p><button class="btn main" onclick={() => location.reload()}>Volver a intentar</button></div>
    {/if}
  </main>
  {#if S.timer.start && S.me && !reading}<TimerPill />{/if}
{/if}
<Toasts />
{#if S.display.warmth > 0}<div class="day-overlay" style:background="#ff8a1f" style:mix-blend-mode="multiply" style:opacity={S.display.warmth / 160}></div>{/if}
{#if S.display.brightness < 100}<div class="day-overlay" style:background="#000" style:opacity={(100 - S.display.brightness) / 115}></div>{/if}

<style>
  .splash { min-height: 100dvh; display: grid; place-items: center; }
  main { min-height: 100dvh; }
  @media (max-width: 859px) { .nav { padding: env(safe-area-inset-top) 0 calc(5.4rem + env(safe-area-inset-bottom)); } }
  @media (min-width: 860px) { .nav { padding: calc(var(--bar) + env(safe-area-inset-top)) 0 4rem; } }
</style>
