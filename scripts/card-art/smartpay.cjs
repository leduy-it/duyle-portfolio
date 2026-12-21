// Usage: node scripts/card-art/smartpay.cjs [outDir] [--frames dir [--no-encode]]
// Animated pixel picture for the SmartPay card: Gracie at a little street cart where a phone scans the
// QR stand, the coin flies to the soundbox and it chimes, the fraud shield bats away a red coin, and a
// contract is read line by line and stamped. Gracie's poses are the real frames of the site's bunny sprites
// (1.5x, as in scripts/compose-card-art.cjs), with alpha cut to on/off and colours reduced to one shared
// 48-colour palette so 24 frames fit in 300 KB; every prop is drawn here by hand on a 128x128 cell grid
// (3 px a cell at 384, Gracie's own pixel size), then the whole frame is doubled to 768.
// Writes smartpay-motion.webp (looping) and smartpay.webp (one still frame, the reduced-motion fallback).
const fs = require('fs')
const path = require('path')
const sharp = require('sharp')

const ROOT = process.env.GRACIE_ROOT || 'public/pets/hatch-pet-plus/bunny'
const OUT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'public/images/experience/art'
const FRAMES_DIR = process.argv.includes('--frames') ? process.argv[process.argv.indexOf('--frames') + 1] : null
const N = 24 // frames in the loop
const DELAY = 110 // ms a frame
const STILL = 20 // frame used for the static fallback: Gracie waves, shield ticked, contract sealed
const G = 128 // cells a side
const CP = 6 // output px a cell
const SIZE = G * CP // 768

const PAL = {
  k: '#071013', w: '#e8fffb', t: '#66fcf1', T: '#2a8f88', d: '#16323a', o: '#ff9933', O: '#c46a12',
  y: '#ffd54a', Y: '#c99a1c', g: '#5fd068', G: '#2f8a3a', r: '#e2483d', R: '#9b2a22', b: '#4b8cf0',
  B: '#2a4f8f', s: '#24303d', S: '#6b7f95', p: '#f3ead2', P: '#cbbf9f', m: '#f7e7a1', n: '#d98c4a',
  N: '#8a5220', v: '#a98bff', h: '#ff8fb1',
  // scene colours
  bg: '#0e1a26', dot: '#162e38', panel: '#132b3e', panelDark: '#0f2233', walk: '#13232f', curb: '#22394a',
  seam: '#0b151e', shade: '#09121a', cart: '#1d4b57', cartDark: '#143843', cartEdge: '#2b6c78',
  cartIn: '#18414c', wood: '#f0b070', grille: '#1b252f', glowT: '#1d4d55', ember: '#5a2320', wire: '#33495c',
}
const rgb = {}
for (const [k, v] of Object.entries(PAL)) rgb[k] = [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16))

// ---------- cell layer ----------
class Layer {
  constructor() { this.c = new Array(G * G).fill(null) }
  set(x, y, col) {
    x = Math.round(x); y = Math.round(y)
    if (col && x >= 0 && y >= 0 && x < G && y < G) this.c[y * G + x] = col
  }
  rect(x, y, w, h, col) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, col) }
  // chequer fill for a half-tone glow
  dither(x, y, w, h, col, phase = 0) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((x + i + y + j + phase) % 2 === 0) this.set(x + i, y + j, col)
  }
  sprite(rows, x, y, map = {}) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') this.set(x + i, y + j, map[ch] || ch) }))
  }
  disk(cx, cy, r, col) {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) this.set(x, y, col)
  }
  ring(cx, cy, r0, r1, col, from = -Math.PI, to = Math.PI) {
    for (let y = Math.floor(cy - r1); y <= Math.ceil(cy + r1); y++)
      for (let x = Math.floor(cx - r1); x <= Math.ceil(cx + r1); x++) {
        const d = Math.hypot(x - cx, y - cy)
        const a = Math.atan2(y - cy, x - cx)
        if (d >= r0 && d < r1 && a >= from && a <= to) this.set(x, y, col)
      }
  }
}

