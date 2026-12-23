import { CROSS, INK, TICK, bits, box, clamp, ease, gracie, ground, mix, outBack, px, shade, span, star, type Art, type Ctx, type Scene } from './pixel'

/**
 * Talotrace: three testers walk through the same shop on a phone, a tablet and a browser, like real
 * people would. The tablet has charged twice. The report travels to Gracie's laptop, she sends a
 * patch, and the run repeats until every device is green.
 */
const W = 288, H = 176, FLOOR = 164
const DEVICES = [{ x: 104, y: 32, w: 36, h: 84 }, { x: 148, y: 32, w: 52, h: 84 }, { x: 208, y: 54, w: 68, h: 62 }]
const TINTS = [INK.teal, INK.violet, INK.orange]
const LAPTOP = [22, 148] // behind the lid, so paper goes in and comes out there
const START = 0.5
const STEP = 0.95 // one screen of the app
const FOUND = 3.5
const REPORT = 4.1
const SENT = 5.2
const PATCH = 6.5
const FIXED = 7.5
const RERUN = 0.7
const GREEN = FIXED + 3 * RERUN + 0.24
const ALL = GREEN + 0.64 // the last tick is in place
const LANDS = FIXED - 0.35 // the patch arrives, then the screens go back to the list
const WIND = GREEN + 2.5 // everything goes back to where the loop starts
const LENGTH = WIND + 0.96
/** An angle that turns a whole number of times per loop, so nothing jumps at the seam. */
const wave = (t: number, turns: number, shift = 0) => Math.sin((t / LENGTH) * Math.PI * 2 * turns + shift)

const DIGITS: Record<string, readonly string[]> = {
  '1': ['.n.', 'nn.', '.n.', '.n.', 'nnn'], '2': ['nnn', '..n', 'nnn', 'n..', 'nnn'], '4': ['n.n', 'n.n', 'nnn', '..n', '..n'],
}
const number = (c: Ctx, value: string, x: number, y: number, fill: string, alpha = 1) =>
  [...value].forEach((d, i) => bits(c, DIGITS[d], x + i * 8, y, 2, { n: fill }, alpha))
const RIGHT = '12', TWICE = '24'

/** Where a tester is in the app: 0 list, 1 item, 2 total. */
function step(i: number, t: number) {
  const at = t >= FIXED ? (t - FIXED - i * 0.12) / RERUN : (t - START - i * 0.22) / STEP
  return clamp(at, 0, 2.999)
}
const bad = (i: number, t: number) => i === 1 && t >= FOUND && t < FIXED
const passed = (i: number, t: number) => t >= GREEN + i * 0.22

/** The two buttons and the total, for a tall screen and for a wide one. */
const places = (w: number, h: number) => w > h
  ? { buy: [30, 28, 28, 10], total: [26, 25, w - 30, 14], pay: [4, 27, 18, 10] }
  : { buy: [4, 52, w - 8, 10], total: [2, 35, w - 4, 14], pay: [4, 54, w - 8, 9] }

