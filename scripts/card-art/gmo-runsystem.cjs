// Usage: node scripts/card-art/gmo-runsystem.cjs [outDir] [framesDir]
// Animated pixel picture for the GMO-Z.com RUNSYSTEM card.
// Gracie stands thinking beside a desk (real sprite frames, spritesheet row 8, at 1.5x).
// Top right: handwritten forms ride a belt through a teal scan beam; on the far side of the beam
// each form comes out as neat data boxes with a green check (Vietnamese and Japanese OCR).
// On the desk: a technical drawing gets measured, and a GPU chip pulses and feeds the scanner.
// Top left: two shores joined by a bridge with data crossing it (the Vietnam to Japan link).
// Every moving part repeats a whole number of times in the loop, so the last frame runs into the first.
// Props are drawn by hand here, 3 px a cell on a 384 canvas, then the whole frame is scaled 2x.
const fs = require('fs')
const path = require('path')
const sharp = require('sharp')

const SHEET = (process.env.GRACIE_ROOT || 'public/pets/hatch-pet-plus/bunny') + '/spritesheet.webp'
const OUT = process.argv[2] || 'public/images/experience/art'
const FRAMES_DIR = process.argv[3] || ''
const SLUG = 'gmo-runsystem'
const N = 24 // frames in the loop
const DELAY = 100 // ms a frame
const STILL = 8 // frame used for the reduced-motion picture
const W = 384
const U = 3 // px a cell

const PAL = {
  k: '#071013', w: '#e8fffb', t: '#66fcf1', T: '#2a8f88', d: '#16323a', o: '#ff9933', O: '#c46a12',
  y: '#ffd54a', g: '#5fd068', G: '#2f8a3a', s: '#24303d', S: '#6b7f95', p: '#f3ead2', P: '#cbbf9f',
  m: '#f7e7a1', n: '#d98c4a', N: '#8a5220', B: '#2a4f8f',
  win: '#08111a', bp: '#163a5c', bg: '#1d4a72', bl: '#9fd6ff', cab: '#1b2a37',
}
const RGB = Object.fromEntries(Object.entries(PAL).map(([k, h]) => [k, [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))]))

class Canvas {
  constructor() {
    this.d = new Uint8Array(W * W * 4)
    this.clip = null
  }
  put(x, y, col, a = 1) {
    if (x < 0 || y < 0 || x >= W || y >= W) return
    const c = this.clip
    if (c && (x < c[0] || x >= c[2] || y < c[1] || y >= c[3])) return
    const i = (y * W + x) * 4
    const rgb = typeof col === 'string' ? RGB[col] : col
    for (let j = 0; j < 3; j++) this.d[i + j] = Math.round(this.d[i + j] * (1 - a) + rgb[j] * a)
    this.d[i + 3] = 255
  }
  rect(x, y, w, h, col, a = 1) {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.put(xx, yy, col, a)
  }
  // Cell units from here on.
  box(cx, cy, cw, ch, col, a = 1) { this.rect(cx * U, cy * U, cw * U, ch * U, col, a) }
  cell(cx, cy, col, a = 1) { this.box(cx, cy, 1, 1, col, a) }
  bmp(rows, cx, cy) {
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (RGB[ch]) this.cell(cx + x, cy + y, ch) }))
  }
  clipCells(x0, y0, x1, y1) { this.clip = [x0 * U, y0 * U, x1 * U, y1 * U] }
}

// ---------- background: navy with a faint teal dot every 48 px, as on the other cards ----------
function background(cv) {
  cv.rect(0, 0, W, W, [0x0e, 0x1a, 0x26])
  for (let y = 24; y < W; y += 48) for (let x = 24; x < W; x += 48) cv.rect(x, y, 6, 6, 't', 0.09)
}

