// The 3D scenes, built with three.js into public/scene.js by `npm run vendor`.
// motion.js loads that file only after the page is ready, and people who ask for less motion get a still picture of each scene.
import {
  AmbientLight, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, Fog, Group, InstancedMesh, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, Object3D, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, Scene, Vector3, WebGLRenderer,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const rand = (a, b) => a + Math.random() * (b - a)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const ease = (t) => 1 - (1 - t) ** 3

/** A canvas behind `host` that draws only while it is on screen. */
function stage(host, fov) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
  const canvas = renderer.domElement
  canvas.className = 'scene'
  canvas.setAttribute('aria-hidden', 'true')
  host.prepend(canvas)
  const scene = new Scene(), camera = new PerspectiveCamera(fov, 1, 0.1, 200)
  const s = { host, canvas, scene, camera, resize() {}, frame() {} }
  let seen = false, last = 0, raf = 0, clock = 0
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0)
    last = now
    clock += dt
    s.frame(dt, clock)
    renderer.render(scene, camera)
    raf = requestAnimationFrame(loop)
  }
  const run = () => {
    cancelAnimationFrame(raf)
    if (seen && !document.hidden && !calm) { last = performance.now(); raf = requestAnimationFrame(loop) }
  }
  s.start = () => {
    new ResizeObserver(() => {
      const w = host.clientWidth, h = host.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix() // first: the peak names are placed with it
      s.resize(w, h)
      renderer.render(scene, camera)
    }).observe(host)
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run() }).observe(host)
    document.addEventListener('visibilitychange', run)
    canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); canvas.remove(); s.lost?.() })
    requestAnimationFrame(() => canvas.classList.add('on'))
  }
  return s
}

function petalGeometry() {
  const g = new PlaneGeometry(1, 1.5, 4, 6), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i) / 1.5 + 0.5 // 0 at the root, 1 at the tip
    const x = p.getX(i) * (0.28 + 0.85 * Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.06)))
    p.setXYZ(i, x, v * 1.5, 0.5 * v * v + 0.55 * x * x + (v > 0.85 ? Math.cos(x * 16) * 0.05 : 0))
  }
  g.computeVertexNormals()
  return g
}

/** A whole marigold: rings of petals, closing toward the middle. */
function marigoldGeometry(petal) {
  const parts = [], o = new Object3D()
  for (const [n, lean, size, lift] of [[13, 1.45, 0.62, 0], [11, 1.1, 0.56, 0.1], [9, 0.75, 0.48, 0.18], [6, 0.4, 0.38, 0.24]]) {
    for (let i = 0; i < n; i++) {
      o.rotation.set(lean, 0, 0)
      o.position.set(0, lift, 0)
      o.scale.setScalar(size)
      o.updateMatrix()
      const g = petal.clone().applyMatrix4(o.matrix)
      g.rotateY((i / n) * Math.PI * 2 + lift * 5)
      parts.push(g)
    }
  }
  return mergeGeometries(parts)
}

