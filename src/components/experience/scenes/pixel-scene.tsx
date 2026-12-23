'use client'

import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import { gracieRoot, onLevelChange } from '@/components/motion/gracie-level'
import { growtrics } from './growtrics'
import { talotrace } from './talotrace'
import type { Art } from './pixel'
import './scenes.css'

const SCENES = { growtrics, talotrace }
const DUY = '/images/profile/duy-camera.png'
const FRAME = 1000 / 30

/** A live pixel scene. It draws only while it is on screen, and Gracie wears her current outfit. */
export function PixelScene({ name, label }: { name: keyof typeof SCENES; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const still = useReducedMotion()
  const scene = SCENES[name]

  useEffect(() => {
    const canvas = ref.current
    const c = canvas?.getContext('2d')
    if (!canvas || !c) return
    // Whole device pixels per unit keep every edge sharp.
    const scale = Math.max(2, Math.min(3, Math.round(devicePixelRatio)))
    canvas.width = scene.width * scale
    canvas.height = scene.height * scale
    const art: Art = {}
    let frame = 0, visible = false, loaded = false, last = 0, clock = still ? scene.still : 0

    const paint = () => {
      c.setTransform(scale, 0, 0, scale, 0, 0)
      c.imageSmoothingEnabled = false
      scene.draw(c, clock % scene.length, art)
      canvas.dataset.ready = ''
    }
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      if (now - last < FRAME - 2) return
      // After a pause the story goes on from where it was.
      clock += Math.min(100, now - last) / 1000
      last = now
      paint()
    }
    const play = () => {
      cancelAnimationFrame(frame)
      if (!visible || !loaded || document.hidden) return
      if (still) return paint()
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    const picture = async (src: string) => {
      const image = new Image()
      image.src = src
      await image.decode()
      return image
    }
    const dress = async () => {
      const sheet = await picture(`${gracieRoot()}/spritesheet.webp`).catch(() => undefined)
      if (sheet) art.gracie = sheet
    }
    const load = async () => {
      const [duy] = await Promise.all([name === 'growtrics' ? picture(DUY).catch(() => undefined) : undefined, dress()])
      art.duy = duy
      loaded = true
      play()
    }
    let asked = false
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !asked) { asked = true; void load() }
      play()
    }, { rootMargin: '80px' })
    observer.observe(canvas)
    const stop = onLevelChange(() => { if (asked) void dress().then(() => { if (still) play() }) })
    document.addEventListener('visibilitychange', play)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      stop()
      document.removeEventListener('visibilitychange', play)
    }
  }, [name, scene, still])

  return <canvas ref={ref} className="pixel-scene" role="img" aria-label={label} data-scene={name}
    width={scene.width} height={scene.height} style={{ aspectRatio: `${scene.width} / ${scene.height}` }} />
}

/** The two pictures of the Growtrics card: the question pipeline, and testing with Talotrace. */
export function GrowtricsScenes({ vi, children }: { vi: boolean; children?: React.ReactNode }) {
  return (
    <div className="growtrics-scenes">
      <figure>
        <PixelScene name="growtrics" label={vi
          ? 'Duy chụp một trang đề. Trang được đọc, một đáp án sai bị gạch, rồi thành các thẻ câu hỏi trong chương trình học. Gracie nhìn theo.'
          : 'Duy photographs an exam page. It is read, a wrong answer is crossed out, and it becomes question cards in the syllabus while Gracie watches.'} />
        {children}
      </figure>
      <figure>
        <PixelScene name="talotrace" label={vi
          ? 'Ba tác tử chạy thử một ứng dụng. Một tác tử tìm ra tổng tiền sai, Gracie gửi bản vá, rồi cả ba lần chạy đều đạt.'
          : 'Three testers walk through an app. One finds a wrong total, Gracie sends a patch, and all three runs pass.'} />
        <figcaption className="mascot-tag">{vi ? 'talotrace · kiểm thử ứng dụng' : 'talotrace · app testing'}</figcaption>
      </figure>
    </div>
  )
}