// ---------- top left: two shores and a bridge ----------
function shores(cv, f) {
  // Water, drifting one cell every 4 frames over a 6-cell pattern.
  const sh = Math.floor(f / 4) % 6
  for (let x = 1; x < 60; x++) {
    if ((x + sh) % 6 < 2) cv.cell(x, 39, 'T', 0.45)
    if ((x + sh + 3) % 6 < 2) cv.cell(x, 41, 'T', 0.25)
  }
  // Left shore: a low coast with a small office block (the delivery centre).
  cv.box(1, 35, 15, 3, 'G'); cv.box(1, 34, 13, 1, 'g'); cv.box(1, 38, 16, 1, 'd')
  cv.box(4, 26, 7, 8, 's'); cv.box(4, 25, 7, 1, 'S')
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const lit = (r * 3 + c + Math.floor(f / 6)) % 4 !== 0
    cv.cell(5 + c * 2, 27 + r * 2, lit ? 't' : 'T', lit ? 1 : 0.6)
  }
  // Right shore: a coast under a snow-capped mountain.
  cv.box(44, 35, 16, 3, 'G'); cv.box(46, 34, 14, 1, 'g'); cv.box(43, 38, 17, 1, 'd')
  const peak = [
    '.......ww.......',
    '......wwww......',
    '.....wwSwww.....',
    '....wSSSSwSS....',
    '...SSSSSSSSSS...',
    '..SSSSSSSSSSSS..',
    '.SSSSSSSSSSSSSS.',
    'SSSSSSSSSSSSSSSS',
  ]
  cv.bmp(peak, 44, 26)
  // Bridge: an arch over a straight deck, with hangers.
  for (let x = 16; x <= 44; x++) {
    const y = 31 - Math.round(8 * Math.sin((Math.PI * (x - 16)) / 28))
    cv.cell(x, y, 'S')
    if (x % 4 === 0 && y < 30) for (let yy = y + 1; yy < 31; yy++) cv.cell(x, yy, 'S', 0.35)
  }
  cv.box(14, 31, 32, 1, 'S'); cv.box(14, 32, 32, 1, 'k')
  // Data crossing the deck, left to right: 3 packets, 8 cells apart, one cell a frame.
  for (let k = 0; k < 3; k++) {
    const x = 18 + ((f + 8 * k) % 24)
    cv.cell(x - 1, 30, k === 1 ? 'o' : 't', 0.35)
    cv.cell(x, 30, k === 1 ? 'o' : 't')
  }
  // A few stars that twinkle.
  const stars = [[22, 6, 0], [9, 13, 3], [36, 9, 6], [52, 4, 9], [29, 16, 2]]
  for (const [x, y, ph] of stars) {
    const s = (f + ph) % 12
    cv.cell(x, y, 'm', s < 6 ? 0.9 : 0.35)
    if (s === 0 || s === 1) { cv.cell(x - 1, y, 'm', 0.5); cv.cell(x + 1, y, 'm', 0.5); cv.cell(x, y - 1, 'm', 0.5); cv.cell(x, y + 1, 'm', 0.5) }
  }
}

// ---------- top right: the scanner ----------
const PANEL = { x0: 63, y0: 3, x1: 127, y1: 46 } // outer, cells, exclusive end
const INNER = { x0: 66, y0: 6, x1: 124, y1: 43 }
const BEAM = 95
const FORM_W = 19
const FORM_H = 26
const FORM_Y = 13
const PITCH = 24

// Handwriting, made up on purpose so it reads as no real word.
// Rows 1-2: Latin-like joined strokes with diacritic dots. Rows 3-4: short kana-like strokes.
const HAND = [
  [
    '..B.......B.',
    '............',
    '.BB.BB...BB.',
    'B..B..B.B..B',
  ],
  [
    '..BB.....B..',
    '.B..........',
    '.B.BB..BB.BB',
    'B.B..B.B.B..',
  ],
  [
    'BBB.B.B.BB..',
    '..B.B.B..BB.',
    '.B....B...B.',
    'B....B...B..',
  ],
  [
    'BB..BBB.B.B.',
    '.BB...B.B.B.',
    '..B..B....B.',
    '.B..B....B..',
  ],
]
const ROWS_Y = [4, 9, 14, 19]
const VALUE_LEN = [9, 7, 10, 6]

