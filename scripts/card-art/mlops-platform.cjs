// Usage: node scripts/card-art/mlops-platform.cjs [outDir]
// Animated pixel picture for the MLOps platform card. Kept generic on purpose.
//
// Gracie works the dock with her real `carry` frames. A lift carries job crates of three sizes up
// past a rack of three GPU cards. Each crate shows, as ticks, how many memory blocks it needs, and it
// slides into the card whose gauge has exactly that much free. The gauge fills, the job runs, then
// it frees its blocks and drops a checkpoint disk into the storage bucket. A small terminal types a
// new job each time a crate is loaded, and a ship's wheel turns slowly over it all.
//
// Every element is a pure function of the frame index t (mod N), so the loop has no seam.
// Props are drawn at 384 px (3 px a pixel, Gracie's own grid at 1.5x), scaled 2x with nearest
// neighbour, and Gracie is laid on top at 3x so each of her pixels is an even 3x3 block.
const sharp = require('sharp')
const fs = require('fs')
const path = require('path')

const ROOT = process.env.GRACIE_ROOT || 'public/pets/hatch-pet-plus/bunny'
const OUT = process.argv[2] || 'public/images/experience/art'
const SLUG = 'mlops-platform'
const N = 24 // frames in the loop
const DELAY = 75 // ms a frame
const HOLD = 3 // output frames per Gracie frame: 8 carry frames x 3 = 24, one full walk cycle
const STILL = Number(process.env.STILL || 15) // reduced-motion picture: a crate entering the card that fits it
const GRACIE = { left: -66, top: 76 } // in 384 px space, like compose-card-art.cjs

const PAL = {
  k: '#071013', w: '#e8fffb', t: '#66fcf1', T: '#2a8f88', d: '#16323a', o: '#ff9933', O: '#c46a12',
  y: '#ffd54a', Y: '#c99a1c', b: '#4b8cf0', B: '#2a4f8f', s: '#24303d', S: '#6b7f95', m: '#f7e7a1',
  e: '#3a4a5c', f: '#1b2a38', q: '#7fb0ff',
  // cardboard, matched to the box Gracie carries
  c: '#5a1e08', x: '#e0902e', X: '#f6bc44', z: '#b0641c',
}

const mod = (a, m) => ((a % m) + m) % m

// ---------- drawing ----------
let out = []
const rect = (x, y, w, h, c) => {
  if (w > 0 && h > 0) out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PAL[c] || c}"/>`)
}
const cell = (x, y, c) => rect(x, y, 3, 3, c)

function background() {
  // Dark navy with a faint teal dot on every 8th 6 px cell, like the site's grid.
  rect(0, 0, 384, 384, '#0e1a26')
  for (let y = 24; y < 384; y += 48) for (let x = 24; x < 384; x += 48) {
    out.push(`<rect x="${x}" y="${y}" width="6" height="6" fill="#66fcf1" opacity=".09"/>`)
  }
}

// ---------- ship's wheel (eight spokes, generic) ----------
function wheel(cx, cy, theta) {
  const n = 26
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const dx = (i + 0.5 - n / 2) * 3
    const dy = (j + 0.5 - n / 2) * 3
    const rr = Math.hypot(dx, dy)
    const phi = Math.atan2(dy, dx) - theta
    const k = Math.round(phi / (Math.PI / 4))
    const perp = Math.abs(rr * Math.sin(phi - k * (Math.PI / 4)))
    let c = null
    if (rr <= 4) c = 'w'
    else if (rr <= 7.5) c = 'o'
    else if (rr <= 9.5) c = 'k'
    else if (rr >= 20 && rr <= 27) c = rr < 21.6 || rr > 25.4 ? 'k' : 'T'
    else if (rr < 20 && perp <= 2.3) c = 'S'
    else if (rr > 27 && rr <= 37.5 && perp <= (rr > 31 ? 4.4 : 2.6)) c = rr > 35.8 || perp > 3 ? 'k' : 'o'
    if (c) cell(cx - (n / 2) * 3 + i * 3, cy - (n / 2) * 3 + j * 3, c)
  }
}

