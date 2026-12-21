// Usage: node scripts/card-art/soict-hackathon.cjs [outDir] [framesDir]
// Animated card picture for the SoICT Hackathon 2023 card: one night of coding, drawn by hand.
// Gracie types at her laptop (real spritesheet row 7 frames). The moon crosses the sky, stars
// twinkle, the wall clock's hand sweeps once (24 frames, one turn), a handwritten Vietnamese "ệ"
// is written stroke by stroke, a teal detection box snaps onto it, dawn comes up and a bronze
// third-place medal swings in. Then the page clears and the night starts again, so the loop has
// no seam. Every prop is drawn in code on a 128x128 grid of 3 px cells (Gracie's own pixel size),
// then the 384 px frame is scaled 2x with nearest neighbour to 768.
const sharp = require('sharp')
const fs = require('fs')

const ROOT = process.env.GRACIE_ROOT || 'public/pets/hatch-pet-plus/bunny'
const OUT = process.argv[2] || 'public/images/experience/art'
const FRAMES = process.argv[3]
const SLUG = 'soict-hackathon'
const W = 384
const U = 3 // px per cell
const N = 24 // frames in the loop
const DELAY = 120 // ms per frame
const STILL = 19 // frame used for the reduced-motion picture

const HEX = {
  navy: '#0e1a26', k: '#071013', w: '#e8fffb', t: '#66fcf1', T: '#2a8f88', d: '#16323a',
  o: '#ff9933', O: '#c46a12', s: '#24303d', S: '#6b7f95', p: '#f3ead2', P: '#cbbf9f',
  m: '#f7e7a1', M: '#c9b97a', n: '#d98c4a', N: '#8a5220', l: '#f4bd86', i: '#1d3466',
  u: '#a9bfdc', h: '#ff8fb1', g: '#0a1219', q: '#0a141d', Q: '#152536',
  dusk: '#4a3a6e', rose: '#b0566a',
}
const COL = Object.fromEntries(Object.entries(HEX).map(([k, h]) => [k, [1, 3, 5].map((j) => parseInt(h.slice(j, j + 2), 16))]))
const mix = (a, b, f) => a.map((v, j) => v + (b[j] - v) * f)

// ---- a tiny RGB canvas with alpha blending ----
function canvas() { return new Float32Array(W * W * 3) }
function pix(c, x, y, col, a = 1) {
  if (x < 0 || y < 0 || x >= W || y >= W || a <= 0) return
  const j = (y * W + x) * 3
  for (let k = 0; k < 3; k++) c[j + k] += (col[k] - c[j + k]) * Math.min(1, a)
}
function rect(c, x, y, w, h, col, a = 1) {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) pix(c, xx, yy, col, a)
}
function cell(c, cx, cy, ch, a = 1) {
  const col = typeof ch === 'string' ? COL[ch] : ch
  rect(c, Math.round(cx) * U, Math.round(cy) * U, U, U, col, a)
}
function bitmap(c, rows, cx, cy, a = 1) {
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (COL[ch]) cell(c, cx + x, cy + y, ch, a) }))
}

// ---- the timeline: everything is a function of the frame index i (0..N-1) ----
// Dawn glow rises after the letter is boxed, holds while the medal settles, then fades back to night.
const DAWN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.2, 0.45, 0.7, 0.9, 1, 1, 1, 1, 1, 0.75, 0.5, 0.25, 0.08]
// Medal swing angle in degrees (null = not on screen). It swings in from the right edge and back out.
const SWING = [null, null, null, null, null, null, null, null, null, null, null,
  76, 32, -24, 15, -8, 4, 0, 0, 0, 10, 36, 72, null]
// Gracie: typing poses held two frames each, a blink, then she looks up at the medal.
const TYPE = [0, 0, 1, 1, 2, 2, 1, 1]
const POSE = Array.from({ length: N }, (_, i) => (i === 8 || i === 9 ? 3 : i >= 13 && i <= 19 ? 5 : TYPE[i % 8]))

// ---- background: navy, dawn bands, dot grid, skyline, ground ----
const BUILDINGS = [[58, 66, 104], [66, 74, 97], [74, 84, 101], [84, 92, 92], [92, 99, 99], [99, 108, 95], [108, 116, 102], [116, 128, 96]]
const GROUND = 119
function hash(x, y) { return ((x * 73856093) ^ (y * 19349663)) >>> 0 }