function paper(cv, ox, oy) {
  cv.box(ox, oy, FORM_W, FORM_H, 'k')
  cv.box(ox + 1, oy + 1, FORM_W - 2, FORM_H - 2, 'p')
  cv.box(ox + 1, oy + FORM_H - 2, FORM_W - 2, 1, 'P')
  // Folded corner.
  cv.cell(ox + FORM_W - 2, oy + 1, 'k'); cv.cell(ox + FORM_W - 3, oy + 1, 'P'); cv.cell(ox + FORM_W - 2, oy + 2, 'P')
  cv.box(ox + 2, oy + 2, 7, 1, 'P')
  ROWS_Y.forEach((ry, r) => {
    cv.box(ox + 2, oy + ry + 1, 2, 2, 'P')
    cv.box(ox + 5, oy + ry + 4, 12, 1, 'P')
    cv.bmp(HAND[r], ox + 5, oy + ry)
  })
}

function data(cv, ox, oy) {
  cv.box(ox, oy, FORM_W, FORM_H, 'k')
  cv.box(ox + 1, oy + 1, FORM_W - 2, FORM_H - 2, 'T')
  cv.box(ox + 2, oy + 2, FORM_W - 4, FORM_H - 4, 'd')
  cv.box(ox + 2, oy + 2, 7, 1, 't')
  // Green check badge.
  cv.bmp(['...g', '..g.', 'g.g.', '.g..'], ox + 13, oy + 1)
  ROWS_Y.forEach((ry, r) => {
    cv.box(ox + 2, oy + ry + 1, 2, 2, 'S')
    const len = VALUE_LEN[r]
    const fill = r % 2 ? 'o' : 't'
    cv.box(ox + 5, oy + ry + 1, len, 3, 'k')
    cv.box(ox + 6, oy + ry + 2, len - 2, 1, fill)
  })
}

function scanner(cv, f) {
  // Body.
  cv.box(PANEL.x0, PANEL.y0, PANEL.x1 - PANEL.x0, PANEL.y1 - PANEL.y0, 'k')
  cv.box(PANEL.x0 + 1, PANEL.y0 + 1, PANEL.x1 - PANEL.x0 - 2, PANEL.y1 - PANEL.y0 - 2, 's')
  cv.box(PANEL.x0 + 1, PANEL.y0 + 1, PANEL.x1 - PANEL.x0 - 2, 1, 'S', 0.5)
  cv.box(INNER.x0 - 1, INNER.y0 - 1, INNER.x1 - INNER.x0 + 2, INNER.y1 - INNER.y0 + 2, 'k')
  cv.box(INNER.x0, INNER.y0, INNER.x1 - INNER.x0, INNER.y1 - INNER.y0, 'win')
  // Status lights on the rim.
  cv.cell(PANEL.x1 - 4, PANEL.y0 + 1, f % 8 < 4 ? 'g' : 'G')
  cv.cell(PANEL.x1 - 6, PANEL.y0 + 1, 'o')
  // Belt, ticks running left one cell a frame.
  const belt = 40
  cv.box(INNER.x0, belt, INNER.x1 - INNER.x0, 2, 'S')
  for (let x = INNER.x0; x < INNER.x1; x++) if ((x + f) % 4 === 0) cv.cell(x, belt + 1, 'k')
  // Forms, moving left one cell a frame; one pitch a loop.
  cv.clipCells(INNER.x0, INNER.y0, INNER.x1, INNER.y1)
  for (let k = -1; k < 4; k++) {
    const ox = INNER.x0 + 2 + PITCH * k - f
    if (ox + FORM_W < INNER.x0 || ox > INNER.x1) continue
    cv.clipCells(Math.max(INNER.x0, BEAM + 1), INNER.y0, INNER.x1, INNER.y1)
    paper(cv, ox, FORM_Y)
    cv.clipCells(INNER.x0, INNER.y0, BEAM, INNER.y1)
    data(cv, ox, FORM_Y)
  }
  cv.clip = null
  // Beam: white core, teal glow, and a bright spot that sweeps down and back up once a loop.
  for (let y = INNER.y0; y < INNER.y1; y++) {
    cv.cell(BEAM - 1, y, 't', 0.4); cv.cell(BEAM + 1, y, 't', 0.4)
    cv.cell(BEAM - 2, y, 't', 0.12); cv.cell(BEAM + 2, y, 't', 0.12)
    cv.cell(BEAM, y, f % 2 ? 't' : 'w')
  }
  const tri = f < N / 2 ? f / (N / 2) : (N - f) / (N / 2)
  const sy = FORM_Y + 1 + Math.round(tri * (FORM_H - 4))
  cv.box(BEAM - 1, sy, 3, 2, 'w')
  cv.cell(BEAM - 2, sy, 't'); cv.cell(BEAM + 2, sy + 1, 't')
  cv.box(BEAM + 3, sy, 2, 1, 't', 0.6); cv.box(BEAM - 4, sy + 1, 2, 1, 't', 0.6)
  // Scan heads.
  cv.box(BEAM - 3, INNER.y0, 7, 2, 'S'); cv.box(BEAM - 2, INNER.y0 + 2, 5, 1, 'k')
  cv.box(BEAM - 3, PANEL.y1 - 4, 7, 2, 'S'); cv.box(BEAM - 2, PANEL.y1 - 5, 5, 1, 'k')
}