function screen(c: Ctx, kind: number, i: number, x: number, w: number, h: number, t: number) {
  const tint = TINTS[i], wide = w > h, at = places(w, h)
  px(c, x, 0, w, 7, INK.blueDim)
  px(c, x + 3, 2, 12, 2, INK.white, 0.8)
  px(c, x + w - 7, 2, 4, 2, INK.white, 0.5)
  if (kind === 0) {
    const cols = wide ? 2 : 1, cw = (w - 2) / cols - 2
    for (let r = 0; r < 4; r++) {
      const cx = x + 2 + (r % cols) * (cw + 2), y = 10 + Math.floor(r / cols) * (wide ? 16 : 14)
      box(c, cx, y, cw, 12, INK.panel, 1)
      box(c, cx + 2, y + 2, 8, 8, [INK.orange, INK.green, INK.pink, INK.yellow][(r + i) % 4], 1)
      px(c, cx + 12, y + 3, Math.min(18, cw - 14) - (r % 2) * 3, 2, INK.fog)
      px(c, cx + 12, y + 7, Math.min(10, cw - 17), 2, INK.steel)
    }
  } else if (kind === 1) {
    const [bx, by, bw, bh] = at.buy, pw = wide ? 22 : w - 8, ph = wide ? 27 : 24
    box(c, x + 4, 11, pw, ph, INK.panel, 2)
    box(c, x + 4 + pw / 2 - 7, 11 + ph / 2 - 6, 14, 13, [INK.green, INK.pink, INK.yellow][i], 3)
    const lx = wide ? 30 : 4, ly = wide ? 12 : 39
    px(c, x + lx, ly, 18, 2, INK.fog)
    px(c, x + lx, ly + 5, wide ? 28 : w - 10, 2, INK.steel)
    if (wide) px(c, x + lx, ly + 10, 20, 2, INK.steel)
    box(c, x + bx, by, bw, bh, tint, 2)
    px(c, x + bx + bw / 2 - 6, by + 4, 12, 2, INK.deep)
  } else {
    const wrong = bad(i, t), [tx, ty, tw, th] = at.total, [bx, by, bw, bh] = at.pay
    for (let r = 0; r < (wide ? 2 : 3); r++) {
      px(c, x + 4, 11 + r * 7, 14 - r * 3, 2, INK.fog)
      px(c, x + w - 9, 11 + r * 7, 5, 2, INK.steel)
    }
    px(c, x + 3, wide ? 23 : 32, w - 6, 1, INK.line)
    // Two blinks when it is noticed, then it holds still.
    const seen = wrong && (t > FOUND + 0.8 || Math.floor((t - FOUND) * 5) % 2 === 0)
    box(c, x + tx, ty, tw, th, wrong ? INK.redDim : INK.panel, 1, wrong && !seen ? 0.5 : 1)
    // A coin, not a dash: the total must never read as a negative number.
    box(c, x + tx + 2, ty + 4, 6, 6, INK.yellow, 1)
    const value = i === 1 && t < FIXED ? TWICE : RIGHT
    number(c, value, x + tx + tw - 16, ty + 2, wrong ? '#ffb3ad' : passed(i, t) ? INK.green : INK.fog)
    box(c, x + bx, by, bw, bh, wrong ? INK.line : tint, 2)
  }
}

const BOT = ['...kk...', '.kHHHHk.', 'kHHHHHHk', 'kHeHHeHk', 'kHHHHHHk', '.kHHHHk.', '..kkkk..']
const BUG = ['r.....r', '.r.r.r.', '..rrr..', 'rrdrdrr', '..rrr..', 'rrdrdrr', '..rrr..', '.r...r.']

