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
  roble: { name: 'Salvia', bg: '#f1f5e4', ink: '#23382d', ribbon: '#b52d53', mark: '#ffe08a', honey: '#f2b632', wood: ['#c98b62', '#7a4a35', '#3d221a'], cloth: ['#c7345a', '#2f6b4f', '#f2b632'], tints: ['#dbe8bd', '#ffd3c2', '#ffe59a', '#ddd2f5', '#c6e4e8'] },
  noche: { name: 'Noche', bg: '#16241d', ink: '#f0ecd4', ribbon: '#ff8fa9', mark: '#ffd76b', honey: '#f2b632', wood: ['#9a6a4e', '#5a3527', '#0f1813'], cloth: ['#ff7f9d', '#8fcfa4', '#f2b632'], tints: ['#2f6b4f', '#8a4a4a', '#8f6d24', '#64509a', '#2f6f7a'] },
  cerezo: { name: 'Durazno', bg: '#fff1ea', ink: '#472330', ribbon: '#b52d53', mark: '#ffe08a', honey: '#f59a3c', wood: ['#e0a48c', '#a35a55', '#472330'], cloth: ['#c7345a', '#f59a3c', '#6d8f5a'], tints: ['#ffd3c2', '#ffe59a', '#ffc9d4', '#dbe8bd', '#ddd2f5'] },
  nogal: { name: 'Lila', bg: '#f5f1fc', ink: '#34264f', ribbon: '#a82e6b', mark: '#ffe08a', honey: '#f2b632', wood: ['#a995d6', '#5d4a8c', '#2b1f45'], cloth: ['#7a56c2', '#c7345a', '#f2b632'], tints: ['#ddd2f5', '#c6e4e8', '#ffd3e0', '#ffe59a', '#dbe8bd'] },
  marea: { name: 'Uva', bg: '#241a33', ink: '#f3e9fb', ribbon: '#ff9cc4', mark: '#ffd76b', honey: '#f2b632', wood: ['#8b74b8', '#4b3a6e', '#160f21'], cloth: ['#ff8ab8', '#b69af0', '#f2b632'], tints: ['#5a4690', '#8a4470', '#2f6f7a', '#8f6d24', '#3d6b52'] },
  carbon: { name: 'Carbón', bg: '#000000', ink: '#ededed', ribbon: '#ff8fa9', mark: '#ffd76b', honey: '#f2b632', wood: ['#5a5a60', '#333338', '#121214'], cloth: ['#ff7f9d', '#8fcfa4', '#f2b632'], tints: ['#44444a', '#3a3a40', '#4c4c52', '#3f3f45', '#48484e'] },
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
const custom = s => { const c = s.custom, base = APP_THEMES[isDark(c.bg) ? 'noche' : 'roble']; return { ...base, ...c, cloth: [c.ribbon, base.cloth[1], base.cloth[2]] } }
export const appTheme = s => {
  if (s.theme === 'custom') return custom(s)
  if (s.theme === 'auto' || !APP_THEMES[s.theme]) return APP_THEMES[matchMedia('(prefers-color-scheme: dark)').matches ? 'noche' : 'roble']
  return APP_THEMES[s.theme]
}
/** Las variables de CSS de un tema: las usan la app entera y la lámpara de la portada. */
export const themeVars = t => ({
  // El color de cada tarjeta y compartimento
  ...Object.fromEntries((t.tints ?? APP_THEMES.roble.tints).map((c, i) => [`t${i + 1}`, isDark(t.bg) ? `color-mix(in oklab, ${t.bg}, ${c} 42%)` : c])),
  bg: t.bg, ink: t.ink, ribbon: t.ribbon, mark: t.mark, honey: t.honey, w1: t.wood[0], w2: t.wood[1], w3: t.wood[2], v1: t.cloth[0], v2: t.cloth[1], v3: t.cloth[2],
  'lift-by': isDark(t.bg) ? '7%' : '60%', 'on-ribbon': contrast('#ffffff', t.ribbon) > contrast('#111111', t.ribbon) ? '#fff' : '#111',
})
export const pageTheme = s => {
  const r = s.reader
  if (r.page === 'custom') return { bg: r.bg, fg: r.fg }
  if (r.page === 'auto' || !PAGES[r.page]) { const t = appTheme(s); return { bg: t.bg, fg: t.ink } }
  return PAGES[r.page]
}