// ---------- the cable from the GPU up to the scan head ----------
const CABLE = [[112, 77], [112, 50], [BEAM, 50], [BEAM, 46]] // 27 + 17 + 4 = 48 cells
function cablePoints() {
  const pts = []
  for (let i = 0; i < CABLE.length - 1; i++) {
    const [x0, y0] = CABLE[i]; const [x1, y1] = CABLE[i + 1]
    const n = Math.abs(x1 - x0) + Math.abs(y1 - y0)
    for (let j = 0; j < n; j++) pts.push([x0 + Math.sign(x1 - x0) * j, y0 + Math.sign(y1 - y0) * j])
  }
  return pts
}
const CABLE_PTS = cablePoints()
function cable(cv, f) {
  for (const [x, y] of CABLE_PTS) cv.cell(x, y, 'cab')
  cv.cell(...CABLE[CABLE.length - 1], 'S')
  // 8 packets, 6 cells apart, one cell a frame toward the scanner.
  const L = CABLE_PTS.length
  for (let k = 0; k < 8; k++) {
    const i = (6 * k + f) % L
    cv.cell(...CABLE_PTS[i], k % 2 ? 'o' : 't')
    if (i > 0) cv.cell(...CABLE_PTS[i - 1], k % 2 ? 'o' : 't', 0.3)
  }
}

// ---------- desk ----------
function desk(cv) {
  cv.box(60, 103, 68, 1, 'k')
  cv.box(60, 104, 68, 2, 'n')
  cv.box(60, 106, 68, 1, 'N')
  cv.box(60, 107, 68, 1, 'k')
  for (const lx of [63, 122]) { cv.box(lx, 108, 3, 20, 'N'); cv.box(lx + 2, 108, 1, 20, 'k', 0.5) }
}

