'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { PixelGracie } from '@/components/motion/pixel-gracie'
import { useLocale } from '@/lib/i18n'
import { STORY_CHAPTERS, chapterIndex } from '@/lib/story-chapters'
import { useStoryFlowRoot } from '@/lib/story-flow-store'
import { ChapterRail } from './chapter-rail'
import './story.css'

/** How much "keep scrolling" at the very bottom opens the next chapter. */
const WHEEL_TO_OPEN = 520 // px of wheel delta
const TOUCH_TO_OPEN = 150 // px of finger travel
const KEY_STEP = 0.34
const DECAY_MS = 900

function atBottom() {
  const doc = document.documentElement
  return window.scrollY + window.innerHeight >= doc.scrollHeight - 4
}

/**
 * End of every chapter page: a terminal line naming the next chapter, a meter that fills while the
 * reader keeps scrolling past the end, and the chapter rail. The page only changes once the meter is
 * full, so reading is never interrupted. Everything per frame goes through one CSS variable.
 */
export function StoryBridge() {
  const pathname = usePathname()
  const router = useRouter()
  const { locale } = useLocale()
  const lang = locale === 'vi' ? 'vi' : 'en'
  const root = useRef<HTMLElement>(null)
  // The full-scroll story has its own timeline and no page turns.
  const inFlow = useStoryFlowRoot() !== null
  const index = inFlow ? -1 : chapterIndex(pathname)
  const current = STORY_CHAPTERS[index]
  const next = index >= 0 ? STORY_CHAPTERS[(index + 1) % STORY_CHAPTERS.length] : undefined
  const isLoop = index === STORY_CHAPTERS.length - 1

  useEffect(() => {
    const node = root.current
    if (!node || !next) return
    let pull = 0
    let opening = false
    let decay: number | undefined
    let touchY: number | null = null

    const paint = () => node.style.setProperty('--pull', pull.toFixed(3))
    const relax = () => {
      window.clearTimeout(decay)
      decay = window.setTimeout(() => {
        if (opening) return
        pull = 0
        node.dataset.pulling = 'false'
        paint()
      }, DECAY_MS)
    }
    const add = (amount: number) => {
      if (opening) return
      pull = Math.min(1, pull + amount)
      node.dataset.pulling = 'true'
      paint()
      relax()
      if (pull >= 1) {
        opening = true
        node.dataset.state = 'opening'
        window.setTimeout(() => router.push(next.href), 260)
      }
    }

    const onWheel = (event: WheelEvent) => {
      if (event.deltaY <= 0 || event.ctrlKey || !atBottom()) return
      add(Math.min(event.deltaY, 120) / WHEEL_TO_OPEN)
    }
    const onTouchStart = (event: TouchEvent) => { touchY = atBottom() ? event.touches[0]?.clientY ?? null : null }
    const onTouchMove = (event: TouchEvent) => {
      if (touchY === null) { if (atBottom()) touchY = event.touches[0]?.clientY ?? null; return }
      const y = event.touches[0]?.clientY ?? touchY
      const travelled = touchY - y
      if (travelled > 0) { add(travelled / TOUCH_TO_OPEN); touchY = y }
    }
    const onTouchEnd = () => { touchY = null }
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      if (!['ArrowDown', 'PageDown', ' ', 'End'].includes(event.key) || !atBottom()) return
      add(KEY_STEP)
    }

    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(decay)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('keydown', onKey)
    }
  }, [next, router])

  if (!current || !next) return null
  const chapterNo = String(index + 1).padStart(2, '0')
  const nextNo = String(((index + 1) % STORY_CHAPTERS.length) + 1).padStart(2, '0')

  return (
    <section ref={root} className="story-bridge" aria-labelledby="story-bridge-title" data-state="idle" data-pulling="false">
      <div className="story-bridge-window" data-unfold="">
        <div className="story-bridge-bar" aria-hidden="true">
          <i /><i /><i />
          <span>leduy.py — {lang === 'vi' ? 'câu chuyện' : 'story'}</span>
        </div>
        <div className="story-bridge-body">
          <p className="story-bridge-line story-bridge-muted">
            <span aria-hidden="true">✓</span> {lang === 'vi' ? `Hết chương ${chapterNo} · ${current.title.vi}` : `End of chapter ${chapterNo} · ${current.title.en}`}
          </p>
          <p className="story-bridge-line" aria-hidden="true">
            <span className="story-bridge-prompt">{current.dir} $</span> cd {next.dir}
            <b className="story-bridge-caret" />
          </p>
          <div className="story-bridge-next">
            <PixelGracie strip={isLoop ? 'wave' : 'walk'} size={44} className="story-bridge-gracie" />
            <div>
              <p className="story-bridge-kicker">
                {isLoop
                  ? (lang === 'vi' ? 'Hết câu chuyện · đọc lại từ đầu' : 'The end · start again')
                  : (lang === 'vi' ? `Chương ${nextNo}` : `Chapter ${nextNo}`)}
              </p>
              <h2 id="story-bridge-title" className="story-bridge-title">{next.title[lang]}</h2>
              <p className="story-bridge-blurb">{next.blurb[lang]}</p>
            </div>
          </div>
          <div className="story-bridge-meter" aria-hidden="true"><i /></div>
          <div className="story-bridge-actions">
            <span className="story-bridge-hint">
              {lang === 'vi' ? 'Cuộn tiếp để sang chương sau' : 'Keep scrolling to turn the page'}
            </span>
            <Link href={next.href} className="story-bridge-go">
              {lang === 'vi' ? 'Mở chương' : 'Open'} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
      <ChapterRail activeIndex={index} />
    </section>
  )
}
