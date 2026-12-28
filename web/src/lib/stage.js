// Los tres tomos en tres dimensiones. Dibuja solo cuando algo se mueve: en reposo no gasta batería.
import { BoxGeometry, CanvasTexture, Color, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight, Mesh, MeshStandardMaterial, NoToneMapping, Path, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Raycaster, RepeatWrapping, Scene, ShadowMaterial, Shape, ShapeGeometry, SRGBColorSpace, Vector2, WebGLRenderer, DoubleSide } from 'three'

const GAP = 122, MAX = 46
function nShape(i = 0) {
  const s = new Shape()
  s.moveTo(i, i * .4); s.lineTo(i, 120 - i); s.lineTo(46, 120 - i); s.absarc(46, 76, 44 - i, Math.PI / 2, 0, true); s.lineTo(90 - i, i * .4); s.lineTo(62 + i, i * .4)
  s.lineTo(62 + i, 74); s.absarc(44, 74, 18 + i, 0, Math.PI / 2, false); s.lineTo(28 - i, 92 + i); s.lineTo(28 - i, i * .4); s.closePath()
  return s
}
const poly = pts => { const s = new Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s }
const ringShape = x => { const s = new Shape(); s.absarc(x + 60, 60, 60, 0, Math.PI * 2); const h = new Path(); h.absarc(x + 60, 60, 32, 0, Math.PI * 2, true); s.holes.push(h); return s }
const LETTERS = [poly([[0, 0], [0, 184], [28, 184], [28, 0]]), ringShape(0), ringShape(132), ringShape(264), poly([[398, 0], [398, 184], [426, 184], [426, 0]]), poly([[424, 46], [464, 120], [500, 120], [462, 62], [502, 0], [466, 0], [424, 50]])]

function stripes() {
  const c = Object.assign(document.createElement('canvas'), { width: 4, height: 64 }), x = c.getContext('2d')
  x.fillStyle = '#fbf1e4'; x.fillRect(0, 0, 4, 64)
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 3 ? '#e3d2c4' : '#cdb8ae'; x.fillRect(0, i * 8, 4, 2.5) }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(.02, .11); t.colorSpace = SRGBColorSpace; t.anisotropy = 8
  return t
}

/**
 * opts: { word } añade «book» junto a los tomos.
 * El estado se cambia con set(); todo se acerca a su destino con suavidad.
 */
