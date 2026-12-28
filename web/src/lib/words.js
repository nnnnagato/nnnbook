const LETTER = /[\p{L}\p{M}\p{N}’'-]/u
/** Palabra bajo un punto de la pantalla, con su rango y la frase que la rodea. */
export function wordAt(doc, x, y) {
  const p = doc.caretPositionFromPoint?.(x, y)
  const r = p ? null : doc.caretRangeFromPoint?.(x, y)
  const node = p?.offsetNode ?? r?.startContainer
  let i = p?.offset ?? r?.startOffset
  if (node?.nodeType !== 3) return null
  const t = node.data
  if (!LETTER.test(t[i] ?? '') && LETTER.test(t[i - 1] ?? '')) i--
  if (!LETTER.test(t[i] ?? '')) return null
  let a = i, b = i
  while (a > 0 && LETTER.test(t[a - 1])) a--
  while (b < t.length && LETTER.test(t[b])) b++
  while (a < b && /['’-]/.test(t[a])) a++
  while (b > a && /['’-]/.test(t[b - 1])) b--
  const word = t.slice(a, b)
  if (!/\p{L}/u.test(word)) return null
  const range = doc.createRange()
  range.setStart(node, a); range.setEnd(node, b)
  // El punto puede caer en un hueco lejos del texto: solo vale si toca la palabra.
  const hit = [...range.getClientRects()].some(q => x >= q.left - 6 && x <= q.right + 6 && y >= q.top - 6 && y <= q.bottom + 6)
  if (!hit) return null
  const block = (node.parentElement?.closest('p,li,blockquote,div,h1,h2,h3,td') ?? node.parentElement)?.textContent.replace(/\s+/g, ' ') ?? ''
  const context = block.split(/(?<=[.!?…])\s+/).find(s => s.includes(word))?.slice(0, 400) ?? ''
  return { word, range, context }
}
/** Mantener pulsado, con dedo o ratón. Devuelve si acaba de dispararse, para ignorar el clic que sigue. */
export function longPress(target, onPress, ms = 420) {
  let t, x, y, fired = 0
  const stop = () => clearTimeout(t)
  const ac = new AbortController(), o = { signal: ac.signal, passive: true }
  target.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return stop()
    x = e.clientX; y = e.clientY
    stop()
    t = setTimeout(() => { if (onPress(x, y, e) !== false) fired = Date.now() }, ms)
  }, o)
  target.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 9) stop() }, o)
  for (const n of ['pointerup', 'pointercancel', 'scroll']) target.addEventListener(n, stop, o)
  // En Android el menú del sistema taparía la tarjeta.
  target.addEventListener('contextmenu', e => { if (Date.now() - fired < 1500) e.preventDefault() }, { signal: ac.signal })
  return { recent: () => Date.now() - fired < 900, destroy: () => { stop(); ac.abort() } }
}
