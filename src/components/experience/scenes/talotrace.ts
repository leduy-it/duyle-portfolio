import { INK, TICK, bits, box, clamp, ease, gracie, gracieLooks, ground, mix, outBack, px, shade, span, star, type Art, type Ctx, type Scene } from './pixel'

/**
 * Talotrace: three testers walk through the same app on three devices, like real people would. One
 * finds a wrong total. The report travels to Gracie's laptop, she sends a patch, and the run repeats
 * until every device is green.
 */
const W = 288, H = 200
const DEVICES = [{ x: 104, y: 34 }, { x: 166, y: 34 }, { x: 228, y: 34 }]
const DW = 48, DH = 92
const TINTS = [INK.teal, INK.violet, INK.orange]
const START = 0.5
const STEP = 0.95 // one screen of the app
const FOUND = 3.5
const REPORT = 4.1
const PATCH = 6.5
const FIXED = 7.5
const RERUN = 0.42
const GREEN = FIXED + 3 * RERUN
const LENGTH = 11.6

/** Where a tester is in the app: 0 list, 1 item, 2 total. */
function step(i: number, t: number) {
  const again = t >= FIXED
  const at = again ? (t - FIXED - i * 0.12) / RERUN : (t - START - i * 0.22) / STEP
  return clamp(at, 0, 2.999)
}
const bad = (i: number, t: number) => i === 1 && t >= FOUND && t < FIXED
const passed = (i: number, t: number) => t >= GREEN + i * 0.22

function screen(c: Ctx, kind: number, i: number, x: number, t: number, wrong: boolean) {
  const tint = TINTS[i]
  px(c, x, 0, 42, 8, INK.blueDim)
  px(c, x + 4, 3, 14, 2, INK.white, 0.8)
  px(c, x + 34, 3, 4, 2, INK.white, 0.5)
  if (kind === 0) for (let r = 0; r < 4; r++) {
    const y = 13 + r * 15
    box(c, x + 3, y, 36, 12, INK.panel, 1)
    box(c, x + 5, y + 2, 8, 8, [INK.orange, INK.green, INK.pink, INK.yellow][(r + i) % 4], 1)
    px(c, x + 16, y + 3, 16 - (r % 2) * 4, 2, INK.fog)
    px(c, x + 16, y + 7, 9, 2, INK.steel)
  } else if (kind === 1) {
    box(c, x + 6, 13, 30, 24, INK.panel, 2)
    box(c, x + 13, 17, 16, 14, [INK.green, INK.pink, INK.yellow][i], 3)
    px(c, x + 6, 42, 24, 2, INK.fog)
    px(c, x + 6, 47, 30, 2, INK.steel)
    px(c, x + 6, 51, 20, 2, INK.steel)
    box(c, x + 6, 60, 30, 10, tint, 2)
    px(c, x + 14, 64, 14, 2, INK.deep)
  } else {
    for (let r = 0; r < 3; r++) {
      px(c, x + 5, 15 + r * 9, 18 - r * 3, 2, INK.fog)
      px(c, x + 30, 15 + r * 9, 7, 2, INK.steel)
    }
    px(c, x + 5, 42, 32, 1, INK.line)
    const blink = wrong && Math.floor(t * 5) % 2 === 0
    if (wrong) box(c, x + 3, 45, 36, 12, INK.redDim, 1, blink ? 0.95 : 0.6)
    px(c, x + 5, 50, 12, 3, INK.white)
    px(c, x + (wrong ? 22 : 27), 49, wrong ? 15 : 10, 4, wrong ? INK.red : INK.green)
    box(c, x + 6, 62, 30, 9, wrong ? INK.line : tint, 2)
  }
}

const BOT = ['...kk...', '.kHHHHk.', 'kHHHHHHk', 'kHeHHeHk', 'kHHHHHHk', '.kHHHHk.', '..kkkk..']
const BUG = ['r.....r', '.r.r.r.', '..rrr..', 'rrdrdrr', '..rrr..', 'rrdrdrr', '..rrr..', '.r...r.']
const TOUCH = [[21, 30], [21, 64], [30, 50]]