export function stage(canvas, { word = false, onpick, calm = false } = {}) {
  const gl = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  gl.shadowMap.enabled = true; gl.shadowMap.type = PCFShadowMap; gl.toneMapping = NoToneMapping
  const scene = new Scene(), cam = new PerspectiveCamera(24, 1, 10, 9000)
  const hemi = new HemisphereLight('#ffffff', '#e8b9a4', 1.9), sun = new DirectionalLight('#fff', 2.4), lamp = new PointLight('#ffb36b', 0, 1400, 1.1)
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .8
  Object.assign(sun.shadow.camera, { left: -900, right: 900, top: 620, bottom: -420, near: 10, far: 3400 })
  const floor = new Mesh(new PlaneGeometry(7000, 7000), new ShadowMaterial({ opacity: .22 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true
  scene.add(hemi, sun, sun.target, lamp, floor)

  const coverGeo = new ExtrudeGeometry(nShape(1), { depth: 2.4, bevelThickness: 1, bevelSize: 1, bevelSegments: 3, curveSegments: 28 })
  const pageGeo = new ExtrudeGeometry(nShape(3.4), { depth: 1, bevelEnabled: false, curveSegments: 28 }), leafGeo = new ShapeGeometry(nShape(3.4), 20)
  const spineGeo = new BoxGeometry(3.4, 120, 1)
  const paper = new MeshStandardMaterial({ color: '#fdf4e8', emissive: '#fbe6d2', emissiveIntensity: .16, roughness: 1, side: DoubleSide })
  const trash = [coverGeo, pageGeo, leafGeo, spineGeo, paper, floor.geometry, floor.material]
  const trio = new Group(), all = new Group(); all.add(trio); scene.add(all)
  const books = [0, 1, 2].map(i => {
    const g = new Group(), cloth = new MeshStandardMaterial({ roughness: .82 }), tex = stripes(), edge = new MeshStandardMaterial({ map: tex, emissive: '#fbe6d2', emissiveIntensity: .14, roughness: 1 })
    const back = new Mesh(coverGeo, cloth), block = new Mesh(pageGeo, [paper, edge]), spine = new Mesh(spineGeo, cloth), hinge = new Group(), front = new Mesh(coverGeo, cloth)
    hinge.add(front)
    const leaves = Array.from({ length: 5 }, () => { const m = new Mesh(leafGeo, paper); const h = new Group(); h.add(m); g.add(h); m.castShadow = true; m.receiveShadow = true; return h })
    for (const m of [back, block, spine, front]) { m.castShadow = m.receiveShadow = true }
    spine.position.set(.6, 60, 0)
    g.add(back, block, spine, hinge); g.userData.i = i; g.position.x = i * GAP; trio.add(g)
    trash.push(cloth, tex, edge)
    return { g, cloth, tex, block, spine, hinge, back, leaves }
  })
  const letters = new Group(), inkMat = new MeshStandardMaterial({ roughness: .82 }); trash.push(inkMat)
  if (word) { for (const s of LETTERS) { const geo = new ExtrudeGeometry(s, { depth: 26, bevelThickness: 1.6, bevelSize: 1, bevelSegments: 3, curveSegments: 40 }), m = new Mesh(geo, inkMat); m.position.z = -26; m.castShadow = m.receiveShadow = true; trash.push(geo); letters.add(m) } all.add(letters) }

  // ---------- estado: `want` es el destino y `now` lo que se ve ----------
  const want = { thick: [.8, .8, .8], open: [0, 0, 0], lift: [0, 0, 0], enter: 1, x: 400, y: 80, w: 1000, h: 260, yaw: -.22, pitch: .1, leanX: 0, leanY: 0, sun: .3, night: 0, spin: 0, part: 0 }
  const now = structuredClone(want); now.enter = calm ? 1 : 0
  const col = { night: new Color('#7c8fd6'), day: new Color('#fff3e2'), dusk: new Color('#ff9f68'), a: new Color() }
  let stacked = false, frame = 'all', shift = [0, 0], zoom = 1, W = 1, H = 1, id = 0, last = 0, dead = false, seen = true, first = true
  const box = () => {
    // Encuadres con nombre: todo, el primer tomo o los tres.
    const k = stacked ? .8 : 1, tx = stacked ? 119 : 0, ty = stacked ? 119 * (1 - want.part) : 0
    if (frame === 'first') return [tx + 45 * k, ty + 60 * k, 120, 150]
    if (frame === 'trio') return [tx + 167 * k, ty + 60 * k, 350 * k, 150]
    return word ? stacked ? [251, 108, 540, 250] : [430, 74, 900, 210] : [167, 60, 370, 150]
  }
  function aim() { const [x, y, w, h] = box(); Object.assign(want, { x, y, w: w / zoom, h: h / zoom }) }
  function place() {
    stacked = word && W / H < 1
    // En vertical los tres tomos se sientan sobre las «oo», entre la b y la k.
    trio.scale.setScalar(stacked ? .8 : 1); trio.position.set(stacked ? 119 : 0, stacked ? 119 : 0, 0)
    aim()
  }
  const ease = t => t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 7)
  function draw() {
    // «book» se aparta para dejar solos a los tres tomos.
    letters.position.x = (stacked ? 0 : GAP * 3 + 4) + now.part * 1500; letters.visible = now.part < .98; trio.position.y = stacked ? 119 * (1 - now.part) : 0
    books.forEach((b, i) => {
      const D = 3 + Math.max(0, now.thick[i]) * MAX, o = now.open[i], e = ease(Math.max(0, Math.min(1, now.enter * 1.7 - i * .22)))
      b.g.position.y = (1 - e) * 420 + now.lift[i] * 9; b.g.rotation.z = (1 - e) * (i - 1) * .5
      b.block.scale.z = Math.max(.01, D - .6); b.block.position.z = -D + .3; b.block.visible = now.thick[i] > .004; b.tex.repeat.y = .13 * D
      b.back.position.z = -D - 3.4; b.spine.scale.z = D + 5; b.spine.position.z = -D / 2 - .4
      b.hinge.position.z = 1.4; b.hinge.rotation.y = -o * 2.5
      b.leaves.forEach((l, k) => { const t = Math.max(0, Math.min(1, o * 1.5 - (k + 1) * .13)); l.position.z = -.2 - k * .5; l.rotation.y = -t * (2.35 - k * .34); l.visible = o > .01 && now.thick[i] > .05 })
    })
    const a = (now.sun - .5) * Math.PI * .92, el = Math.cos(a), tx = now.x, dusk = Math.min(1, Math.abs(now.sun - .4) * 1.9)
    sun.position.set(tx + Math.sin(a) * 1300, 260 + el * 900, 900); sun.target.position.set(tx, 40, 0)
    col.a.copy(col.day).lerp(col.dusk, dusk * .75).lerp(col.night, now.night); sun.color.copy(col.a)
    sun.intensity = 2.5 - now.night * 1.75; hemi.intensity = 1.75 - now.night * 1.15; floor.material.opacity = .2 + now.night * .22
    lamp.position.set(tx + 20, 150, 210); lamp.intensity = now.night * 900
    // Perspectiva: la cámara se aleja lo justo para que quepa el encuadre.
    const t = Math.tan(cam.fov * Math.PI / 360), dist = Math.max(now.h / (2 * t), now.w / (2 * t * cam.aspect)) * 1.12, yaw = now.yaw + now.leanX * .16 + now.spin, pitch = Math.max(.02, now.pitch + now.leanY * .05)
    cam.position.set(now.x + Math.sin(yaw) * Math.cos(pitch) * dist, now.y + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(now.x, now.y, -10)
    cam.setViewOffset(W, H, -shift[0] * W, -shift[1] * H, W, H)
    gl.render(scene, cam)
  }
  const RATE = { thick: 5, open: 5.5, lift: 12, x: 4.5, y: 4.5, w: 4.5, h: 4.5, yaw: 4.5, pitch: 4.5, leanX: 5, leanY: 5, sun: 5, night: 4, spin: 7, part: 3.2 }
  function step(t) {
    id = 0
    if (dead || !seen) return
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t
    let busy = false
    const near = (a, b, r) => { const d = b - a; if (Math.abs(d) < .0008 * Math.max(1, Math.abs(b))) return b; busy = true; return a + d * (1 - Math.exp(-dt * r)) }
    for (const k in RATE) now[k] = Array.isArray(want[k]) ? now[k].map((v, i) => near(v, want[k][i], RATE[k])) : near(now[k], want[k], RATE[k])
    if (now.enter < 1) { now.enter = Math.min(1, now.enter + dt / 1.5); busy = true }
    draw()
    if (busy) id = requestAnimationFrame(step); else last = 0
  }
  function kick() { if (dead) return; if (calm) { const e = now.enter; Object.assign(now, structuredClone(want)); now.enter = e; if (W > 1) draw() } else if (!id && seen) { if (!last) last = performance.now(); id = requestAnimationFrame(step) } }

  const size = new ResizeObserver(() => {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1
    gl.setPixelRatio(Math.min(devicePixelRatio, W > 1400 ? 1.5 : 2)); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); place()
    if (first) { first = false; for (const k of ['x', 'y', 'w', 'h']) now[k] = want[k] }
    draw(); kick()
  }); size.observe(canvas)
  const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) kick() }); eye.observe(canvas)

  // ---------- tocar, arrastrar y pasar por encima ----------
  const ray = new Raycaster(), at = new Vector2()
  const hit = e => { const r = canvas.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(at, cam); let o = ray.intersectObjects(trio.children, true)[0]?.object; while (o && o.userData.i === undefined) o = o.parent; return o?.userData.i ?? -1 }
  let grab = null
  const down = e => { grab = { x: e.clientX, moved: false, from: want.spin } }
  const move = e => {
    if (grab) { const d = e.clientX - grab.x; if (Math.abs(d) > 6) grab.moved = true; if (grab.moved) { want.spin = Math.max(-1.1, Math.min(1.1, grab.from - d / W * 2.6)); canvas.style.cursor = 'grabbing'; kick() } return }
    if (e.pointerType !== 'mouse') return
    const i = hit(e); canvas.style.cursor = i >= 0 ? 'pointer' : 'grab'; const l = [0, 1, 2].map(k => k === i ? 1 : 0); if (l.some((v, k) => v !== want.lift[k])) { want.lift = l; kick() }
  }
  const up = e => { if (grab && !grab.moved) { const i = hit(e); if (i >= 0) onpick?.(i) } grab = null; want.spin = 0; canvas.style.cursor = ''; kick() }
  const out = () => { want.lift = [0, 0, 0]; kick() }
  const lean = e => { if (e.pointerType !== 'mouse') return; want.leanX = (e.clientX / innerWidth - .5) * 2; want.leanY = (e.clientY / innerHeight - .5) * 2; kick() }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointerleave', out); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
  if (!calm) addEventListener('pointermove', lean, { passive: true })

  return {
    set({ frame: f, shift: s, zoom: z, ...rest }) { if (f) frame = f; if (s) shift = s; if (z) zoom = z; Object.assign(want, rest); aim(); kick() },
    paint({ cloth, ink }) { books.forEach((b, i) => b.cloth.color.set(cloth[i])); inkMat.color.set(ink); kick() },
    get stacked() { return stacked },
    destroy() { dead = true; cancelAnimationFrame(id); size.disconnect(); eye.disconnect(); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointerleave', out); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('pointermove', lean); trash.forEach(t => t.dispose()); gl.dispose(); gl.forceContextLoss?.() },
  }
}
