// Usage: node scripts/card-art/growtrics.cjs [outDir]
//        PREVIEW=/path/sheet.png node scripts/card-art/growtrics.cjs   (contact sheet of all frames, no encode)
// Animated pixel picture for the Growtrics card. Gracie types at her laptop (her real row-7 sprite
// frames). A small magnifier drone brings in an exam sheet and scans it; the sheet splits into three
// question cards that fly into a grid, and the grid scrolls up a row. On the portal screen a node
// graph lights up edge by edge and growth bars rise.
// Logical canvas 384x384, props drawn at 6 px a cell (3 px for fine screen detail), scaled 2x with
// nearest neighbour. Every element is a pure function of t mod N, so the loop has no seam.
// Palette, background and the Gracie frame cut are copied from scripts/compose-card-art.cjs.
const sharp = require('sharp')
const path = require('path')
const ROOT = process.env.GRACIE_ROOT || 'public/pets/hatch-pet-plus/bunny'
const OUT = process.argv[2] || 'public/images/experience/art'
const N = 24 // frames in the loop
const MS = 120 // ms a frame, the sprite's own pace
const C = 6
const PAL = {
  k: '#071013', w: '#e8fffb', t: '#66fcf1', T: '#2a8f88', d: '#16323a', o: '#ff9933', O: '#c46a12',
  y: '#ffd54a', Y: '#c99a1c', g: '#5fd068', G: '#2f8a3a', r: '#e2483d', R: '#9b2a22', b: '#4b8cf0',
  B: '#2a4f8f', s: '#24303d', S: '#6b7f95', p: '#f3ead2', P: '#cbbf9f', m: '#f7e7a1', n: '#d98c4a',
  N: '#8a5220', v: '#a98bff', h: '#ff8fb1', e: '#0a141d', q: '#1d4550', l: '#b9c6d3',
}

// ---------- drawing helpers ----------
const rect = (x, y, w, h, fill, op = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PAL[fill] || fill}"${op < 1 ? ` opacity="${op}"` : ''}/>`

function bm(rows, x, y, c = C, swap = {}) {
  let s = ''
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    const k = swap[ch] || ch
    if (PAL[k]) s += rect(x + i * c, y + j * c, c, c, k)
  }))
  return s
}

// A box with its corner pixels cut, like the site's rounded panels.
const box = (x, y, w, h, fill, cut = 6) => rect(x + cut, y, w - 2 * cut, h, fill) + rect(x, y + cut, w, h - 2 * cut, fill)

