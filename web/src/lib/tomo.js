// La «n» de nnnbook es un libro: tapa de tela, hojas y contratapa con forma de n.
// Proyección ortográfica: cada capa es la misma silueta con una matriz afín, así un tomo entero cuesta un solo SVG.
export const N = 'M0 120V0H46A44 44 0 0 1 90 44V120H62V46A18 18 0 0 0 44 28H28V120Z'
/** Filete dorado de la tapa, por dentro del borde. */
export const FILETE = 'M6 114V6H46A38 38 0 0 1 84 44V114H68V46A24 24 0 0 0 44 22H22V114Z'
const f = n => +n.toFixed(3)
/**
 * Capas de un tomo, de atrás hacia delante.
 * thick: 0..1 cuántas hojas tiene; open: 0..1 cuánto se abre; yaw: giro en grados.
 */
export function layers({ thick = 1, open = 0, yaw = 24, leaves = 12, depth = 40 }) {
  const a = yaw * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), rise = .2
  const D = 5 + thick * depth, n = Math.round(2 + thick * leaves), out = []
  const at = (z, phi) => {
    // phi abre la hoja alrededor del lomo; la inclinación vertical sugiere la perspectiva.
    const g = a + phi, sk = Math.sin(phi) * -.16
    return `matrix(${f(Math.cos(g))} ${f(sk)} 0 1 ${f(z * s)} ${f(-z * rise)})`
  }
  out.push({ k: 'back', m: at(D, 0) })
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1), z = D * (1 - (i + .6) / (n + .2))
    // Al abrir, algunas hojas siguen a la tapa y se quedan en abanico.
    const lag = Math.max(0, Math.min(1, open * 1.9 - (1 - t) * 1.5)), phi = t > .66 ? lag * lag * (.7 + t * 1.15) : 0
    out.push({ k: 'leaf', i, m: at(z, phi), turned: phi > Math.PI / 2 - a })
  }
  const phi = open * 2.5
  const front = { k: 'front', m: at(0, phi), turned: phi > Math.PI / 2 - a }
  // Las hojas vueltas quedan detrás en orden inverso, y la tapa abierta debajo de todas ellas.
  const still = out.filter(l => !l.turned), gone = out.filter(l => l.turned).reverse()
  return front.turned ? [...still, front, ...gone] : [...still, ...gone, front]
}