// ---------- GPU card ----------
function fan(cx, cy, theta) {
  const n = 10
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const dx = (i + 0.5 - n / 2) * 3
    const dy = (j + 0.5 - n / 2) * 3
    const rr = Math.hypot(dx, dy)
    if (rr > 15.2) continue
    let c
    if (rr > 12.8) c = 'k'
    else if (rr < 3.4) c = 't'
    else if (rr < 5) c = 'S'
    else c = mod(Math.atan2(dy, dx) - theta - rr * 0.06, Math.PI / 2) < Math.PI / 4.4 ? 'S' : 'k'
    cell(cx - 15 + i * 3, cy - 15 + j * 3, c)
  }
}

// A crate needs n memory blocks and shows them as n ticks. w x h in px.
const CRATES = {
  L: { w: 39, h: 36, n: 5 },
  M: { w: 33, h: 30, n: 3 },
  S: { w: 27, h: 24, n: 2 },
}

function crate(x, y, type) {
  const { w, h, n } = CRATES[type]
  rect(x, y, w, h, 'c')
  rect(x + 3, y + 3, w - 6, h - 6, 'x')
  rect(x + 3, y + 3, w - 6, 3, 'X') // lid light
  if (h >= 30) rect(x + 3, y + 9, w - 6, 3, 'z') // lid seam
  rect(x + w - 6, y + 6, 3, h - 9, 'z') // shade on the right
  rect(x + 3, y + h - 6, w - 6, 3, 'z')
  // the ticks: one per memory block the job needs
  const band = 2 * n - 1
  const bx = x + 3 + (((w - 6) / 3 - band) / 2) * 3
  const by = y + h - 12
  rect(bx - 3, by - 3, band * 3 + 6, 9, 'c')
  for (let i = 0; i < n; i++) cell(bx + i * 6, by, 'w')
}

// ---------- the lift ----------
const LIFT = { x: 159, w: 45, bottom: 330, top: 24, speed: 9, gap: 8 } // a platform every 8 frames

// Rows, top to bottom. L is the crate's bottom line when it lines up with the card slot.
// base: blocks already used by other jobs. type: the crate that fits the free blocks exactly.
const ROWS = [
  { L: 69, base: 5, type: 'L', spawn: 0 },
  { L: 141, base: 7, type: 'M', spawn: 16 },
  { L: 213, base: 8, type: 'S', spawn: 8 },
]
for (const row of ROWS) {
  row.n = CRATES[row.type].n
  row.ride = (LIFT.bottom - row.L) / LIFT.speed // frames on the lift
  row.dock = mod(row.spawn + row.ride + 3, N) // the gauge starts filling
}
const RUN = 12 // frames a job runs before it saves and frees its blocks

// How many of the row's job blocks are lit at frame t, and whether they flash.
function rowState(row, t) {
  const u = mod(t - row.dock, N)
  if (u < row.n) return { fill: u + 1, flash: false, busy: true }
  if (u < RUN) return { fill: row.n, flash: false, busy: true }
  if (u === RUN) return { fill: row.n, flash: true, busy: true }
  if (u <= RUN + row.n) return { fill: row.n - (u - RUN), flash: false, busy: false }
  return { fill: 0, flash: false, busy: false }
}

const RACK = { x: 213, right: 381, top: 12, bottom: 249 }

function rackBack() {
  const { x, right, top, bottom } = RACK
  rect(x, top, right - x, bottom - top, 'k')
  rect(x + 6, top + 15, right - x - 12, bottom - top - 21, '#111f2c')
}

function rackFront(t) {
  const { x, right, top, bottom } = RACK
  // top cap with one status light per row
  rect(x, top, right - x, 15, 'k')
  rect(x + 3, top + 3, right - x - 6, 9, 'S')
  rect(x + 3, top + 9, right - x - 6, 3, 'e')
  ROWS.forEach((row, i) => rect(x + 12 + i * 12, top + 3, 6, 6, rowState(row, t).busy ? 'o' : 'T'))
  for (let i = 0; i < 6; i++) rect(right - 66 + i * 9, top + 6, 6, 3, 'k') // vent slots
  // side posts, open where each crate slides in
  let y = top + 15
  for (const row of ROWS) {
    const a = row.L - 39
    rect(x, y, 6, a - y, 'k'); rect(x + 3, y, 3, a - y, 'S')
    y = row.L + 3
  }
  rect(x, y, 6, bottom - y, 'k'); rect(x + 3, y, 3, bottom - y, 'S')
  rect(right - 6, top + 15, 6, bottom - top - 15, 'k'); rect(right - 6, top + 15, 3, bottom - top - 15, 'S')
  // bottom rail and feet
  rect(x, bottom - 6, right - x, 6, 'k'); rect(x + 3, bottom - 6, right - x - 6, 3, 'S')
  rect(x + 6, bottom, 9, 9, 'k'); rect(right - 15, bottom, 9, 9, 'k')
}