function background(c, i) {
  const D = DAWN[i]
  const top = mix(COL.navy, [27, 40, 62], D * 0.35)
  rect(c, 0, 0, W, W, top)
  // Dawn comes up from the horizon as stepped pixel bands.
  const bands = [[0.05, 'dusk'], [0.1, 'dusk'], [0.16, 'dusk'], [0.24, 'rose'], [0.33, 'rose'], [0.43, 'o'], [0.55, 'o']]
  bands.forEach(([w, name], b) => rect(c, 0, (56 + b * 9) * U, W, 9 * U, mix(top, COL[name], D * w)))
  // The site's faint teal dot grid.
  for (let y = 24; y < W; y += 48) for (let x = 24; x < W; x += 48) rect(c, x, y, 6, 6, COL.t, 0.09)
  // A generic low skyline; windows are lit through the night and go dark at dawn.
  const wall = mix(COL.q, [26, 22, 44], D)
  for (const [x0, x1, y0] of BUILDINGS) {
    for (let y = y0; y < GROUND; y++) for (let x = x0; x < x1; x++) cell(c, x, y, wall)
    for (let x = x0; x < x1; x++) cell(c, x, y0, COL.Q)
    for (let y = y0 + 2; y < GROUND - 2; y += 4) for (let x = x0 + 1; x < x1 - 1; x += 3) {
      const lit = hash(x, y) % 7 < 2
      const blink = x === 85 && y === 100 ? (i % 12 < 6 ? 1 : 0) : 1
      if (lit && blink) cell(c, x, y, 'm', 0.65 * (1 - D))
    }
  }
  for (let x = 0; x < 128; x++) {
    cell(c, x, GROUND, 'd')
    for (let y = GROUND + 1; y < 128; y++) cell(c, x, y, 'g')
  }
}

// ---- night sky: stars and moon ----
const STARS = [[40, 7, 8, 0], [57, 4, 6, 2], [28, 25, 12, 5], [61, 21, 8, 4], [7, 37, 6, 1], [48, 38, 12, 9], [80, 10, 8, 6], [95, 20, 6, 3], [17, 4, 12, 7], [70, 3, 6, 4]]
function stars(c, i) {
  const fade = 1 - 0.85 * DAWN[i]
  for (const [x, y, period, phase] of STARS) {
    const b = (1 + Math.cos((2 * Math.PI * (i + phase)) / period)) / 2
    if (b > 0.66) {
      cell(c, x, y, 'w', fade)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) cell(c, x + dx, y + dy, 'm', 0.85 * fade)
    } else if (b > 0.33) {
      cell(c, x, y, 'm', fade)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) cell(c, x + dx, y + dy, 'm', 0.25 * fade)
    } else cell(c, x, y, 'M', 0.55 * fade)
  }
}

// The moon crosses during the night frames (20..23, 0..14) and moves back while hidden at dawn.
function moon(c, i) {
  const a = 1 - DAWN[i]
  if (a <= 0) return
  const p = ((i - 20 + N) % N) / 18
  const mx = 9 + 40 * p
  const my = 17 - 10 * Math.sin(Math.PI * p)
  const R = 7.5
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) {
    const inA = Math.hypot(x, y) <= R
    const inB = Math.hypot(x - 4.5, y + 2.5) <= R - 0.5
    if (!inA || inB) continue
    const edge = Math.hypot(x, y) > R - 1 || Math.hypot(x - 4.5, y + 2.5) <= R + 0.5
    cell(c, Math.round(mx) + x, Math.round(my) + y, edge ? 'M' : 'm', a)
  }
  // two soft craters
  cell(c, Math.round(mx) - 4, Math.round(my) + 1, 'M', 0.7 * a)
  cell(c, Math.round(mx) - 2, Math.round(my) + 4, 'M', 0.7 * a)
}

// ---- wall clock, no numerals: the hand makes one full turn per loop ----
function clock(c, i) {
  const cx = 114, cy = 13
  for (let y = -11; y <= 11; y++) for (let x = -11; x <= 11; x++) {
    const r = Math.hypot(x, y)
    if (r > 10.5) continue
    cell(c, cx + x, cy + y, r > 9.5 ? 'k' : r > 8.5 ? 'S' : 's')
  }
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6
    cell(c, cx + Math.round(7 * Math.sin(a)), cy - Math.round(7 * Math.cos(a)), k % 3 === 0 ? 't' : 'S')
  }
  const a = (2 * Math.PI * i) / N
  const done = new Set()
  for (let t = -1.5; t <= 5.6; t += 0.2) {
    const x = cx + Math.round(t * Math.sin(a)), y = cy - Math.round(t * Math.cos(a))
    if (!done.has(x + ',' + y)) { done.add(x + ',' + y); cell(c, x, y, 'w') }
  }
  cell(c, cx, cy, 'o')
}

