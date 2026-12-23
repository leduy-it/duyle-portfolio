'use client'

import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { gracieRoot, onLevelChange } from '@/components/motion/gracie-level'
import { growtrics } from './growtrics'
import { talotrace } from './talotrace'
import type { Art } from './pixel'
import './scenes.css'

const SCENES = { growtrics, talotrace }
const DUY = '/images/profile/duy-camera.png'
const FRAME = 1000 / 30

/** One scene plays at a time: the visible one nearest the middle of the screen. The others hold their picture. */
type Player = { canvas: HTMLCanvasElement; ready: () => boolean; set: (on: boolean, rest: boolean) => void }
const players = new Set<Player>()
let held = false // the visitor pressed Pause
let queued = 0
function choose() {
  queued = 0
  let best: Player | undefined, least = Infinity
  for (const player of players) {
    if (!player.ready()) continue
    const box = player.canvas.getBoundingClientRect()
    const away = Math.abs(box.top + box.height / 2 - innerHeight / 2)
    if (away < least) { least = away; best = player }
  }
  // Without a winner (paused, or a hidden tab) every scene keeps its exact frame.
  for (const player of players) player.set(player === best, !!best)
}
const ask = () => { queued ||= requestAnimationFrame(choose) }
function join(player: Player) {
  if (!players.size) addEventListener('scroll', ask, { passive: true })
  players.add(player)
  return () => {
    players.delete(player)
    if (!players.size) removeEventListener('scroll', ask)
    ask()
  }
}

/** A live pixel scene. It draws only while it is on screen, and Gracie wears her current outfit. */
export function PixelScene({ name, label }: { name: keyof typeof SCENES; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const still = useReducedMotion()
  const scene = SCENES[name]

  useEffect(() => {
    const canvas = ref.current
    const c = canvas?.getContext('2d')
    if (!canvas || !c) return
    // An even number of device pixels per unit, so her half-pixels stay whole too.
    const scale = devicePixelRatio > 2 ? 4 : 2
    canvas.width = scene.width * scale
    canvas.height = scene.height * scale
    canvas.style.imageRendering = scale === devicePixelRatio ? 'pixelated' : 'auto'
    const art: Art = {}
    // The story starts from its finished picture, winds down, and then begins.
    let frame = 0, visible = false, loaded = false, dead = false, last = 0, outfit = 0, clock = scene.still

    const paint = () => {
      c.setTransform(scale, 0, 0, scale, 0, 0)
      c.imageSmoothingEnabled = false
      scene.draw(c, clock % scene.length, art)
    }
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      if (now - last < FRAME - 2) return
      // After a pause the story goes on from where it was.
      clock += Math.min(100, now - last) / 1000
      last = now
      paint()
    }
    const picture = async (src: string) => {
      const image = new Image()
      image.src = src
      await image.decode()
      return image
    }
    const dress = async () => {
      const mine = ++outfit
      const sheet = await picture(`${gracieRoot()}/spritesheet.webp`).catch(() => undefined)
      // Of two quick changes, only the last one counts.
      if (sheet && mine === outfit && !dead) art.gracie = sheet
    }
    const load = async () => {
      const [duy] = await Promise.all([name === 'growtrics' ? picture(DUY).catch(() => undefined) : undefined, dress()])
      if (dead) return
      art.duy = duy
      loaded = true
      paint()
      canvas.dataset.ready = ''
      ask()
    }
    const leave = join({
      canvas,
      ready: () => visible && loaded && !still && !held && !document.hidden,
      set: (on, rest) => {
        if (on === !!frame) return
        cancelAnimationFrame(frame)
        frame = 0
        if (dead) return
        // The scene that gives way shows its finished picture, and goes on from there next time.
        if (!on) { if (rest) { clock = scene.still; paint() } return }
        last = performance.now()
        frame = requestAnimationFrame(tick)
      },
    })
    paint()
    let asked = false
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !asked) { asked = true; void load() }
      ask()
    }, { rootMargin: '80px' })
    observer.observe(canvas)
    const stop = onLevelChange(() => { if (asked) void dress().then(() => { if (!frame && !dead) paint() }) })
    document.addEventListener('visibilitychange', ask)
    return () => {
      dead = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      leave()
      stop()
      document.removeEventListener('visibilitychange', ask)
    }
  }, [name, scene, still])

  return <canvas ref={ref} className="pixel-scene" role="img" aria-label={label} data-scene={name}
    width={scene.width} height={scene.height} style={{ aspectRatio: `${scene.width} / ${scene.height}` }} />
}

/** The two pictures of the Growtrics card: from exam page to lesson, and testing with Talotrace. */
export function GrowtricsScenes({ vi }: { vi: boolean }) {
  return (
    <div className="growtrics-scenes">
      <figure>
        <PixelScene name="growtrics" label={vi
          ? 'Duy chụp một trang đề. Trang được đọc, một đáp án sai bị gạch, rồi thành các thẻ câu hỏi trong chương trình học và một bài giảng có dẫn nguồn. Gracie nhìn theo.'
          : 'Duy photographs an exam page. It is read, a wrong answer is crossed out, and it becomes question cards in the syllabus and a lesson that names its source, while Gracie watches.'} />
        <figcaption className="mascot-tag">{vi ? 'growtrics · từ trang đề đến bài học' : 'growtrics · exam page to lesson'}</figcaption>
      </figure>
      <figure>
        <PixelScene name="talotrace" label={vi
          ? 'Ba tác tử chạy thử một cửa hàng trên điện thoại, máy tính bảng và trình duyệt. Một tác tử thấy tổng tiền bị tính hai lần, Gracie gửi bản vá, rồi cả ba lần chạy đều đạt.'
          : 'Three testers walk through a shop on a phone, a tablet and a browser. One finds a total charged twice, Gracie sends a patch, and all three runs pass.'} />
        <figcaption className="mascot-tag">{vi ? 'talotrace · kiểm thử ứng dụng' : 'talotrace · app testing'}</figcaption>
      </figure>
    </div>
  )
}

/** Stops or starts the scenes. It stands beside the card, because the card itself is one large link. */
export function ScenesToggle({ vi }: { vi: boolean }) {
  const [paused, setPaused] = useState(false)
  useEffect(() => { held = paused; ask() }, [paused])
  useEffect(() => () => { held = false }, [])
  return (
    <button type="button" className="scene-toggle" onClick={() => setPaused(!paused)}>
      {paused ? (vi ? 'Chạy hoạt cảnh' : 'Play the scenes') : (vi ? 'Tạm dừng hoạt cảnh' : 'Pause the scenes')}
    </button>
  )
}
