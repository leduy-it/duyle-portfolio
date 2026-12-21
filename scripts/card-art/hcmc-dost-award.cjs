// Usage: node scripts/card-art/hcmc-dost-award.cjs [outDir]
// Animated card picture for the HCMC Department of Science & Technology 2025 award.
// Gracie (real sprite frames: jump row, then the celebrate wave) cheers on the left. On the right a
// framed certificate with a red seal floats in soft rays, and below it a small trading agent hops along
// a climbing candlestick chart: at each candle its wrong move (red arrow) fades and its right move
// (teal arrow) glows, leaving a glowing trail. A quiet city skyline sits at the bottom.
// Every motion is periodic in the 24-frame loop, so the last frame runs straight into the first.
// Logical canvas 384x384, drawn in 3 px cells (Gracie's own pixel at 1.5x), then scaled 2x nearest.
const sharp = require('sharp')
const ROOT = process.env.GRACIE_ROOT || 'public/pets/hatch-pet-plus/bunny'
const OUT = process.argv[2] || 'public/images/experience/art'
const SLUG = 'hcmc-dost-award'
const N = 24 // frames
const DELAY = 100 // ms a frame
const U = 3 // logical px a cell
const STILL = 4 // frame used as the reduced-motion picture (Gracie at the top of her jump)

const PAL = {
  k: '#071013', w: '#e8fffb', t: '#66fcf1', T: '#2a8f88', d: '#16323a', o: '#ff9933', O: '#c46a12',
  y: '#ffd54a', Y: '#c99a1c', g: '#5fd068', G: '#2f8a3a', r: '#e2483d', R: '#9b2a22', b: '#4b8cf0',
  s: '#24303d', S: '#6b7f95', p: '#f3ead2', P: '#cbbf9f', h: '#ff8fb1', v: '#a98bff',
}

// ---------- tiny SVG helpers, all in cells ----------
const rect = (x, y, w, h, c, op = 1) =>
  op <= 0.01 ? '' : `<rect x="${x * U}" y="${y * U}" width="${w * U}" height="${h * U}" fill="${PAL[c] || c}"${op < 1 ? ` opacity="${op.toFixed(3)}"` : ''}/>`
const bmp = (rows, x, y, op = 1) => {
  let s = ''
  rows.forEach((row, j) => [...row].forEach((ch, i) => { if (PAL[ch]) s += rect(x + i, y + j, 1, 1, ch, op) }))
  return s
}
function line(x0, y0, x1, y1) { // Bresenham, integer cells
  const pts = []
  let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy
  for (;;) {
    pts.push([x0, y0])
    if (x0 === x1 && y0 === y1) break
    const e2 = 2 * e
    if (e2 >= dy) { e += dy; x0 += sx }
    if (e2 <= dx) { e += dx; y0 += sy }
  }
  return pts
}
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) }
const wave = (f, period, phase = 0) => Math.sin(2 * Math.PI * (f / period + phase))

// ---------- Gracie ----------
async function frame(file, col, row, fw = 192, fh = 208) {
  const cut = await sharp(`${ROOT}/${file}`).extract({ left: col * fw, top: row * fh, width: fw, height: fh }).png().toBuffer()
  return sharp(cut).resize(fw * 1.5, fh * 1.5, { kernel: 'nearest' }).png().toBuffer()
}
// A jump, a wave, then she stands in the pose the loop starts from. Every pose change costs about
// 22 KB in the file, so she changes pose nine times a loop and holds the rest.
const GRACIE = [
  'j0', 'j0', 'j1', 'j2', 'j2', 'j2', 'j3', 'j0',
  'j0', 'j0', 'c2', 'c2', 'c3', 'c3', 'c2', 'c2',
  'c3', 'c3', 'j0', 'j0', 'j0', 'j0', 'j0', 'j0',
]

