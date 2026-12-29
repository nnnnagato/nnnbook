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

// bg: el fondo pintado del mueble, ink: texto y acciones, ribbon: acento y actividad, mark: subrayado, honey: luz de lámpara,
// wood: la madera (canto iluminado, frente, costado en sombra), cloth: la tela de los tres tomos del logo
export const APP_THEMES = {
  roble: { name: 'Fresa', bg: '#ffd3dc', ink: '#2b0b22', ribbon: '#c92f16', mark: '#ffd257', honey: '#ffc53d', wood: ['#ff7d60', '#ef4a2d', '#a82a18'], cloth: ['#ef4a2d', '#ffc53d', '#2f55e8'] },
  noche: { name: 'Noche', bg: '#2d1130', ink: '#ffe9d2', ribbon: '#ffb13d', mark: '#d9a032', honey: '#ffc53d', wood: ['#ff6a48', '#cf3d24', '#5e141c'], cloth: ['#ff6a48', '#ffc53d', '#9fc4ff'] },
  cerezo: { name: 'Limón', bg: '#ffe899', ink: '#2c1a05', ribbon: '#a8380f', mark: '#ffb3c4', honey: '#ef4a2d', wood: ['#ff9d52', '#ff7a2f', '#b5440d'], cloth: ['#ef4a2d', '#0f7a55', '#2f55e8'] },
  nogal: { name: 'Cobalto', bg: '#cfe0ff', ink: '#0e1a4a', ribbon: '#2444cc', mark: '#ffd257', honey: '#ffc53d', wood: ['#6f8dff', '#2f55e8', '#17299a'], cloth: ['#2f55e8', '#ff6a48', '#ffc53d'] },
  marea: { name: 'Bosque', bg: '#0c3b2e', ink: '#eaf7d9', ribbon: '#ffc53d', mark: '#b98a1d', honey: '#ffc53d', wood: ['#3fb585', '#1c8a61', '#07281f'], cloth: ['#ff8fa8', '#ffc53d', '#b7dd7a'] },
  carbon: { name: 'Carbón', bg: '#000000', ink: '#ededed', ribbon: '#ffc53d', mark: '#d9a520', honey: '#ffc53d', wood: ['#4a4a4f', '#2b2b2f', '#121214'], cloth: ['#ff6a48', '#ffc53d', '#9fc4ff'] },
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
  sans: { name: 'Bricolage', css: '"Bricolage Grotesque Variable", system-ui, sans-serif', files: [], app: true },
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
const custom = s => { const c = s.custom, base = APP_THEMES[isDark(c.bg) ? 'noche' : 'roble']; return { ...base, ...c, cloth: [c.ribbon, base.cloth[1], base.cloth[2]] } }
export const appTheme = s => {
  if (s.theme === 'custom') return custom(s)
  if (s.theme === 'auto' || !APP_THEMES[s.theme]) return APP_THEMES[matchMedia('(prefers-color-scheme: dark)').matches ? 'noche' : 'roble']
  return APP_THEMES[s.theme]
}
/** Las variables de CSS de un tema: las usan la app entera y la lámpara de la portada. */
const TINTS = [['#ffc9a8', '#ffdf7a', '#b9d3ff', '#cdeb9b', '#ffb5c5'], ['#4d1d47', '#24306b', '#0f4a3a', '#6b2030', '#3a2a5c'], ['#17171a', '#1d1a20', '#141a20', '#1f1a16', '#161d19']]
export const tints = t => TINTS[t.bg === '#000000' ? 2 : isDark(t.bg) ? 1 : 0]
export const themeVars = t => ({
  ...Object.fromEntries(tints(t).map((c, i) => ['t' + (i + 1), c])),
  bg: t.bg, ink: t.ink, ribbon: t.ribbon, mark: t.mark, honey: t.honey, w1: t.wood[0], w2: t.wood[1], w3: t.wood[2], v1: t.cloth[0], v2: t.cloth[1], v3: t.cloth[2],
  'lift-by': isDark(t.bg) ? '7%' : '60%', 'on-ribbon': contrast('#ffffff', t.ribbon) > contrast('#111111', t.ribbon) ? '#fff' : '#111',
})
export const pageTheme = s => {
  const r = s.reader
  if (r.page === 'custom') return { bg: r.bg, fg: r.fg }
  if (r.page === 'auto' || !PAGES[r.page]) { const t = appTheme(s); return { bg: t.bg, fg: t.ink } }
  return PAGES[r.page]
}