function device(c: Ctx, i: number, t: number) {
  const { x, y } = DEVICES[i], at = step(i, t), kind = Math.floor(at), part = at - kind
  const wrong = bad(i, t), ok = passed(i, t)
  const edge = wrong ? INK.red : ok ? INK.green : INK.steel
  box(c, x + 3, y + 5, DW, DH, '#000000', 4, 0.3)
  box(c, x - 1, y - 1, DW + 2, DH + 2, edge, 4)
  box(c, x + 1, y + 1, DW - 2, DH - 2, INK.deep, 3)
  // A phone, a tablet with its camera on the side, and a browser window.
  if (i === 0) px(c, x + 19, y + 3, 10, 2, INK.line)
  else if (i === 1) box(c, x + 22, y + 2, 4, 4, INK.line, 1)
  else for (let k = 0; k < 3; k++) px(c, x + 5 + k * 5, y + 3, 3, 3, [INK.red, INK.yellow, INK.green][k])
  c.save()
  c.beginPath()
  c.rect(x + 3, y + 8, 42, 74)
  c.clip()
  c.translate(x + 3, y + 8)
  px(c, 0, 0, 42, 74, INK.night)
  // The next screen slides in at the end of each step.
  const slide = kind < 2 ? ease(span(part, 0.78, 1)) : 0
  screen(c, kind, i, -slide * 42, t, wrong)
  if (slide > 0) screen(c, kind + 1, i, (1 - slide) * 42, t, false)
  // The tap: a ring that opens under the tester's finger.
  const tap = span(part, 0.5, 0.74)
  if (tap > 0 && tap < 1 && t > START && !(kind === 2 && t > FOUND)) {
    const [tx, ty] = TOUCH[kind], r = 3 + tap * 7
    box(c, tx - r, ty - r, 2 * r, 2 * r, INK.white, 3, 0.32 * (1 - tap))
    box(c, tx - 3, ty - 3, 6, 6, INK.white, 2, 0.95 - tap * 0.5)
  }
  c.restore()
  // Progress of the three steps.
  for (let s = 0; s < 3; s++) {
    const done = ok || at >= s + 0.95 || (kind === 2 && s === 2 && part > 0.7)
    px(c, x + 14 + s * 7, y + 85, 5, 3, wrong && s === 2 ? INK.red : done && t > START ? (ok ? INK.green : INK.blue) : INK.line)
  }
  // The tester hovers above and watches the screen.
  const bob = Math.sin(t * 3 + i * 2) * 1.5
  const bx = x + 16, by = y - 22 + bob - (wrong && t < FOUND + 0.3 ? 4 : 0)
  px(c, bx + 7, y - 7, 2, 5, TINTS[i], 0.35 + 0.25 * Math.sin(t * 9 + i))
  bits(c, BOT, bx, by, 2, { k: INK.deep, H: TINTS[i], e: INK.deep })
  if (Math.floor(t * 0.8 + i * 0.4) % 5 === 4 && (t * 0.8 + i * 0.4) % 1 < 0.16) px(c, bx + 4, by + 6, 8, 2, TINTS[i])
  if (wrong && t < REPORT + 1.4) {
    px(c, bx + 19, by, 3, 8, INK.red)
    px(c, bx + 19, by + 10, 3, 3, INK.red)
  }
  if (ok) {
    const pop = outBack(span(t, GREEN + i * 0.22, GREEN + i * 0.22 + 0.32)), s = Math.max(0, 11 * pop)
    box(c, x + DW / 2 - s, y + 45 - s, s * 2, s * 2, INK.greenDim, 4)
    if (pop > 0.75) bits(c, TICK, x + DW / 2 - 7, y + 39, 2, { g: INK.white })
  }
}

function beetle(c: Ctx, t: number) {
  if (t < FOUND || t > FIXED + 0.4) return
  const { x, y } = DEVICES[1]
  if (t < FIXED - 0.08) {
    // It climbs out of the total, sits on the edge of the phone, and wriggles.
    const u = ease(span(t, FOUND + 0.1, FOUND + 0.8))
    const bx = mix(x + 26, x + DW - 9, u), by = mix(y + 54, y + 30, u) + (u === 1 ? Math.round(Math.sin(t * 14)) : 0)
    bits(c, BUG, bx, by, 2, { r: INK.red, d: INK.deep })
    return
  }
  const u = span(t, FIXED - 0.08, FIXED + 0.4)
  for (let i = 0; i < 9; i++) px(c, x + DW - 2 + Math.cos(i * 0.7) * u * 22, y + 38 + Math.sin(i * 0.7) * u * 18, 3, 3, i % 2 ? INK.red : INK.yellow, 1 - u)
}