// ---------- sky ----------
function sky(f) {
  let s = rect(0, 0, 128, 128, '#0e1a26')
  for (let y = 4; y < 128; y += 8) for (let x = 4; x < 128; x += 8) s += rect(x, y, 1, 1, 't', 0.08)
  // stars that twinkle on an 8-frame beat
  const stars = [[5, 6, 0], [19, 15, 3], [34, 4, 5], [49, 13, 1], [62, 3, 6], [8, 27, 2], [58, 26, 4]]
  for (const [x, y, ph] of stars) {
    const k = (f + ph) % 8
    if (k === 0) s += bmp(['.m.', 'mwm', '.m.'].map((r) => r.replace(/m/g, 'y')), x - 1, y - 1)
    else if (k === 1 || k === 7) s += rect(x, y, 1, 1, 'w', 0.9)
    else s += rect(x, y, 1, 1, 'y', 0.45)
  }
  return s
}

// ---------- city skyline ----------
const FAR = [[0, 10, 22], [9, 7, 30], [15, 9, 18], [23, 6, 26], [28, 10, 20], [37, 8, 34], [44, 9, 24], [52, 7, 28],
  [58, 10, 21], [67, 6, 30], [72, 9, 25], [80, 8, 33], [87, 10, 22], [96, 7, 29], [102, 9, 19], [110, 8, 27], [117, 11, 23]]
const NEAR = [[0, 12, 14], [11, 8, 19], [18, 10, 12], [27, 7, 17], [33, 12, 11], [44, 9, 16], [52, 11, 13], [62, 8, 21],
  [69, 12, 15], [80, 6, 25], [85, 10, 14], [94, 9, 18], [102, 12, 12], [113, 7, 20], [119, 9, 15]]
function city(f) {
  const G = 120
  let s = ''
  for (const [x, w, h] of FAR) s += rect(x, G - h, w, h, '#122636')
  // one slim tower with a spire and a blinking tip
  s += rect(87, G - 40, 4, 40, '#122636') + rect(88, G - 44, 2, 4, '#122636') + rect(88, G - 47, 1, 3, '#1b3547')
  s += rect(88, G - 48, 1, 1, f % 12 < 2 ? 'r' : 'R', f % 12 < 2 ? 1 : 0.5)
  for (const [x, w, h] of NEAR) {
    s += rect(x, G - h, w, h, '#18324a') + rect(x, G - h, w, 1, '#21425c')
    for (let yy = G - h + 2; yy < G - 2; yy += 3) for (let xx = x + 1; xx < x + w - 1; xx += 2) {
      const r = hash(xx, yy)
      if (r > 0.42) continue
      const blink = hash(yy, xx) < 0.16
      const on = !blink || (f + Math.floor(r * 24)) % 12 < 6
      if (on) s += rect(xx, yy, 1, 1, r < 0.12 ? 't' : 'y', r < 0.12 ? 0.45 : 0.55)
    }
  }
  s += rect(0, G, 128, 8, '#0a141d') + rect(0, G, 128, 1, '#1f3d52')
  return s
}

// ---------- confetti behind Gracie ----------
const CONF = [[6, 0, 'y'], [14, 30, 'o'], [22, 12, 't'], [30, 40, 'h'], [38, 6, 'y'], [46, 22, 'g'], [54, 34, 't'],
  [10, 18, 'r'], [26, 44, 'v'], [42, 28, 'o'], [58, 10, 'y'], [18, 4, 'b']]
function confetti(f) {
  let s = ''
  CONF.forEach(([x, y0, c], i) => {
    const y = (y0 + 2 * f) % 48 // falls 48 cells a loop, 2 cells a frame
    const xx = x + Math.round(1.4 * wave(f, 12, i / 5))
    const fade = Math.min(1, y / 5, (47 - y) / 8)
    const flat = (f + i) % 4 < 2
    s += rect(xx, y + 2, flat ? 2 : 1, flat ? 1 : 2, c, 0.85 * fade)
  })
  return s
}