// ---------- sprites (one char a cell, keys of PAL) ----------
const COIN = [
  [ // face
    '..kkkk..',
    '.kyyyyk.',
    'kyymyyYk',
    'kymyyyYk',
    'kyyyyyYk',
    'kyyyyYYk',
    '.kYYYYk.',
    '..kkkk..',
  ],
  [ // turning
    '..kkk..',
    '.kyyyk.',
    'kymyyYk',
    'kyyyyYk',
    'kyyyyYk',
    'kyyyYYk',
    '.kYYYk.',
    '..kkk..',
  ],
  [ // edge
    '.kk.',
    'kmYk',
    'kyYk',
    'kyYk',
    'kyYk',
    'kyYk',
    'kYYk',
    '.kk.',
  ],
]
const red = { y: 'r', Y: 'R', m: 'h' }

const STAMP = [
  '..kkkk..',
  '.kooooOk',
  '.koooOOk',
  '..kkkk..',
  '...kNk..',
  '...kNk..',
  'kkkkkkkk',
  'knnwnnNk',
  'knnnnnNk',
  'kkkkkkkk',
  '.kOOOOk.',
  '..kkkk..',
]

const SPARK = ['..w..', '.wyw.', 'wyyyw', '.wyw.', '..w..']
const SPARK_S = ['.y.', 'ywy', '.y.']
const STAR = ['.m.', 'mwm', '.m.']

// A QR-looking pattern: three finder squares and fixed noise. Pure decoration, it encodes nothing.
function qrModules() {
  const n = 15
  const m = Array.from({ length: n }, () => new Array(n).fill(0))
  let seed = 7
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) m[y][x] = rnd() < 0.5 ? 1 : 0
  for (const [fx, fy] of [[0, 0], [10, 0], [0, 10]]) {
    for (let y = -1; y <= 5; y++) for (let x = -1; x <= 5; x++) {
      const X = fx + x, Y = fy + y
      if (X < 0 || Y < 0 || X >= n || Y >= n) continue
      const edge = x === 0 || y === 0 || x === 4 || y === 4
      const core = x === 2 && y === 2
      m[Y][X] = x < 0 || y < 0 || x > 4 || y > 4 ? 0 : edge || core ? 1 : 0
    }
  }
  return m
}
const QR = qrModules()

// ---------- timeline ----------
// Gracie's pose per frame: [row, col] in the spritesheet, or ['c', col] for the celebrate clip.
const POSES = [
  [0, 0], [0, 0], [0, 1], [0, 0], // watching the scan, a blink
  [4, 0], [4, 0], [4, 1], [4, 2], [4, 2], [4, 3], [4, 4], // a happy hop as the coin lands
  [0, 0], [8, 1], [8, 1], [8, 5], [8, 5], [8, 2], // a suspicious squint at the red coin, then relief
  ['c', 1], ['c', 2], ['c', 3], ['c', 2], ['c', 3], // a wave once it is caught and the deal is stamped
  [0, 0], [0, 0],
]
const COIN_PATH = { 4: [63, 50, 0], 5: [68, 39, 1], 6: [76, 35, 2], 7: [83, 43, 1], 8: [87, 59, 2] } // centre + spin
const RED_PATH = { 11: [123, 6, 0], 12: [117, 8, 1], 13: [111, 10, 0], 14: [108, 10, 0], 15: [115, 4, 2] }

// ---------- scene ----------
function drawBackground(L) {
  L.rect(0, 0, G, G, 'bg')
  for (let y = 8; y < G; y += 16) for (let x = 8; x < G; x += 16) L.rect(x, y, 2, 2, 'dot')
  // pavement
  L.rect(0, 120, G, 8, 'walk')
  L.rect(0, 120, G, 1, 'curb')
  for (let y = 122; y < G; y += 3) for (let x = (y % 2) * 8; x < G; x += 16) L.set(x, y, 'seam')
}

function drawStars(L, f) {
  const stars = [[8, 6, 0], [30, 3, 3], [21, 24, 5], [44, 9, 2]]
  for (const [x, y, ph] of stars) {
    const on = (f + ph) % 8 < 4
    if (on) L.sprite(STAR, x - 1, y - 1)
    else L.set(x, y, 'm')
  }
}

