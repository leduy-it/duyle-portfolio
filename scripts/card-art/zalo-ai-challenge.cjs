// Usage: node scripts/card-art/zalo-ai-challenge.cjs [outDir]
// Animated card picture for the Zalo AI Challenge 2026 LifeMate win (Team TrustedAI).
// Story in one loop: Gracie speaks a request, sound waves reach the phone, the phone plans three steps,
// the agent calls three apps in order (light on, ride arrives, food comes), a check mark appears,
// Gracie cheers and the trophy shines in confetti, then everything settles back for the next loop.
// Gracie comes unchanged from the site's bunny sprites (1.5x). Props are hand-drawn pixel bitmaps
// on a 384x384 canvas (6 px a cell, as in scripts/compose-card-art.cjs), scaled 2x with nearest neighbour.
// No letters, logos or brand marks.
const sharp = require('sharp')

const ROOT = process.env.GRACIE_ROOT || 'public/pets/hatch-pet-plus/bunny'
const OUT = process.argv[2] || 'public/images/experience/art'
const SLUG = 'zalo-ai-challenge'
const W = 384
const C = 6
const N = 24
const STILL = 19 // the frame kept as the reduced-motion picture

// Palette copied from compose-card-art.cjs, plus a few darker tones for "off" states.
const PAL = {
  k: '#071013', w: '#e8fffb', t: '#66fcf1', T: '#2a8f88', d: '#16323a', o: '#ff9933', O: '#c46a12',
  y: '#ffd54a', Y: '#c99a1c', g: '#5fd068', G: '#2f8a3a', r: '#e2483d', R: '#9b2a22', b: '#4b8cf0',
  B: '#2a4f8f', s: '#24303d', S: '#6b7f95', p: '#f3ead2', P: '#cbbf9f', m: '#f7e7a1', n: '#d98c4a',
  N: '#8a5220', v: '#a98bff', h: '#ff8fb1',
  q: '#3b4b5e', e: '#1d4550', z: '#112430', a: '#3f5163',
}
const BG = '#0e1a26'
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const RGB = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, rgb(v)]))

// ---------- drawing on a raw RGBA canvas ----------
function canvas() {
  const buf = Buffer.alloc(W * W * 4)
  const [r, g, b] = rgb(BG)
  for (let i = 0; i < W * W; i++) buf.set([r, g, b, 255], i * 4)
  return buf
}
function put(buf, x, y, c, a = 1) {
  if (x < 0 || y < 0 || x >= W || y >= W || a <= 0) return
  const i = (y * W + x) * 4
  for (let j = 0; j < 3; j++) buf[i + j] = Math.round(buf[i + j] * (1 - a) + c[j] * a)
}
function rect(buf, x, y, w, h, ch, a = 1, clip) {
  const c = typeof ch === 'string' ? RGB[ch] : ch
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
    if (clip && (xx < clip[0] || yy < clip[1] || xx >= clip[2] || yy >= clip[3])) continue
    put(buf, xx, yy, c, a)
  }
}
// Stamp a bitmap (rows of palette letters, '.' = clear) with its top-left at pixel (x, y).
function stamp(buf, rows, x, y, { a = 1, map, clip, size = C } = {}) {
  rows.forEach((row, ry) => [...row].forEach((ch, rx) => {
    const c2 = map && map[ch] !== undefined ? map[ch] : ch
    if (RGB[c2]) rect(buf, x + rx * size, y + ry * size, size, size, c2, a, clip)
  }))
}
const at = (col, row) => [col * C, row * C]

// Background copied from compose-card-art.cjs: a faint teal dot on every 8th cell.
function background(buf) {
  for (let y = 24; y < W; y += 48) for (let x = 24; x < W; x += 48) rect(buf, x, y, C, C, 't', 0.09)
}

