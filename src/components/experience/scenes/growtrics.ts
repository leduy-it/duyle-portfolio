import { CROSS, INK, POSE, TICK, bits, box, clamp, ease, gracie, gracieLooks, ground, mix, outBack, px, shade, span, star, type Art, type Ctx, type Scene } from './pixel'

/**
 * Growtrics: Duy photographs an exam page. The page is read line by line, a wrong answer is caught,
 * and the page comes apart into question cards that join the syllabus above. Gracie follows each card.
 */
const W = 288, H = 288
const LENS = { x: 92, y: 141 }
const PAGE = { x: 194, y: 96, w: 66, h: 78 }
const GRACIE = { x: 184, y: 180 }
const HUB = { x: 144, y: 78 }
const TINTS = [INK.teal, INK.orange, INK.violet, INK.green, INK.pink]
const SLOTS = [[12, 22], [67, 12], [122, 8], [177, 12], [232, 22]]
const FLASH = 2.3
const LEAVE = 4.7 // the first card leaves the page
const EACH = 0.42
const FLY = 0.95

const CARD = [
  '.kkkkkkkkkkkk.', 'kHHHHHHHHHHHHk', 'kHHwwwwwHHHHHk', 'kHHHHHHHHHHHHk', 'kwwwwwwwwwwwwk', 'kwllllllllwwwk', 'kwwwwwwwwwwwwk',
  'kwlllllwwwwgwk', 'kwwwwwwwwwggwk', 'kwllllwgwggwwk', 'kwwwwwwwggwwwk', 'kwwwwwwwwwwwwk', '.kkkkkkkkkkkk.',
]
const card = (c: Ctx, x: number, y: number, tint: string, alpha = 1) =>
  bits(c, CARD, x, y, 3, { k: INK.deep, H: tint, w: INK.white, l: INK.fog, g: INK.greenDim }, alpha)

const landing = (i: number) => LEAVE + i * EACH + FLY
// The middle slot fills first, then the neighbours, so the row opens like a hand of cards.
const ORDER = [2, 1, 3, 0, 4]

function flight(i: number, t: number) {
  const u = ease(span(t, LEAVE + i * EACH, landing(i)))
  const [ex, ey] = SLOTS[ORDER[i]]
  const sx = PAGE.x + 12, sy = PAGE.y + 14 + i * 8
  const mx = (sx + ex) / 2 + (ORDER[i] - 2) * 14, my = Math.min(sy, ey) - 34
  const v = 1 - u
  return { u, x: v * v * sx + 2 * v * u * mx + u * u * ex, y: v * v * sy + 2 * v * u * my + u * u * ey }
}

function syllabus(c: Ctx, t: number) {
  const fade = 1 - span(t, 10.3, 10.9)
  SLOTS.forEach(([x, y], slot) => {
    const i = ORDER.indexOf(slot), lit = t >= landing(i)
    // The link runs down from the card, then across to the hub.
    const cx = x + 21, foot = y + 42, bend = 66
    const tone = lit ? INK.tealDim : INK.line
    const alpha = lit ? fade : 1
    px(c, cx - 1, foot, 2, bend - foot, tone, alpha)
    px(c, Math.min(cx, HUB.x) - 1, bend, Math.abs(cx - HUB.x) + 2, 2, tone, alpha)
    box(c, x, y, 42, 39, INK.panel, 3)
    box(c, x + 3, y + 3, 36, 33, INK.night, 3)
    if (!lit) return
    const pop = outBack(span(t, landing(i), landing(i) + 0.3))
    card(c, x, y + (1 - pop) * 5, TINTS[slot], fade)
    const ring = span(t, landing(i), landing(i) + 0.45)
    if (ring < 1) {
      const r = ring * 9
      for (const [dx, dy] of [[-r, -r], [42 + r, -r], [-r, 39 + r], [42 + r, 39 + r]]) px(c, x + dx - 1, y + dy - 1, 3, 3, TINTS[slot], 1 - ring)
    }
    // A pulse carries the new question to the hub.
    const p = span(t, landing(i) + 0.1, landing(i) + 0.75)
    if (p > 0 && p < 1) {
      const down = bend - foot, across = Math.abs(cx - HUB.x), way = p * (down + across)
      const dx = way < down ? cx : cx + Math.sign(HUB.x - cx) * (way - down)
      px(c, dx - 2, Math.min(bend, foot + way) - 2, 6, 6, INK.white)
    }
  })
  const done = SLOTS.filter((_, i) => t >= landing(i) + 0.75).length
  const beat = t > landing(4) + 0.75 ? 1 + Math.sin((t - landing(4)) * 7) * 0.5 : 0
  box(c, HUB.x - 11 - beat, 62 - beat, 22 + 2 * beat, 14 + 2 * beat, INK.deep, 3)
  box(c, HUB.x - 8, 65, 16, 8, INK.panel, 2)
  for (let i = 0; i < 5; i++) px(c, HUB.x - 7 + i * 3, 67, 2, 4, i < done ? INK.teal : INK.line, i < done ? fade : 1)
}