function drawLights(L, f) {
  // a string of bulbs sagging from the left edge to the awning
  const pts = []
  for (let x = 0; x <= 47; x++) {
    const u = x / 47
    const y = Math.round(9 + (21 - 9) * u + 9 * Math.sin(Math.PI * u))
    pts.push([x, y])
    L.set(x, y, 'wire')
  }
  const cols = [['y', 'Y'], ['t', 'T'], ['o', 'O']]
  let i = 0
  for (let x = 4; x <= 44; x += 7, i++) {
    const [, y] = pts[x]
    const on = (i + Math.floor(f / 3)) % 2 === 0
    const [hi, lo] = cols[i % 3]
    L.set(x, y + 1, 'k')
    L.rect(x - 1, y + 2, 3, 2, on ? hi : lo)
    L.set(x - 1, y + 2, on ? 'w' : lo)
    if (on) { L.set(x, y + 4, hi === 'y' ? 'Y' : lo) }
  }
}

function drawCart(L) {
  // back panel of the stall
  L.rect(52, 35, 72, 47, 'panel')
  L.rect(52, 35, 72, 3, 'panelDark')
  // poles
  for (const x of [49, 124]) { L.rect(x, 31, 3, 52, 'k'); L.rect(x + 1, 31, 1, 52, 'S') }
  // awning: stripes with scalloped hem
  const x0 = 45, x1 = 128, top = 21
  L.rect(x0, top, x1 - x0, 1, 'k')
  for (let x = x0; x < x1; x++) {
    const stripe = Math.floor((x - x0) / 7) % 2 === 0
    const [hi, lo] = stripe ? ['o', 'O'] : ['p', 'P']
    for (let y = top + 1; y <= top + 10; y++) L.set(x, y, y <= top + 2 ? lo : hi)
    const i = (x - x0) % 7
    const depth = i === 0 || i === 6 ? 1 : i === 1 || i === 5 ? 2 : 3
    for (let y = top + 11; y < top + 11 + depth; y++) L.set(x, y, hi)
    L.set(x, top + 11 + depth, 'k')
  }
  L.rect(x0 - 1, top, 1, 12, 'k')
  // counter top
  L.rect(46, 82, 82, 1, 'k')
  L.rect(46, 83, 82, 1, 'wood')
  L.rect(46, 84, 82, 2, 'n')
  L.rect(46, 86, 82, 1, 'N')
  L.rect(46, 87, 82, 1, 'k')
  // cart body
  L.rect(49, 88, 77, 23, 'cart')
  L.rect(49, 88, 77, 2, 'cartDark')
  L.rect(48, 88, 1, 23, 'k'); L.rect(126, 88, 1, 23, 'k'); L.rect(48, 111, 79, 1, 'k')
  for (const px of [53, 90]) {
    L.rect(px, 92, 33, 15, 'cartEdge')
    L.rect(px + 1, 93, 31, 13, 'cartIn')
  }
  // goods behind the glass: a pyramid of oranges and limes, a row of drink bottles
  for (let i = 0; i < 3; i++) fruit(L, 60 + i * 7, 94, i % 2 ? 'o' : 'g')
  for (let i = 0; i < 4; i++) fruit(L, 56 + i * 7, 99, i % 2 ? 'g' : 'o')
  for (let i = 0; i < 5; i++) {
    const bx = 93 + i * 6
    const [hi, lo, cap] = [['t', 'T', 'o'], ['y', 'Y', 'r'], ['h', 'R', 't']][i % 3]
    L.rect(bx + 1, 94, 2, 1, cap)
    L.rect(bx + 1, 95, 2, 2, lo)
    L.rect(bx, 97, 4, 9, hi); L.rect(bx + 3, 97, 1, 9, lo); L.set(bx, 98, 'w'); L.set(bx, 99, 'w')
  }
  // glass glint
  for (const px of [54, 91]) for (let j = 0; j < 4; j++) L.set(px + 26 + j, 93 + 3 - j, 'cartEdge')
  // bunting dots along the trim
  for (let x = 52; x < 124; x += 4) L.set(x, 90, (x / 4) % 2 ? 'o' : 't')
  // wheels
  for (const cx of [62, 113]) {
    L.disk(cx, 113.5, 6.5, 'k')
    L.disk(cx, 113.5, 5.2, 's')
    L.ring(cx, 113.5, 3.2, 4.4, 'S')
    L.disk(cx, 113.5, 1.2, 'w')
  }
}

