// La torre: un estante gigante en tres dimensiones con miles de libros. La cámara vuela de un compartimento a otro
// según `go(p)`, donde p es la parada (0, 1, 2…) y sus decimales el camino entre dos.
import * as T from 'three'
import { hash } from './format.js'

export const LIBROS = [['Don Quijote', 'Miguel de Cervantes', 'En un lugar de la Mancha, de cuyo nombre no quiero acordarme…'], ['Niebla', 'Miguel de Unamuno'], ['Emma', 'Jane Austen'], ['Drácula', 'Bram Stoker'], ['Marianela', 'Benito Pérez Galdós'], ['Frankenstein', 'Mary Shelley'], ['Moby Dick', 'Herman Melville', 'Llamadme Ismael.'], ['Doña Bárbara', 'Rómulo Gallegos'], ['Persuasión', 'Jane Austen'], ['Azul', 'Rubén Darío'], ['María', 'Jorge Isaacs'], ['La Regenta', 'Leopoldo Alas, Clarín', 'La heroica ciudad dormía la siesta.'], ['Martín Rivas', 'Alberto Blest Gana'], ['Cumbres Borrascosas', 'Emily Brontë'], ['Los pazos de Ulloa', 'Emilia Pardo Bazán'], ['El matadero', 'Esteban Echeverría'], ['Jane Eyre', 'Charlotte Brontë'], ['Walden', 'Henry David Thoreau'], ['Fortunata y Jacinta', 'Benito Pérez Galdós'], ['Tristana', 'Benito Pérez Galdós'], ['La vorágine', 'José Eustasio Rivera'], ['Mujercitas', 'Louisa May Alcott'], ['El jugador', 'Fiódor Dostoyevski'], ['Ana Karenina', 'León Tolstói', 'Todas las familias felices se parecen unas a otras.'], ['Cándido', 'Voltaire'], ['Pepita Jiménez', 'Juan Valera'], ['La isla del tesoro', 'Robert Louis Stevenson'], ['Orgullo y prejuicio', 'Jane Austen'], ['Los miserables', 'Victor Hugo'], ['El Lazarillo', 'Anónimo'], ['Bola de sebo', 'Guy de Maupassant'], ['Ivanhoe', 'Walter Scott'], ['Germinal', 'Émile Zola'], ['Oliver Twist', 'Charles Dickens'], ['La Celestina', 'Fernando de Rojas'], ['El gato negro', 'Edgar Allan Poe'], ['Martín Fierro', 'José Hernández'], ['Madame Bovary', 'Gustave Flaubert'], ['Crimen y castigo', 'Fiódor Dostoyevski'], ['La Odisea', 'Homero'], ['Hamlet', 'William Shakespeare'], ['Rimas', 'Gustavo Adolfo Bécquer'], ['Facundo', 'Domingo F. Sarmiento'], ['Aves sin nido', 'Clorinda Matto de Turner'], ['Sab', 'Gertrudis Gómez de Avellaneda'], ['Cecilia Valdés', 'Cirilo Villaverde'], ['Middlemarch', 'George Eliot'], ['La dama de blanco', 'Wilkie Collins'], ['Veinte mil leguas', 'Julio Verne'], ['Bartleby', 'Herman Melville'], ['La letra escarlata', 'Nathaniel Hawthorne'], ['Alicia', 'Lewis Carroll'], ['Peter Pan', 'J. M. Barrie'], ['Pinocho', 'Carlo Collodi'], ['Decamerón', 'Giovanni Boccaccio'], ['La Eneida', 'Virgilio'], ['Fausto', 'Goethe'], ['Werther', 'Goethe'], ['El sombrero de tres picos', 'Pedro Antonio de Alarcón'], ['Almas muertas', 'Nikolái Gógol'], ['La metamorfosis', 'Franz Kafka'], ['El retrato de Dorian Gray', 'Oscar Wilde'], ['Tom Sawyer', 'Mark Twain'], ['Colmillo blanco', 'Jack London']]
export const TELAS = ['#ef4a2d', '#ff8fa8', '#ffc53d', '#2f55e8', '#0f7a55', '#fff1dc', '#6b1d4e', '#ff7a2f', '#9fc4ff', '#1d2a5e', '#b7dd7a', '#c9246b', '#f7b7c9', '#38a3a5']
const FONDOS = ['#ffb3c4', '#ff6a48', '#ffd257', '#4a6cf5', '#1c9068', '#8b2c66', '#ffd9c2', '#a9caff']
const W = 4.4, H = 3, D = 1.35, B = .15, COLS = 9, ROWS = 9
const TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => t * t * t * (t * (6 * t - 15) + 10)
const FONT = '"Bricolage Grotesque Variable", system-ui, sans-serif'
const at = (c, r) => new T.Vector3((c - 4) * W, (r - 4) * H, 0)
// Dónde vive cada escena de la portada [columna, fila]
const PLACE = { sync: [2, 5], meta: [6, 5], libro: [6, 2], amigos: [3, 4], anio: [1, 2] }
/** ang: giro lateral y altura de la cámara. dist: ancho de compartimentos a la vista. */
const STOPS = [{ to: [4, 4], ang: [-.5, .12], wide: 9.9, far: true }, { to: PLACE.sync, ang: [.3, .1], wide: 1.16 }, { to: PLACE.meta, ang: [-.32, .06], wide: 1.12 }, { to: PLACE.libro, ang: [.12, .5], wide: 1.12 }, { to: PLACE.amigos, ang: [-.34, -.02], wide: 1.12 }, { to: PLACE.anio, ang: [.42, .14], wide: 1.2 }, { to: [4, 4], ang: [.42, -.3], wide: 10.6, far: true, end: true }]
const lum = c => .3 * c.r + .59 * c.g + .11 * c.b

