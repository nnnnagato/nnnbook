import { flushSync } from 'svelte'

const parse = () => { const [page = '', ...args] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent); return { page, args, key: location.hash } }
export const route = $state({ now: parse(), depth: 0 })

// Las view transitions cierran la pestaña en WebKit al salir de la portada: en Safari se usa un fundido.
const SAFARI = 'GestureEvent' in window
let turn = 0
async function fade(apply) {
  const mine = ++turn, main = document.querySelector('main')
  if (!main) return apply()
  const before = main.firstElementChild, out = main.animate({ opacity: [getComputedStyle(main).opacity, 0] }, { duration: 160, easing: 'ease-out', fill: 'forwards' })
  await out.finished.catch(() => {})
  if (mine !== turn) return out.cancel()
  apply()
  for (const end = performance.now() + 600; main.firstElementChild === before && performance.now() < end;) await new Promise(r => setTimeout(r, 16))
  if (mine === turn) main.animate({ opacity: [0, 1] }, { duration: 300, easing: 'ease-out' })
  out.cancel()
}

const scrolls = new Map()
let leaving = location.hash
let popped = false
addEventListener('popstate', () => { popped = true })
addEventListener('hashchange', () => {
  const next = parse(), back = popped && scrolls.has(next.key)
  popped = false
  if (leaving !== next.key) scrolls.set(leaving, lastY)
  leaving = next.key
  const apply = () => { flushSync(() => { route.now = next; route.depth++ }); scrollTo(0, back ? scrolls.get(next.key) : 0) }
  const still = document.documentElement.dataset.motion === 'soft' || document.querySelector('.reader')
  if (still || (SAFARI && next.page === route.now.page && next.args[0] === route.now.args[0])) apply()
  else if (SAFARI) fade(apply)
  else if (document.startViewTransition) document.startViewTransition(apply).ready.catch(e => { if (e.name !== 'AbortError') throw e })
  else apply()
})
let lastY = 0
addEventListener('scroll', () => { lastY = scrollY }, { passive: true })

export const go = path => { location.hash = '#/' + path }
export const back = (fallback = '') => { route.depth > 0 ? history.back() : go(fallback) }
export const openBook = (id, el) => {
  for (const x of document.querySelectorAll('[data-morph]')) { x.style.viewTransitionName = ''; delete x.dataset.morph }
  if (el) { el.style.viewTransitionName = 'cover'; el.dataset.morph = '' }
  go(`libro/${id}`)
}