// ---- the page with the handwritten letter ----
const PAGE = { x: 68, y: 26, w: 52, h: 52 }
function page(c) {
  const { x: x0, y: y0, w, h } = PAGE
  const x1 = x0 + w - 1, y1 = y0 + h - 1
  for (let y = y0 + 1; y <= y1 + 1; y++) cell(c, x1 + 1, y, 'k', 0.45)
  for (let x = x0 + 1; x <= x1 + 1; x++) cell(c, x, y1 + 1, 'k', 0.45)
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = x - (x1 - 6), dy = y - y0
    if (dx >= 0 && dy <= 6) { // folded top-right corner
      if (dx > dy) continue
      cell(c, x, y, dx === dy ? 'k' : dx === 0 || dy === 6 ? 'k' : 'P')
      continue
    }
    const edge = x === x0 || y === y0 || x === x1 || y === y1
    cell(c, x, y, edge ? 'k' : x === x1 - 1 || y === y1 - 1 ? 'P' : 'p')
  }
  for (let ry = y0 + 12; ry < y1 - 2; ry += 9) for (let x = x0 + 3; x < x1 - 2; x++) cell(c, x, ry, 'u', 0.5)
  for (let y = y0 + 2; y < y1 - 1; y++) cell(c, x0 + 7, y, 'h', 0.35)
}

// Strokes of a handwritten "ệ" in page cells: the e body, the circumflex, the dot below.
function strokes() {
  const body = [[17, 29], [22, 28.5], [28, 28.2], [34.5, 28]]
  const cx = 26.2, cy = 28.6, rx = 8.6, ry = 9.4
  for (let a = 0.18; a <= 2 * Math.PI * 0.86; a += 0.08) body.push([cx + rx * Math.cos(a) + 0.4 * Math.sin(3 * a), cy - ry * Math.sin(a)])
  body.push([35.5, 35.2])
  const hat = [[19, 16], [22.5, 12.5], [26, 9.5], [29.5, 12.5], [33, 16]]
  const dot = [[25.6, 43], [26.6, 43.2]]
  return [body, hat, dot]
}
function dense(poly) {
  const pts = []
  for (let k = 0; k < poly.length - 1; k++) {
    const [ax, ay] = poly[k], [bx, by] = poly[k + 1]
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.25))
    for (let s = 0; s < n; s++) pts.push([ax + ((bx - ax) * s) / n, ay + ((by - ay) * s) / n])
  }
  pts.push(poly[poly.length - 1])
  return pts
}
const STROKES = strokes().map(dense)
const INK_STEPS = STROKES.reduce((n, s) => n + s.length, 0) + 24 // the gaps between strokes take time too

// Draws the letter up to fraction f; returns where the pencil tip is.
function letter(c, f, a) {
  const cells = new Set()
  let budget = f * INK_STEPS, tip = null
  for (const s of STROKES) {
    for (const [x, y] of s) {
      if (budget <= 0) break
      budget -= 1
      const fx = Math.floor(x), fy = Math.floor(y)
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) cells.add(`${PAGE.x + fx + dx},${PAGE.y + fy + dy}`)
      tip = [PAGE.x + fx + 1, PAGE.y + fy + 1]
    }
    budget -= 12
  }
  for (const key of cells) { const [x, y] = key.split(',').map(Number); cell(c, x, y, 'i', a) }
  return tip
}

// A pencil whose tip sits at (tx, ty), lying down to the left.
function pencil(c, tx, ty, a) {
  if (a <= 0) return
  for (let t = 0; t <= 12; t++) {
    const x = tx + t, y = ty - t
    const body = t === 0 ? ['k'] : t <= 2 ? ['P', 'P'] : t <= 9 ? ['o', 'O'] : t === 10 ? ['S', 'S'] : ['h', 'h']
    cell(c, x, y, body[0], a)
    if (body[1]) { cell(c, x + 1, y, body[1], a); cell(c, x, y - 1, body[0], a) }
  }
}