// ---------- Gracie ----------
async function frame(file, col, row, fw = 192, fh = 208) {
  const cut = await sharp(`${ROOT}/${file}`).extract({ left: col * fw, top: row * fh, width: fw, height: fh }).png().toBuffer()
  const { data, info } = await sharp(cut).resize(fw * 1.5, fh * 1.5, { kernel: 'nearest' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data, w: info.width, h: info.height }
}
function drawSprite(buf, sp, left, top) {
  for (let y = 0; y < sp.h; y++) for (let x = 0; x < sp.w; x++) {
    const i = (y * sp.w + x) * 4
    const a = sp.data[i + 3] / 255
    if (a > 0) put(buf, left + x, top + y, [sp.data[i], sp.data[i + 1], sp.data[i + 2]], a)
  }
}
const SHEET = 'spritesheet.webp'
const CEL = 'motion/celebrate.webp'
// [file, col, row] per animation frame. Rows: 0 idle, 4 jump, 6 chat/talk, 8 thinking.
// Poses are held for two frames or more, like hand-made animation; each change of pose is what costs bytes.
const GRACIE = [
  [SHEET, 0, 6], [SHEET, 0, 6], [SHEET, 1, 0], [SHEET, 1, 0], [SHEET, 0, 6], [SHEET, 0, 6], // speaks
  [SHEET, 1, 8], [SHEET, 1, 8], [SHEET, 1, 8], // hmm, while the plan forms
  [SHEET, 0, 0], [SHEET, 0, 0], [SHEET, 0, 0], [SHEET, 2, 0], [SHEET, 2, 0], [SHEET, 2, 0], // watches the apps
  [CEL, 1, 0], [CEL, 1, 0], [CEL, 3, 0], [CEL, 3, 0], [SHEET, 2, 4], [SHEET, 2, 4], // cheers and hops
  [SHEET, 0, 0], [SHEET, 0, 0], [SHEET, 0, 0], // lands and settles
]
const G_LEFT = -57
const G_TOP = 66

// ---------- props ----------
// Trophy: 17x16 cells, symmetric, highlight on the left and shade on the right.
const TROPHY = [
  '...kkkkkkkkkkk...',
  'kkkkwwyyyyyyYkkkk',
  'kyyywwyyyyyyYYYYk',
  'ky.kwyyyyyyyYk.Yk',
  'ky.kwyyyyyyyYk.Yk',
  'kyyywyyyyyyyYYYYk',
  '.kkkkwyyyyYYkkkk.',
  '....kwyyyyyYk....',
  '.....kwyyyYk.....',
  '......kyyYk......',
  '.......kyk.......',
  '.......kYk.......',
  '.....kkyyykk.....',
  '....kwyyyyyYk....',
  '....kYYYYYYYk....',
  '....kkkkkkkkk....',
]
const SPARKLE = ['..y..', '..y..', 'yywyy', '..y..', '..y..']
const STAR = ['.m.', 'mwm', '.m.']
const DOT = ['m']

const BULB_ON = [
  '....y....',
  '.y.....y.',
  '...yyy...',
  '..ywyyy..',
  'y.wyyyy.y',
  '..yyyyy..',
  '...yyy...',
  '...SSS...',
  '....S....',
]
const BULB_OFF = BULB_ON.map((r, i) => (i < 2 ? '.........' : r.replace(/^y|y$/g, '.').replace(/[yw]/g, 'q')))
const PIN = ['.r.', 'rrr', 'rwr', 'rrr', '.r.']
const CAR = [
  '..oooo..',
  '.owwwwo.',
  'yooooooO',
  'oOOooOOo',
  '.kk..kk.',
]
const BOWL = [
  '.........',
  '.........',
  '.........',
  '.........',
  'wmmgmmrmw',
  'ooooooooo',
  '.oooooOO.',
  '..oOOOO..',
  '...OOO...',
]
const BOWL_OFF = BOWL.map((r, i) => (i === 4 ? '.qqqqqqq.' : r.replace(/[oO]/g, 'q').replace(/[wmgr]/g, '.')))
const STEAM = [
  ['...w..w..', '..w..w...', '...w..w..'],
  ['..w..w...', '...w..w..', '..w..w...'],
]
const CHECK = [
  '.ggggggg.',
  'ggggggggg',
  'gggggggwg',
  'ggggggwwg',
  'gwggggwgg',
  'gwwggwwgg',
  'ggwwwwggg',
  'gggwwgggg',
  '.ggggggg.',
]
// ---------- layout (cells) ----------
const PHONE = { col: 31, row: 22, w: 15, h: 35 } // screen: cols 2..12, rows 4..30 of the phone
const SCREEN = { col: PHONE.col + 2, row: PHONE.row + 4, w: 11, h: 27 }
const TILES = [
  { col: 50, row: 22, kind: 'bulb' },
  { col: 50, row: 34, kind: 'car' },
  { col: 50, row: 46, kind: 'bowl' },
]
const TROPHY_POS = { col: 38, row: 2 }

// ---------- timeline ----------
// 0-5 speak, 6-8 plan, 9-14 three tool calls, 15-16 check, 17-20 cheer, 21-23 settle.
const SPEAK = [0, 1, 2, 3, 4, 5]
const STEP_SHOWN = [6, 7, 8] // frame at which step i appears
const CALL = [9, 11, 13] // frame at which tool i is called (pulse); it is done one frame later
const CHECK_AT = 15
const SETTLE = 21

function stepAlpha(f) {
  if (f < SETTLE) return 1
  return f === SETTLE ? 1 : f === SETTLE + 1 ? 0.45 : 0
}
// 0 = off, 1 = being called, 2 = on; fractional while settling
function toolState(i, f) {
  if (f >= SETTLE + 2) return 0
  if (f === SETTLE + 1) return 0.5
  if (f < CALL[i]) return 0
  if (f === CALL[i]) return 1
  return 2
}

// ---------- scene pieces ----------
function stars(buf, f) {
  // Twinkles with periods that divide the loop, so the seam stays smooth.
  const list = [
    [3, 4, 'sparkle', 0, 8], [15, 9, 'star', 3, 6], [7, 17, 'star', 1, 8], [24, 3, 'star', 5, 12],
    [26, 15, 'dot', 2, 4], [58, 2, 'star', 4, 6], [61, 13, 'dot', 1, 4], [33, 60, 'dot', 3, 6],
    [46, 60, 'star', 0, 12], [60, 59, 'dot', 2, 8], [1, 28, 'dot', 0, 6],
  ]
  for (const [col, row, kind, phase, period] of list) {
    const p = (f + phase) % period
    const a = p === 0 ? 1 : p === 1 || p === period - 1 ? 0.55 : 0.25
    const bmp = kind === 'sparkle' ? SPARKLE : kind === 'star' ? STAR : DOT
    stamp(buf, bmp, ...at(col, row), { a })
  }
}

function trophy(buf, f) {
  const lit = f >= CHECK_AT && f < SETTLE
  const lift = { 15: -3, 16: -6, 17: -6, 18: -3, 19: 0, 20: 0 }[f] || 0
  const fade = lit ? 1 : f === SETTLE ? 0.85 : f === SETTLE + 1 ? 0.7 : 0.6
  const [x, y] = at(TROPHY_POS.col, TROPHY_POS.row)
  // Shine band sweeping across the gold.
  const band = lit ? f - 16 : -99
  const rows = TROPHY.map((row, ry) => [...row].map((ch, rx) => {
    const d = rx + ry - band * 5
    return ch === 'y' && d >= 0 && d < 3 ? 'w' : ch
  }).join(''))
  // Before the win the cup is matte; it turns bright gold when the job is done.
  const matte = { y: 'Y', w: 'P', Y: 'N' }
  stamp(buf, rows, x, y + lift, { map: fade < 1 ? matte : undefined })
  if (fade < 1 && fade > 0.6) stamp(buf, rows, x, y + lift, { a: (fade - 0.6) / 0.4 })
  if (lit) {
    const sp = [[-3, 1], [17, 0], [-2, 11], [18, 9], [8, -2]]
    sp.forEach(([c, r], i) => {
      if ((f + i) % 2 === 0) stamp(buf, SPARKLE, x + c * C, y + r * C + lift, { a: 1 })
      else stamp(buf, STAR, x + (c + 1) * C, y + (r + 1) * C + lift, { a: 0.9 })
    })
  }
}

function phone(buf, f) {
  const [x, y] = at(PHONE.col, PHONE.row)
  const { w, h } = PHONE
  const done = f >= CHECK_AT && f < SETTLE
  // The outline turns teal while the job is done.
  const edge = done ? (f === CHECK_AT ? 'w' : 't') : 'k'
  rect(buf, x + C, y, (w - 2) * C, h * C, edge)
  rect(buf, x, y + C, w * C, (h - 2) * C, edge)
  rect(buf, x + C, y + C, (w - 2) * C, (h - 2) * C, 's')
  rect(buf, x + C, y + 2 * C, C, (h - 4) * C, 'a') // left edge light
  rect(buf, x + 5 * C, y + 2 * C, 5 * C, C, 'k') // speaker slot
  rect(buf, x + 5 * C, y + (h - 3) * C, 5 * C, C, 'S') // home bar
  // Screen.
  const [sx, sy] = at(SCREEN.col, SCREEN.row)
  rect(buf, sx, sy, SCREEN.w * C, SCREEN.h * C, 'd')

  // Listening bars: lively while Gracie speaks, a flat line otherwise.
  const HEIGHTS = [[0, 1, 2, 1, 0], [1, 3, 1, 2, 1], [2, 1, 3, 3, 1], [1, 2, 2, 1, 3], [3, 2, 1, 2, 1], [1, 1, 2, 1, 0]]
  const hs = SPEAK.includes(f) ? HEIGHTS[f] : [0, 0, 0, 0, 0]
  hs.forEach((hh, i) => {
    const bx = sx + (1 + 2 * i) * C
    const color = SPEAK.includes(f) ? 't' : 'T'
    rect(buf, bx, sy + (5 - hh) * C, C, (2 * hh + 1) * C, color)
  })

  // Plan: three steps, each a status dot and two short lines (no text).
  const sa = stepAlpha(f)
  for (let i = 0; i < 3; i++) {
    if (f < STEP_SHOWN[i] && f < SETTLE) continue
    if (sa <= 0) continue
    const r = 11 + i * 5
    const st = toolState(i, f)
    const dotColor = st >= 2 ? 'g' : st === 1 ? 'o' : f === STEP_SHOWN[i] ? 'w' : 'S'
    rect(buf, sx + C, sy + r * C, 2 * C, 2 * C, dotColor, sa)
    rect(buf, sx + 4 * C, sy + r * C, 6 * C, C, st >= 2 ? 't' : 'S', sa)
    rect(buf, sx + 4 * C, sy + (r + 1) * C, (4 - (i % 2)) * C, C, 'T', sa)
  }
  // Arrows between steps: the plan is ordered.
  for (let i = 0; i < 2; i++) {
    if (f < STEP_SHOWN[i + 1] || sa <= 0) continue
    rect(buf, sx + 1.5 * C, sy + (13 + i * 5) * C + 6, C, C * 2, 'T', sa)
  }

  // Check badge.
  if (done || f === SETTLE) {
    const a = f === SETTLE ? 0.5 : 1
    if (f === CHECK_AT) rect(buf, sx, sy + 8 * C, 11 * C, 11 * C, 'w', 0.35)
    stamp(buf, CHECK, sx + C, sy + 9 * C, { a })
  }
}

function tile(buf, t, i, f) {
  const [x, y] = at(t.col, t.row)
  const st = toolState(i, f)
  const S = 11
  const border = st >= 1.5 ? 't' : st === 1 ? 'o' : 's'
  rect(buf, x, y, S * C, S * C, border)
  rect(buf, x + C, y + C, (S - 2) * C, (S - 2) * C, st >= 2 ? 'e' : 'z')
  if (st === 0.5) rect(buf, x + C, y + C, (S - 2) * C, (S - 2) * C, 'e', 0.5)
  const ix = x + C
  const iy = y + C
  const clip = [x + C, y + C, x + (S - 1) * C, y + (S - 1) * C]
  const on = st >= 2 ? 1 : st === 0.5 ? 0.5 : 0
  if (t.kind === 'bulb') {
    stamp(buf, BULB_OFF, ix, iy, { clip })
    if (on) {
      stamp(buf, BULB_ON, ix, iy, { a: on, clip })
      if (on === 1 && f % 2 === 0) rect(buf, ix + 2 * C, iy + 2 * C, 5 * C, 5 * C, 'y', 0.14)
    }
  } else if (t.kind === 'car') {
    stamp(buf, PIN, ix, iy, { map: on || st === 1 ? {} : { r: 'R', w: 'q' }, clip })
    // Dashed road.
    for (let c = 0; c < 9; c += 2) rect(buf, ix + (c + ((f >> 1) % 2)) * C, iy + 8 * C, C, C, on ? 'S' : 'q', 1, clip)
    // The car drives in from the right while it is called, then waits at the pin.
    let carCol = null
    if (st === 1) carCol = 6
    else if (st >= 2) carCol = f === CALL[i] + 1 ? 2 : 1
    else if (st === 0.5) carCol = 1
    if (carCol !== null) {
      stamp(buf, CAR, ix + carCol * C, iy + 3 * C, { clip, a: st === 0.5 ? 0.5 : 1 })
      if (st >= 2 && f % 2 === 1) rect(buf, ix + (carCol - 1) * C, iy + 5 * C, C, C, 'y', 0.5, clip)
    }
  } else {
    stamp(buf, BOWL_OFF, ix, iy, { clip })
    if (on || st === 1) {
      const a = st === 1 ? 0.6 : on
      stamp(buf, BOWL, ix, iy, { a, clip })
      if (st !== 1) STEAM[f % 2].forEach((row, r) => stamp(buf, [row], ix, iy + r * C, { a: a * (r === 0 ? 0.5 : 0.8), clip }))
    }
  }
}

function links(buf, f) {
  TILES.forEach((t, i) => {
    const row = t.row + 5
    const st = toolState(i, f)
    for (let c = 0; c < 4; c++) {
      const col = PHONE.col + PHONE.w + c
      const [x, y] = at(col, row)
      let ch = c % 2 === 0 ? 'T' : null
      let a = 0.45
      if (st >= 2) { ch = 't'; a = 0.9 }
      if (st === 0.5) { ch = 't'; a = 0.4 }
      if (st === 1) { ch = c >= 2 ? 'o' : 'O'; a = 1 }
      if (f === CALL[i] - 1 && i > 0 && c < 2) { ch = 'O'; a = 0.8 } // pulse leaves the phone
      if (ch) rect(buf, x, y, C, C, ch, a)
    }
  })
}

function waves(buf, f) {
  if (!SPEAK.includes(f)) return
  // Three arcs from Gracie's mouth to the phone; brightness walks outward.
  const ARCS = [
    { col: 25, shape: [0, 1, 1, 1, 0] },
    { col: 27, shape: [0, 1, 1, 1, 1, 1, 0] },
    { col: 29, shape: [0, 0, 1, 1, 1, 1, 1, 0, 0] },
  ]
  const mouthRow = 43
  ARCS.forEach((arc, i) => {
    const p = (f - i + 3) % 3
    if (p === 2) return
    const ch = p === 0 ? 't' : 'T'
    const half = (arc.shape.length - 1) / 2
    arc.shape.forEach((dx, k) => rect(buf, (arc.col + dx) * C, (mouthRow - half + k) * C, C, C, ch))
  })
}

// Confetti burst from the trophy: fixed seeds, simple gravity.
function rng(seed) {
  let s = seed
  return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648)
}
const CONF = (() => {
  const r = rng(11)
  const colors = ['y', 't', 'o', 'h', 'v', 'g', 'w']
  const burst = Array.from({ length: 16 }, (_, i) => ({
    x: 288 + (r() - 0.5) * 40, y: 40, vx: (r() - 0.5) * 90, vy: -20 - r() * 16, g: 9,
    c: colors[i % colors.length], flip: Math.floor(r() * 3),
  }))
  const rain = Array.from({ length: 30 }, (_, i) => ({
    x: 12 + r() * 360, y: -40 - r() * 60, vx: (r() - 0.5) * 12, vy: 26 + r() * 14, g: 3,
    c: colors[(i + 3) % colors.length], flip: Math.floor(r() * 3),
  }))
  return burst.concat(rain)
})()
function confetti(buf, f) {
  const t = f - CHECK_AT - 1
  if (t < 0 || f > SETTLE + 1) return
  for (const p of CONF) {
    const x = Math.round((p.x + p.vx * t) / 3) * 3
    const y = Math.round((p.y + p.vy * t + p.g * t * t) / 3) * 3
    const k = (t + p.flip) % 3
    const [w, h] = k === 0 ? [6, 6] : k === 1 ? [6, 3] : [3, 6]
    rect(buf, x, y, w, h, p.c, f === SETTLE + 1 ? 0.5 : 1)
  }
}