function page(c: Ctx, t: number) {
  const inn = outBack(span(t, 0.15, 1)), gone = span(t, LEAVE, LEAVE + EACH * 5)
  if (t < 0.15 || gone >= 1) return
  const x = PAGE.x, y = Math.round(mix(-90, PAGE.y, inn) + (t < FLASH ? Math.sin(t * 2.6) * 1.5 : 0))
  // Strips of the page leave with the cards.
  c.save()
  c.beginPath()
  c.rect(x - 4, y + Math.floor(gone * 26) * 3, PAGE.w + 8, PAGE.h + 6)
  c.clip()
  box(c, x + 3, y + 4, PAGE.w, PAGE.h, '#000000', 3, 0.3)
  box(c, x - 2, y - 2, PAGE.w + 4, PAGE.h + 4, INK.deep, 3)
  box(c, x, y, PAGE.w, PAGE.h, INK.cream, 3)
  px(c, x + 3, y + PAGE.h - 3, PAGE.w - 6, 2, INK.creamDim)
  const read = span(t, 2.75, 4.3) * PAGE.h
  const tone = (at: number, plain: string) => (at < read ? INK.tealDim : plain)
  px(c, x + 8, y + 8, 30, 4, tone(8, '#24303d'))
  px(c, x + 50, y + 8, 8, 4, tone(8, INK.creamDim))
  // A small graph, then three answers.
  px(c, x + 8, y + 18, 2, 20, tone(18, INK.steel))
  px(c, x + 8, y + 36, 24, 2, tone(36, INK.steel))
  for (let i = 0; i < 10; i++) px(c, x + 11 + i * 2, y + 20 + ((i - 4.5) ** 2) * 0.72, 2, 3, i * 2 + 20 < read ? INK.orange : '#a5642a')
  for (const [i, w] of [18, 14, 20].entries()) px(c, x + 38, y + 20 + i * 6, w, 3, tone(20 + i * 6, INK.steel))
  for (const [i, w] of [34, 26, 38].entries()) {
    const at = 46 + i * 10
    box(c, x + 8, y + at, 6, 6, tone(at, INK.steel), 1)
    px(c, x + 18, y + at + 1, w, 3, i === 1 && at < read ? INK.red : tone(at, INK.steel))
  }
  if (read > 60) {
    const strike = span(t, 3.95, 4.15)
    px(c, x + 16, y + 58, 32 * strike, 2, INK.red)
    if (strike === 1) bits(c, CROSS, x + 50, y + 54, 2, { x: INK.red })
    if (t > 4.3) bits(c, TICK, x + 49, y + 64, 2, { g: INK.greenDim }, span(t, 4.3, 4.4))
  }
  if (read > 0 && read < PAGE.h) {
    px(c, x - 6, y + read - 12, PAGE.w + 12, 12, INK.teal, 0.2)
    px(c, x - 6, y + read, PAGE.w + 12, 2, INK.teal)
  }
  c.restore()
}