function device(c: Ctx, i: number, t: number) {
  const { x, y, w, h } = DEVICES[i], iw = w - 6, ih = h - 18, mid = x + w / 2
  const at = step(i, t), kind = Math.floor(at), part = at - kind
  const wrong = bad(i, t), ok = passed(i, t), rest = 1 - ease(span(t, WIND, WIND + 0.35))
  box(c, x + 3, y + 5, w, h, '#000000', 4, 0.3)
  box(c, x - 1, y - 1, w + 2, h + 2, wrong ? INK.red : INK.steel, i === 2 ? 3 : 4)
  if (ok) box(c, x - 1, y - 1, w + 2, h + 2, INK.green, i === 2 ? 3 : 4, rest)
  box(c, x + 1, y + 1, w - 2, h - 2, INK.deep, 3)
  // A phone, a tablet with its camera, and a browser with its address bar.
  if (i === 0) px(c, mid - 5, y + 3, 10, 2, INK.line)
  else if (i === 1) box(c, mid - 2, y + 2, 4, 4, INK.line, 1)
  else {
    for (let k = 0; k < 3; k++) px(c, x + 5 + k * 5, y + 3, 3, 3, [INK.red, INK.yellow, INK.green][k], 0.9)
    px(c, x + 24, y + 3, 36, 3, INK.line)
  }
  c.save()
  c.beginPath()
  c.rect(x + 3, y + 8, iw, ih)
  c.clip()
  c.translate(x + 3, y + 8)
  px(c, 0, 0, iw, ih, INK.night)
  // The next screen slides in at the end of each step. At the end of the loop the list comes back.
  const back = t < FIXED ? ease(span(t, LANDS, FIXED)) : ease(span(t, WIND + 0.2, WIND + 0.75))
  const slide = back || (kind < 2 ? ease(span(part, 0.74, 1)) : 0)
  if (slide < 1) screen(c, kind, i, Math.round(-slide * iw), iw, ih, t)
  if (slide > 0) screen(c, back ? 0 : kind + 1, i, Math.round((1 - slide) * iw), iw, ih, t)
  // The tap: a ring that opens under the tester's finger.
  const tap = span(part, 0.46, 0.7), { buy, pay } = places(iw, ih)
  if (tap > 0 && tap < 1 && t > START && t < WIND && !(kind === 2 && wrong)) {
    const [tx, ty] = kind === 0 ? [iw / 2, 30] : kind === 1 ? [buy[0] + buy[2] / 2, buy[1] + 5] : [pay[0] + pay[2] / 2, pay[1] + 5]
    const r = 3 + tap * 6
    box(c, tx - r, ty - r, 2 * r, 2 * r, INK.white, 3, 0.32 * (1 - tap))
    box(c, tx - 3, ty - 3, 6, 6, INK.white, 2, 0.95 - tap * 0.5)
  }
  c.restore()
  // Progress of the three steps.
  for (let s = 0; s < 3; s++) {
    const done = t > START && (ok || at >= s + 0.95)
    px(c, mid - 10 + s * 7, y + h - 7, 5, 3, INK.line)
    if (done || (wrong && s === 2)) px(c, mid - 10 + s * 7, y + h - 7, 5, 3, wrong && s === 2 ? INK.red : ok ? INK.green : INK.blue, rest)
  }
  // The tester hovers above and watches the screen.
  const bx = mid - 8, by = y - 20 + wave(t, 6, i * 2) * 1.4 - (wrong && t < FOUND + 0.3 ? 4 : 0)
  px(c, mid - 1, y - 6, 2, 4, TINTS[i], 0.4 + 0.15 * wave(t, 9, i))
  bits(c, BOT, bx, by, 2, { k: INK.deep, H: TINTS[i], e: INK.deep })
  if ((t + i * 1.3) % 3.4 > 3.24) px(c, bx + 4, by + 6, 8, 2, TINTS[i])
  if (wrong && t < REPORT + 1.4) {
    px(c, bx + 19, by, 3, 8, INK.red)
    px(c, bx + 19, by + 10, 3, 3, INK.red)
  }
  if (ok) {
    const pop = outBack(span(t, GREEN + i * 0.22, GREEN + i * 0.22 + 0.32)) * (1 - ease(span(t, WIND, WIND + 0.2)))
    const s = Math.round(Math.max(0, 9 * pop)), cy = y + (i === 2 ? 18 : 24)
    if (s > 0) box(c, mid - s, cy - s, s * 2, s * 2, INK.greenDim, 3)
    if (pop > 0.8) bits(c, TICK, mid - 7, cy - 6, 2, { g: INK.white })
  }
}

function beetle(c: Ctx, t: number) {
  if (t < FOUND || t > FIXED + 0.4) return
  const { x, y, w } = DEVICES[1]
  if (t < LANDS) {
    // It climbs out of the total, wriggles once on the edge of the tablet, and sits there.
    const u = ease(span(t, FOUND + 0.1, FOUND + 0.8))
    const wriggle = t > FOUND + 0.8 && t < FOUND + 1.4 ? Math.round(Math.sin(t * 14)) : 0
    bits(c, BUG, mix(x + 24, x + w - 8, u), mix(y + 46, y + 20, u) + wriggle, 2, { r: INK.red, d: INK.deep })
    return
  }
  const u = span(t, LANDS, FIXED + 0.15)
  for (let i = 0; i < 9; i++) px(c, x + w - 2 + Math.cos(i * 0.7) * u * 22, y + 28 + Math.sin(i * 0.7) * u * 18, 3, 3, i % 2 ? INK.red : INK.yellow, 1 - u)
}

