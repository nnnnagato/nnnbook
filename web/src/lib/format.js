const pad = n => String(n).padStart(2, '0')
export const dayOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => dayOf(new Date())
export const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return dayOf(d) }
export const longDay = s => { const t = parseDay(s).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1) }
export const shortDay = s => parseDay(s).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })
export const pct = p => p >= 1 ? 100 : Math.min(99, Math.round((p ?? 0) * 100))
export const plural = (n, one, many) => `${n.toLocaleString('es')} ${n === 1 ? one : many}`
export const minutes = s => {
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} min`
  return m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${Math.floor(m / 60)} h`
}
export const clock = s => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`
export const ago = ms => {
  const s = (Date.now() - ms) / 1000
  if (s < 60) return 'ahora'
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`
  if (s < 7 * 86400) return `hace ${plural(Math.floor(s / 86400), 'día', 'días')}`
  return new Date(ms).toLocaleDateString('es', { day: 'numeric', month: 'short', year: s > 300 * 86400 ? 'numeric' : undefined })
}
export const hash = s => { let h = 2166136261; for (const c of s ?? '') h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0 }
export const size = b => b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`
export const STATUS = { reading: 'Leyendo', want: 'Por leer', read: 'Leído', dropped: 'Abandonado' }
export const fold = s => (s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