function focus(c: Ctx, t: number) {
  const u = ease(span(t, 1.15, 1.9)), off = span(t, FLASH + 0.25, FLASH + 0.5)
  if (u <= 0 || off >= 1) return
  const grow = mix(26, 6, u), a = u * (1 - off)
  const x0 = PAGE.x - grow, y0 = PAGE.y - grow, x1 = PAGE.x + PAGE.w + grow, y1 = PAGE.y + PAGE.h + grow
  const tone = t > 1.95 ? INK.green : INK.white
  for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
    px(c, sx > 0 ? x : x - 12, sy > 0 ? y : y - 2, 12, 2, tone, a)
    px(c, sx > 0 ? x : x - 2, sy > 0 ? y : y - 12, 2, 12, tone, a)
  }
}

function flash(c: Ctx, t: number) {
  // The lens catches the light now and then; one soft flash per loop, kept near the camera.
  const glint = span(t % 3.1, 0.4, 0.9)
  if (glint > 0 && glint < 1) star(c, LENS.x - 5, LENS.y - 6, 5 * Math.sin(glint * Math.PI), INK.white, 0.7)
  const u = span(t, FLASH, FLASH + 0.55)
  if (u <= 0 || u >= 1) return
  const light = (1 - u) ** 2
  for (let i = 0; i < 26; i++) {
    const p = i / 26, x = mix(LENS.x + 8, PAGE.x, p), half = mix(4, 44, p)
    px(c, x, mix(LENS.y, PAGE.y + 39, p) - half, 4, half * 2, INK.white, light * 0.2)
  }
  star(c, LENS.x, LENS.y, 10 + 26 * Math.sqrt(u), INK.white, light)
}

/** The lesson: the solved question on a board, tied back to the card it came from. */
const BOARD = { x: 188, y: 98, w: 84, h: 72 }
function lesson(c: Ctx, t: number) {
  const from = landing(4) + 0.55, inn = outBack(span(t, from, from + 0.45)), out = ease(span(t, 10.4, 10.9))
  if (t < from || out >= 1) return
  const { x, w, h } = BOARD, y = BOARD.y + Math.round((1 - inn) * 14), a = Math.min(1, inn) * (1 - out)
  // The source line climbs to the card it quotes.
  const [sx, sy] = SLOTS[3], climb = ease(span(t, from + 1.5, from + 2.1)), top = sy + 42
  for (let i = 0; i < 8; i++) if (i / 8 < climb) px(c, sx + 24, BOARD.y - 5 - i * ((BOARD.y - top) / 8), 2, 3, INK.green, a * (0.55 + 0.45 * Math.sin(t * 6 - i)))
  box(c, x + 3, y + 4, w, h, '#000000', 3, 0.3 * a)
  box(c, x - 2, y - 2, w + 4, h + 4, climb === 1 ? INK.green : INK.tealDim, 3, a)
  box(c, x, y, w, h, INK.night, 3, a)
  for (let gx = 0; gx < 7; gx++) px(c, x + 6 + gx * 12, y + 8, 1, 38, INK.line, 0.5 * a)
  for (let gy = 0; gy < 4; gy++) px(c, x + 6, y + 8 + gy * 12, 73, 1, INK.line, 0.5 * a)
  // The curve is drawn first, then the falling tangent that proves the minus.
  const pen = span(t, from + 0.35, from + 1.15) * 34
  for (let i = 0; i < pen; i++) px(c, x + 8 + i * 2, y + 41 - 31 * ((i - 21) / 21) ** 2, 2, 3, INK.teal, a)
  const slope = span(t, from + 1.05, from + 1.45) * 16
  for (let i = 0; i < slope; i++) px(c, x + 13 + i * 2, y + 12 + i * 1.9, 2, 2, INK.orange, a)
  if (slope >= 15) box(c, x + 24, y + 21, 6, 6, INK.white, 2, a)
  px(c, x + 6, y + 54, 40 * span(t, from + 1.2, from + 1.6), 3, INK.white, 0.85 * a)
  px(c, x + 6, y + 61, 28 * span(t, from + 1.35, from + 1.7), 3, INK.steel, a)
  const ok = outBack(span(t, from + 1.6, from + 1.9))
  if (ok > 0.1) { box(c, x + 70 - 8 * ok, y + 59 - 8 * ok, 16 * ok, 16 * ok, INK.greenDim, 3, a); if (ok > 0.8) bits(c, TICK, x + 63, y + 53, 2, { g: INK.white }, a) }
}