// Detection box: loose around the page, then it snaps tight around the letter.
const LOOSE = [PAGE.x + 3, PAGE.y + 3, PAGE.x + 48, PAGE.y + 48]
const TIGHT = [PAGE.x + 13, PAGE.y + 6, PAGE.x + 39, PAGE.y + 47]
function box(c, b, ch, a, dashed, tabFill) {
  const [x0, y0, x1, y1] = b.map(Math.round)
  for (let x = x0; x <= x1; x++) for (const y of [y0, y1]) if (!dashed || (x - x0) % 2 === 0) cell(c, x, y, ch, a)
  for (let y = y0; y <= y1; y++) for (const x of [x0, x1]) if (!dashed || (y - y0) % 2 === 0) cell(c, x, y, ch, a)
  if (dashed) return
  // thicker corners
  for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
    for (let k = 0; k < 4; k++) { cell(c, x + sx * k, y + sy, ch, a); cell(c, x + sx, y + sy * k, ch, a) }
  }
  if (tabFill > 0) { // a label tab with a confidence bar, no text
    for (let y = y0 - 4; y < y0; y++) for (let x = x0; x <= x0 + 11; x++) cell(c, x, y, 't', a)
    const n = Math.round(9 * tabFill)
    for (let x = x0 + 1; x < x0 + 1 + n; x++) cell(c, x, y0 - 2, 'w', a)
  }
}

function writing(c, i) {
  // f0: pencil waits at the start. f1..f7: writing. f8..10: box snaps. f20..23: the page clears.
  const clear = i >= 20 ? [0.75, 0.5, 0.25, 0][i - 20] : 1
  const f = i === 0 || i >= 23 ? 0 : Math.min(1, i / 7)
  const tip = letter(c, f, clear)
  const start = [PAGE.x + 18, PAGE.y + 30]
  if (i === 0) pencil(c, start[0] + 1, start[1] - 1, 1)
  else if (i <= 7) pencil(c, tip[0], tip[1], 1)
  else if (i === 8) pencil(c, tip[0] + 4, tip[1] - 5, 0.55)
  else if (i >= 21) pencil(c, start[0] + 2, start[1] - 2, [0.35, 0.7, 1][i - 21])
  if (i === 8) box(c, LOOSE, 'T', 0.8, true, 0)
  if (i === 9) box(c, LOOSE.map((v, k) => (v + TIGHT[k]) / 2), 'T', 1, true, 0)
  if (i === 10) {
    box(c, TIGHT.map((v, k) => v + (k < 2 ? -1 : 1)), 't', 0.45, false, 0)
    box(c, TIGHT, 'T', 1, false, 0.3)
  }
  if (i >= 11) box(c, TIGHT, 't', clear, false, i === 11 ? 0.7 : 1)
}

// ---- medal on a ribbon hanging from a nail under the page ----
const PIVOT = [108, 80]
const DIGIT = ['.pppp.', 'pp..pp', '....pp', '...pp.', '..ppp.', '....pp', '....pp', 'pp..pp', '.pppp.']
function medal(c, i) {
  cell(c, PIVOT[0], PIVOT[1], 'S'); cell(c, PIVOT[0], PIVOT[1] - 1, 'k')
  const deg = SWING[i]
  if (deg === null) return
  const th = (deg * Math.PI) / 180, sx = Math.sin(th), sy = Math.cos(th)
  const L = 12, R = 10
  for (let t = 0.5; t <= L; t += 0.3) for (const [off, ch] of [[-1.5, 'T'], [-0.5, 't'], [0.5, 'o'], [1.5, 'O']]) {
    cell(c, PIVOT[0] + t * sx + off * sy, PIVOT[1] + t * sy - off * sx, ch)
  }
  const mx = Math.round(PIVOT[0] + (L + R) * sx), my = Math.round(PIVOT[1] + (L + R) * sy)
  cell(c, PIVOT[0] + L * sx, PIVOT[1] + L * sy, 'S')
  for (let y = -R - 1; y <= R + 1; y++) for (let x = -R - 1; x <= R + 1; x++) {
    const r = Math.hypot(x, y)
    if (r > R + 0.5) continue
    let ch = r > R - 0.5 ? 'k' : r > R - 1.5 ? 'N' : 'n'
    if (ch === 'n' && x + y < -R * 0.75) ch = 'l'
    if (ch === 'n' && x + y > R * 0.8) ch = 'O'
    if (ch === 'n' && Math.abs(r - (R - 3)) < 0.5 && (x + y) % 2 === 0) ch = 'N'
    cell(c, mx + x, my + y, ch)
  }
  DIGIT.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'p') cell(c, mx - 2 + x, my - 3 + y, 'N') }))
  bitmap(c, DIGIT, mx - 3, my - 4)
  if (i >= 16 && i <= 19) { // settled: sparkles
    const spots = [[mx - 14, my - 6], [mx + 13, my - 3], [mx - 12, my + 9], [mx + 11, my + 10]]
    spots.forEach(([x, y], k) => {
      if ((k + i) % 2) return
      cell(c, x, y, 'w')
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) cell(c, x + dx, y + dy, 'm')
    })
  }
}