/** The bug report: a recording, what was expected, what happened, and the log. */
const SHEET = { x: 104, y: 122, w: 172, h: 38 }
function report(c: Ctx, t: number) {
  const { x, w, h } = SHEET, fixed = t >= ALL
  // Its place is there from the start, dim and empty.
  box(c, x - 1, SHEET.y - 1, w + 2, h + 2, INK.line, 3, 0.55)
  box(c, x + 1, SHEET.y + 1, w - 2, h - 2, INK.night, 3)
  for (let i = 0; i < 3; i++) px(c, x + 78 + i * 7, SHEET.y + h / 2 - 1, 3, 3, INK.line)
  if (t < REPORT || t > WIND + 0.6) return
  const y = Math.round(SHEET.y + (1 - outBack(span(t, REPORT, REPORT + 0.45))) * 44 + ease(span(t, WIND, WIND + 0.6)) * 44)
  c.save()
  c.beginPath()
  c.rect(x - 4, SHEET.y - 4, w + 8, h + 5)
  c.clip()
  box(c, x - 1, y - 1, w + 2, h + 2, fixed ? INK.green : INK.blue, 3)
  box(c, x + 1, y + 1, w - 2, h - 2, INK.panel, 3)
  // The recording plays the step again.
  const play = (t * 0.45) % 1
  box(c, x + 5, y + 5, 40, 28, INK.deep, 2)
  number(c, fixed ? RIGHT : TWICE, x + 18, y + 10, fixed ? INK.green : INK.red, 0.35 + 0.65 * Math.min(1, play * 3))
  px(c, x + 10, y + 27, 30, 2, INK.line)
  px(c, x + 10, y + 27, 30 * play, 2, INK.blue)
  box(c, x + 37, y + 8, 5, 5, INK.red, 1)
  const typed = (a: number) => ease(span(t, REPORT + a, REPORT + a + 0.35))
  // Expected, then actual.
  bits(c, TICK, x + 52, y + 7, 1, { g: INK.green })
  number(c, RIGHT, x + 63, y + 5, INK.green, typed(0.45))
  px(c, x + 84, y + 9, 40 * typed(0.5), 2, INK.steel)
  bits(c, fixed ? TICK : CROSS, x + 52, y + 21, 1, { g: INK.green, x: INK.red })
  number(c, fixed ? RIGHT : TWICE, x + 63, y + 19, fixed ? INK.green : INK.red, typed(0.7))
  for (let i = 0; i < 3; i++) px(c, x + 84, y + 19 + i * 4, [34, 42, 26][i] * typed(0.85 + i * 0.14), 2, i === 1 && !fixed ? INK.red : INK.steel)
  box(c, x + 136, y + 6, 26, 26, fixed ? INK.greenDim : INK.redDim, 4)
  if (fixed) bits(c, TICK, x + 142, y + 13, 2, { g: INK.white })
  else bits(c, BUG, x + 142, y + 11, 2, { r: INK.red, d: INK.deep })
  c.restore()
}

/** The coding agent's window: a request, the run, the finding, the patch, and the green run. */
const LINES: [number, number, string, number][] = [
  // [when, width, colour, indent]
  [0.1, 46, INK.white, 0], [0.5, 30, INK.white, 0], [1.1, 36, INK.steel, 6], [2.1, 28, INK.steel, 6],
  [SENT + 0.55, 42, INK.red, 0], [PATCH - 0.5, 34, INK.redDim, 6], [PATCH - 0.3, 48, INK.greenDim, 6], [PATCH - 0.12, 26, INK.greenDim, 6],
  [FIXED, 38, INK.steel, 0], [ALL, 50, INK.green, 0],
]
function terminal(c: Ctx, t: number) {
  const x = 8, y = 8, h = 62, rows = 6, shown = LINES.filter(([at]) => t >= at)
  box(c, x + 3, y + 4, 84, h, '#000000', 3, 0.3)
  box(c, x - 1, y - 1, 86, h + 2, INK.line, 3)
  box(c, x + 1, y + 1, 82, h - 2, INK.deep, 3)
  px(c, x + 2, y + 3, 80, 8, INK.panel)
  for (let k = 0; k < 3; k++) px(c, x + 6 + k * 5, y + 5, 3, 3, [INK.red, INK.yellow, INK.green][k], 0.9)
  c.save()
  c.beginPath()
  c.rect(x + 2, y + 12, 80, h - 15)
  c.clip()
  const up = Math.round(ease(span(t, WIND, WIND + 0.7)) * rows * 8)
  shown.slice(-rows).forEach(([at, w, tone, indent], r) => {
    const yy = y + 16 + r * 7.5 - up, typed = Math.min(66 - indent, w * ease(span(t, at, at + 0.4)))
    if (!indent) px(c, x + 6, yy, 3, 3, tone === INK.white ? INK.blue : tone)
    px(c, x + 12 + indent, yy, typed, 3, tone)
    if (r === Math.min(rows, shown.length) - 1 && t < at + 0.8) px(c, x + 14 + indent + typed, yy - 1, 3, 5, INK.white)
  })
  c.restore()
}