// ---------- certificate ----------
const CX = 72, CY = 5, CW = 50, CH = 31
function certificate(f) {
  const bob = Math.round(wave(f, N, 0.25) * 1.2) // 1 cell up and down
  const x = CX, y = CY + bob
  let s = ''
  s += rect(x + 1, y + 1, CW, CH, '#050b10', 0.55) // shadow
  s += rect(x - 1, y - 1, CW + 2, CH + 2, 'k')
  s += rect(x, y, CW, CH, 'Y') + rect(x + 1, y + 1, CW - 2, CH - 2, 'y') + rect(x + 3, y + 3, CW - 6, CH - 6, 'Y')
  s += rect(x + 1, y + 1, CW - 2, 1, '#fff1a6') // top light on the frame
  const px = x + 4, py = y + 4, pw = CW - 8, ph = CH - 8
  s += rect(px, py, pw, ph, 'p') + rect(px, py + ph - 1, pw, 1, 'P')
  // corner flourishes
  for (const [cx, cy] of [[px + 1, py + 1], [px + pw - 3, py + 1], [px + 1, py + ph - 3], [px + pw - 3, py + ph - 3]]) {
    s += rect(cx, cy, 2, 1, 'Y') + rect(cx, cy, 1, 2, 'Y')
  }
  // a small star at the head, then wordless lines
  s += bmp(['..y..', '.yyy.', 'yyyyy', '.y.y.'], px + pw / 2 - 2, py + 2)
  s += rect(px + 9, py + 7, pw - 18, 2, 's')
  s += rect(px + 6, py + 11, pw - 12, 1, 'S') + rect(px + 8, py + 13, pw - 16, 1, 'S') + rect(px + 11, py + 15, pw - 22, 1, 'S')
  s += rect(px + 4, py + ph - 4, 10, 1, 'S', 0.8)
  // glass shine sweeping across, then gone before the loop ends
  const sweep = f - 2
  if (sweep >= 0 && sweep <= 12) {
    const pos = sweep * 6 - 8
    for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) {
      const dd = i + j - pos
      if (dd >= 0 && dd < 4) s += rect(px + i, py + j, 1, 1, 'w', dd === 1 || dd === 2 ? 0.55 : 0.3)
    }
  }
  // red seal with two ribbon tails that flutter
  const sx = x + CW - 13, sy = y + CH - 9
  const flap = Math.floor(f / 3) % 2
  s += bmp(['kk.', 'rRk', 'rRk', 'rRk', 'rRk', 'rRk', flap ? 'k.k' : 'rk.', flap ? '...' : 'k..'], sx + 2, sy + 8)
  s += bmp(['.kk', 'kRr', 'kRr', 'kRr', 'kRr', 'kRr', 'kRr', flap ? 'k.k' : '.kr', flap ? '...' : '..k'], sx + 6, sy + 8)
  s += bmp([
    '...kkkkk...',
    '..krrrrrk..',
    '.krrRRRrrk.',
    'krrRryrRrrk',
    'krRryyyrRrk',
    'krRyyyyyRrk',
    'krRryyyrRrk',
    'krrRryrRrrk',
    '.krrRRRrrk.',
    '..krrrrrk..',
    '...kkkkk...',
  ], sx, sy)
  // the seal catches the light once a loop
  const g = f - 15
  if (g >= 0 && g < 4) {
    const spark = [['.w.', 'www', '.w.'], ['..w..', '..w..', 'wwwww', '..w..', '..w..'], ['.w.', 'www', '.w.'], ['w']][g]
    s += bmp(spark, sx + 7 - Math.floor(spark[0].length / 2), sy + 1 - Math.floor(spark.length / 2))
  }
  // sparkles at two corners on an 8-frame beat
  for (const [cx, cy, ph] of [[x - 3, y + CH - 2, 0], [x + CW + 1, y + 3, 4]]) {
    const k = (f + ph) % 8
    if (k < 3) s += bmp(k === 1 ? ['..y..', '..y..', 'yywyy', '..y..', '..y..'] : ['.y.', 'ywy', '.y.'], cx - (k === 1 ? 2 : 1), cy - (k === 1 ? 2 : 1))
  }
  return s
}