const svg = (body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" shape-rendering="crispEdges">${body}</svg>`)
const snap = (v, g = 3) => Math.round(v / g) * g
const clamp01 = (v) => Math.max(0, Math.min(1, v))
const ease = (u) => u * u * (3 - 2 * u)

async function gracie(col) {
  const cut = await sharp(`${ROOT}/spritesheet.webp`).extract({ left: col * 192, top: 7 * 208, width: 192, height: 208 }).png().toBuffer()
  return sharp(cut).resize(288, 312, { kernel: 'nearest' }).png().toBuffer()
}

function background() {
  let dots = ''
  for (let y = 4; y < 64; y += 8) for (let x = 4; x < 64; x += 8) dots += rect(x * C, y * C, C, C, '#66fcf1', 0.09)
  return rect(0, 0, 384, 384, '#0e1a26') + dots
}

// ---------- props ----------
// An exam sheet: question lines with answer bubbles on the left.
const SHEET = [
  'kkkkkkkkk..',
  'kppppppppk.',
  'kpppppppkPk',
  'kpBpSSSSkkk',
  'kppppppppPk',
  'kpBpSSSSSpk',
  'kppppppppPk',
  'kpBpSSSpSpk',
  'kppppppppPk',
  'kpBpSSSSSpk',
  'kppppppppPk',
  'kPPPPPPPPPk',
  'kkkkkkkkkkk',
]
const SHEET_LINES = [3, 5, 7, 9] // rows whose marks turn teal once scanned

// A question card: coloured header (the question), a line, then a green mark and a line (the answer).
const CARD = [
  '.kkkkk.',
  'kHHHHHk',
  'kwwwwwk',
  'kwllllk',
  'kwwwwwk',
  'kwgwllk',
  '.kkkkk.',
]
const CARD_HEAD = ['t', 'o', 'v']
const card = (x, y, c, flash = false) => bm(CARD, x, y, C, { H: CARD_HEAD[c], ...(flash ? { k: 'w' } : {}) })

// The agent: a magnifying glass with two little propellers, hunting for source papers.
const DRONE = (spin) => [
  spin ? 'SSSS..SSSS..' : '.SS....SS...',
  '..k....k....',
  '..kkkkkkk...',
  '.kSSSSSSSk..',
  'kSTttttTTSk.',
  'kSttwttttSk.',
  'kSttttttTSk.',
  'kSTttttTTSk.',
  '.kSSSSSSSkk.',
  '..kkkkkkkSSk',
  '.........kSSk',
  '..........kSk',
  '...........k.',
]

const SPARK = (big) => (big ? ['..y..', '..y..', 'yywyy', '..y..', '..y..'] : ['.y.', 'ywy', '.y.'])
const STAR = ['.m.', 'mwm', '.m.']

// ---------- layout (px on the 384 canvas) ----------
const PANEL = { x: 204, y: 6, w: 174, h: 174 } // question grid window
const COLX = [219, 270, 321]
const ROWY = [21, 72, 123, 174] // pitch 51; row 3 enters from below while the grid scrolls
const SHEET_AT = { x: 30, y: 72 }
const MON = { x: 204, y: 192, w: 174, h: 150 }
const SCR = { x: 216, y: 210, w: 150, h: 120 }
const GRAPH = { x: 216, y: 219 } // 3 px cells, 50 x 20
const BARS = { base: 324, x: [225, 252, 279, 306, 333], w: 18, h: [12, 18, 24, 30, 36] }

// ---------- timeline ----------
// Gracie: real laptop frames, each held two frames. She blinks while the sheet is scanned and
// looks up toward the grid while the cards land.
const GRACIE = [0, 0, 1, 1, 2, 2, 1, 1, 3, 3, 0, 0, 2, 2, 4, 4, 5, 5, 5, 5, 5, 5, 1, 1]

function droneAt(t) {
  // t0-4 fly in with the sheet, t5-11 hover and scan, t12-16 leave to the upper left for the next one.
  if (t <= 4) { const u = ease(t / 5); return { x: snap(-96 + u * 132), y: 0, carry: true } }
  if (t <= 11) return { x: 36, y: t % 2 ? 3 : 0, carry: t === 5 }
  if (t <= 16) { const u = ease((t - 11) / 5); return { x: snap(36 - u * 138), y: snap(-u * 60), carry: false } }
  return null
}

const SCROLL = { 21: 15, 22: 33, 23: 45 } // eases out, then t0 is the full pitch of 51

// Card c goes to column 2-c, so each card flies over empty slots only. It leaves the sheet at t=12+c,
// lands at t=17+c, and comes into the bottom row level from the left instead of over the cards above.
const LAND = (col) => 17 + (2 - col)
function cardFlight(t, c) {
  const u = clamp01((t - 12 - c) / 5)
  const sx = SHEET_AT.x + 6 + c * 9
  const sy = SHEET_AT.y + 12 + c * 6
  const ex = COLX[2 - c]
  const ey = ROWY[2]
  const ye = 1 - (1 - u) ** 3
  return { x: snap(sx + (ex - sx) * ease(u)), y: snap(sy + (ey - sy) * ye - 36 * Math.sin(Math.PI * u) * (1 - u)), u, col: 2 - c }
}

// ---------- scene parts ----------
function panel(t) {
  const { x, y, w, h } = PANEL
  let s = box(x, y, w, h, 'k') + box(x + 6, y + 6, w - 12, h - 12, 'e', 3)
  const off = SCROLL[t] || 0
  let g = ''
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const cx = COLX[c]
    const cy = ROWY[r] - off
    g += box(cx, cy, 42, 42, 'd', 6)
    let filled = r < 2
    if (r === 2) filled = t >= LAND(c)
    if (filled) g += card(cx, cy, c, r === 2 && t === LAND(c))
  }
  s += `<clipPath id="pc"><rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}"/></clipPath><g clip-path="url(#pc)">${g}</g>`
  return s
}

function scannedSheet(scanRow) {
  return SHEET.map((row, j) => (SHEET_LINES.includes(j) && j <= scanRow ? row.replace(/S/g, 't').replace(/B/g, 'T') : row))
}