async function render() {
  const sprites = {}
  for (const g of GRACIE) {
    const key = g.join(':')
    if (!sprites[key]) sprites[key] = await frame(...g)
  }
  const frames = []
  for (let f = 0; f < N; f++) {
    const buf = canvas()
    background(buf)
    stars(buf, f)
    trophy(buf, f)
    links(buf, f)
    phone(buf, f)
    TILES.forEach((t, i) => tile(buf, t, i, f))
    drawSprite(buf, sprites[GRACIE[f].join(':')], G_LEFT, G_TOP)
    waves(buf, f)
    confetti(buf, f)
    frames.push(buf)
  }
  return frames
}

// 2x nearest-neighbour upscale of one frame.
function upscale(buf) {
  const out = Buffer.alloc(W * 2 * W * 2 * 4)
  for (let y = 0; y < W * 2; y++) for (let x = 0; x < W * 2; x++) {
    const s = ((y >> 1) * W + (x >> 1)) * 4
    buf.copy(out, (y * W * 2 + x) * 4, s, s + 4)
  }
  return out
}

// Frame timing (ms): calmer on the beats that need reading.
const DELAY = Array.from({ length: N }, (_, f) => {
  if (f <= 5) return 100
  if (f >= 6 && f <= 14) return 120
  if (f >= 15 && f <= 20) return 110
  return 100
})

;(async () => {
  const frames = (await render()).map(upscale)
  const S2 = W * 2
  const tall = Buffer.concat(frames)
  await sharp(tall, { raw: { width: S2, height: S2 * N, channels: 4, pageHeight: S2 } })
    .webp({ lossless: true, effort: 6, loop: 0, delay: DELAY })
    .toFile(`${OUT}/${SLUG}-motion.webp`)
  await sharp(frames[STILL], { raw: { width: S2, height: S2, channels: 4 } })
    .webp({ lossless: true, effort: 6 })
    .toFile(`${OUT}/${SLUG}.webp`)
  if (process.env.FRAMES_DIR) {
    for (let f = 0; f < N; f++) {
      await sharp(frames[f], { raw: { width: S2, height: S2, channels: 4 } }).png().toFile(`${process.env.FRAMES_DIR}/f${String(f).padStart(2, '0')}.png`)
    }
  }
  console.log(`${SLUG}: ${N} frames, ${DELAY.reduce((a, b) => a + b, 0)} ms loop`)
})()