function rounded(w, h, r) { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s }
const slab = (w, h, d, r = .06) => new T.ExtrudeGeometry(rounded(w, h, r), { depth: d, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 8 })
function arch() { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(0, 120); s.lineTo(46, 120); s.absarc(46, 76, 44, Math.PI / 2, 0, true); s.lineTo(90, 0); s.lineTo(62, 0); s.lineTo(62, 74); s.absarc(44, 74, 18, 0, Math.PI / 2, false); s.lineTo(28, 92); s.lineTo(28, 0); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: 42, bevelEnabled: true, bevelSize: 2, bevelThickness: 2, bevelSegments: 3, curveSegments: 20 }); g.translate(-45, 0, -21); return g }
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
const tex = (c, aniso = 4) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t }
function wrap(g, text, max) { const out = []; let line = ''; for (const w of text.split(' ')) { const n = line ? line + ' ' + w : w; if (g.measureText(n).width > max && line) { out.push(line); line = w } else line = n } return [...out, line] }
/** Una portada dibujada: color, título enorme y una forma propia de cada libro. */
export function portada([title, author], color, s = 512) {
  const c = canvas(s, s * 1.5), g = c.getContext('2d'), h = hash(title), other = TELAS[(TELAS.indexOf(color) + 3 + h % 7) % TELAS.length], ink = lum(new T.Color(color)) > .33 ? '#2b0b22' : '#fff3e2'
  g.scale(s / 512, s / 512); g.fillStyle = color; g.fillRect(0, 0, 512, 768); g.fillStyle = other
  const k = h % 5
  if (k === 0) { g.beginPath(); g.arc(120 + h % 270, 560, 190, 0, TAU); g.fill() } else if (k === 1) for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(256, 768, 330 - i * 54, 0, TAU); g.fillStyle = i % 2 ? color : other; g.fill() }
  else if (k === 2) for (let i = 0; i < 5; i++) g.fillRect(40 + i * 90, 700 - (h >>> i * 3) % 7 * 40 - 60, 62, 800)
  else if (k === 3) for (let i = 0; i < 3; i++) { g.beginPath(); g.roundRect(56 + i * 140, 480 + i % 2 * 40, 120, 400, 60); g.fill() } else { g.beginPath(); g.moveTo(0, 768); g.lineTo(512, 400); g.lineTo(512, 768); g.fill() }
  g.fillStyle = ink; g.textBaseline = 'top'; let size = 104, lines; do { g.font = `800 ${size}px ${FONT}`; lines = wrap(g, title, 430); size -= 6 } while (size > 40 && (lines.length > 3 || lines.some(l => g.measureText(l).width > 436)))
  lines.forEach((l, i) => g.fillText(l, 38, 40 + i * (size + 6) * .95)); g.font = `600 30px ${FONT}`; g.fillText(author ?? '', 40, 62 + lines.length * (size + 6) * .95)
  return c
}
function atlas(small) {
  const k = small ? .6 : 1, c = canvas(1408 * k, 2816 * k), g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#000'; g.fillRect(0, 0, 1408, 2816); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'
  LIBROS.forEach(([t], i) => { let s = 60; do g.font = `750 ${s}px ${FONT}`; while (g.measureText(t).width > 330 && --s > 22); g.fillText(t, (i % 2 + .5) * 704, (Math.floor(i / 2) + .54) * 88) })
  const t = new T.CanvasTexture(c); t.anisotropy = 8; return t
}