// ---- a mug of coffee with steam ----
const MUG = [
  'kkkkkkkkkk...',
  'kNNNNNNNNk...',
  'kppppppppkpp.',
  'kppppppppk..p',
  'kttttttttk..p',
  'kppppppppk..p',
  'kppppppppkpp.',
  'kppppppppk...',
  'kPPPPPPPPk...',
  '.kkkkkkkk....',
]
function mug(c, i) {
  bitmap(c, MUG, 62, GROUND - 10)
  // three wisps of steam rising on a 6-frame cycle (4 cycles per loop)
  for (const [x0, phase] of [[64, 0], [66, 2], [68, 4]]) for (let k = 0; k < 2; k++) {
    const s = (i + phase + k * 3) % 6
    const y = GROUND - 12 - s * 1.5
    const x = x0 + Math.round(Math.sin((y + x0) * 0.7))
    cell(c, x, Math.round(y), 'w', 0.5 * (1 - s / 6))
    cell(c, x, Math.round(y) - 1, 'w', 0.35 * (1 - s / 6))
  }
}

// ---- Gracie, from the real spritesheet, at 1.5x ----
async function gracieFrames() {
  const out = []
  for (let col = 0; col < 6; col++) {
    const { data } = await sharp(`${ROOT}/spritesheet.webp`)
      .extract({ left: col * 192, top: 7 * 208, width: 192, height: 208 })
      .resize(288, 312, { kernel: 'nearest' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    out.push(data)
  }
  return out
}
function blitGracie(c, data, left, top) {
  for (let y = 0; y < 312; y++) for (let x = 0; x < 288; x++) {
    const j = (y * 288 + x) * 4, a = data[j + 3] / 255
    if (a > 0) pix(c, left + x, top + y, [data[j], data[j + 1], data[j + 2]], a)
  }
}

async function render() {
  const gracie = await gracieFrames()
  // Rest the figure on the ground line: find the lowest opaque row across the laptop poses.
  let bottom = 0
  for (const d of gracie) for (let y = 0; y < 312; y++) for (let x = 0; x < 288; x++) if (d[(y * 288 + x) * 4 + 3] > 128) bottom = Math.max(bottom, y)
  const top = GROUND * U + 4 - bottom, left = -36
  const frames = []
  for (let i = 0; i < N; i++) {
    const c = canvas()
    background(c, i)
    stars(c, i)
    moon(c, i)
    clock(c, i)
    page(c)
    writing(c, i)
    mug(c, i)
    blitGracie(c, gracie[POSE[i]], left, top)
    medal(c, i)
    const rgb = Buffer.from(Uint8Array.from(c, (v) => Math.round(v)))
    frames.push(await sharp(rgb, { raw: { width: W, height: W, channels: 3 } }).resize(768, 768, { kernel: 'nearest' }).png().toBuffer())
  }
  return frames
}

;(async () => {
  const frames = await render()
  if (FRAMES) {
    fs.mkdirSync(FRAMES, { recursive: true })
    frames.forEach((f, i) => fs.writeFileSync(`${FRAMES}/f${String(i).padStart(2, '0')}.png`, f))
  }
  await sharp(frames, { join: { animated: true } })
    .webp({ lossless: true, effort: 6, minSize: true, loop: 0, delay: Array(N).fill(DELAY) })
    .toFile(`${OUT}/${SLUG}-motion.webp`)
  await sharp(frames[STILL]).webp({ lossless: true, effort: 6 }).toFile(`${OUT}/${SLUG}.webp`)
  for (const f of [`${SLUG}-motion.webp`, `${SLUG}.webp`]) console.log(f, fs.statSync(`${OUT}/${f}`).size, 'bytes')
})()