// ---------- technical drawing on a board, measured in turn: width, then height ----------
const BOARD = { x0: 64, y0: 57, x1: 98, y1: 100 }
function blueprint(cv, f) {
  const { x0, y0, x1, y1 } = BOARD
  // Stand.
  cv.box(x0 + 4, y1, 2, 3, 'N'); cv.box(x1 - 6, y1, 2, 3, 'N')
  cv.box(x0, y0, x1 - x0, y1 - y0, 'k')
  cv.box(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2, 'n')
  cv.box(x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4, 'bp')
  for (let x = x0 + 4; x < x1 - 2; x += 4) cv.box(x, y0 + 2, 1, y1 - y0 - 4, 'bg', 0.6)
  for (let y = y0 + 4; y < y1 - 2; y += 4) cv.box(x0 + 2, y, x1 - x0 - 4, 1, 'bg', 0.6)
  // An L-shaped bracket with a hole.
  const L = 69; const R = 87; const Tp = 63; const Bt = 86; const nx = 79; const ny = 73
  const line = (ax, ay, bx, by) => {
    for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) cv.cell(x, y, 'bl')
  }
  line(L, Tp, nx, Tp); line(nx, Tp, nx, ny); line(nx, ny, R, ny); line(R, ny, R, Bt); line(L, Bt, R, Bt); line(L, Tp, L, Bt)
  cv.bmp(['.bb.', 'b..b', 'b..b', '.bb.'].map((r) => r.replace(/b/g, 'w')), 72, 78)
  for (let x = 70; x <= 78; x += 2) cv.cell(x, 79, 'bl', 0.45)
  for (let y = 75; y <= 84; y += 2) cv.cell(73, y, 'bl', 0.45)
  // Measuring: a dimension line grows (frames 0-5 / 12-17), holds with a tag (6-10 / 18-22), fades (11 / 23).
  const ph = f % 12
  const horizontal = f < 12
  const grow = Math.min(1, ph / 5)
  const a = ph === 11 ? 0.4 : 1
  if (horizontal) {
    const y = 92; const len = Math.round((R - L) * grow)
    for (let yy = Bt + 2; yy <= y + 1; yy++) { cv.cell(L, yy, 't', 0.6 * a); cv.cell(R, yy, 't', 0.6 * a) }
    for (let x = L; x <= L + len; x++) cv.cell(x, y, 't', a)
    cv.cell(L + 1, y - 1, 't', a); cv.cell(L + 1, y + 1, 't', a)
    if (grow === 1) { cv.cell(R - 1, y - 1, 't', a); cv.cell(R - 1, y + 1, 't', a) }
    if (grow < 1) cv.box(L + len, y - 1, 1, 3, 'w')
    else if (ph < 11) { cv.box(76, y + 2, 5, 3, 'k'); cv.box(77, y + 3, 3, 1, 'o') }
  } else {
    const x = 92; const len = Math.round((Bt - Tp) * grow)
    for (let xx = R + 2; xx <= x + 1; xx++) cv.cell(xx, Bt, 't', 0.6 * a)
    for (let xx = nx + 2; xx <= x + 1; xx++) cv.cell(xx, Tp, 't', 0.6 * a)
    for (let y = Bt; y >= Bt - len; y--) cv.cell(x, y, 't', a)
    cv.cell(x - 1, Bt - 1, 't', a); cv.cell(x + 1, Bt - 1, 't', a)
    if (grow === 1) { cv.cell(x - 1, Tp + 1, 't', a); cv.cell(x + 1, Tp + 1, 't', a) }
    if (grow < 1) cv.box(x - 1, Bt - len, 3, 1, 'w')
    else if (ph < 11) { cv.box(x - 2, 73, 5, 5, 'k'); cv.box(x - 1, 74, 3, 3, 'o'); cv.cell(x, 75, 'k') }
  }
  // Detection corners around the hole, blinking.
  if (f % 6 < 4) {
    for (const [cx, cy, dx, dy] of [[70, 76, 1, 1], [77, 76, -1, 1], [70, 83, 1, -1], [77, 83, -1, -1]]) {
      cv.cell(cx, cy, 'o'); cv.cell(cx + dx, cy, 'o'); cv.cell(cx, cy + dy, 'o')
    }
  }
}

// ---------- GPU chip on the desk, pulsing twice a loop ----------
function gpu(cv, f) {
  const x0 = 104; const y0 = 83; const S = 16
  const ph = (f + 7) % 12 // brightest on the still frame
  const glow = [0, 1, 2, 3, 3, 2, 1, 0, 0, 0, 0, 0][ph]
  // Halo rings, flat colours.
  for (let r = glow; r >= 1; r--) {
    const a = [0, 0.28, 0.17, 0.09][r]
    cv.box(x0 - 1 - r, y0 - 1 - r, S + 2 + 2 * r, S + 2 + 2 * r, 't', a)
  }
  // Base on the desk.
  cv.box(x0 - 3, 99, S + 6, 4, 'k'); cv.box(x0 - 2, 100, S + 4, 2, 'S'); cv.box(x0 - 2, 100, S + 4, 1, 's')
  // Pins.
  for (let i = 1; i < S - 1; i += 2) {
    cv.cell(x0 + i, y0 - 1, 'S'); cv.cell(x0 + i, y0 + S, 'S')
    cv.cell(x0 - 1, y0 + i, 'S'); cv.cell(x0 + S, y0 + i, 'S')
  }
  // Package.
  cv.box(x0, y0, S, S, 'k')
  cv.box(x0 + 1, y0 + 1, S - 2, S - 2, 's')
  cv.box(x0 + 2, y0 + 2, S - 4, S - 4, 'S')
  cv.box(x0 + 3, y0 + 3, S - 6, S - 6, 'k')
  const core = glow >= 3 ? 'w' : 't'
  cv.box(x0 + 4, y0 + 4, S - 8, S - 8, glow ? core : 'T')
  // Die grid.
  for (let y = y0 + 5; y < y0 + S - 4; y += 3) cv.box(x0 + 4, y, S - 8, 1, 'T', glow ? 0.5 : 0.8)
  for (let x = x0 + 5; x < x0 + S - 4; x += 3) cv.box(x, y0 + 4, 1, S - 8, 'T', glow ? 0.5 : 0.8)
  cv.cell(x0 + 2, y0 + 2, 'o')
  // Little traces lighting up toward the chip.
  const tr = f % 6
  cv.box(x0 + S + 2, y0 + 5, 3, 1, 'T'); cv.box(x0 - 5, y0 + 10, 3, 1, 'T')
  if (tr < 3) { cv.cell(x0 + S + 4 - tr, y0 + 5, 't'); cv.cell(x0 - 5 + tr, y0 + 10, 't') }
}