// ---------- learning agent on a climbing candle chart ----------
const PX = 62, PY = 44, PW = 64, PH = 52 // panel, outer
const NOW = 102 // left edge of the candle being formed
const D = [9, -4, 7] // three candles a loop, net +12: the chart climbs and the view climbs with it
const PRE = [0, 9, 5]
const RISE = 12
const WICK = [[2, 1], [1, 3], [3, 1]] // wick above and below, per candle of the pattern
const level = (i) => RISE * Math.floor(i / 3) + PRE[((i % 3) + 3) % 3]
const BOT = ['...o...', '...k...', '.kkkkk.', 'kttttTk', 'ktktkTk', 'kttttTk', '.kkkkk.']
function chart(f) {
  const cam = Math.round((RISE * f) / N)
  const Y0 = 68
  const yOf = (L) => Y0 - L + cam
  const cur = Math.floor(f / 8) // candle being formed
  const q = ((f % 8) + 1) / 8 // how far it has formed
  let s = ''
  // panel
  s += rect(PX, PY, PW, PH, 'k') + rect(PX + 1, PY + 1, PW - 2, PH - 2, '#0a1620')
  s += rect(PX + 1, PY, PW - 2, 1, 'T') + rect(PX + 1, PY + PH - 1, PW - 2, 1, 'T') + rect(PX, PY + 1, 1, PH - 2, 'T') + rect(PX + PW - 1, PY + 1, 1, PH - 2, 'T')
  s += `<clipPath id="pane"><rect x="${(PX + 1) * U}" y="${(PY + 1) * U}" width="${(PW - 2) * U}" height="${(PH - 2) * U}"/></clipPath><g clip-path="url(#pane)">`
  // price grid that moves with the view
  for (let gy = ((PY + 4 + cam) % 6) + PY - 6; gy < PY + PH; gy += 6) s += rect(PX + 1, gy, PW - 2, 1, 't', 0.05) // 6 divides RISE, so the grid lines up at the seam
  // the future side of the panel
  for (let yy = PY + 2; yy < PY + PH - 1; yy += 2) s += rect(NOW + 7, yy, 1, 1, 't', 0.18)
  const trail = []
  for (let i = cur - 9; i <= cur; i++) {
    const sx = NOW + 8 * (i - cur) - (f % 8)
    const o = level(i), full = level(i + 1)
    const c = i < cur ? full : o + Math.round((full - o) * q)
    const up = full >= o
    const top = yOf(Math.max(o, c)), bot = yOf(Math.min(o, c))
    const [wu, wd] = WICK[((i % 3) + 3) % 3]
    const hi = yOf(Math.max(o, c) + wu), lo = yOf(Math.min(o, c) - wd)
    const body = up ? 'g' : 'r', edge = up ? 'G' : 'R'
    s += rect(sx + 2, hi, 1, lo - hi + 1, edge)
    s += rect(sx, top, 5, Math.max(1, bot - top + 1), body) + rect(sx + 4, top, 1, Math.max(1, bot - top + 1), edge)
    trail.push([sx + 2, yOf(c) - 4, i])
  }
  // the right moves: a glowing trail along every close it got right
  for (let k = 0; k + 1 < trail.length; k++) {
    const [x0, y0] = trail[k], [x1, y1] = trail[k + 1]
    for (const [x, y] of line(x0, y0, x1, y1)) s += rect(x - 1, y - 1, 3, 3, 't', 0.1) + rect(x, y, 1, 1, 't', 0.85)
  }
  for (const [x, y, i] of trail.slice(0, -1)) {
    s += rect(x, y, 1, 1, 'w')
    // the wrong move it tried at that candle, fading over the next two candles
    const age = (f - 8 * (i + 1)) / 8 + (f < 8 * (i + 1) ? 3 : 0)
    const op = 0.5 * (1 - age / 2)
    if (op > 0) {
      const dn = D[((i % 3) + 3) % 3] > 0 ? 1 : -1 // it went the other way
      s += rect(x + 2, y + dn * 2, 1, 1, 'r', op) + rect(x + 3, y + dn * 3, 1, 1, 'r', op) + rect(x + 4, y + dn * 3, 1, 1, 'r', op) + rect(x + 4, y + dn * 2, 1, 1, 'r', op)
    }
  }
  // the agent rides the forming candle and hops to the next one
  const [ax, ay] = trail[trail.length - 1]
  const hop = [2, 1, 0, 0, 0, 0, 0, 0][f % 8]
  const bx = ax - 3, by = ay - 3 - hop
  // its two choices for this candle: the wrong one fades, the right one lights up
  const up = D[cur % 3] > 0
  const grow = Math.min(1, q * 1.6)
  const arrow = (dir, c, op, glow) => {
    let a = ''
    const sx0 = bx + 8, sy0 = by + 4, ex = sx0 + 7, ey = sy0 + dir * 5
    for (const [x, y] of line(sx0, sy0, ex, ey)) a += (glow ? rect(x - 1, y - 1, 3, 3, c, op * 0.18) : '') + rect(x, y, 1, 1, c, op)
    a += rect(ex - 2, ey, 2, 1, c, op) + rect(ex, ey - dir * 2, 1, 2, c, op)
    return a
  }
  s += arrow(up ? 1 : -1, 'r', 0.75 * (1 - grow))
  s += arrow(up ? -1 : 1, grow > 0.5 ? 't' : 'S', 0.45 + 0.55 * grow, grow > 0.5)
  s += rect(bx - 1, by + 1, 9, 7, 't', 0.12) + bmp(BOT, bx, by)
  s += rect(bx + 2, by + 4, 1, 1, f % 8 === 5 ? 't' : 'w') + rect(bx + 4, by + 4, 1, 1, f % 8 === 5 ? 't' : 'w') // eyes, blinking
  s += '</g>'
  // corner studs
  for (const [x, y] of [[PX, PY], [PX + PW - 1, PY], [PX, PY + PH - 1], [PX + PW - 1, PY + PH - 1]]) s += rect(x, y, 1, 1, 't', 0.6)
  return s
}

