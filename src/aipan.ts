/**
 * Aipan line work, drawn as SVG.
 *
 * Aipan is the Kumaoni threshold art made with white rice paste (biswar) on red
 * earth (geru). Lines here wobble slightly, because the real ones are drawn with
 * fingertips. Everything strokes in currentColor and is decorative (aria-hidden).
 */
type P = [number, number]

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}
const f = (n: number) => +n.toFixed(1)

/** Smooth hand-drawn line through points. */
function line(pts: P[], r: () => number, wob = 1.2, closed = false): string {
  const q = pts.map(([x, y]): P => [x + (r() - 0.5) * wob * 2, y + (r() - 0.5) * wob * 2])
  if (closed) {
    const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    const s = mid(q[q.length - 1], q[0])
    return `M${f(s[0])} ${f(s[1])}` + q.map((p, i) => {
      const m = mid(p, q[(i + 1) % q.length])
      return `Q${f(p[0])} ${f(p[1])} ${f(m[0])} ${f(m[1])}`
    }).join('') + 'Z'
  }
  let d = `M${f(q[0][0])} ${f(q[0][1])}`
  for (let i = 1; i < q.length - 1; i++) {
    d += `Q${f(q[i][0])} ${f(q[i][1])} ${f((q[i][0] + q[i + 1][0]) / 2)} ${f((q[i][1] + q[i + 1][1]) / 2)}`
  }
  const e = q[q.length - 1]
  return d + `L${f(e[0])} ${f(e[1])}`
}
/** Long straight stroke, broken into steps so it can waver. */
function stroke(a: P, b: P, r: () => number, wob = 1): string {
  const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 45))
  return line(Array.from({ length: n + 1 }, (_, i): P => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]), r, wob)
}
const path = (d: string, w = 3, cls = 'ln') => `<path class="${cls}" pathLength="1" d="${d}" stroke-width="${w}"/>`
const dot = (x: number, y: number, s = 3.2) => `<circle class="dt" cx="${f(x)}" cy="${f(y)}" r="${f(s)}"/>`

function box(x: number, y: number, w: number, h: number, r: () => number, sw = 3) {
  return path(stroke([x - 3, y], [x + w + 3, y], r), sw) + path(stroke([x + w, y - 3], [x + w, y + h + 3], r), sw) +
    path(stroke([x + w + 3, y + h], [x - 3, y + h], r), sw) + path(stroke([x, y + h + 3], [x, y - 3], r), sw)
}

/** One pointed petal from (x,y), pointing along `a` (radians). */
function petal(x: number, y: number, a: number, len: number, wid: number, r: () => number): string {
  const at = (l: number, s: number): P => [x + Math.cos(a) * l - Math.sin(a) * s, y + Math.sin(a) * l + Math.cos(a) * s]
  const [b1, b2, t, b3, b4] = [at(len * 0.3, -wid), at(len * 0.75, -wid * 0.75), at(len, 0), at(len * 0.75, wid * 0.75), at(len * 0.3, wid)]
  const j = () => (r() - 0.5) * 1.6
  const p = (q: P) => `${f(q[0] + j())} ${f(q[1] + j())}`
  return `M${f(x)} ${f(y)}C${p(b1)} ${p(b2)} ${p(t)}C${p(b3)} ${p(b4)} ${f(x)} ${f(y)}`
}

/** Half lotus opening upward, with inner lines and finishing dots. */
function lotus(x: number, y: number, s: number, r: () => number): string {
  let o = ''
  for (const [k, w] of [[1, 3], [0.62, 2.2]] as const) {
    for (const a of [-168, -142, -116, -90, -64, -38, -12]) o += path(petal(x, y, (a * Math.PI) / 180, s * k, s * 0.17 * k, r), w)
  }
  for (const a of [-155, -129, -103, -77, -51, -25]) o += dot(x + Math.cos((a * Math.PI) / 180) * s * 0.97, y + Math.sin((a * Math.PI) / 180) * s * 0.97, 3.4)
  return o
}

/** A creeper running down a side band. */
function bel(x: number, y0: number, y1: number, amp: number, r: () => number, flip = 1): string {
  const step = 58, n = Math.round((y1 - y0) / step), h = (y1 - y0) / n
  const pts: P[] = []
  for (let i = 0; i <= n * 6; i++) pts.push([x + Math.sin((i / 6) * Math.PI) * amp * flip, y0 + (i * h) / 6])
  let o = path(line(pts, r, 0.7), 3)
  for (let i = 0; i < n; i++) {
    const side = (i % 2 ? -1 : 1) * flip, cy = y0 + (i + 0.5) * h
    const px = x + side * amp
    for (const a of [150, 180, 210]) {
      const t = ((side > 0 ? a : a - 180) * Math.PI) / 180
      o += path(petal(px, cy, t, a === 180 ? amp * 1.75 : amp * 1.45, amp * 0.3, r), 2.2)
    }
    o += dot(px + side * 8, cy, 3)
  }
  return o
}