export function torre(el, { still = false, small = false, only = null, onpick = () => {}, onhover = () => {} } = {}) {
  const gl = new T.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 500)
  gl.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 1.75)); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false
  const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .72, ...o }), trash = [], mesh = (g, m, p, cast = true) => { const x = new T.Mesh(g, m); if (p) x.position.set(...p); x.castShadow = cast; x.receiveShadow = true; return x }
  const DAY = new T.Color('#ffc6d3'), NIGHT = new T.Color('#210a24'); scene.background = DAY.clone(); scene.fog = new T.Fog(DAY.clone(), 150, 400)
  const hemi = new T.HemisphereLight('#fff6ee', '#ff9a86', 1.9), sun = new T.DirectionalLight('#fff0dc', 2.5); sun.position.set(-16, 22, 34); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 18, bottom: -18, near: 5, far: 90 }); sun.shadow.normalBias = .04; sun.shadow.radius = 3
  const lamp = new T.PointLight('#ffb35c', 0, 22, 1.4); scene.add(hemi, sun, lamp)
  const u = { uP: { value: new T.Vector3(99, 99, 0) }, uA: { value: 0 }, uIn: { value: still ? 9 : 0 }, uMap: { value: atlas(small) } }

  // ---------- el mueble ----------
  const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), E = new T.Euler(), C = new T.Color()
  const put = (im, i, x, y, z, sx, sy, sz, rz = 0) => im.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, 0, rz)), S.set(sx, sy, sz)))
  const box = new T.BoxGeometry(1, 1, 1), wood = new T.InstancedMesh(box, std('#ffffff', { roughness: .5 }), (ROWS + 1) + (COLS + 1)); let n = 0
  for (let r = 0; r <= ROWS; r++) { put(wood, n, 0, (r - 4.5) * H, 0, COLS * W + B, B, D); wood.setColorAt(n++, C.set('#ef4a2d')) }
  for (let c = 0; c <= COLS; c++) { put(wood, n, (c - 4.5) * W, 0, 0, B, ROWS * H, D - .01); wood.setColorAt(n++, C.set('#ef4a2d')) }
  const back = new T.InstancedMesh(box, std('#ffffff', { roughness: .95 }), COLS * ROWS); n = 0
  const tone = (c, r) => FONDOS[(c * 3 + r * 5 + (c * r) % 3) % FONDOS.length]
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const p = at(c, r); put(back, n, p.x, p.y, -D / 2, W, H, .06); back.setColorAt(n++, C.set(tone(c, r))) }
  for (const m of [wood, back]) { m.castShadow = m === wood; m.receiveShadow = true; scene.add(m) }

  // ---------- los libros ----------
  const taken = new Set(Object.values(PLACE).map(p => p.join())), spots = [], objs = []
  const list = [], floor = -H / 2 + B / 2
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (taken.has(c + ',' + r)) continue
    const p = at(c, r), h0 = hash(`c${c}r${r}`), room = W - B - .12, use = h0 % 5 === 0 ? .42 : h0 % 5 === 1 ? .62 : h0 % 7 === 2 ? .74 : 1; let x = p.x - room / 2, i = 0; const end = x + room * use
    while (true) { const h = hash(`${c}.${r}.${i++}`), w = .15 + (h % 100) / 100 * .24, hh = 1.72 + (h >>> 7) % 100 / 100 * .82; if (x + w > end) break; list.push({ x: x + w / 2, y: p.y + floor + hh / 2, w, h: hh, t: (h >>> 3) % 64, c: TELAS[(h >>> 11) % TELAS.length], z: .1 - (h >>> 17) % 10 / 60 }); x += w + .012 }
    if (use < 1) { const w0 = .24, hh = 2.05, a = .17; list.push({ x: x + hh / 2 * Math.sin(a) + w0 / 2 + .02, y: p.y + floor + hh / 2 * Math.cos(a) + w0 / 2 * Math.sin(a), w: w0, h: hh, t: h0 % 64, c: TELAS[h0 % TELAS.length], z: .05, rz: a }); spots.push([p, x + .85, p.x + room / 2, h0]) }
  }
  const pages = std('#ffffff', { roughness: .68 }), books = new T.InstancedMesh(box.clone(), pages, list.length), slot = new Float32Array(list.length)
  const wave = m => { m.onBeforeCompile = s => { Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uP; uniform float uA, uIn; attribute float aSlot; varying vec3 vN0; varying vec2 vU0; varying float vSlot, vR;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = instanceMatrix[3].xyz; float sz = max(length(instanceMatrix[2].xyz), .001); vec2 dd = ip.xy - uP.xy; float near = exp(-dot(dd, dd) * 1.5) * uA;
      float late = clamp(uIn * 1.6 - length(ip.xy) * .055 - fract(ip.x * 3.7) * .25, 0., 1.); late = 1. - pow(1. - late, 4.);
      transformed.z += (near * .62 + (1. - late) * 9.) / sz; transformed *= mix(.001, 1., step(.002, late)); vN0 = normal; vU0 = uv; vSlot = aSlot; vR = length(instanceMatrix[1].xyz) / max(length(instanceMatrix[0].xyz), .001);`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMap; varying vec3 vN0; varying vec2 vU0; varying float vSlot, vR;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 base = diffuseColor.rgb; float slot = floor(vSlot + .5); float light = dot(base, vec3(.3, .59, .11)); vec3 ink = light > .3 ? vec3(.03, .003, .018) : vec3(1., .88, .72);
      if (vN0.z > .5) { float x = clamp((vU0.y - .5) * vR / 8. + .5, .01, .99), col = mod(slot, 2.), row = floor(slot / 2.);
        float m = texture2D(uMap, vec2((col + x) / 2., 1. - (row + clamp(vU0.x, .03, .97)) / 32.)).r; float kind = mod(slot, 4.), e = min(vU0.y, 1. - vU0.y);
        float band = kind < 1. ? step(.05, e) * step(e, .075) : kind < 2. ? step(e, .1) : kind < 3. ? step(.9, vU0.y) : 0.; diffuseColor.rgb = mix(base, ink, max(m, band * .85)); diffuseColor.rgb *= .8 + .2 * smoothstep(0., .22, vU0.x) * smoothstep(1., .78, vU0.x); }
      else if (abs(vN0.y) > .5) diffuseColor.rgb = vec3(.94, .85, .7) * (.86 + .14 * step(.5, fract(vU0.x * 9.)));`) }; return m }
  wave(pages); list.forEach((b, i) => { put(books, i, b.x, b.y, b.z, b.w, b.h, 1, -(b.rz ?? 0)); books.setColorAt(i, C.set(b.c)); slot[i] = b.t })
  books.geometry.setAttribute('aSlot', new T.InstancedBufferAttribute(slot, 1)); books.castShadow = books.receiveShadow = true; books.frustumCulled = false; scene.add(books); books.computeBoundingSphere()

  // ---------- objetos ----------
  const N = arch(), ball = new T.SphereGeometry(1, 32, 20), group = (p, ...x) => { const g = new T.Group(); g.position.copy(p); if (x.length) g.add(...x); scene.add(g); return g }
  const cat = () => { const f = std('#2b0b22', { roughness: .9 }), g = new T.Group(), b = mesh(ball, f, [0, .34, 0]); b.scale.set(.62, .36, .38); const hd = mesh(ball, f, [-.52, .5, .16]); hd.scale.setScalar(.27); g.add(b, hd); for (const s of [-1, 1]) { const e = mesh(new T.ConeGeometry(.09, .2, 4), f, [-.52 + s * .14, .77, .16]); g.add(e, mesh(new T.SphereGeometry(.032, 10, 8), new T.MeshBasicMaterial({ color: '#ffd257' }), [-.52 + s * .1, .54, .41], false)) }
    const tail = mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[.5, .3, 0], [.85, .16, .16], [.72, .1, .42], [.3, .1, .5]].map(a => new T.Vector3(...a))), 24, .075, 10), f); g.add(tail); return g }
  const plant = () => { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(.3, .22, .5, 28), std('#ffc53d'), [0, .25, 0])); for (let i = 0; i < 9; i++) { const l = mesh(ball, std(i % 2 ? '#0f7a55' : '#38a36f')), a = i / 9 * TAU; l.scale.set(.1, .5, .04); l.position.set(Math.cos(a) * .24, .85 + i % 3 * .14, Math.sin(a) * .2); l.rotation.set(Math.sin(a) * .5, -a, -Math.cos(a) * .55); g.add(l) } return g }
  const globe = () => { const g = new T.Group(), s = mesh(ball, std('#2f55e8', { roughness: .4 }), [0, .95, 0]); s.scale.setScalar(.58); for (let i = 0; i < 9; i++) { const l = mesh(ball, std('#b7dd7a')), a = i * 2.4, y = Math.sin(i * 1.7) * .7, q = Math.sqrt(1 - y * y); l.position.set(Math.cos(a) * q * .9, y * .9, Math.sin(a) * q * .9); l.scale.set(.34, .28, .34).multiplyScalar(.7 + i % 3 * .3); l.scale.multiplyScalar(.75); s.add(l) } g.add(s, mesh(new T.CylinderGeometry(.06, .06, .4, 12), std('#ffc53d'), [0, .3, 0]), mesh(new T.CylinderGeometry(.3, .34, .1, 32), std('#ffc53d'), [0, .05, 0])); g.userData.spin = s; return g }
  const nnn = () => { const g = new T.Group(); ['#ffc53d', '#fff1dc', '#2f55e8'].forEach((c, i) => { const m = mesh(N, std(c, { roughness: .45 }), [(i - 1) * .74, 0, 0]); m.scale.setScalar(.0072); g.add(m) }); return g }
  const shade = std('#ffd257', { emissive: '#ff9a2f', emissiveIntensity: .12, side: T.DoubleSide }), light = () => { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(.34, .38, .1, 32), std('#2f55e8'), [0, .05, 0]), mesh(new T.CylinderGeometry(.045, .045, 1.2, 12), std('#2f55e8'), [0, .65, 0]), mesh(new T.CylinderGeometry(.26, .58, .62, 36, 1, true), shade, [0, 1.45, 0])); return g }
  const make = [cat, plant, globe, nnn, light], names = ['gato', 'planta', 'globo', 'nnn', 'lampara']; let kind = 0
  for (const [p, a, b] of spots.sort((x, y) => y[2] - y[1] - x[2] + x[1])) { const w = b - a; if (w < 1.15) continue; let k = kind++ % 5; if (k === 3 && w < 2.3) k = kind++ % 5; const g = make[k](); g.position.set((a + b) / 2, p.y + floor, .12); g.userData.name = names[k]; g.userData.y = g.position.y; scene.add(g); objs.push(g) }
  const lampObj = objs.filter(o => o.userData.name === 'lampara').sort((a, b) => a.position.length() - b.position.length())[0]; if (lampObj) lamp.position.copy(lampObj.position).add(new T.Vector3(0, 1.4, 1.4))

  // ---------- 1. dispositivos ----------
  const place = k => { const p = at(...PLACE[k]); p.y += floor; return p }
  const NUEVOS = [['Rayuela', 'Julio Cortázar'], ['Platero y yo', 'Juan Ramón Jiménez'], ['Ficciones', 'Jorge Luis Borges'], ['Pedro Páramo', 'Juan Rulfo']], TONO = ['#ef4a2d', '#ffc53d', '#2f55e8', '#0f7a55'], art = NUEVOS.map((b, i) => portada(b, TONO[i], small ? 256 : 384)), covers = art.map(c => tex(c, 8))
  const screen = (w, h, cols) => { const c = canvas(w, h), g = c.getContext('2d'), t = tex(c, 8); const draw = m => { g.fillStyle = '#fff1dc'; g.fillRect(0, 0, w, h); const pad = w * .06, cw = (w - pad * (cols + 1)) / cols; for (let i = 0; i < Math.max(m, cols * (h > w ? 2 : 1)); i++) { const x = pad + i % cols * (cw + pad), y = pad + Math.floor(i / cols) * (cw * 1.5 + pad); if (i < m) g.drawImage(art[i], x, y, cw, cw * 1.5); else { g.fillStyle = '#f3d9c4'; g.beginPath(); g.roundRect(x, y, cw, cw * 1.5, 8); g.fill() } } t.needsUpdate = true }; return { t, draw } }
  const scr = [screen(320, 640, 2), screen(960, 600, 4), screen(600, 800, 2)], glass = i => new T.MeshBasicMaterial({ map: scr[i].t, toneMapped: false }), dark = std('#2b0b22', { roughness: .35 })
  const dev = (w, h, i, x, z, ry, lift = 0) => { const g = new T.Group(); g.add(mesh(slab(w, h, .07, .09), dark, [0, h / 2 + lift, 0]), mesh(new T.PlaneGeometry(w - .12, h - .12), glass(i), [0, h / 2 + lift, .084], false)); g.position.set(x, .02, z); g.rotation.set(-.13, ry, 0); return g }
  const base = mesh(slab(2.05, 1.1, .05, .08), std('#6b1d4e', { roughness: .4 })); base.rotation.x = -Math.PI / 2; base.position.set(.02, .01, .66)
  const DEV = [dev(.62, 1.22, 0, -1.55, .3, .28), dev(1.98, 1.28, 1, .02, .02, 0, .04), dev(.96, 1.3, 2, 1.6, .22, -.3)]; const devs = group(place('sync'), ...DEV, base); let have = 1; scr.forEach(s => s.draw(1))
  const fly = mesh(box, new T.MeshStandardMaterial({ map: covers[1] })); fly.visible = false; devs.add(fly); let flight = null

  // ---------- 2. la meta ----------
  const metaG = group(place('meta')), YEAR = Array.from({ length: 49 }, (_, i) => { const b = LIBROS[(i * 7) % 64], m = mesh(box, null), h = 1.5 + hash(b[0]) % 90 / 100; const c = TELAS[(i * 5 + (i >>> 2)) % TELAS.length]; const cv = canvas(96, 640), g = cv.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 96, 640); g.fillStyle = lum(new T.Color(c)) > .3 ? '#2b0b22' : '#fff3e2'; g.fillRect(0, i % 3 ? 24 : 560, 96, 14); if (i % 2) g.fillRect(0, 600, 96, 14); g.translate(50, 310); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 58; do g.font = `750 ${fs}px ${FONT}`; while (g.measureText(b[0]).width > 480 && --fs > 20); g.fillText(b[0], 0, 0)
    const side = std(c), top = std('#f4e3c6'); m.material = [side, side, top, top, std('#fff', { map: tex(cv, 8) }), side]; m.userData = { h, v: 0, a: 0, on: false, wait: 0 }; m.visible = false; metaG.add(m); return m })
  let want = 0; const layout = () => { const w = Math.min(.3, (W - .5) / Math.max(1, want)); YEAR.forEach((m, i) => { m.userData.w = w - .012; m.userData.x = -(W - .5) / 2 + w * (i + .5) }) }
  // ---------- 3. el libro abierto ----------
  const bookG = group(place('libro').add(new T.Vector3(0, .5, .1))), paper = std('#fff6e6', { roughness: .95, side: T.DoubleSide }), text = side => { const c = canvas(640, 800), g = c.getContext('2d'); g.fillStyle = '#fff6e6'; g.fillRect(0, 0, 640, 800); g.fillStyle = '#4a1735'; g.font = `400 27px "Literata Variable", Georgia, serif`; const q = 'En un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha mucho tiempo que vivía un hidalgo de los de lanza en astillero, adarga antigua, rocín flaco y galgo corredor. Una olla de algo más vaca que carnero, salpicón las más noches, duelos y quebrantos los sábados, lentejas los viernes, algún palomino de añadidura los domingos, consumían las tres partes de su hacienda.'
    wrap(g, side ? q.slice(178) : q, 500).slice(0, 15).forEach((l, i) => { const w = /hidalgo|astillero/.exec(l); if (w) { const x = 70 + g.measureText(l.slice(0, w.index)).width; g.fillStyle = '#ffc53d'; g.fillRect(x - 4, 88 + i * 44, g.measureText(w[0]).width + 8, 36); g.fillStyle = '#4a1735' } g.fillText(l, 70, 116 + i * 44) }); return new T.MeshStandardMaterial({ map: tex(c, 8), roughness: .95 }) }
  bookG.rotation.x = -.72; for (const s of [0, 1]) { const g = new T.Group(), k = s ? 1 : -1; const cover = mesh(box, std('#ef4a2d'), [k * .84, 0, -.12]); cover.scale.set(1.7, 2.12, .05); const block = mesh(box, paper, [k * .8, 0, 0]); block.scale.set(1.58, 2, .2); const pg = mesh(new T.PlaneGeometry(1.58, 1.98), text(s), [k * .8, 0, .103], false); g.add(cover, block, pg); g.rotation.y = -k * .13; bookG.add(g) }
  const leaf = new T.PlaneGeometry(1.56, 1.96, 14, 1); leaf.translate(.78, 0, 0); const flat = leaf.attributes.position.array.slice(), leafM = mesh(leaf, paper, [0, 0, .13], false); bookG.add(leafM)
  // ---------- 4. los amigos: cada quien sentado en lo que lleva leído ----------
  const palG = group(place('amigos')), pals = [['#ffc53d', '#6b1d4e', 5], ['#9fc4ff', '#ef4a2d', 3], ['#ff8fa8', '#0f7a55', 7]].map(([c, body, k], i) => { const g = new T.Group(); for (let j = 0; j < k; j++) { const h = hash(`p${i}${j}`), b = mesh(box, std(TELAS[h % TELAS.length]), [(h >>> 4) % 10 / 70 - .07, .085 + j * .172, .06]); b.scale.set(1.02 + (h >>> 7) % 10 / 60, .165, .74); b.rotation.y = ((h >>> 9) % 20 - 10) / 90; g.add(b) }
    const y = k * .172, o = new T.Group(); o.position.y = y; const t = mesh(new T.CapsuleGeometry(.2, .26, 8, 20), std(body), [0, .3, 0]); const head = new T.Group(); head.position.y = .74; const f = mesh(ball, std(c)); f.scale.setScalar(.24); head.add(f); for (const s of [-1, 1]) head.add(mesh(new T.SphereGeometry(.026, 10, 8), dark, [s * .08, .03, .228], false)); const hair = mesh(ball, dark, [0, .09, -.03]); hair.scale.set(.255, .2, .245); if (i !== 1) head.add(hair); else { const hat = mesh(new T.ConeGeometry(.23, .3, 24), std('#ffc53d'), [0, .31, 0]); head.add(hat) }
    for (const s of [-1, 1]) { const l = mesh(new T.CapsuleGeometry(.07, .3, 6, 12), std(body), [s * .11, .1, .3]); l.rotation.x = Math.PI / 2; const d = mesh(new T.CapsuleGeometry(.066, .2, 6, 12), std(c), [s * .11, -.06, .48]); o.add(l, d) } const bk = mesh(box, std('#fff1dc'), [0, .36, .34]); bk.scale.set(.34, .24, .05); bk.rotation.x = -.5; o.add(t, head, bk); g.add(o); g.position.set((i - 1) * 1.38, 0, .1); palG.add(g); return { o, head, y } })
  // ---------- 5. un año en 364 cubos ----------
  const cubes = new T.InstancedMesh(box, std('#fff', { roughness: .5 }), 364), yp = at(...PLACE.anio), day = Array.from({ length: 364 }, (_, i) => { const h = hash('n' + i * 7); return h % 100 < 38 + i / 364 * 52 ? .25 + (h >>> 7) % 75 / 100 : 0 }); cubes.receiveShadow = true; cubes.frustumCulled = false; const heat = ['#ffd9c2', '#ffc53d', '#ff7a2f', '#ef4a2d'].map(c => new T.Color(c))
  day.forEach((v, i) => cubes.setColorAt(i, heat[Math.ceil(v * 3)])); scene.add(cubes)
  const ripple = (t, px, py) => { for (let i = 0; i < 364; i++) { const x = (i % 26 - 12.5) * .158, y = (6.5 - Math.floor(i / 26)) * .19, d = Math.hypot(x - px, y - py), z = day[i] * .34 + .08 + Math.exp(-d * d * 4) * .5 + (still ? 0 : Math.sin(t * 1.3 + x * 1.6 + y) * .035); put(cubes, i, yp.x + x, yp.y + y, -.55 + z / 2, .142, .172, z) } cubes.instanceMatrix.needsUpdate = true }

  // ---------- el libro que se saca ----------
  const held = new T.Group(); held.visible = false; const hb = mesh(box, null, null, false), hf = mesh(new T.PlaneGeometry(1.5, 2.25), new T.MeshStandardMaterial({ roughness: .6, map: tex(canvas(4, 4)) }), [0, 0, .171], false), hp = mesh(box, std('#f4e3c6'), [.02, 0, 0], false); hp.scale.set(1.49, 2.19, .28); hb.scale.set(1.5, 2.25, .335); held.add(hb, hf, hp); scene.add(held)
  const hbM = std('#fff'); hb.material = hbM; let hold = null, holdT = 0, rot = { x: 0, y: 0, tx: 0, ty: 0 }

  // ---------- cámara ----------
  let p = 0, goal = 0, w = 1, h = 1, night = 0, nightTo = 0, raf = 0, last = 0, T0 = performance.now(), dead = false, seen = true, mx = 0, my = 0, sx = 0, sy = 0, wantA = 0
  const ndc = new T.Vector2(9, 9), ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 0, 1), -.6), hit = new T.Vector3(), pw = new T.Vector3(99, 99, 0), A = new T.Vector3(), Bv = new T.Vector3()
  const shot = i => { const s = STOPS[i], tall = w / h < .8, t = at(...s.to), vf = Math.tan(cam.fov * Math.PI / 360), hf0 = vf * w / h; let part, ox = 0, oy = 0
    if (only) { part = 1.25; return { t, d: 5 * W / (2 * hf0 * part) + 6, yaw: .5, pitch: .1, ox: 0, oy: 0 } }
    if (s.far) { part = tall ? 1.7 : .62; ox = tall ? 0 : s.end ? .23 : .26; oy = tall ? .3 : 0 } else { part = tall ? .98 : w / h < 1.25 ? .5 : .56; ox = tall ? 0 : .2; oy = tall ? .23 : 0 }
    let d = s.wide * W / (2 * hf0 * part); if (!s.far) { t.y -= .05; t.z = .2; d = Math.max(d, H * 1.12 / (2 * vf * (tall ? .5 : .9))) } else d = Math.max(d, ROWS * H * (tall ? .7 : .86) / (2 * vf)); return { t, d, yaw: s.ang[0] * (tall ? .6 : 1), pitch: s.ang[1], ox, oy } }
  function aim(time) {
    const i = Math.min(STOPS.length - 2, Math.floor(p)), f = p - i, a = shot(i), b = shot(i + 1), e = soft(f), hop = Math.sin(Math.PI * e), g = STOPS[i].far || STOPS[i + 1].far
    A.lerpVectors(a.t, b.t, e); const d = g ? Math.exp(mix(Math.log(a.d), Math.log(b.d), e)) : mix(a.d, b.d, e) + hop * 5, sway = still ? 0 : Math.sin(time * .35) * .015, yaw = mix(a.yaw, b.yaw, e) + sx * (g ? .13 : .09) + sway, pitch = mix(a.pitch, b.pitch, e) + sy * .06
    cam.position.set(A.x + Math.sin(yaw) * Math.cos(pitch) * d, A.y + Math.sin(pitch) * d, A.z + Math.cos(yaw) * Math.cos(pitch) * d); cam.up.set(0, 1, 0); cam.lookAt(A); cam.rotateZ(still || g ? 0 : hop * .07 * Math.sign(a.t.x - b.t.x || 1)); cam.setViewOffset(w, h, -mix(a.ox, b.ox, e) * w, -mix(a.oy, b.oy, e) * h, w, h); cam.updateMatrixWorld()
  }
  const bob = (o, t) => { const j = o.userData.jump; if (j === undefined) return; const x = (t - j) / .7; if (x > 1) { o.userData.jump = undefined; o.position.y = o.userData.y; o.rotation.y = 0 } else { o.position.y = o.userData.y + Math.sin(Math.PI * x) * .4; o.rotation.y = soft(x) * TAU } }
  function frame(now) {
    raf = 0; if (dead) return
    const dt = cl((now - last) / 1000, .004, .05), t = (now - T0) / 1000; last = now
    if (still) p = Math.round(goal); else { const v = (goal - p) * (1 - Math.exp(-dt * 5)); p += cl(v, -dt * 1.5, dt * 1.5); if (Math.abs(goal - p) < .0002) p = goal }
    sx += (mx - sx) * (1 - Math.exp(-dt * 3)); sy += (my - sy) * (1 - Math.exp(-dt * 3)); aim(t)
    ray.setFromCamera(ndc, cam); if (ray.ray.intersectPlane(plane, hit)) pw.lerp(hit, 1 - Math.exp(-dt * 11)); u.uP.value.copy(pw); u.uA.value += ((hold ? 0 : wantA) - u.uA.value) * (1 - Math.exp(-dt * 6)); u.uIn.value = Math.min(9, u.uIn.value + dt * .75)
    night += (nightTo - night) * (1 - Math.exp(-dt * 3)); hemi.intensity = mix(1.9, .75, night); sun.intensity = mix(2.5, .35, night); lamp.intensity = night * 90; shade.emissiveIntensity = mix(.12, 2.4, night); scene.background.lerpColors(DAY, NIGHT, night); scene.fog.color.copy(scene.background)
    for (const o of objs) { bob(o, t); if (o.userData.spin && !still) o.userData.spin.rotation.y = t * .3 }
    // Los libros del año caen con peso y rebotan un poco.
    if (Math.abs(p - 2) < 1.05) for (const m of YEAR) { const d = m.userData; if (d.on && d.wait > 0) { d.wait -= dt; continue } const to = d.on ? 1 : 0; d.v += ((to - d.a) * 170 - d.v * 17) * dt; d.a = still ? to : d.a + d.v * dt; m.visible = d.a > .01; if (m.visible) { m.scale.set(mix(m.scale.x, d.w, .2), d.h, 1); m.position.set(mix(m.position.x || d.x, d.x, .2), d.h / 2 + (1 - d.a) * .5, .05 + (1 - d.a) * 2.4); m.rotation.x = (1 - d.a) * .7 } }
    if (flight) { const x = (flight.t += dt) / .75, leg = Math.floor(x), e = soft(cl(x - leg)); if (leg > 1) { flight = null; fly.visible = false } else { if (leg !== flight.leg) { flight.leg = leg; scr[leg].draw(have) } const a = DEV[leg].position, b = DEV[leg + 1].position; fly.position.set(mix(a.x, b.x, e), .8 + Math.sin(Math.PI * e) * .75, .5 + Math.sin(Math.PI * e) * .7); fly.rotation.y = e * TAU; fly.scale.set(.42, .63, .07) } if (!flight) scr[2].draw(have) }
    if (Math.abs(p - 3) < 1.05) { const s = still ? .3 : t % 5 / 1.7, ang = Math.PI * soft(cl(s)), bend = Math.sin(ang) * .55, a = leaf.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const x = flat[i], k = ang + bend * (x / 1.56 - .5); a[i] = Math.cos(k) * x; a[i + 2] = Math.sin(k) * x } leaf.attributes.position.needsUpdate = true; leaf.computeVertexNormals(); leafM.visible = s < 1 }
    if (Math.abs(p - 4) < 1.05) pals.forEach((x, i) => { if (!still) x.o.position.y = x.y + Math.abs(Math.sin(t * 1.6 + i * 1.9)) * .03; x.head.rotation.y += (cl(sx * 1.1 - (i - 1) * .3, -.9, .9) - x.head.rotation.y) * .1; x.head.rotation.x += (cl(-sy * .6, -.4, .4) - x.head.rotation.x) * .1 })
    if (Math.abs(p - 5) < 1.05 || p < .1 && t < 1) ripple(t, wantA ? pw.x - yp.x : 99, pw.y - yp.y)
    if (hold) { holdT = cl(holdT + (hold.out ? -dt * 1.9 : dt * 1.35)); const e = still ? hold.out ? 0 : 1 : soft(holdT); rot.x += (rot.tx - rot.x) * .14; rot.y += (rot.ty - rot.y) * .14; const tall = w / h < .8, dist = tall ? 8.4 : 7; cam.getWorldDirection(Bv); A.copy(cam.position).addScaledVector(Bv, dist); held.position.lerpVectors(hold.from, A, e); held.position.z += Math.sin(Math.PI * e) * 1.2 * (1 - e); Q.setFromEuler(E.set(rot.x, rot.y - .35 + (still ? 0 : Math.sin(t) * .05), 0)); Q.premultiply(cam.quaternion); held.quaternion.setFromEuler(E.set(0, Math.PI / 2, 0)).slerp(Q, e); held.scale.setScalar(mix(.9, 1, e));
      if (hold.out && holdT <= 0) { restore(hold.i); hold = null; held.visible = false } }
    gl.render(scene, cam); if (seen && !document.hidden) raf = requestAnimationFrame(frame)
  }
  const run = () => { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(frame) } }
  const restore = i => { const b = list[i]; put(books, i, b.x, b.y, b.z, b.w, b.h, 1, -(b.rz ?? 0)); books.instanceMatrix.needsUpdate = true }
  const pointer = e => { const r = el.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); mx = ndc.x; my = ndc.y }
  const find = () => { ray.setFromCamera(ndc, cam); const o = ray.intersectObjects(objs, true)[0], b = ray.intersectObject(books)[0]; if (o && (!b || o.distance < b.distance + .4)) { let g = o.object; while (!objs.includes(g)) g = g.parent; return { obj: g } } return b ? { i: b.instanceId } : null }
  const api = {
    go: v => { goal = cl(v, 0, STOPS.length - 1); run() },
    get p() { return p },
    move(e) { pointer(e); wantA = e.pointerType === 'mouse' ? 1 : wantA; if (!hold && e.pointerType === 'mouse') { const f = find(); onhover(f ? f.obj ? f.obj.userData.name : LIBROS[list[f.i].t][0] : null) } },
    leave() { mx = my = 0; wantA = 0 },
    click(e) { pointer(e); if (hold) return api.back(); const f = find(); if (!f) return; if (f.obj) { f.obj.userData.jump = (performance.now() - T0) / 1000; onpick({ thing: f.obj.userData.name }); return }
      const b = list[f.i], info = LIBROS[b.t]; hf.material.map?.dispose(); hf.material.map = tex(portada(info, b.c), 8); hf.material.needsUpdate = true; hbM.color.set(b.c); hold = { i: f.i, from: new T.Vector3(b.x, b.y, .9), out: false }; holdT = 0; rot = { x: 0, y: 0, tx: 0, ty: 0 }; held.visible = true; put(books, f.i, 0, 0, -50, .001, .001, .001); books.instanceMatrix.needsUpdate = true; onpick({ title: info[0], author: info[1], line: info[2] }) },
    turn(dx, dy) { if (hold) { rot.ty += dx * .009; rot.tx = cl(rot.tx + dy * .007, -.9, .9) } }, get holding() { return !!hold && !hold.out },
    back() { if (hold && !hold.out) { hold.out = true; rot.ty = Math.round(rot.ty / TAU) * TAU; onpick(null) } },
    night: v => { nightTo = v ? 1 : 0; run() },
    year(m) { YEAR.forEach((x, i) => { const on = i < m; if (on && !x.userData.on) x.userData.wait = Math.max(0, i - want) * .022; x.userData.on = on }); want = m; layout(); YEAR.forEach(x => { if (!x.visible) { x.position.x = x.userData.x; x.scale.x = x.userData.w } }); run() },
    send() { if (flight) return have; if (have >= 4) { have = 1; scr.forEach(s => s.draw(1)); return have } fly.material.dispose(); fly.material = new T.MeshStandardMaterial({ map: covers[have] }); have++; scr[0].draw(have); if (still) scr.forEach(s => s.draw(have)); else { flight = { t: 0, leg: 0 }; fly.visible = true } return have },
    size() { w = el.clientWidth || 1; h = el.clientHeight || 1; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); run() },
    dispose() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', run); scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose?.() } }); u.uMap.value.dispose(); covers.forEach(c => c.dispose()); gl.dispose() },
  }
  const ro = new ResizeObserver(api.size), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) run() }); ro.observe(el); io.observe(el); document.addEventListener('visibilitychange', run)
  api.size(); layout(); ripple(0, 99, 99); aim(0); YEAR.forEach(m => { m.visible = true; m.position.set(0, 1, 0); m.scale.setScalar(.01) }); u.uIn.value = 9; fly.visible = held.visible = true; held.position.copy(at(4, 4)); gl.shadowMap.needsUpdate = true; gl.render(scene, cam); fly.visible = held.visible = false; u.uIn.value = still ? 9 : 0; YEAR.forEach(m => { m.visible = false }); T0 = performance.now(); run()
  if (import.meta.env.DEV || globalThis.__torre) globalThis.__t = { api, get list() { return list }, scene }
  return api
}
