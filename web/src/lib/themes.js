import alegreya from '@fontsource-variable/alegreya/files/alegreya-latin-wght-normal.woff2?url'
import alegreyaI from '@fontsource-variable/alegreya/files/alegreya-latin-wght-italic.woff2?url'
import literata from '@fontsource-variable/literata/files/literata-latin-wght-normal.woff2?url'
import literataI from '@fontsource-variable/literata/files/literata-latin-wght-italic.woff2?url'
import atkinson from '@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2?url'
import atkinsonI from '@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-italic.woff2?url'
import bitter from '@fontsource-variable/bitter/files/bitter-latin-wght-normal.woff2?url'
import bitterI from '@fontsource-variable/bitter/files/bitter-latin-wght-italic.woff2?url'
import dys from '@fontsource/opendyslexic/files/opendyslexic-latin-400-normal.woff2?url'
import dysB from '@fontsource/opendyslexic/files/opendyslexic-latin-700-normal.woff2?url'
import dysI from '@fontsource/opendyslexic/files/opendyslexic-latin-400-italic.woff2?url'

// bg: fondo, ink: texto y acciones, ribbon: progreso (la cinta), mark: subrayado, brass: filetes,
// wall: la pared del estante, cloth: la tela de los tres tomos
export const APP_THEMES = {
  celadon: { name: 'Celadón', bg: '#dde6df', ink: '#17382f', ribbon: '#8f2234', mark: '#f0d27a', brass: '#b98d35' },
  lampara: { name: 'Lámpara', bg: '#0e2620', ink: '#e4ecdf', ribbon: '#ee8796', mark: '#d3ad4d', brass: '#d0a74e', wall: '#17382f', cloth: ['#a3bfae', '#9c2a3e', '#b98d35'] },
  burdeos: { name: 'Burdeos', bg: '#3b0f1b', ink: '#f7e4dd', ribbon: '#efb85a', mark: '#d9a441', brass: '#d9ab55', wall: '#551829', cloth: ['#d9b3a8', '#24544a', '#c2953f'] },
  tinta: { name: 'Tinta', bg: '#e4e8f3', ink: '#1b2a5c', ribbon: '#b3264a', mark: '#f7d766', brass: '#a88438' },
  noche: { name: 'Noche', bg: '#0f1746', ink: '#dfe5ff', ribbon: '#ff8aa6', mark: '#e8b931', brass: '#d9b35a', wall: '#1b2560', cloth: ['#a5b3e6', '#b3264a', '#c2953f'] },
  carbon: { name: 'Carbón', bg: '#000000', ink: '#ededed', ribbon: '#ff8aa0', mark: '#d9a520', brass: '#c9a24d', wall: '#1d1d1d', cloth: ['#a9a9a9', '#8f2234', '#b98d35'] },
}
export const PAGES = {
  auto: { name: 'Como la app' },
  blanco: { name: 'Blanco', bg: '#ffffff', fg: '#1c1c1c' },
  sepia: { name: 'Sepia', bg: '#f3e6cc', fg: '#46331c' },
  gris: { name: 'Gris', bg: '#d9dcdf', fg: '#24282c' },
  verde: { name: 'Verde', bg: '#d6e8d2', fg: '#1e3322' },
  azul: { name: 'Azul noche', bg: '#141c3d', fg: '#c9d2f2' },
  oscuro: { name: 'Oscuro', bg: '#22262b', fg: '#cfd3d6' },
  negro: { name: 'Negro', bg: '#000000', fg: '#b9b9b9' },
}
export const FONTS = {
  alegreya: { name: 'Alegreya', css: '"Alegreya Variable", Georgia, serif', files: [[alegreya, 'normal', '400 900'], [alegreyaI, 'italic', '400 900']], family: 'Alegreya Variable' },
  sans: { name: 'Alegreya Sans', css: '"Alegreya Sans", system-ui, sans-serif', files: [], app: true },
  literata: { name: 'Literata', css: '"Literata Variable", Georgia, serif', files: [[literata, 'normal', '200 900'], [literataI, 'italic', '200 900']], family: 'Literata Variable' },
  atkinson: { name: 'Atkinson', css: '"Atkinson Hyperlegible Next Variable", system-ui, sans-serif', files: [[atkinson, 'normal', '200 800'], [atkinsonI, 'italic', '200 800']], family: 'Atkinson Hyperlegible Next Variable' },
  bitter: { name: 'Bitter', css: '"Bitter Variable", serif', files: [[bitter, 'normal', '100 900'], [bitterI, 'italic', '100 900']], family: 'Bitter Variable' },
  georgia: { name: 'Georgia', css: 'Georgia, "Times New Roman", serif', files: [] },
  sistema: { name: 'Del sistema', css: 'system-ui, "Segoe UI", Roboto, sans-serif', files: [] },
  dislexia: { name: 'OpenDyslexic', css: 'OpenDyslexic, sans-serif', files: [[dys, 'normal', '400'], [dysB, 'normal', '700'], [dysI, 'italic', '400']], family: 'OpenDyslexic' },
}
export const faces = key => (FONTS[key]?.files ?? []).map(([f, style, weight]) =>
  `@font-face{font-family:"${FONTS[key].family}";font-style:${style};font-weight:${weight};font-display:swap;src:url("${new URL(f, location.href).href}") format("woff2")}`).join('')

export const DEFAULTS = {
  theme: 'auto', custom: { bg: '#e6e2ef', ink: '#33254f', ribbon: '#a8324a' }, font: 'sans', scale: 100, motion: true, libView: 'shelf',
  reader: { page: 'auto', bg: '#fffaf0', fg: '#2a2a2a', font: 'alegreya', size: 21, line: 1.5, width: 680, spacing: 0, justify: true, flow: 'paged', columns: 2, original: false, awake: true },
}
export const luminance = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
  return .2126 * r + .7152 * g + .0722 * b
}
export const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }
export const isDark = hex => luminance(hex) < .25
const custom = s => ({ ...s.custom, mark: isDark(s.custom.bg) ? '#c9a227' : '#f0d27a', brass: isDark(s.custom.bg) ? '#d0a74e' : '#a67c28' })
export const appTheme = s => {
  if (s.theme === 'custom') return custom(s)
  if (s.theme === 'auto' || !APP_THEMES[s.theme]) return APP_THEMES[matchMedia('(prefers-color-scheme: dark)').matches ? 'lampara' : 'celadon']
  return APP_THEMES[s.theme]
}
export const pageTheme = s => {
  const r = s.reader
  if (r.page === 'custom') return { bg: r.bg, fg: r.fg }
  if (r.page === 'auto' || !PAGES[r.page]) { const t = appTheme(s); return { bg: t.bg, fg: t.ink } }
  return PAGES[r.page]
}

/** La pared del estante y las telas, deducidas del tema cuando no las trae. */
export const roomOf = t => {
  const night = isDark(t.bg)
  return { wall: t.wall ?? (night ? `color-mix(in oklab, ${t.bg}, white 9%)` : t.ink), onWall: night ? t.ink : t.bg, cloth: t.cloth ?? [`color-mix(in oklab, ${night ? t.ink : t.bg}, ${night ? t.bg : t.ink} 24%)`, t.ribbon, t.brass] }
}
