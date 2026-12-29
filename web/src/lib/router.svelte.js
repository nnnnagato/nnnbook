import { flushSync } from 'svelte'

const parse = () => { const [page = '', ...args] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent); return { page, args, key: location.hash } }
export const route = $state({ now: parse(), depth: 0 })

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
  // La portada pulsada «viaja» hasta la página del libro cuando el navegador lo permite.
  if (document.startViewTransition && document.documentElement.dataset.motion !== 'soft' && !document.querySelector('.reader')) document.startViewTransition(apply).ready.catch(e => { if (e.name !== 'AbortError') throw e }) // otra pantalla pedida enseguida salta la anterior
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