function petals(host, { side }) {
  const s = stage(host, 40), { scene, camera } = s
  const phone = innerWidth < 861
  scene.fog = new Fog(0x8c2416, 12, 27)
  scene.add(new AmbientLight(0xffe2c4, 1.9))
  const sun = new DirectionalLight(0xfff1d6, 2.6)
  sun.position.set(5, 8, 7)
  scene.add(sun)
  camera.position.z = 14

  const petal = petalGeometry(), skin = () => new MeshLambertMaterial({ side: DoubleSide })
  const colours = [0xf7b21b, 0xf59a0c, 0xef7d0b, 0xffc83d, 0xd9480f].map((c) => new Color(c))
  const kinds = [
    { n: phone ? 40 : 110, geo: petal, size: [0.2, 0.36], fall: [0.5, 1.1] },
    { n: phone ? 5 : 13, geo: marigoldGeometry(petal), size: [0.42, 0.72], fall: [0.7, 1.2] },
  ]
  let half = [8, 5], edge = 0
  const place = (b, first) => {
    b.z = side && phone && !b.near ? rand(-11, -6.5) : rand(-10, 1.5)
    if (b.near) b.z = rand(-3, 1)
    const reach = (14 - b.z) / 14, w = half[0] * reach + 1
    // Behind the words, only the far and faint ones fall.
    b.x = side && !phone && b.z > -7 ? rand(w * 0.08, w) : rand(-w, w)
    b.top = half[1] * reach + 1.2
    // On a phone the words sit above the photo, so bright flowers appear only from the photo down.
    if (b.near) b.top = edge * reach
    b.y = first ? rand(-half[1] * reach, b.top) : b.top
    b.end = -half[1] * reach - 1.2
  }
  const groups = kinds.map((k) => {
    const mesh = new InstancedMesh(k.geo, skin(), k.n)
    mesh.frustumCulled = false
    const bits = Array.from({ length: k.n }, (_, i) => {
      mesh.setColorAt(i, colours[(Math.random() * colours.length) | 0])
      return { s: rand(...k.size), v: rand(...k.fall), a: rand(0, 6.3), sway: rand(0.3, 0.9), r: [rand(0, 6.3), rand(0, 6.3), rand(0, 6.3)], near: side && phone && i % 2 === 0, spin: [rand(-1.1, 1.1), rand(-0.8, 0.8), rand(-1, 1)], push: 0 }
    })
    scene.add(mesh)
    return { mesh, bits }
  })

  let placed = false, wind = 0, gust = 0, lx = null
  host.addEventListener('pointermove', (e) => {
    if (lx !== null) gust = Math.max(-5, Math.min(5, gust + (e.clientX - lx) * 0.02))
    lx = e.clientX
  }, { passive: true })
  host.addEventListener('pointerleave', () => { lx = null })

  s.resize = () => {
    const h = Math.tan((camera.fov * Math.PI) / 360) * 14
    half = [h * camera.aspect, h]
    const frame = host.querySelector('.frame')
    if (frame) edge = h * (1 - (2 * frame.offsetTop) / host.clientHeight)
    if (!placed) { groups.forEach((g) => g.bits.forEach((b) => place(b, true))); placed = true; s.frame(0, 0) }
  }
  const o = new Object3D()
  s.frame = (dt, t) => {
    gust *= 1 - 1.4 * dt
    wind += (gust - wind) * Math.min(1, 4 * dt)
    for (const { mesh, bits } of groups) {
      bits.forEach((b, i) => {
        b.y -= b.v * dt
        b.x += (Math.sin(t * 0.9 + b.a) * b.sway + wind * (0.6 + 0.3 / b.s)) * dt * 0.7
        for (let k = 0; k < 3; k++) b.r[k] += b.spin[k] * dt * (1 + Math.abs(wind) * 0.5)
        const w = half[0] * ((14 - b.z) / 14) + 1.6
        if (b.y < b.end) place(b)
        if (b.x > w) b.x = -w
        else if (b.x < -w) b.x = w
        o.position.set(b.x, b.y, b.z)
        o.rotation.set(...b.r)
        o.scale.setScalar(b.near ? b.s * Math.max(0.001, Math.min(1, (b.top - b.y) / 0.8)) : b.s)
        o.updateMatrix()
        mesh.setMatrixAt(i, o.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  s.start()
}

// The snow line seen from Almora, west to east: centre, then each summit as [offset, height, width].
const PEAKS = [
  { x: -17, tips: [[-1.7, 5.3, 1.5], [0.2, 6.3, 1.6], [2.1, 5.4, 1.5]] },
  { x: -4, tips: [[-0.7, 8.4, 1.9], [1.3, 7.5, 1.7]] },
  { x: 7, tips: [[0, 6.2, 1.8]] },
  { x: 17, tips: [[-3, 4.8, 1.1], [-1.5, 5.6, 1.1], [0, 6, 1.1], [1.5, 5.4, 1.1], [3, 4.7, 1.1]] },
]
const RIDGE_Z = -14
const noise = (x, z) => Math.sin(x * 0.9 + z * 0.7) * 0.5 + Math.sin(x * 2.3 - z * 1.3) * 0.25 + Math.sin(x * 5.1 + z * 2.1) * 0.12
function height(x, z) {
  let h = 0.9 + 0.5 * noise(x, z) + 1.5 * Math.exp(-((z - RIDGE_Z) ** 2) / 26)
  const d = (z - RIDGE_Z) / 3.4
  for (const p of PEAKS) {
    for (const [dx, top, w] of p.tips) {
      const r = Math.hypot((x - p.x - dx) / w, d)
      h = Math.max(h, top * Math.exp(-r * 0.75) + 0.28 * noise(x * 1.7, z * 2) * Math.min(1, r))
    }
  }
  return Math.max(0.05, h * Math.min(1, (4 - z) / 9))
}

function mountains(footer) {
  const old = footer.querySelector('.ridge')
  const host = document.createElement('div')
  host.className = 'range'
  host.setAttribute('aria-hidden', 'true')
  const s = stage(host, 26), { scene, camera } = s
  const ground = 0x4a0f0c, low = new Color(0x8c2416), high = new Color(0xfffdf9), dusk = new Color(0xe08a5a)
  const land = new Group()
  scene.add(land)

  // Each row is a line of rice paste with a dark curtain under it, so near hills hide far ones.
  const cols = 260, x0 = -34, x1 = 34, thick = 0.042
  const lines = [], curtains = []
  for (let z = -20; z <= 2.4; z += 0.7) {
    const lp = [], lc = [], cp = [], index = []
    for (let i = 0; i <= cols; i++) {
      const x = x0 + ((x1 - x0) * i) / cols, y = height(x, z)
      const c = y < 2.6 ? low.clone().lerp(dusk, y / 2.6) : dusk.clone().lerp(high, Math.min(1, (y - 2.6) / 1.5))
      lp.push(x, y + thick, z, x, y - thick, z)
      lc.push(c.r, c.g, c.b, c.r, c.g, c.b)
      cp.push(x, y, z - 0.02, x, -6, z - 0.02)
      if (i < cols) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
    }
    const geo = (pos, col) => {
      const g = new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
      if (col) g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3))
      g.setIndex(index)
      return g
    }
    lines.push(geo(lp, lc))
    curtains.push(geo(cp))
  }
  land.add(new Mesh(mergeGeometries(curtains), new MeshBasicMaterial({ color: ground, side: DoubleSide })))
  land.add(new Mesh(mergeGeometries(lines), new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })))

  const flakes = innerWidth < 861 ? 160 : 420, fp = new Float32Array(flakes * 3), fv = []
  for (let i = 0; i < flakes; i++) { fp.set([rand(-30, 30), rand(0, 14), rand(-16, 8)], i * 3); fv.push(rand(0.35, 0.9)) }
  const fg = new BufferGeometry()
  fg.setAttribute('position', new BufferAttribute(fp, 3))
  const snow = new Points(fg, new PointsMaterial({ color: 0xfffdf9, size: 0.09, transparent: true, opacity: 0.75, depthWrite: false }))
  snow.frustumCulled = false
  scene.add(snow)

  const labels = [...old.querySelectorAll('text')].map((t, i) => {
    const el = document.createElement('span')
    el.textContent = t.textContent
    host.append(el)
    const [dx, top] = PEAKS[i].tips.reduce((a, b) => (b[1] > a[1] ? b : a))
    return { el, at: new Vector3(PEAKS[i].x + dx, top, RIDGE_Z) }
  })

  let size = [1, 1], far = 40, up = calm ? 1 : 0, mx = 0, cx = 0, dolly = calm ? 0.8 : 0
  footer.addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5 }, { passive: true })
  s.resize = (w, h) => {
    size = [w, h]
    // Far enough back that all four peaks fit, whatever the shape of the screen.
    far = Math.max(20, 24.5 / (Math.tan((camera.fov * Math.PI) / 360) * camera.aspect) + RIDGE_Z)
    s.frame(0, 0)
  }
  const v = new Vector3()
  s.frame = (dt, t) => {
    up = Math.min(1, up + dt / 2.2)
    land.scale.y = 0.02 + 0.98 * ease(up)
    cx += (mx - cx) * Math.min(1, 2.5 * dt)
    const box = host.getBoundingClientRect(), seen = Math.max(0, Math.min(1, (innerHeight - box.top) / (box.height + 120)))
    dolly += (seen - dolly) * Math.min(1, 3 * dt)
    camera.position.set(cx * 9 + Math.sin(t * 0.12) * 1.2, 8.5 - dolly * 4.2, far + (1 - dolly) * 5)
    camera.lookAt(cx * 2, 3.5, RIDGE_Z)
    camera.updateMatrixWorld()
    for (let i = 0; i < flakes; i++) {
      fp[i * 3 + 1] -= fv[i] * dt
      fp[i * 3] += Math.sin(t * 0.5 + i) * 0.25 * dt
      if (fp[i * 3 + 1] < 0) fp[i * 3 + 1] = 14
    }
    fg.attributes.position.needsUpdate = true
    for (const { el, at } of labels) {
      v.set(at.x, at.y * land.scale.y + 0.45, at.z).project(camera)
      el.style.transform = `translate(${((v.x + 1) / 2) * size[0]}px, ${((1 - v.y) / 2) * size[1]}px) translate(-50%, -100%)`
      el.style.opacity = Math.max(0, up * 2 - 1)
    }
  }
  // If the graphics card gives up, the drawn ridge comes back.
  s.lost = () => { host.remove(); old.style.display = '' }
  old.style.display = 'none'
  old.after(host)
  s.start()
}

const near = (el, fn) => el && new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); fn(el) } }, { rootMargin: '300px' }).observe(el)
near(document.querySelector('.hero'), (el) => petals(el, { side: true }))
near(document.querySelector('.joy'), (el) => petals(el, { side: false }))
near(document.querySelector('footer'), mountains)
