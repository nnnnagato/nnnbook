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

// bg: fondo, ink: texto y acciones, ribbon: acento y actividad, mark: subrayado, honey: luz,
// sky: el cielo sobre los tomos (de arriba abajo; termina en bg), cloth: la tela de los tres tomos
export const APP_THEMES = {
  atardecer: { name: 'Atardecer', bg: '#f6e9e4', ink: '#3b2138', ribbon: '#a3305c', mark: '#ffd694', honey: '#e8964a', sky: ['#aebfe2', '#f3c6b4'], cloth: ['#a93a62', '#eb9a52', '#5c79b5'] },
  alba: { name: 'Alba', bg: '#e9eef6', ink: '#25304f', ribbon: '#3d5aa6', mark: '#ffe08a', honey: '#e59a62', sky: ['#b7cbea', '#f4dcd8'], cloth: ['#3d5aa6', '#e59a8a', '#8fb0c9'] },
  siesta: { name: 'Siesta', bg: '#edeeda', ink: '#2c3a28', ribbon: '#4d6f35', mark: '#f7dc7c', honey: '#d99a2b', sky: ['#b5d3cf', '#f1e6b2'], cloth: ['#4d6f35', '#dca63f', '#c96f4e'] },
  noche: { name: 'Noche', bg: '#1f1629', ink: '#f6e6dd', ribbon: '#f391a6', mark: '#d9a13f', honey: '#f4b26a', sky: ['#120f2b', '#4b2b52'], cloth: ['#b9486f', '#e79a55', '#6f8bc9'] },
  marea: { name: 'Marea', bg: '#0f232f', ink: '#e0eef0', ribbon: '#7fd0c7', mark: '#cfa640', honey: '#f0bb74', sky: ['#081722', '#23505f'], cloth: ['#2f8f8a', '#e9a765', '#c65f6a'] },
  carbon: { name: 'Carbón', bg: '#000000', ink: '#ededed', ribbon: '#f391a6', mark: '#d9a520', honey: '#f0b36b', sky: ['#000000', '#1c1620'], cloth: ['#a93a62', '#d98e4a', '#5c79b5'] },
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
  sans: { name: 'Figtree', css: '"Figtree Variable", system-ui, sans-serif', files: [], app: true },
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
  theme: 'auto', custom: { bg: '#f1e6ef', ink: '#33254f', ribbon: '#a8324a' }, font: 'sans', scale: 100, motion: true, libView: 'shelf',
  reader: { page: 'auto', bg: '#fffaf0', fg: '#2a2a2a', font: 'literata', size: 20, line: 1.5, width: 680, spacing: 0, justify: true, flow: 'paged', columns: 2, original: false, awake: true },
}
export const luminance = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
  return .2126 * r + .7152 * g + .0722 * b
}
export const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }
export const isDark = hex => luminance(hex) < .25
const custom = s => { const c = s.custom, night = isDark(c.bg), mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join(''); return { ...c, mark: night ? '#c9a227' : '#ffd694', honey: night ? '#f0b36b' : '#d98a3f', sky: [mix(c.bg, night ? '#000000' : c.ink, night ? .4 : .22), mix(c.bg, c.ribbon, .22)], cloth: [c.ribbon, mix(c.ribbon, '#ffc070', .6), mix(c.ink, c.bg, .4)] } }
export const appTheme = s => {
  if (s.theme === 'custom') return custom(s)
  if (s.theme === 'auto' || !APP_THEMES[s.theme]) return APP_THEMES[matchMedia('(prefers-color-scheme: dark)').matches ? 'noche' : 'atardecer']
  return APP_THEMES[s.theme]
}
export const pageTheme = s => {
  const r = s.reader
  if (r.page === 'custom') return { bg: r.bg, fg: r.fg }
  if (r.page === 'auto' || !PAGES[r.page]) { const t = appTheme(s); return { bg: t.bg, fg: t.ink } }
  return PAGES[r.page]
}