function card(row, t) {
  const y0 = row.L - 39
  const x0 = 222
  const w = 150
  const st = rowState(row, t)
  rect(x0, y0, w, 42, 'k')
  rect(x0 + 3, y0 + 3, w - 6, 36, 's')
  rect(x0 + 3, y0 + 3, w - 6, 3, 'e')
  // the slot the crate enters, lit while a job is landing
  const u = mod(t - row.dock, N)
  rect(x0 + 3, y0 + 6, 6, 30, u >= N - 2 || u < 1 ? 'o' : 'k')
  rect(x0 + 9, y0 + 6, 3, 30, 'e')
  // two fans and a heatsink
  const th = (t * Math.PI) / 12 + row.L // 15 degrees a frame, 360 a loop
  fan(x0 + 36, y0 + 21, th)
  fan(x0 + 75, y0 + 21, th + 0.4)
  for (let i = 0; i < 9; i++) rect(x0 + 96 + i * 6, y0 + 9, 3, 24, i % 2 ? 'k' : 'S')
  // power light
  rect(x0 + w - 15, y0 + 9, 6, 6, st.busy ? 'o' : 'T')
  rect(x0 + w - 15, y0 + 18, 6, 15, 'k')
  // gold contacts under the card
  for (let i = 0; i < 14; i++) rect(x0 + 18 + i * 6, row.L + 3, 3, 3, 'Y')

  // memory gauge: 10 blocks, used (teal), this job (orange), free (dark)
  const gy = row.L + 9
  rect(x0, gy, w, 18, 'k')
  for (let i = 0; i < 10; i++) {
    let c = 'f'
    if (i < row.base) c = 'T'
    else if (i < row.base + st.fill) c = st.flash ? 'w' : 'o'
    const bx = x0 + 3 + i * 15
    const bw = i === 9 ? 9 : 12
    rect(bx, gy + 3, bw, 12, c)
    if (c === 'o') rect(bx, gy + 3, bw, 3, 'y')
    if (c === 'T') rect(bx, gy + 3, bw, 3, 't')
  }
}

// Platforms sit behind the crates that slide off them.
function platforms(t) {
  const { x, w, bottom, top, speed, gap } = LIFT
  for (let j = 0; j < 6; j++) {
    const a = mod(t, gap) + j * gap
    const y = bottom - a * speed
    if (y < top || y > bottom) continue
    rect(x - 3, y, w + 6, 3, 't')
    rect(x - 3, y + 3, w + 6, 3, 'T')
    rect(x, y + 6, w, 3, 'k')
  }
}

function lift(t) {
  const { x, w, bottom, top, speed } = LIFT
  // rails, with chain marks moving up with the platforms
  for (const rx of [x - 6, x + w]) {
    rect(rx, top - 6, 6, bottom - top + 9, 'k')
    for (let y = top; y < bottom; y += 3) cell(rx + (rx < x ? 3 : 0), y, mod(y + t * speed, 36) < 18 ? 'S' : 'e')
  }
  // housing on top with a running light
  rect(x - 9, 6, w + 18, 21, 'k')
  rect(x - 6, 9, w + 12, 15, 'S')
  rect(x - 6, 18, w + 12, 6, 'e')
  rect(x + 6 + mod(Math.floor(t / 2), 4) * 9, 12, 6, 3, 't')
  // pit at the bottom, with warning stripes
  rect(x - 9, bottom + 3, w + 18, 21, 'k')
  for (let j = 0; j < 5; j++) for (let i = 0; i < (w + 12) / 3; i++) {
    cell(x - 6 + i * 3, bottom + 6 + j * 3, mod(i + j, 6) < 3 ? 'y' : 'k')
  }
}

// Crates riding the lift, then sliding into their card.
function crates(t, phase) {
  for (const row of ROWS) {
    const { w, h } = CRATES[row.type]
    const ox = LIFT.x + (LIFT.w - w) / 2
    for (let m = 0; m < 3; m++) {
      const a = mod(t - row.spawn, N) + m * N
      if (a > row.ride + 4) continue
      if (a <= row.ride) {
        if (phase === 'lift') crate(ox, LIFT.bottom - a * LIFT.speed - h - (a === 0 ? 6 : 0), row.type)
      } else if (phase === 'slide') {
        crate(ox + 18 * (a - row.ride), row.L - h, row.type)
      }
    }
  }
}