function fruit(L, x, y, c) {
  const map = c === 'g' ? { o: 'g', O: 'G' } : {}
  L.sprite(['..kGk..', '.kmook.', 'kmoooOk', 'koooOOk', 'koooOOk', '.kOOOk.', '..kkk..'], x, y, map)
}

function drawQR(L, f) {
  const x = 53, y = 56
  const flash = f === 4 || f === 5
  L.rect(x, y, 23, 23, 'k')
  L.rect(x + 1, y + 1, 21, 21, flash ? 'g' : 't')
  L.rect(x + 2, y + 2, 19, 19, 'w')
  for (let j = 0; j < 15; j++) for (let i = 0; i < 15; i++) if (QR[j][i]) L.set(x + 4 + i, y + 4 + j, 'k')
  // stand
  L.rect(x + 9, y + 23, 5, 2, 'k'); L.rect(x + 10, y + 23, 3, 2, 'S')
  L.rect(x + 5, y + 25, 13, 1, 'k'); L.rect(x + 5, y + 26, 13, 1, 'S')
  // scanning: a bright line sweeps down the code
  if (f <= 3) {
    const sy = y + 4 + f * 4
    L.rect(x + 2, sy, 19, 1, 't')
    L.dither(x + 2, sy - 1, 19, 1, 'T', 1)
  }
}

function drawPhone(L, f) {
  const bob = Math.round(Math.sin((2 * Math.PI * f) / N))
  const x = 57, y = 35 + bob
  L.rect(x + 1, y, 11, 20, 'k'); L.rect(x, y + 1, 13, 18, 'k')
  L.rect(x + 1, y + 1, 11, 18, 'B'); L.rect(x + 1, y + 2, 1, 15, 'b')
  L.rect(x + 2, y + 3, 9, 13, 'd')
  L.set(x + 6, y + 1, 'k')
  L.rect(x + 4, y + 17, 5, 1, 'b')
  const sx = x + 2, sy = y + 3
  if (f >= 4 && f <= 7) {
    // paid: a green tick fills the screen
    L.rect(sx, sy, 9, 13, 'G')
    const tick = [[1, 6], [2, 7], [3, 8], [4, 7], [5, 6], [6, 5], [7, 4]]
    for (const [i, j] of tick) { L.set(sx + i, sy + j, 'w'); L.set(sx + i, sy + j + 1, 'w') }
  } else {
    // camera view: corner brackets
    for (const [cx, cy, dx, dy] of [[1, 2, 1, 1], [7, 2, -1, 1], [1, 10, 1, -1], [7, 10, -1, -1]]) {
      L.set(sx + cx, sy + cy, 't'); L.set(sx + cx + dx, sy + cy, 't'); L.set(sx + cx, sy + cy + dy, 't')
    }
    if (f <= 3) L.rect(sx + 1, sy + 3 + f * 2, 7, 1, 't')
  }
  // camera beam down to the stand while scanning
  if (f <= 3) {
    for (let j = 0, yy = y + 20; yy < 56; j++, yy++) { L.set(x + 1 - j, yy, 't'); L.set(x + 11 + j, yy, 't') }
  }
}