function cards(c: Ctx, t: number) {
  for (let i = 4; i >= 0; i--) {
    const f = flight(i, t)
    if (f.u <= 0 || f.u >= 1) continue
    for (let k = 1; k <= 5; k++) {
      const p = flight(i, t - k * 0.05)
      if (p.u > 0) px(c, p.x + 19, p.y + 18, 5 - k * 0.6, 5 - k * 0.6, TINTS[ORDER[i]], 0.6 - k * 0.1)
    }
    card(c, f.x, f.y, TINTS[ORDER[i]])
  }
}

function draw(c: Ctx, t: number, art: Art) {
  ground(c, W, H, 104, 176, 190, ['#0f2430', '#143440', '#1b4650', '#245a61'])
  // The studio floor.
  px(c, 0, 270, W, 18, '#0a141d', 0.75)
  px(c, 0, 270, W, 2, INK.teal, 0.16)
  for (let i = 0; i < 9; i++) {
    const p = (t * 0.05 + i * 0.37) % 1
    px(c, (i * 71 + 23) % W, mix(260, 96, p), 2, 2, INK.teal, 0.35 * Math.sin(p * Math.PI))
  }
  syllabus(c, t)
  if (art.duy) c.drawImage(art.duy, -12, 96, 192, 192)
  lesson(c, t)
  focus(c, t)
  flash(c, t)
  page(c, t)
  shade(c, GRACIE.x + 22, 278, 54)
  const { x, y } = GRACIE, last = landing(4)
  const flying = Array.from({ length: 5 }, (_, i) => flight(i, t)).find((f) => f.u > 0 && f.u < 1)
  if (t < 1.1) gracie(c, art, 'idle', t, x, y)
  else if (t < FLASH) gracieLooks(c, art, x, y, PAGE.x + 20, PAGE.y + 30)
  else if (t < FLASH + 0.65) gracie(c, art, 'jump', t - FLASH, x, y, 0.65 / POSE.jump[1])
  else if (t < LEAVE) gracie(c, art, 'review', t, x, y, 0.2)
  else if (flying) gracieLooks(c, art, x, y, flying.x + 21, flying.y + 20)
  else if (t < last + 0.8) gracie(c, art, 'jump', t - last, x, y - 1, 0.13)
  else if (t < last + 2.3) gracieLooks(c, art, x, y, BOARD.x + 30, BOARD.y + 30)
  else if (t < 10.6) gracie(c, art, 'wave', t, x, y, 0.17)
  else gracie(c, art, 'idle', t, x, y)
  cards(c, t)
  if (t > last && t < last + 1.4) for (let i = 0; i < 12; i++) {
    const u = clamp((t - last - (i % 4) * 0.09) / 1), a = i * 2.4
    if (u > 0) px(c, HUB.x + Math.cos(a) * u * (52 + (i % 3) * 30), 70 + Math.sin(a) * u * 26 + u * u * 34, 3, 3, TINTS[i % 5], 1 - u)
  }
}

export const growtrics: Scene = { width: W, height: H, length: 11.2, still: 8.3, draw }