/** The bug report: a recording, what was expected, what happened, and the log. */
function report(c: Ctx, t: number) {
  const inn = outBack(span(t, REPORT, REPORT + 0.45)), out = ease(span(t, GREEN + 0.5, GREEN + 0.9))
  if (t < REPORT || out >= 1) return
  const x = 104, y = Math.round(mix(H + 6, 134, inn) + out * 74), fixed = t >= GREEN
  box(c, x + 3, y + 4, 172, 54, '#000000', 3, 0.35)
  box(c, x - 1, y - 1, 174, 56, fixed ? INK.green : INK.blue, 3)
  box(c, x + 1, y + 1, 170, 52, INK.panel, 3)
  // The recording plays the step again.
  box(c, x + 6, y + 7, 46, 40, INK.deep, 2)
  px(c, x + 13, y + 12, 20, 2, INK.fog)
  px(c, x + 13, y + 17, 14, 2, INK.steel)
  px(c, x + 13, y + 26, 32 * ((t * 0.55) % 1), 3, fixed ? INK.green : INK.red)
  px(c, x + 13, y + 40, 32, 2, INK.line)
  px(c, x + 13, y + 40, 32 * ((t * 0.55) % 1), 2, INK.blue)
  if (Math.floor(t * 2) % 2) box(c, x + 42, y + 10, 5, 5, INK.red, 1)
  const typed = (a: number) => ease(span(t, REPORT + a, REPORT + a + 0.35))
  // Expected and actual.
  bits(c, TICK, x + 60, y + 9, 1, { g: INK.green })
  px(c, x + 72, y + 10, 34 * typed(0.5), 5, INK.green)
  px(c, x + 60, y + 21, 6, 2, fixed ? INK.green : INK.red)
  px(c, x + 72, y + 20, (fixed ? 34 : 52) * typed(0.75), 5, fixed ? INK.green : INK.red)
  for (let i = 0; i < 4; i++) {
    px(c, x + 60, y + 32 + i * 4, 3, 2, i === 2 && !fixed ? INK.red : INK.tealDim, typed(1 + i * 0.14))
    px(c, x + 66, y + 32 + i * 4, [38, 26, 44, 20][i] * typed(1 + i * 0.14), 2, i === 2 && !fixed ? INK.red : INK.steel)
  }
  box(c, x + 134, y + 13, 28, 28, fixed ? INK.greenDim : INK.redDim, 4)
  if (fixed) bits(c, TICK, x + 141, y + 21, 2, { g: INK.white })
  else bits(c, BUG, x + 141, y + 19, 2, { r: INK.red, d: INK.deep })
}

/** The coding agent's window: a request, the run, the finding, the patch, and the green run. */
const LINES: [number, number, string, number][] = [
  // [when, width, colour, indent]
  [0, 46, INK.white, 0], [0.35, 30, INK.white, 0], [1, 36, INK.steel, 6], [2, 28, INK.steel, 6],
  [FOUND + 0.2, 42, INK.red, 0], [PATCH - 0.9, 34, INK.redDim, 6], [PATCH - 0.6, 48, INK.greenDim, 6], [PATCH - 0.35, 26, INK.greenDim, 6],
  [FIXED, 38, INK.steel, 0], [GREEN + 0.45, 50, INK.green, 0],
]
function terminal(c: Ctx, t: number) {
  const x = 8, y = 16, shown = LINES.filter(([at]) => t >= at), rows = 7
  box(c, x + 3, y + 4, 84, 72, '#000000', 3, 0.3)
  box(c, x - 1, y - 1, 86, 74, INK.line, 3)
  box(c, x + 1, y + 1, 82, 70, INK.deep, 3)
  px(c, x + 2, y + 3, 80, 9, INK.panel)
  for (let k = 0; k < 3; k++) px(c, x + 6 + k * 5, y + 6, 3, 3, [INK.red, INK.yellow, INK.green][k], 0.9)
  shown.slice(-rows).forEach(([at, w, tone, indent], r) => {
    const yy = y + 18 + r * 7.5, typed = w * ease(span(t, at, at + 0.4))
    if (!indent) px(c, x + 6, yy, 3, 3, tone === INK.white ? INK.blue : tone)
    px(c, x + 12 + indent, yy, Math.min(typed, 66 - indent), 3, tone)
    if (r === Math.min(rows, shown.length) - 1 && Math.floor(t * 2.5) % 2) px(c, x + 14 + indent + Math.min(typed, 64 - indent), yy - 1, 3, 5, INK.white)
  })
}