function drawSoundbox(L, f) {
  const x = 79, y = 63 - (f === 8 || f === 10 ? 1 : 0)
  L.rect(x + 1, y, 15, 19, 'k'); L.rect(x, y + 1, 17, 18, 'k')
  L.rect(x + 1, y + 1, 15, 18, 's')
  L.rect(x + 1, y + 1, 15, 1, 'S'); L.rect(x + 1, y + 1, 1, 17, 'S')
  const live = f >= 8 && f <= 13
  // light strip on top
  L.rect(x + 3, y + 3, 11, 2, 'k')
  L.rect(x + 4, y + 3, 9, 1, live ? 't' : 'T')
  if (live && f % 2 === 0) L.rect(x + 6, y + 3, 5, 1, 'w')
  // speaker
  const cx = x + 8, cy = y + 11.5
  L.disk(cx, cy, 5, 'k')
  L.disk(cx, cy, 4, 'grille')
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if ((i + j) % 2 === 0 && i * i + j * j <= 10) L.set(cx + i, cy - 0.5 + j, live && f % 2 === 0 ? 'T' : 'S')
  L.rect(x + 5, y + 17, 7, 1, 'grille')
  if (y < 63) L.rect(x, 81, 17, 1, 'shade')
  // sound waves rising from the box
  if (live) {
    const k = f - 8
    const ox = x + 8, oy = y + 6
    ;[7, 11, 15].forEach((r, i) => {
      const age = k - i * 1
      if (age >= 0 && age <= 3) L.ring(ox, oy, r, r + 1.3, age <= 1 ? 't' : 'T', -Math.PI * 0.8, -Math.PI * 0.2)
    })
  }
}

function drawContract(L, f) {
  const x = 99, y = 52
  // clipboard
  L.rect(x, y + 1, 20, 29, 'k')
  L.rect(x + 1, y + 2, 18, 27, 'N')
  L.rect(x + 2, y + 4, 16, 24, 'p')
  L.rect(x + 2, y + 27, 16, 1, 'P')
  L.rect(x + 6, y - 1, 8, 4, 'k'); L.rect(x + 7, y, 6, 2, 'S')
  // ruled lines; the reader turns each one teal as it goes
  const lines = [[y + 7, 13], [y + 10, 11], [y + 13, 13], [y + 16, 9], [y + 19, 6]]
  const reset = f === 1 || f === 2 || f === 3
  lines.forEach(([ly, len], i) => {
    const readAt = 4 + i * 2 // frame the cursor reaches this line
    const read = !reset && (f >= readAt || f === 0)
    L.rect(x + 4, ly, len, 1, read ? 'T' : 'S')
    if (f === readAt || f === readAt + 1) {
      const cx = x + 4 + (f === readAt ? Math.floor(len / 2) : len)
      L.rect(x + 4, ly, cx - (x + 4), 1, 't')
      L.sprite(SPARK_S, cx - 1, ly - 1, { y: 't' })
    }
  })
  // the seal, left by the stamp; it stays until the next contract comes in
  const sealed = f >= 18 || f <= 1
  if (sealed) {
    const cx = x + 13.5, cy = y + 22.5
    const ink = f === 1 ? 'P' : 'O' // fading as the paper is filed
    L.ring(cx, cy, 2.6, 3.7, ink)
    L.set(cx - 1, cy, ink); L.set(cx, cy + 1, ink); L.set(cx + 1, cy, ink); L.set(cx + 2, cy - 1, ink)
  }
}

function drawStamp(L, f) {
  const ys = { 16: 36, 17: 52, 18: 63, 19: 58, 20: 44 }
  if (!(f in ys)) return
  const x = 109, y = ys[f]
  if (f === 18) {
    // pressed: little impact ticks either side
    for (const [i, j] of [[-3, 9], [-2, 7], [10, 9], [9, 7]]) L.set(x + i, y + j, 'w')
  }
  L.sprite(STAMP, x, y)
}

function drawShield(L, f) {
  if (f < 12 || f > 21) return
  const small = f === 12 || f === 21
  const cx = 97
  if (small) {
    L.sprite(['kkkkkkkkk', 'kgggggggk', 'kmggggGGk', 'kmggggGGk', 'kggggGGGk', '.kgggGGk.', '..kggGk..', '...kGk...', '....k....'], cx - 4, 6)
    return
  }
  const x = cx - 8, y = 1
  const flash = f === 14
  for (let j = 0; j < 20; j++) {
    const inset = j < 10 ? 0 : Math.ceil((j - 9) * 0.85)
    for (let i = inset; i < 17 - inset; i++) {
      const edge = j === 0 || j === 19 || i === inset || i === 16 - inset
      let col = edge ? 'k' : flash ? 'w' : i >= 11 ? 'G' : 'g'
      if (!edge && !flash && i === 2 && j >= 2 && j <= 9) col = 'm'
      L.set(x + i, y + j, col)
    }
  }
  const tickOn = f >= 15 && f !== 17
  if (tickOn) {
    for (const [i, j] of [[4, 9], [5, 10], [6, 11], [7, 12], [8, 11], [9, 10], [10, 9], [11, 8], [12, 7]]) { L.set(x + i, y + j, 'w'); L.set(x + i, y + j - 1, 'w') }
  }
  if (flash) for (const [i, j] of [[18, 3], [19, 1], [20, 7], [22, 5], [19, 12], [21, 13], [18, 15]]) L.set(x + i, y + j, 'y')
}