// ---------- terminal: a new job is typed each time a crate is loaded ----------
function terminal(t) {
  const x = 222
  const y = 294
  rect(x, y, 57, 48, 'k')
  rect(x + 3, y + 3, 51, 36, 'S')
  rect(x + 6, y + 6, 45, 30, 'd')
  rect(x + 21, y + 39, 15, 6, 'S')
  rect(x + 12, y + 45, 33, 3, 'S')
  // prompt chevrons and typed lines (bars, nothing readable)
  const q = mod(t, LIFT.gap)
  const lines = [[9, 't', 7], [12, 'S', 4], [15, 'o', Math.min(q + 1, 5)]]
  lines.forEach(([yy, c, len], i) => {
    const ly = y + 6 + i * 9 + 3
    cell(x + 9, ly, 'T')
    rect(x + 15, ly, len * 3 + (i === 2 ? 0 : 3), 3, c)
    if (i === 2 && q % 4 < 2) cell(x + 15 + len * 3 + 3, ly, 'w') // blinking cursor
  })
}

// ---------- storage bucket ----------
const BUCKET = { cx: 330, top: 300, bottom: 372 }

function ellipseCells(cx, cy, a, b, fn) {
  for (let y = cy - b; y < cy + b; y += 3) for (let x = cx - a; x < cx + a; x += 3) {
    const dx = (x + 1.5 - cx) / a
    const dy = (y + 1.5 - cy) / b
    const d = dx * dx + dy * dy
    if (d <= 1) fn(x, y, d, dy)
  }
}

function bucketBack() {
  const { cx, top } = BUCKET
  // handle
  for (let a = Math.PI; a <= 2 * Math.PI + 0.01; a += 0.05) {
    rect(cx + Math.round((Math.cos(a) * 36) / 3) * 3 - 3, top - 6 + Math.round((Math.sin(a) * 27) / 3) * 3, 6, 6, 'k')
  }
  for (let a = Math.PI + 0.1; a <= 2 * Math.PI - 0.1; a += 0.05) {
    cell(cx + Math.round((Math.cos(a) * 36) / 3) * 3 - 3 + 1.5 - 1.5, top - 6 + Math.round((Math.sin(a) * 27) / 3) * 3, 'S')
  }
  // rim and the dark opening, with saved disks inside
  ellipseCells(cx, top, 45, 15, (x, y, d) => cell(x, y, d > 0.78 ? 'k' : 't'))
  ellipseCells(cx, top + 1.5, 39, 10.5, (x, y) => cell(x, y, 'k'))
  for (const [dx, dy] of [[-21, 3], [-6, 6], [12, 3], [24, 6]]) {
    rect(cx + dx - 6, top + dy - 3, 12, 3, 'T'); rect(cx + dx - 3, top + dy - 6, 6, 3, 'T')
  }
}

function bucketFront() {
  const { cx, top, bottom } = BUCKET
  for (let y = top; y < bottom; y += 3) {
    const hw = 42 - Math.round(((y - top) / (bottom - top)) * 2) * 3
    rect(cx - hw - 3, y, 2 * hw + 6, 3, 'k')
    rect(cx - hw, y, 2 * hw, 3, 'b')
    rect(cx + Math.round(hw / 9) * 3, y, hw - Math.round(hw / 9) * 3, 3, 'B')
    rect(cx - hw + 3, y, 6, 3, 'q')
  }
  rect(cx - 36, bottom, 72, 3, 'k')
  rect(cx - 39, bottom - 12, 78, 3, 'B')
  // front lip of the rim
  ellipseCells(cx, top, 45, 15, (x, y, d, dy) => { if (dy > 0.25) cell(x, y, d > 0.78 ? 'k' : 't') })
  // a storage glyph on the front: three stacked disks
  for (let i = 0; i < 3; i++) {
    rect(cx - 15, top + 21 + i * 9, 30, 6, 'k')
    rect(cx - 12, top + 21 + i * 9, 24, 3, i === 2 ? 'w' : 't')
  }
}