function draw(c: Ctx, t: number, art: Art) {
  ground(c, W, H, 176, 84, 180, ['#0c2233', '#0e2d44', '#103a57'])
  px(c, 0, 186, W, 14, '#0a141d', 0.8)
  px(c, 0, 186, W, 2, INK.blue, 0.2)
  terminal(c, t)
  shade(c, 20, 190, 54)
  if (t > REPORT + 0.5 && t < PATCH) gracie(c, art, 'laptop', t, 0, 92, 0.1)
  else if (t >= PATCH && t < GREEN) gracieLooks(c, art, 0, 92, DEVICES[1].x + 20, DEVICES[1].y + 50)
  else if (t >= GREEN && t < GREEN + 1.1) gracie(c, art, 'jump', t - GREEN, 0, 91, 0.13)
  else if (t >= GREEN + 1.1 && t < LENGTH - 0.8) gracie(c, art, 'wave', t, 0, 92, 0.17)
  else if (t > FOUND && t <= REPORT + 0.5) gracieLooks(c, art, 0, 92, DEVICES[1].x + 24, DEVICES[1].y + 60)
  else gracie(c, art, 'laptop', t, 0, 92, 0.16)
  // A run starts from the laptop and reaches every device.
  for (const from of [0, FIXED - 0.25]) for (let i = 0; i < 3; i++) {
    const u = span(t, from + i * 0.06, from + 0.55 + i * 0.12)
    if (u > 0 && u < 1) {
      const e = ease(u)
      px(c, mix(74, DEVICES[i].x + 22, e), mix(150, 26, e) - Math.sin(e * Math.PI) * 22, 5, 5, TINTS[i])
      px(c, mix(74, DEVICES[i].x + 22, e) - 6, mix(150, 26, e) - Math.sin(e * Math.PI) * 22 + 3, 3, 3, TINTS[i], 0.5)
    }
  }
  DEVICES.forEach((_, i) => device(c, i, t))
  beetle(c, t)
  report(c, t)
  // The report goes to the laptop, then the patch comes back.
  if (t > REPORT + 1.5 && t < PATCH) for (let i = 0; i < 4; i++) {
    const u = (t * 1.3 + i / 4) % 1
    px(c, mix(102, 78, u), 160 - Math.sin(u * Math.PI) * 6, 4, 4, INK.blue, Math.sin(u * Math.PI))
  }
  const p = ease(span(t, PATCH, FIXED - 0.1))
  if (p > 0 && p < 1) {
    const x = mix(66, DEVICES[1].x + DW - 10, p), y = mix(146, DEVICES[1].y + 34, p) - Math.sin(p * Math.PI) * 58
    for (let k = 1; k < 5; k++) {
      const q = Math.max(0, p - k * 0.05)
      px(c, mix(66, DEVICES[1].x + DW - 10, q) + 7, mix(146, DEVICES[1].y + 34, q) - Math.sin(q * Math.PI) * 58 + 6, 4, 4, INK.blue, 0.6 - k * 0.12)
    }
    box(c, x - 1, y - 1, 20, 18, INK.deep, 2)
    box(c, x, y, 18, 16, INK.white, 2)
    px(c, x + 3, y + 4, 9, 2, INK.red)
    px(c, x + 3, y + 8, 12, 2, INK.greenDim)
    px(c, x + 3, y + 12, 7, 2, INK.greenDim)
  }
  if (t > GREEN + 0.3 && t < GREEN + 2.4) DEVICES.forEach(({ x }, i) => {
    const u = ((t - GREEN) * 0.9 + i * 0.3) % 1
    star(c, x + 6 + ((i * 17) % 34), 24 - u * 12, 6 * Math.sin(u * Math.PI), INK.yellow)
  })
}

export const talotrace: Scene = { width: W, height: H, length: LENGTH, still: GREEN + 1.7, draw }
