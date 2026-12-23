/** Small helpers for the live pixel scenes. One unit is one CSS pixel; sprites keep hard edges. */
export type Ctx = CanvasRenderingContext2D
export type Art = { duy?: HTMLImageElement; gracie?: HTMLImageElement }
export type Scene = { width: number; height: number; length: number; still: number; draw: (c: Ctx, t: number, art: Art) => void }

export const INK = {
  night: '#0b1520', deep: '#071013', panel: '#14232f', line: '#2a4250', steel: '#6b7f95', fog: '#b9c6d3',
  white: '#e8fffb', teal: '#66fcf1', tealDim: '#2a8f88', orange: '#ff9933', yellow: '#ffd54a', cream: '#f3ead2',
  creamDim: '#cbbf9f', green: '#5fd068', greenDim: '#2f8a3a', red: '#f0524a', redDim: '#8f2a28', blue: '#0ea5e9',
  blueDim: '#0b5f86', violet: '#a98bff', pink: '#ff8fb1',
}

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
/** Progress of t between two moments, 0 to 1. */
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
export const ease = (u: number) => u * u * (3 - 2 * u)
export const outBack = (u: number) => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2
export const mix = (a: number, b: number, u: number) => a + (b - a) * u

export function px(c: Ctx, x: number, y: number, w: number, h: number, fill: string, alpha = 1) {
  if (alpha <= 0 || w <= 0 || h <= 0) return
  c.globalAlpha = Math.min(1, alpha)
  c.fillStyle = fill
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  c.globalAlpha = 1
}
/** A panel with its corner pixels cut. */
export function box(c: Ctx, x: number, y: number, w: number, h: number, fill: string, cut = 2, alpha = 1) {
  // Rounded once, so the three strips always meet.
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h)
  px(c, x + cut, y, w - 2 * cut, cut, fill, alpha)
  px(c, x, y + cut, w, h - 2 * cut, fill, alpha)
  px(c, x + cut, y + h - cut, w - 2 * cut, cut, fill, alpha)
}
/** Draws a bitmap written as rows of letters. */
export function bits(c: Ctx, rows: readonly string[], x: number, y: number, cell: number, colors: Record<string, string>, alpha = 1) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const fill = colors[row[i]]
      if (fill) px(c, x + i * cell, y + j * cell, cell, cell, fill, alpha)
    }
  })
}
export const TICK = ['......g', '.....gg', 'g...gg.', 'gg.gg..', '.ggg...', '..g....']
export const CROSS = ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x']

/** A four-point star that grows and fades with u. */
export function star(c: Ctx, x: number, y: number, size: number, fill: string, alpha = 1) {
  const s = Math.round(size)
  px(c, x - 1, y - s, 2, 2 * s, fill, alpha)
  px(c, x - s, y - 1, 2 * s, 2, fill, alpha)
  if (s > 5) box(c, x - s / 3, y - s / 3, (2 * s) / 3, (2 * s) / 3, fill, Math.max(1, Math.round(s / 6)), alpha * 0.8)
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const grounds = new Map<string, HTMLCanvasElement>()
/** A dithered glow on the night ground. It is painted once and reused. */
export function ground(c: Ctx, w: number, h: number, gx: number, gy: number, reach: number, tones: string[]) {
  const key = [w, h, gx, gy, reach, ...tones].join()
  let image = grounds.get(key)
  if (!image) {
    image = document.createElement('canvas')
    image.width = w / 2
    image.height = h / 2
    const d = image.getContext('2d')!
    d.fillStyle = INK.night
    d.fillRect(0, 0, w, h)
    for (let y = 0; y < h / 2; y++) for (let x = 0; x < w / 2; x++) {
      const near = clamp(1 - Math.hypot(x * 2 - gx, (y * 2 - gy) * 1.15) / reach)
      const level = near * tones.length - (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16
      const tone = Math.min(tones.length - 1, Math.floor(level))
      if (tone < 0) continue
      d.fillStyle = tones[tone]
      d.fillRect(x, y, 1, 1)
    }
    grounds.set(key, image)
  }
  c.drawImage(image, 0, 0, w, h)
}

/** Rows of Gracie's sheet, see LANES in lib/pets/motion.ts. */
export const POSE = { idle: [0, 6], wave: [3, 4], jump: [4, 5], wait: [6, 6], laptop: [7, 6], review: [8, 6] } as const
type Pose = keyof typeof POSE
function cell(c: Ctx, art: Art, row: number, col: number, x: number, y: number) {
  if (art.gracie) c.drawImage(art.gracie, col * 192, row * 208, 192, 208, Math.round(x), Math.round(y), 96, 104)
}
export function gracie(c: Ctx, art: Art, pose: Pose, t: number, x: number, y: number, pace = 0.15) {
  const [row, frames] = POSE[pose]
  cell(c, art, row, Math.floor(t / pace) % frames, x, y)
}
/** She turns her head toward a point of the scene. */
export function gracieLooks(c: Ctx, art: Art, x: number, y: number, tx: number, ty: number) {
  const turn = (Math.round(Math.atan2(tx - (x + 48), y + 40 - ty) / (Math.PI / 8)) + 16) % 16
  cell(c, art, 9 + Math.floor(turn / 8), turn % 8, x, y)
}
/** A soft pool of shadow under a character. */
export function shade(c: Ctx, x: number, y: number, w: number) {
  px(c, x, y, w, 4, '#000000', 0.28)
  px(c, x + 6, y - 2, w - 12, 8, '#000000', 0.2)
}