// Checkpoints: one per finished job, falling from the rack outlet into the bucket.
const FALL = [249, 255, 264, 276, 291, 306]
const firstFall = (row) => row.dock + RUN + 1
function checkpoints(t) {
  for (const row of ROWS) {
    const p = mod(t - firstFall(row), N)
    if (p >= FALL.length) continue
    const y = FALL[p]
    rect(324, y, 12, 12, 'k')
    rect(327, y + 3, 6, 6, 'w')
    rect(330, y + 3, 3, 3, 't')
  }
}

function outlet() {
  const y = RACK.bottom
  rect(321, y, 18, 12, 'k'); rect(324, y, 12, 9, 'S'); rect(324, y + 6, 12, 3, 'e')
}

function splashes(t) {
  const { cx, top } = BUCKET
  for (const row of ROWS) {
    const p = mod(t - firstFall(row), N) - FALL.length
    if (p !== 0 && p !== 1) continue
    const s = p === 0 ? 9 : 15
    for (const [dx, dy] of [[-s - 6, -9], [s + 3, -12], [-3, -s - 9]]) cell(cx + dx, top + dy, p === 0 ? 'w' : 't')
  }
}

function twinkles(t) {
  for (const [x, y, ph] of [[123, 30, 0], [117, 87, 8], [18, 114, 16]]) {
    const k = mod(t - ph, N)
    if (k >= 6) continue
    cell(x, y, k === 2 || k === 3 ? 'w' : 'm')
    if (k >= 1 && k <= 4) { cell(x - 3, y, 'm'); cell(x + 3, y, 'm'); cell(x, y - 3, 'm'); cell(x, y + 3, 'm') }
  }
}

function scene(t) {
  out = []
  background()
  twinkles(t)
  wheel(57, 51, (t * Math.PI) / 4 / N) // one spoke spacing a loop
  rackBack()
  platforms(t)
  crates(t, 'slide')
  ROWS.forEach((row) => card(row, t))
  rackFront(t)
  lift(t)
  crates(t, 'lift')
  terminal(t)
  bucketBack()
  checkpoints(t)
  outlet()
  bucketFront()
  splashes(t)
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" shape-rendering="crispEdges">${out.join('')}</svg>`)
}

// Gracie's carry frames at 3x of the sprite, which is 1.5x in the 384 px picture.
async function gracieFrames() {
  const frames = []
  for (let col = 0; col < 8; col++) {
    const cut = await sharp(`${ROOT}/motion/carry.webp`).extract({ left: col * 192, top: 0, width: 192, height: 208 }).png().toBuffer()
    frames.push(await sharp(cut).resize(576, 624, { kernel: 'nearest' }).png().toBuffer())
  }
  return frames
}

async function renderFrame(t, gracie) {
  const props = await sharp(scene(t)).resize(768, 768, { kernel: 'nearest' }).png().toBuffer()
  return sharp(props)
    .composite([{ input: gracie[Math.floor(mod(t, N) / HOLD) % 8], left: GRACIE.left * 2, top: GRACIE.top * 2 }])
    .removeAlpha()
    .raw()
    .toBuffer()
}

;(async () => {
  const gracie = await gracieFrames()
  const frames = []
  for (let t = 0; t < N; t++) frames.push(await renderFrame(t, gracie))
  // the seam: frame N must be frame 0
  if (!(await renderFrame(N, gracie)).equals(frames[0])) throw new Error('loop seam: frame N differs from frame 0')

  const motion = path.join(OUT, `${SLUG}-motion.webp`)
  await sharp(Buffer.concat(frames), { raw: { width: 768, height: 768 * N, channels: 3, pageHeight: 768 } })
    .webp({ lossless: true, effort: 6, loop: 0, delay: Array(N).fill(DELAY) })
    .toFile(motion)
  const still = path.join(OUT, `${SLUG}.webp`)
  await sharp(frames[STILL], { raw: { width: 768, height: 768, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(still)

  if (process.env.FRAMES_DIR) {
    for (let t = 0; t < N; t++) {
      const file = path.join(process.env.FRAMES_DIR, `f${String(t).padStart(2, '0')}.png`)
      await sharp(frames[t], { raw: { width: 768, height: 768, channels: 3 } }).png().toFile(file)
    }
  }
  console.log(`${motion} ${fs.statSync(motion).size} bytes, ${still} ${fs.statSync(still).size} bytes`)
})()
