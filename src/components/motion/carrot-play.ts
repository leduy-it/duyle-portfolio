/**
 * Carrot play, drawn on the pixel-trail canvas. A click on empty background makes a small Gracie
 * pop up from that grid cell while a few pixel carrots burst out onto nearby empty cells; she eats
 * them one by one, Pac-Man style, walking cell by cell along a path of empty cells only, then
 * hops back into the ground. Touching any Gracie on the page pops hearts and crumbs out of her.
 *
 * Nothing is drawn over the page: carrots land only on empty cells, Gracie only walks through empty
 * cells, and sparks show only while they are over one. Scrolling clears the play, since the page
 * then slides under it. Nothing here handles events or blocks clicks: the trail owns the listeners.
 */

import { eatCarrot, currentLevel, currentForm, gracieRoot } from './gracie-level'

type Cell = { cx: number; cy: number }
type Carrot = Cell & { x0: number; y0: number; x: number; y: number; born: number; tilt: number; eaten: number }
type Spark = { x: number; y: number; vx: number; vy: number; born: number; life: number; kind: 'heart' | 'star' | 'crumb' }
type Runner = { x: number; y: number; dir: 1 | -1; path: Cell[]; target: Carrot | null; hopAt: number; born: number; doneAt: number }

const FLY_MS = 380
const RISE_MS = 260
const SINK_MS = 320
const SPEED = 190 // px per second
const MAX_CARROTS = 15
const FRAME = { w: 192, h: 208 } // bunny atlas cell
const RUN_ROW = { right: 1, left: 2 }
const IDLE_ROW = 0
const SPRITE = { w: 24, h: 26 } // one grid cell wide; the top 2 px reach into the cell above

const HEART = ['.k.k.', 'khkhk', 'khhhk', '.khk.', '..k..']
const STAR = ['..y..', '.yyy.', 'yywyy', '.yyy.', '..y..']
const COLORS: Record<string, string> = { k: '#071013', h: '#ff6f9c', y: '#ffd54a', w: '#ffffff' }

const easeOut = (t: number) => 1 - (1 - t) ** 3