// ---------- Gracie ----------
// Thinking poses from spritesheet row 8 (col 0 is a plain stand, so it is left out).
const POSES = [1, 1, 1, 1, 2, 2, 2, 1, 1, 1, 5, 5, 5, 5, 3, 3, 3, 3, 3, 5, 5, 4, 4, 1]
const G_LEFT = -40
const G_TOP = 79
let SHEET_RAW = null
function gracie(cv, f) {
  const { data, info } = SHEET_RAW
  const col = POSES[f]; const row = 8
  for (let dy = 0; dy < 312; dy++) {
    const sy = row * 208 + Math.floor((dy + 0.5) / 1.5)
    for (let dx = 0; dx < 288; dx++) {
      const sx = col * 192 + Math.floor((dx + 0.5) / 1.5)
      const i = (sy * info.width + sx) * 4
      const a = data[i + 3] / 255
      if (a > 0) cv.put(G_LEFT + dx, G_TOP + dy, [data[i], data[i + 1], data[i + 2]], a)
    }
  }
  // When she tilts her head, an idea sparks.
  if (col === 3) {
    const s = f - 14
    const spark = s % 2 ? ['..y..', '.y.y.', 'y.w.y', '.y.y.', '..y..'] : ['..y..', '..y..', 'yywyy', '..y..', '..y..']
    cv.bmp(spark, 51, 40)
  }
}

function drawFrame(f) {
  const cv = new Canvas()
  background(cv)
  shores(cv, f)
  cable(cv, f)
  scanner(cv, f)
  desk(cv)
  blueprint(cv, f)
  gpu(cv, f)
  gracie(cv, f)
  return cv
}

function upscale(cv) {
  const out = Buffer.alloc(768 * 768 * 4)
  for (let y = 0; y < 768; y++) {
    const sy = y >> 1
    for (let x = 0; x < 768; x++) {
      const si = (sy * W + (x >> 1)) * 4; const di = (y * 768 + x) * 4
      out[di] = cv.d[si]; out[di + 1] = cv.d[si + 1]; out[di + 2] = cv.d[si + 2]; out[di + 3] = 255
    }
  }
  return out
}

;(async () => {
  SHEET_RAW = await sharp(SHEET).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const frames = []
  for (let f = 0; f < N; f++) frames.push(upscale(drawFrame(f)))
  if (FRAMES_DIR) {
    fs.mkdirSync(FRAMES_DIR, { recursive: true })
    for (let f = 0; f < N; f++) {
      await sharp(frames[f], { raw: { width: 768, height: 768, channels: 4 } }).png().toFile(path.join(FRAMES_DIR, `f${String(f).padStart(2, '0')}.png`))
    }
  }
  const raw = { width: 768, height: 768 * N, channels: 4, pageHeight: 768 }
  await sharp(Buffer.concat(frames), { raw })
    .webp({ lossless: true, effort: 6, loop: 0, delay: Array(N).fill(DELAY) })
    .toFile(path.join(OUT, `${SLUG}-motion.webp`))
  await sharp(frames[STILL], { raw: { width: 768, height: 768, channels: 4 } })
    .webp({ lossless: true, effort: 6 })
    .toFile(path.join(OUT, `${SLUG}.webp`))
  console.log(`${SLUG}: ${N} frames, ${DELAY} ms`)
})()