/** The row of peaks that sits along the top of a Dhuliarghya chowki. */
function peaks(x0: number, x1: number, y: number, h: number, n: number, r: () => number): string {
  const w = (x1 - x0) / n
  let o = ''
  for (let i = 0; i < n; i++) {
    const x = x0 + i * w, c = x + w / 2
    for (const [k, sw] of [[1, 3], [0.66, 2.3], [0.34, 2]] as const) {
      const hw = (w / 2) * k, j = () => (r() - 0.5) * 2
      o += path(`M${f(c - hw)} ${f(y)}L${f(c + j())} ${f(y - h * k + j())}L${f(c + hw)} ${f(y)}`, sw)
    }
    o += dot(c, y - h - 9, 3.4)
    if (i) o += dot(x, y - h * 0.5, 2.6)
  }
  return o
}

export const FRAME = { w: 640, h: 860 }
const WIN = { x: 124, y: 176, w: 392, h: 478 }
/** Cusped arch, after the carved (likhai) windows of old Almora houses. */
function arch(grow = 0): string {
  const x = WIN.x - grow, y = WIN.y - grow, w = WIN.w + grow * 2, b = WIN.y + WIN.h + grow
  const s = y + 112
  const at = (px: number, py: number) => `${f(x + w * px)} ${f(y + (s - y) * py)}`
  const c = 16 // rounded foot, to match the photos
  return `M${f(x + c)} ${f(b)}Q${f(x)} ${f(b)} ${f(x)} ${f(b - c)}V${f(s)}C${at(0, 0.62)} ${at(0.06, 0.5)} ${at(0.15, 0.5)}C${at(0.15, 0.27)} ${at(0.24, 0.19)} ${at(0.35, 0.21)}` +
    `C${at(0.4, 0.1)} ${at(0.46, 0.06)} ${at(0.5, -0.04)}C${at(0.54, 0.06)} ${at(0.6, 0.1)} ${at(0.65, 0.21)}` +
    `C${at(0.76, 0.19)} ${at(0.85, 0.27)} ${at(0.85, 0.5)}C${at(0.94, 0.5)} ${at(1, 0.62)} ${at(1, 1)}V${f(b - c)}Q${f(x + w)} ${f(b)} ${f(x + w - c)} ${f(b)}Z`
}

/** Photo frame modelled on the Dhuliarghya chowki, the seat drawn to welcome the groom. */
export function chowki(photo: { src: string; alt: string } | null, esc: (s: string) => string): string {
  const r = rng(11), { w, h } = FRAME
  let o = box(8, 8, w - 16, h - 16, r, 4) + box(20, 20, w - 40, h - 40, r, 2)
  o += box(104, 156, w - 208, h - 312, r, 3)
  o += peaks(34, w - 34, 128, 78, 7, r) + path(stroke([24, 140], [w - 24, 140], r), 3)
  o += bel(62, 160, h - 160, 17, r) + bel(w - 62, 160, h - 160, 17, r, -1)
  o += path(stroke([24, h - 142], [w - 24, h - 142], r), 3)
  o += lotus(w / 2, h - 34, 88, r) + lotus(w / 2 - 190, h - 34, 62, r) + lotus(w / 2 + 190, h - 34, 62, r)
  for (const x of [w / 2 - 105, w / 2 + 105]) for (let i = 0; i < 3; i++) o += dot(x, h - 50 - i * 24, 4.4 - i * 0.7)
  o += path(arch(8), 3.4)
  const [L, R] = [WIN.x, WIN.x + WIN.w]
  for (const [x, s] of [[L, 1], [R, -1]] as const) {
    for (let i = 0; i < 4; i++) o += dot(x + s * (6 + i * 17), WIN.y - 2, 4 - i * 0.5)
    for (let i = 1; i < 3; i++) o += dot(x + s * 6, WIN.y - 2 + i * 17, 4 - i * 0.5)
  }
  const pic = photo
    ? `<g class="pic"><rect class="sk" x="${WIN.x}" y="${WIN.y - 6}" width="${WIN.w}" height="${WIN.h + 6}" clip-path="url(#win)"/><image href="${esc(photo.src)}" x="${WIN.x}" y="${WIN.y - 6}" width="${WIN.w}" height="${WIN.h + 6}" preserveAspectRatio="xMidYMid slice" clip-path="url(#win)"/></g>`
    : `<g fill="none">${lotus(w / 2, WIN.y + 330, 120, rng(4))}</g>`
  return `<svg class="aipan chowki" viewBox="0 0 ${w} ${h}" ${photo ? `role="img" aria-label="${esc(photo.alt)}"` : 'aria-hidden="true"'}>` +
    `<defs><clipPath id="win"><path d="${arch()}"/></clipPath></defs>${pic}<g fill="none">${o}</g></svg>`
}