function sheet(t) {
  // a scanner tray the sheet lands on; its edge glows while scanning
  const tx = SHEET_AT.x - 12
  const ty = SHEET_AT.y + 78
  let s = box(tx, ty, 90, 15, 'k', 3) + rect(tx + 3, ty + 3, 84, 6, 's') + rect(tx + 6, ty + 3, 78, 3, t >= 7 && t <= 11 ? 't' : 'T')
  if (t >= 6 && t <= 11) {
    // the scan line sweeps down; marks above it turn teal
    const scanRow = t === 6 ? -1 : [3, 5, 7, 9, 11][t - 7]
    s += bm(scannedSheet(scanRow), SHEET_AT.x, SHEET_AT.y)
    if (t >= 7) {
      const ly = SHEET_AT.y + scanRow * C + C
      s += rect(SHEET_AT.x - 6, ly - 9, 78, 9, 't', 0.22) + rect(SHEET_AT.x - 6, ly, 78, 3, 't')
    }
  }
  if (t === 12) s += bm(SPARK(true), SHEET_AT.x + 18, SHEET_AT.y + 24) // the sheet splits into cards
  if (t === 13) s += bm(SPARK(false), SHEET_AT.x + 30, SHEET_AT.y + 30, C)
  return s
}

function drone(t) {
  const d = droneAt(t)
  if (!d) return ''
  let s = ''
  if (d.carry) {
    // the sheet hangs from the lens on a short cord
    s += rect(d.x + 27, d.y + 54, 3, 18, 'S') + bm(SHEET, d.x - 6, d.y + 72)
  }
  if (t >= 7 && t <= 11) {
    // light from the lens down onto the sheet, a stepped cone
    for (let i = 0; i < 4; i++) s += rect(d.x + 9 - i * 6, d.y + 54 + i * 6, 42 + i * 12, 6, 't', 0.13)
  }
  s += bm(DRONE(t % 2 === 0), d.x, d.y)
  return s
}

function flyingCards(t) {
  let s = ''
  if (t < 12 || t > 19) return s
  for (let c = 2; c >= 0; c--) {
    const f = cardFlight(t, c)
    if (f.u >= 1) continue
    if (f.u > 0) {
      // a short trail of teal dots behind each moving card
      const p = cardFlight(t - 1, c)
      s += rect(snap((f.x + p.x) / 2) + 18, snap((f.y + p.y) / 2) + 18, 6, 6, 't', 0.5)
    }
    s += card(f.x, f.y, f.col)
  }
  return s
}

// Node graph on the portal: data runs from the source node to two outputs, lighting each edge as it
// passes. Coordinates in 3 px cells inside GRAPH (50 x 20).
const NODES = [[5, 10], [17, 4], [17, 16], [30, 10], [44, 4], [44, 16]]
const EDGES = [[0, 1], [1, 3], [3, 4], [0, 2], [2, 3], [3, 5]] // one edge every 4 frames
function line(a, b) {
  const [x0, y0] = NODES[a]
  const [x1, y1] = NODES[b]
  const pts = []
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
  for (let i = 0; i <= n; i++) pts.push([Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n)])
  return pts
}

function portal(t) {
  const { x, y, w, h } = MON
  let s = box(x, y, w, h, 'k') + box(x + 6, y + 6, w - 12, h - 12, 's', 3)
  // stand
  s += rect(x + 75, y + h, 24, 18, 'k') + rect(x + 81, y + h, 12, 15, 'S')
  s += box(x + 51, y + h + 15, 72, 12, 'k', 3) + rect(x + 54, y + h + 18, 66, 6, 'S')
  // screen with a window bar
  s += rect(SCR.x, SCR.y, SCR.w, SCR.h, 'e')
  s += rect(SCR.x, SCR.y, SCR.w, 6, 'q') + rect(SCR.x + 3, SCR.y + 1.5, 3, 3, 'r') + rect(SCR.x + 9, SCR.y + 1.5, 3, 3, 'y') + rect(SCR.x + 15, SCR.y + 1.5, 3, 3, 'g')
  const cell = (cx, cy, col) => rect(GRAPH.x + cx * 3, GRAPH.y + cy * 3, 3, 3, col)
  const active = Math.floor(t / 4)
  const step = t % 4
  EDGES.forEach((e, i) => {
    const age = (active - i + EDGES.length) % EDGES.length // 0 = data on it now
    const col = age === 0 ? 't' : age === 1 ? 'T' : age === 2 ? 'q' : 'd'
    const pts = line(e[0], e[1])
    pts.forEach(([cx, cy]) => { s += cell(cx, cy, col) })
    if (age === 0) {
      const [px, py] = pts[Math.round(((step + 1) / 4) * (pts.length - 1))]
      s += rect(GRAPH.x + px * 3 - 3, GRAPH.y + py * 3 - 3, 9, 9, 'w')
    }
  })
  NODES.forEach(([cx, cy], i) => {
    const hit = i === EDGES[active][1] && step === 3
    const lit = i === EDGES[active][0] || i === EDGES[(active + EDGES.length - 1) % EDGES.length][1]
    const col = hit ? 'o' : lit ? 't' : 'S'
    s += box(GRAPH.x + cx * 3 - 9, GRAPH.y + cy * 3 - 9, 21, 21, 'k', 3) + rect(GRAPH.x + cx * 3 - 6, GRAPH.y + cy * 3 - 6, 15, 15, col)
    if (hit || lit) s += rect(GRAPH.x + cx * 3 - 3, GRAPH.y + cy * 3 - 3, 6, 6, hit ? 'm' : 'w')
  })
  s += rect(SCR.x + 6, 285, SCR.w - 12, 3, 'd') // divider
  s += bars(t)
  return s
}