function drawRedCoin(L, f) {
  if (RED_PATH[f]) {
    const [cx, cy, spin] = RED_PATH[f]
    const spr = COIN[spin]
    const w = spr[0].length
    if (f >= 11 && f <= 13) {
      // a short smear behind it, so the threat reads at card size
      for (let i = 1; i <= 3; i++) L.set(cx + w / 2 + i * 2, cy - i, i === 1 ? 'r' : 'ember')
    }
    if (f <= 13) L.ring(cx - 0.5, cy - 0.5, 4.6, 5.8, 'ember')
    if (f === 14) {
      // squashed against the shield
      L.sprite(['.kkk.', 'krrRk', 'khrRk', 'krrRk', 'krrRk', 'krRRk', 'krRRk', '.kkk.'], cx - 1, cy - 4)
    } else L.sprite(spr, Math.round(cx - w / 2), cy - 4, red)
  }
  // cracked bits fly off and fade
  if (f === 16) for (const [x, y] of [[118, 1], [121, 6], [115, 8], [120, 11]]) L.rect(x, y, 2, 2, 'r')
  if (f === 17) for (const [x, y] of [[121, 0], [124, 6], [117, 10], [123, 13]]) L.set(x, y, 'R')
}

function drawCoin(L, f) {
  const p = COIN_PATH[f]
  if (!p) return
  const [cx, cy, spin] = p
  const spr = COIN[spin]
  L.sprite(spr, Math.round(cx - spr[0].length / 2), cy - 4)
  if (f >= 5 && f <= 7) L.sprite(SPARK_S, cx - 7, cy + 2)
}

function drawChime(L, f) {
  // the coin drops into the soundbox with a flash
  if (f === 8) L.sprite(SPARK, 85, 51)
  if (f === 9) L.sprite(SPARK_S, 86, 53)
}

function drawShadow(L, f) {
  const pose = POSES[f]
  const air = pose[0] === 4 && (pose[1] === 1 || pose[1] === 2 || pose[1] === 3)
  const half = air ? 9 : 13
  const cx = 27
  L.rect(cx - half, 119, half * 2, 1, 'shade')
  L.rect(cx - half + 2, 120, half * 2 - 4, 1, 'shade')
}

function drawJoy(L, f) {
  // little sparkles around Gracie at the top of her hop
  if (f === 7 || f === 8) { L.sprite(SPARK_S, 6, 30); L.sprite(SPARK_S, 44, 26) }
  if (f === 9) { L.set(7, 29, 'y'); L.set(45, 25, 'y') }
}

function buildBack(f) {
  const L = new Layer()
  drawBackground(L)
  drawStars(L, f)
  drawShadow(L, f)
  drawCart(L)
  drawLights(L, f)
  drawQR(L, f)
  drawSoundbox(L, f)
  drawContract(L, f)
  drawPhone(L, f)
  drawStamp(L, f)
  drawShield(L, f)
  drawRedCoin(L, f)
  drawCoin(L, f)
  drawChime(L, f)
  return L
}

function buildFront(f) {
  const L = new Layer()
  drawJoy(L, f)
  return L
}

