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
  roble: { name: 'Claro', bg: '#ffffff', ink: '#1f3a5f', ribbon: '#c44a10', mark: '#f9cdb3', honey: '#eb6625', wood: ['#8fb0cb', '#1f3a5f', '#0f2440'], cloth: ['#eb6625', '#1f3a5f', '#8fb0cb'] },
  noche: { name: 'Noche', bg: '#0f2440', ink: '#e4ecf3', ribbon: '#ff9a66', mark: '#f4b48e', honey: '#eb6625', wood: ['#5f7f9f', '#3a5f88', '#081629'], cloth: ['#eb6625', '#ffffff', '#8fb0cb'] },
  cerezo: { name: 'Arena', bg: '#fbf6ee', ink: '#4a2c1a', ribbon: '#a8400d', mark: '#f6d9a8', honey: '#e07b2c', wood: ['#d9b48c', '#7a4a2c', '#4a2c1a'], cloth: ['#e07b2c', '#7a4a2c', '#c9a27c'] },
  nogal: { name: 'Pino', bg: '#f6faf5', ink: '#1d4434', ribbon: '#a8400d', mark: '#f9d9a8', honey: '#e8772e', wood: ['#9cc2ad', '#1d4434', '#0f2a20'], cloth: ['#e8772e', '#1d4434', '#8fb9a3'] },
  marea: { name: 'Ciruela', bg: '#2a1530', ink: '#f3e6f2', ribbon: '#ffa27a', mark: '#f4b48e', honey: '#f07f45', wood: ['#a583ab', '#6b4473', '#170a1b'], cloth: ['#f07f45', '#ffffff', '#b795bd'] },
  carbon: { name: 'Carbón', bg: '#000000', ink: '#ededed', ribbon: '#ff9a66', mark: '#f4b48e', honey: '#eb6625', wood: ['#5a5a60', '#333338', '#121214'], cloth: ['#eb6625', '#ffffff', '#8a8a90'] },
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
  sans: { name: 'Archivo', css: '"Archivo Variable", system-ui, sans-serif', files: [], app: true },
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
  // Tres tonos para el fondo de los compartimentos, sacados del propio tema
  ...Object.fromEntries([12, 26, 18].map((n, i) => [`t${i + 1}`, `color-mix(in oklab, ${t.bg}, ${t.wood[0]} ${n}%)`])),
  bg: t.bg, ink: t.ink, ribbon: t.ribbon, mark: t.mark, honey: t.honey, w1: t.wood[0], w2: t.wood[1], w3: t.wood[2], v1: t.cloth[0], v2: t.cloth[1], v3: t.cloth[2],
  'lift-by': isDark(t.bg) ? '7%' : '60%', 'on-ribbon': contrast('#ffffff', t.ribbon) > contrast('#111111', t.ribbon) ? '#fff' : '#111',
})
export const pageTheme = s => {
  const r = s.reader
  if (r.page === 'custom') return { bg: r.bg, fg: r.fg }
  if (r.page === 'auto' || !PAGES[r.page]) { const t = appTheme(s); return { bg: t.bg, fg: t.ink } }
  return PAGES[r.page]
}