export function createCarrotPlay(cell: number, free: (cx: number, cy: number) => boolean, onLevelUp?: (level: number) => void) {
  // Her level now; from level 3 she glitters as she runs. A level-up shows "LV n" for a moment.
  let level = currentLevel()
  let banner: { text: string; x: number; y: number; born: number } | null = null
  let glitterAt = 0
  const carrots: Carrot[] = []
  const sparks: Spark[] = []
  let runner: Runner | null = null
  let sheet: HTMLImageElement | null = null
  let carrot: HTMLImageElement | null = null
  const center = (c: Cell) => ({ x: c.cx * cell + cell / 2, y: c.cy * cell + cell / 2 })
  const cellOf = (x: number, y: number): Cell => ({ cx: Math.floor(x / cell), cy: Math.floor(y / cell) })
  const onScreen = ({ cx, cy }: Cell) => cx >= 0 && cy >= 0 && (cx + 1) * cell <= window.innerWidth && (cy + 1) * cell <= window.innerHeight

  // Images load on the first play, so a visitor who never clicks downloads nothing.
  // She runs in the form the visitor picked, so the sheet follows that choice.
  let wearing = 0
  const dress = () => {
    const form = currentForm()
    if (form === wearing) return
    wearing = form
    const next = new Image(); next.src = `${gracieRoot(form)}/spritesheet.webp`
    if (sheet) next.onload = () => { if (wearing === form) sheet = next }
    else sheet = next
  }
  const load = () => {
    dress()
    if (carrot) return
    carrot = new Image(); carrot.src = '/cursors/carrot.svg'
  }

  const spray = (x: number, y: number, now: number, kind: Spark['kind'], count: number, power = 1) => {
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4
      const v = (80 + Math.random() * 110) * power
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, born: now, life: 550 + Math.random() * 300, kind })
    }
  }

  /** Shortest walk through empty cells (4 directions), at most 600 cells searched. */
  function route(from: Cell, to: Cell): Cell[] | null {
    const key = (c: Cell) => `${c.cx},${c.cy}`
    const prev = new Map<string, Cell | null>([[key(from), null]])
    const queue: Cell[] = [from]
    while (queue.length && prev.size < 600) {
      const c = queue.shift()!
      if (c.cx === to.cx && c.cy === to.cy) {
        const path: Cell[] = []
        for (let p: Cell | null = c; p; p = prev.get(key(p)) ?? null) path.unshift(p)
        return path.slice(1)
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = { cx: c.cx + dx, cy: c.cy + dy }
        // Gracie stands in a cell and her ears reach the cell above, so both must be empty.
        if (prev.has(key(n)) || !onScreen(n) || !free(n.cx, n.cy) || !free(n.cx, n.cy - 1)) continue
        prev.set(key(n), c); queue.push(n)
      }
    }
    return null
  }

  /** Gracie pops up at (x, y) and carrots burst onto free cells nearby. */
  function burst(x: number, y: number, now: number) {
    load()
    const home = cellOf(x, y)
    const taken = new Set(carrots.map((c) => `${c.cx},${c.cy}`))
    let added = 0
    for (let tries = 0; tries < 40 && added < 5; tries++) {
      const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 3
      const c = { cx: home.cx + Math.round(Math.cos(a) * r), cy: home.cy + Math.round(Math.sin(a) * r) }
      if (taken.has(`${c.cx},${c.cy}`) || !onScreen(c) || !free(c.cx, c.cy)) continue
      taken.add(`${c.cx},${c.cy}`); added++
      if (carrots.length >= MAX_CARROTS) carrots.shift()
      carrots.push({ ...c, x0: x, y0: y, x, y, born: now, tilt: (Math.random() - 0.5) * 0.5, eaten: 0 })
    }
    spray(x, y, now, 'star', 5)
    if (!runner) {
      const p = center(home)
      runner = { ...p, dir: 1, path: [], target: null, hopAt: now, born: now, doneAt: 0 }
    }
  }

  /** Hearts and crumbs pop out of a Gracie the pointer touched. */
  function pop(x: number, y: number, now: number) {
    spray(x, y, now, 'heart', 3, 0.7)
    spray(x, y, now, 'crumb', 4, 0.8)
  }

  function step(now: number, dt: number) {
    for (const c of carrots) {
      const t = easeOut(Math.min(1, (now - c.born) / FLY_MS))
      const to = center(c)
      c.x = c.x0 + (to.x - c.x0) * t
      c.y = c.y0 + (to.y - c.y0) * t - Math.sin(t * Math.PI) * cell
    }
    for (let i = carrots.length - 1; i >= 0; i--) if (carrots[i].eaten && now - carrots[i].eaten > 220) carrots.splice(i, 1)
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]
      if (now - s.born > s.life) { sparks.splice(i, 1); continue }
      s.vy += 480 * dt; s.x += s.vx * dt; s.y += s.vy * dt
    }
    const r = runner
    if (!r || now - r.born < RISE_MS) return
    if (r.doneAt) { if (now - r.doneAt > SINK_MS) runner = null; return }
    if (!r.target || r.target.eaten) {
      r.target = null; r.path = []
      const here = cellOf(r.x, r.y)
      // Nearest landed carrot that can be reached; one that cannot is popped where it lies.
      const landed = carrots.filter((c) => !c.eaten && now - c.born >= FLY_MS)
        .sort((a, b) => Math.abs(a.cx - here.cx) + Math.abs(a.cy - here.cy) - (Math.abs(b.cx - here.cx) + Math.abs(b.cy - here.cy)))
      for (const c of landed) {
        const path = route(here, c)
        if (path) { r.target = c; r.path = path; break }
        c.eaten = now; const p = center(c); spray(p.x, p.y, now, 'crumb', 3, 0.5)
      }
      if (!r.target) {
        if (!carrots.some((c) => !c.eaten)) { r.doneAt = now; r.hopAt = now }
        return
      }
    }
    // Pac-Man moves: cell centre to cell centre along the path.
    let move = SPEED * dt
    while (move > 0 && r.path.length) {
      const next = center(r.path[0])
      const dx = next.x - r.x, dy = next.y - r.y, d = Math.hypot(dx, dy)
      if (dx) r.dir = dx > 0 ? 1 : -1
      if (d <= move) { r.x = next.x; r.y = next.y; r.path.shift(); move -= d } else { r.x += (dx / d) * move; r.y += (dy / d) * move; move = 0 }
    }
    if (r.target && !r.path.length) {
      r.target.eaten = now; r.hopAt = now
      spray(r.x, r.y - 6, now, 'crumb', 4, 0.6)
      if (Math.random() < 0.5) spray(r.x, r.y - 12, now, 'heart', 1, 0.5)
      r.target = null
      const up = eatCarrot()
      if (up) {
        level = up
        dress()
        spray(r.x, r.y - 14, now, 'star', 14, 1.35)
        banner = { text: `LV ${up}`, x: r.x, y: r.y - 26, born: now }
        onLevelUp?.(up)
      }
    }
    if (level >= 3 && r.path.length && now - glitterAt > 260) {
      glitterAt = now
      sparks.push({ x: r.x + (Math.random() - 0.5) * 22, y: r.y - 6 - Math.random() * 18, vx: 0, vy: -18, born: now, life: 420, kind: 'star' })
    }
    if (now - r.born > 30_000) runner = null
  }

  const pixels = (ctx: CanvasRenderingContext2D, rows: string[], x: number, y: number, size: number, alpha: number) => {
    ctx.globalAlpha = alpha
    rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (!COLORS[ch]) return
      ctx.fillStyle = COLORS[ch]
      ctx.fillRect(Math.round(x + (i - row.length / 2) * size), Math.round(y + (j - rows.length / 2) * size), size, size)
    }))
    ctx.globalAlpha = 1
  }

  function drawBanner(ctx: CanvasRenderingContext2D, now: number) {
    if (!banner) return
    const age = (now - banner.born) / 1300
    if (age >= 1) { banner = null; return }
    const y = banner.y - age * 18
    // Only over empty cells, like everything else here.
    const { cx, cy } = cellOf(banner.x, y)
    if (![-1, 0, 1].every((d) => onScreen({ cx: cx + d, cy }) && free(cx + d, cy))) return
    ctx.save()
    ctx.globalAlpha = Math.min(1, (1 - age) * 2)
    ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.lineWidth = 3; ctx.strokeStyle = '#071013'; ctx.strokeText(banner.text, banner.x, y)
    ctx.fillStyle = '#ffd54a'; ctx.fillText(banner.text, banner.x, y)
    ctx.restore()
  }

  function draw(ctx: CanvasRenderingContext2D, now: number) {
    for (const c of carrots) {
      if (!carrot?.complete) break
      const gone = c.eaten ? Math.min(1, (now - c.eaten) / 220) : 0
      const s = 20 * (1 - gone)
      if (s <= 0) continue
      ctx.save(); ctx.translate(c.x, c.y)
      // The cursor art points up-left; turned tip-down it stands like a carrot in the ground.
      ctx.rotate(Math.PI * 1.25 + c.tilt + Math.sin(now / 260 + c.cx) * 0.08)
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(carrot, -s / 2, -s / 2, s, s)
      ctx.restore()
    }
    for (const s of sparks) {
      // Sparks show only over empty cells.
      const { cx, cy } = cellOf(s.x, s.y)
      if (!onScreen({ cx, cy }) || !free(cx, cy)) continue
      const a = 1 - (now - s.born) / s.life
      if (s.kind === 'crumb') { ctx.globalAlpha = a; ctx.fillStyle = (Math.floor(s.born) % 2) ? '#ff9933' : '#5fd068'; ctx.fillRect(Math.round(s.x), Math.round(s.y), 3, 3); ctx.globalAlpha = 1 }
      else pixels(ctx, s.kind === 'heart' ? HEART : STAR, s.x, s.y, 2, a)
    }
    const r = runner
    if (r && sheet?.complete) {
      const moving = r.path.length > 0
      const frame = moving ? Math.floor(now / 70) % 8 : Math.floor(now / 200) % 6
      const row = moving ? (r.dir > 0 ? RUN_ROW.right : RUN_ROW.left) : IDLE_ROW
      // Rises out of the ground at the start, sinks back at the end, small hop on each carrot.
      const rise = Math.min(1, (now - r.born) / RISE_MS)
      const sink = r.doneAt ? Math.min(1, (now - r.doneAt) / SINK_MS) : 0
      const shown = rise * (1 - sink)
      const hop = now - r.hopAt < 160 ? Math.sin(((now - r.hopAt) / 160) * Math.PI) * 5 : 0
      const h = SPRITE.h * shown
      if (h > 1) {
        ctx.imageSmoothingEnabled = true
        const base = r.y + cell / 2 - 1
        ctx.drawImage(sheet, frame * FRAME.w, row * FRAME.h, FRAME.w, FRAME.h * shown, r.x - SPRITE.w / 2, base - h - hop, SPRITE.w, h)
      }
    }
    drawBanner(ctx, now)
  }

  const active = () => carrots.length > 0 || sparks.length > 0 || runner !== null || banner !== null
  const clear = () => { carrots.length = 0; sparks.length = 0; runner = null; banner = null }

  return { burst, pop, step, draw, active, clear }
}