// Growth bars: they rise one after another while the cards are made, the tallest one flashes as the
// row lands, then they dim back into their slots and rise again. The dim slots stay all the time.
const FADE = { 1: ['T', 'O'], 2: ['q', 'q'], 3: ['d', 'd'] } // whole bars step down in colour
function bars(t) {
  let s = rect(SCR.x + 6, BARS.base, SCR.w - 12, 3, 'S')
  BARS.x.forEach((bx, i) => {
    const H = BARS.h[i]
    s += rect(bx, BARS.base - H, BARS.w, H, 'd')
    const start = 6 + i * 3 // last bar is full at t=19
    let fill = 0
    if (t >= start) fill = Math.min(H, snap((H * (t - start + 1)) / 2, 6))
    else if (t <= 3) fill = H
    if (!fill) return
    const top = BARS.base - fill
    const tall = i === BARS.x.length - 1
    if (FADE[t]) { s += rect(bx, top, BARS.w, fill, FADE[t][tall ? 1 : 0]); return }
    const main = tall ? 'o' : 't'
    const shade = tall ? 'O' : 'T'
    s += rect(bx, top, BARS.w - 6, fill, main) + rect(bx + BARS.w - 6, top, 6, fill, shade)
    if (tall && t === 19) s += rect(bx, top, BARS.w, 6, 'w')
  })
  return s
}

function twinkles(t) {
  const spots = [[6, 156, 0], [186, 198, 3], [180, 300, 6], [174, 6, 2]]
  let s = ''
  spots.forEach(([x, y, ph]) => {
    const k = (t + ph) % 8
    if (k < 2) s += bm(STAR, x, y, 3)
    else if (k < 4) s += rect(x + 3, y + 3, 3, 3, 'm', 0.7)
  })
  return s
}

// ---------- compose ----------
async function renderFrame(t, cache) {
  t = ((t % N) + N) % N
  const back = svg(background() + twinkles(t) + panel(t) + portal(t) + sheet(t))
  const front = svg(flyingCards(t) + drone(t))
  const col = GRACIE[t]
  if (!cache[col]) cache[col] = await gracie(col)
  const flat = await sharp(back).composite([{ input: cache[col], left: -24, top: 76 }, { input: front, left: 0, top: 0 }]).png().toBuffer()
  return sharp(flat).resize(768, 768, { kernel: 'nearest' }).removeAlpha().raw().toBuffer()
}

const STILL = 20 // full grid with the new row, bars full, Gracie looking up, no flash

;(async () => {
  const cache = {}
  const frames = []
  for (let t = 0; t < N; t++) frames.push(await renderFrame(t, cache))
  if (process.env.PREVIEW) {
    const G = 12
    const tiles = await Promise.all(frames.map((f) => sharp(f, { raw: { width: 768, height: 768, channels: 3 } }).resize(384, 384, { kernel: 'nearest' }).png().toBuffer()))
    await sharp({ create: { width: (384 + G) * 6, height: (384 + G) * Math.ceil(N / 6), channels: 3, background: '#ffffff' } })
      .composite(tiles.map((input, i) => ({ input, left: (i % 6) * (384 + G), top: Math.floor(i / 6) * (384 + G) }))).png().toFile(process.env.PREVIEW)
    return
  }
  const motion = path.join(OUT, 'growtrics-motion.webp')
  await sharp(Buffer.concat(frames), { raw: { width: 768, height: 768 * N, channels: 3, pageHeight: 768 } })
    .webp({ loop: 0, delay: Array(N).fill(MS), lossless: true, minSize: true, effort: 6 })
    .toFile(motion)
  await sharp(frames[STILL], { raw: { width: 768, height: 768, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(path.join(OUT, 'growtrics.webp'))
  console.log(motion, N, 'frames')
})()