// ---------- Gracie ----------
// The sprite is AI-made pixel art with soft edges and thousands of colours. Cut alpha to on/off and
// map every pose through one shared 48-colour palette, so the frames agree and the file stays small.
async function loadPoses() {
  const keys = [...new Set(POSES.map((p) => p.join(':')))]
  const cuts = []
  for (const key of keys) {
    const [r, c] = key.split(':')
    const file = r === 'c' ? 'motion/celebrate.webp' : 'spritesheet.webp'
    const row = r === 'c' ? 0 : Number(r)
    const { data } = await sharp(`${ROOT}/${file}`).extract({ left: Number(c) * 192, top: row * 208, width: 192, height: 208 })
      .ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    cuts.push(data)
  }
  const AW = 192 * keys.length
  const atlas = Buffer.alloc(AW * 208 * 3)
  const mask = new Uint8Array(AW * 208)
  cuts.forEach((data, k) => {
    for (let y = 0; y < 208; y++) for (let x = 0; x < 192; x++) {
      const s = (y * 192 + x) * 4
      const d = y * AW + k * 192 + x
      const on = data[s + 3] > 127
      mask[d] = on ? 1 : 0
      atlas[d * 3] = on ? data[s] : 255; atlas[d * 3 + 1] = on ? data[s + 1] : 0; atlas[d * 3 + 2] = on ? data[s + 2] : 255
    }
  })
  const q = await sharp(atlas, { raw: { width: AW, height: 208, channels: 3 } }).png({ palette: true, colors: 48, dither: 0, effort: 10 }).toBuffer()
  const { data: qd } = await sharp(q).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const out = {}
  keys.forEach((key, k) => {
    const px = new Array(192 * 208).fill(null)
    for (let y = 0; y < 208; y++) for (let x = 0; x < 192; x++) {
      const d = y * AW + k * 192 + x
      if (mask[d]) px[y * 192 + x] = [qd[d * 3], qd[d * 3 + 1], qd[d * 3 + 2]]
    }
    out[key] = px
  })
  return out
}

// Gracie's frame sits at (-66, 57) on the 384 canvas, scaled 1.5x: in output pixels every sprite pixel
// is a 3x3 block starting at (-132, 114). Her feet land on the pavement line at y 720.
const GX = -132, GY = 114

function render(back, front, gracie) {
  const buf = Buffer.alloc(SIZE * SIZE * 3)
  const paint = (L) => {
    for (let cy = 0; cy < G; cy++) for (let cx = 0; cx < G; cx++) {
      const col = L.c[cy * G + cx]
      if (!col) continue
      const [r, g, b] = rgb[col]
      for (let y = cy * CP; y < cy * CP + CP; y++) for (let x = cx * CP; x < cx * CP + CP; x++) {
        const i = (y * SIZE + x) * 3
        buf[i] = r; buf[i + 1] = g; buf[i + 2] = b
      }
    }
  }
  paint(back)
  for (let sy = 0; sy < 208; sy++) for (let sx = 0; sx < 192; sx++) {
    const p = gracie[sy * 192 + sx]
    if (!p) continue
    for (let y = GY + sy * 3; y < GY + sy * 3 + 3; y++) for (let x = GX + sx * 3; x < GX + sx * 3 + 3; x++) {
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue
      const i = (y * SIZE + x) * 3
      buf[i] = p[0]; buf[i + 1] = p[1]; buf[i + 2] = p[2]
    }
  }
  paint(front)
  return buf
}

;(async () => {
  const poses = await loadPoses()
  const frames = []
  for (let f = 0; f < N; f++) {
    const raw = render(buildBack(f), buildFront(f), poses[POSES[f].join(':')])
    frames.push(await sharp(raw, { raw: { width: SIZE, height: SIZE, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer())
  }
  if (FRAMES_DIR) {
    fs.mkdirSync(FRAMES_DIR, { recursive: true })
    frames.forEach((b, i) => fs.writeFileSync(path.join(FRAMES_DIR, `f${String(i).padStart(2, '0')}.png`), b))
    if (process.argv.includes('--no-encode')) return
  }
  const motion = path.join(OUT, 'smartpay-motion.webp')
  await sharp(frames, { join: { animated: true } })
    .webp({ lossless: true, effort: 6, minSize: true, loop: 0, delay: new Array(N).fill(DELAY) })
    .toFile(motion)
  await sharp(frames[STILL]).webp({ lossless: true, effort: 6 }).toFile(path.join(OUT, 'smartpay.webp'))
  console.log(`${motion}: ${N} frames x ${DELAY} ms, ${fs.statSync(motion).size} bytes`)
})()