// ---------- little sparks at Gracie's hands at the top of each jump ----------
function cheer(f) {
  const k = f % 8
  if (f >= 16 || k < 3 || k > 6) return ''
  const big = k === 4
  const spark = big ? ['..y..', '..y..', 'yywyy', '..y..', '..y..'] : ['.y.', 'ywy', '.y.']
  const o = big ? 2 : 1
  return bmp(spark, 9 - o, 33 - o) + bmp(spark, 55 - o, 31 - o)
}

const svg = (body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" shape-rendering="crispEdges">${body}</svg>`)

;(async () => {
  const G = {}
  for (let c = 0; c < 5; c++) G[`j${c}`] = await frame('spritesheet.webp', c, 4)
  for (let c = 0; c < 4; c++) G[`c${c}`] = await frame('motion/celebrate.webp', c, 0)
  const frames = []
  for (let f = 0; f < N; f++) {
    const back = svg(sky(f) + city(f) + confetti(f) + certificate(f) + chart(f))
    const flat = await sharp(back).composite([
      { input: G[GRACIE[f]], left: -48, top: 57 },
      { input: svg(cheer(f)), left: 0, top: 0 },
    ]).png().toBuffer()
    frames.push(await sharp(flat).resize(768, 768, { kernel: 'nearest' }).ensureAlpha().raw().toBuffer())
  }
  const strip = Buffer.concat(frames)
  await sharp(strip, { raw: { width: 768, height: 768 * N, channels: 4, pageHeight: 768 } })
    .webp({ lossless: true, effort: 6, loop: 0, delay: Array(N).fill(DELAY) })
    .toFile(`${OUT}/${SLUG}-motion.webp`)
  await sharp(frames[STILL], { raw: { width: 768, height: 768, channels: 4 } }).webp({ lossless: true, effort: 6 }).toFile(`${OUT}/${SLUG}.webp`)
  if (process.env.FRAMES_DIR) {
    for (let f = 0; f < N; f++) await sharp(frames[f], { raw: { width: 768, height: 768, channels: 4 } }).png().toFile(`${process.env.FRAMES_DIR}/f${String(f).padStart(2, '0')}.png`)
  }
  console.log(`${SLUG}: ${N} frames, ${DELAY} ms`)
})()