/** A small sheet of paper in flight. It leaves low, then climbs, so it never crosses a face. */
function sheet(c: Ctx, u: number, from: number[], to: number[], lines: string[]) {
  const at = (v: number) => [mix(from[0], to[0], 1 - (1 - v) ** 2), mix(from[1], to[1], v * v)]
  for (let k = 1; k < 5; k++) {
    const [x, y] = at(Math.max(0, u - k * 0.05))
    px(c, x + 7, y + 6, 4, 4, INK.blue, 0.6 - k * 0.12)
  }
  const [x, y] = at(u)
  box(c, x - 1, y - 1, 20, 18, INK.deep, 2)
  box(c, x, y, 18, 16, INK.white, 2)
  lines.forEach((tone, i) => px(c, x + 3, y + 4 + i * 4, [9, 12, 7][i], 2, tone))
}

/** The report goes to the laptop, then the patch comes back. */
function papers(c: Ctx, t: number) {
  const sent = ease(span(t, SENT, SENT + 0.55)), p = ease(span(t, PATCH, LANDS))
  if (sent > 0 && sent < 1) sheet(c, sent, [SHEET.x + 10, SHEET.y + 10], LAPTOP, [INK.red, INK.steel, INK.steel])
  if (p > 0 && p < 1) sheet(c, p, LAPTOP, [DEVICES[1].x + 22, DEVICES[1].y + 42], [INK.redDim, INK.greenDim, INK.greenDim])
}

function draw(c: Ctx, t: number, art: Art) {
  ground(c, W, H, 184, 76, 176, ['#0c2233', '#0e2d44', '#103a57'])
  px(c, 0, FLOOR, W, H - FLOOR, '#0a141d', 0.8)
  px(c, 0, FLOOR, W, 2, INK.blue, 0.2)
  terminal(c, t)
  shade(c, 20, 167, 54)
  // She works at the laptop until the run is green. Fourteen whole cycles fit in one loop.
  papers(c, t)
  if (t >= ALL && t < ALL + 0.55) gracie(c, art, 'jump', t - ALL, 0, 67, 0.11)
  else if (t >= ALL + 0.55 && t < WIND + 0.1) gracie(c, art, 'wave', t - ALL, 0, 68, 0.17)
  else gracie(c, art, 'laptop', t, 0, 68, LENGTH / 84)
  // A run starts from the laptop and reaches every device.
  for (const from of [0, FIXED - 0.25]) for (let i = 0; i < 3; i++) {
    const u = span(t, from + i * 0.06, from + 0.55 + i * 0.12)
    if (u <= 0 || u >= 1) continue
    const { x, y, w } = DEVICES[i], e = ease(u)
    for (const [lag, size] of [[0, 5], [0.08, 3]]) {
      const v = Math.max(0, e - lag)
      px(c, mix(76, x + w / 2 - 2, 1 - (1 - v) ** 2), mix(142, y - 10, v * v), size, size, TINTS[i], lag ? 0.5 : 1)
    }
  }
  DEVICES.forEach((_, i) => device(c, i, t))
  beetle(c, t)
  report(c, t)
  // In front of the report and the tablet, but never in front of her.
  c.save()
  c.beginPath()
  c.rect(84, 0, W, H)
  c.clip()
  papers(c, t)
  c.restore()
  if (t > GREEN + 0.3 && t < WIND) DEVICES.forEach(({ x, y, w }, i) => {
    const u = span(t, GREEN + 0.35 + i * 0.25, GREEN + 1.75 + i * 0.25)
    star(c, x + w / 2 + 15, y - 6 - u * 10, 5 * Math.sin(u * Math.PI), INK.yellow)
  })
}

export const talotrace: Scene = { width: W, height: H, length: LENGTH, still: GREEN + 1.2, draw }