/** Vasudhara: rice paste left to run down in groups of seven. */
export function vasudhara(id: string): string {
  const r = rng(id.length * 97 + 5), lens = [40, 58, 72, 84, 70, 60, 42]
  let o = ''
  for (let g = 0; g < 4; g++) {
    lens.forEach((len, i) => {
      const x = g * 150 + 20 + i * 15 + (r() - 0.5) * 2, end = 22 + len + (r() - 0.5) * 16
      const w = 1.5 + r() * 0.8
      o += `<path d="M${f(x - w)} 14L${f(x - w * 0.6)} ${f(end)}Q${f(x)} ${f(end + 9)} ${f(x + w * 0.6 + 0.6)} ${f(end)}L${f(x + w)} 14Z"/>`
    })
    for (const [dy, s] of [[30, 3.4], [44, 2.6], [56, 1.9]]) o += `<circle cx="${g * 150 + 140}" cy="${dy}" r="${s}"/>`
  }
  return `<svg class="aipan vasudhara" height="112" aria-hidden="true"><defs><pattern id="${id}" width="600" height="112" patternUnits="userSpaceOnUse">` +
    `<g fill="currentColor"><rect y="4" width="600" height="3"/><rect y="12" width="600" height="3"/>${o}</g></pattern></defs><rect width="100%" height="112" fill="url(#${id})"/></svg>`
}

/** The snow line seen from Almora, west to east. */
export function ridge(names: string[]): string {
  const r = rng(23)
  const top: P[] = [[0, 190], [70, 168], [130, 176], [190, 120], [222, 96], [250, 112], [282, 84], [312, 108], [342, 92], [400, 150], [470, 172], [540, 138],
    [590, 92], [628, 40], [650, 58], [676, 50], [724, 118], [790, 160], [850, 128], [884, 88], [920, 126], [990, 168], [1050, 142], [1078, 104], [1100, 126], [1124, 92], [1148, 120],
    [1172, 86], [1196, 118], [1220, 100], [1244, 130], [1268, 116], [1320, 164], [1380, 176], [1440, 190]]
  const poly = (dy: number, k: number) => 'M' + top.map(([x, y]) => `${f(x + (r() - 0.5) * 2)} ${f(190 - (190 - y) * k + dy)}`).join('L')
  let o = path(poly(0, 1), 3) + path(poly(14, 0.8), 1.8) + path(poly(28, 0.6), 1.5)
  for (const [x, y] of top) if (y < 130) o += dot(x, y - 10, 2.8)
  const at: P[] = [[282, 58], [646, 14], [884, 62], [1172, 60]]
  return `<svg class="aipan ridge" viewBox="0 0 1440 224" aria-hidden="true"><g fill="none">${o}</g>` +
    names.map((n, i) => `<text x="${at[i][0]}" y="${at[i][1]}" text-anchor="middle">${n}</text>`).join('') + `</svg>`
}

/** Small lotus used where a section has nothing to show yet. */
export function lotusMark(): string {
  return `<svg class="aipan lotus" viewBox="0 0 240 130" aria-hidden="true"><g fill="none">${lotus(120, 118, 100, rng(8))}</g></svg>`
}

/** The line drawn under a heading: a small lotus with a tapering stroke on each side. */
export function flourish(): string {
  const r = rng(31)
  let o = ''
  for (const a of [-162, -126, -90, -54, -18]) o += path(petal(128, 26, (a * Math.PI) / 180, a === -90 ? 24 : 21, 4.6, r), 1.8)
  for (const s of [-1, 1]) {
    const x = (n: number) => 128 + s * n
    o += path(`M${x(32)} 24C${x(56)} 17 ${x(80)} 29 ${x(116)} 22`, 2) + path(`M${x(40)} 29C${x(58)} 24 ${x(72)} 32 ${x(88)} 29`, 1.4)
    o += dot(x(124), 21, 2.4)
    for (const [n, q] of [[52, 2], [62, 1.6], [71, 1.2]]) o += dot(x(n), 14, q)
  }
  return `<svg class="aipan flourish" viewBox="0 0 256 32" width="256" height="32" aria-hidden="true"><g fill="none">${o}</g></svg>`
}
