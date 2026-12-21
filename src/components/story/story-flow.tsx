'use client'

import { startTransition, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useLocale } from '@/lib/i18n'
import { STORY_CHAPTERS } from '@/lib/story-chapters'
import { STORY_INSIGHTS } from '@/lib/story-insights'
import { cameBackJustNow, storyFlow } from '@/lib/story-flow-store'
import { PixelGracie, type PixelGracieStrip } from '@/components/motion/pixel-gracie'
import './story.css'

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

function reduceMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const noopSubscribe = () => () => {}
/** True after hydration: the timeline is portalled to <body>, out of the page transition's transform. */
function useIsClient() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false)
}

/** Gracie on the story line: walks the way you scroll, sits when you stop, naps if you wander off, cheers at the end. */
const RIDER_POSES = [['on', 'walk-e'], ['back', 'walk-w'], ['rest', 'idle'], ['sleep', 'sleep'], ['cheer', 'celebrate']] as const
/** Each chapter opens with its own Gracie. */
const CHAPTER_POSE: Record<string, PixelGracieStrip> = {
  '/experience': 'writing', '/blog': 'thinking', '/life': 'walk-e', '/movie': 'rest', '/pets': 'carry', '/arcade': 'celebrate',
}

let settleStop: (() => void) | null = null

/**
 * Scroll to a chapter and stay on it: chapters above can still grow (just built, images arriving),
 * which would leave a long jump short. Until the reader takes over, re-aim once the scroll rests.
 */
function scrollToChapter(section: HTMLElement | null | undefined) {
  if (!section) return
  settleStop?.()
  section.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' })
  const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0
  let lastY = window.scrollY
  let still = 0
  const timer = window.setInterval(() => {
    const y = window.scrollY
    still = y === lastY ? still + 1 : 0
    lastY = y
    if (still < 2) return
    const off = section.getBoundingClientRect().top - margin
    if (Math.abs(off) > 6) { section.scrollIntoView({ behavior: 'auto', block: 'start' }); still = 0; lastY = window.scrollY }
  }, 120)
  const stop = () => {
    window.clearInterval(timer); window.clearTimeout(limit)
    window.removeEventListener('wheel', stop); window.removeEventListener('touchstart', stop); window.removeEventListener('keydown', stop)
    if (settleStop === stop) settleStop = null
  }
  const limit = window.setTimeout(stop, 10000)
  window.addEventListener('wheel', stop, { passive: true, once: true })
  window.addEventListener('touchstart', stop, { passive: true, once: true })
  window.addEventListener('keydown', stop, { once: true })
  settleStop = stop
}

/**
 * The whole site as one scroll. Each chapter page is rendered in order; the URL follows the chapter
 * in the middle of the screen (replaceState, so Back still leaves the site and a reload opens that
 * chapter on its own). Header links and the timeline scroll within the story instead of navigating.
 */
export function StoryFlow({ chapters }: { chapters: { href: string; content: ReactNode }[] }) {
  const { locale } = useLocale()
  const lang = locale === 'vi' ? 'vi' : 'en'
  const [active, setActive] = useState(0)
  // Chapters mount as the reader approaches them, so the first load only pays for the first one.
  const [mounted, setMounted] = useState(1)
  const pendingJump = useRef<number | null>(null)
  const mountedRef = useRef(1)
  useEffect(() => { mountedRef.current = mounted }, [mounted])
  const sections = useRef<(HTMLElement | null)[]>([])
  const navRef = useRef<HTMLElement>(null)
  const rootHref = chapters[0]?.href ?? '/'
  const isClient = useIsClient()

  // Before the first paint: the page transition must not key on the changing URL.
  useIsoLayoutEffect(() => {
    storyFlow.set(rootHref)
    return () => {
      storyFlow.set(null)
    }
  }, [rootHref])

  // A chapter is built while it is still 2.5 screens away, when the browser is idle, as an
  // interruptible transition: building it never lands in the middle of a scroll frame.
  useEffect(() => {
    let handle = 0
    // Safari has no requestIdleCallback; a short timeout is the fallback.
    const hasIdle = typeof window.requestIdleCallback === 'function'
    const idle = (run: () => void) => (hasIdle ? window.requestIdleCallback(run, { timeout: 600 }) : setTimeout(run, 120) as unknown as number)
    const cancelIdle = (id: number) => (hasIdle ? window.cancelIdleCallback(id) : clearTimeout(id))
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const index = Number((entry.target as HTMLElement).dataset.chapterIndex)
        if (index < mountedRef.current) continue
        cancelIdle(handle)
        handle = idle(() => startTransition(() => setMounted((count) => Math.max(count, index + 1))))
      }
    }, { rootMargin: '0px 0px 250% 0px' })
    sections.current.forEach((section) => section && observer.observe(section))
    return () => { cancelIdle(handle); observer.disconnect() }
  }, [chapters])

  // A jump to a chapter far ahead mounts everything up to it first, then scrolls once layout is final.
  useEffect(() => {
    const target = pendingJump.current
    if (target === null || mounted <= target) return
    pendingJump.current = null
    requestAnimationFrame(() => scrollToChapter(sections.current[target]))
  }, [mounted])

  // Leaving the story remembers the chapter and the offset into it; Back restores both.
  const returnTo = useRef<{ index: number; offset: number } | null>(null)
  const position = useRef<{ index: number; offset: number }>({ index: 0, offset: 0 })
  useEffect(() => {
    let saved: { index: number; offset: number } | null = null
    try { saved = JSON.parse(sessionStorage.getItem('story-return') ?? 'null'); sessionStorage.removeItem('story-return') } catch { /* private mode */ }
    if (saved && cameBackJustNow() && saved.index > 0 && saved.index < chapters.length) {
      returnTo.current = saved
      startTransition(() => setMounted((count) => Math.max(count, saved.index + 1)))
    }
    const kept = position
    return () => {
      try { sessionStorage.setItem('story-return', JSON.stringify(kept.current)) } catch { /* private mode */ }
    }
  }, [chapters.length])
  useEffect(() => {
    const target = returnTo.current
    if (!target || mounted <= target.index) return
    returnTo.current = null
    // Two frames: let Next finish its own scroll handling first.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const section = sections.current[target.index]
      if (section) window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY + target.offset, behavior: 'instant' })
    }))
  }, [mounted])

  const goTo = (index: number) => {
    if (index < mounted) { scrollToChapter(sections.current[index]); return }
    pendingJump.current = index
    setMounted(index + 1)
  }

  const goToRef = useRef(goTo)
  useEffect(() => { goToRef.current = goTo })

  // One scroll loop drives everything: which chapter is being read (URL, header, dots) and where
  // Gracie is on the story line. Chapter offsets are measured only when the layout changes, so a
  // scroll frame reads scrollY and writes one CSS variable; the line and Gracie move by transform.
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let tops: number[] = []
    let end = 1
    let frame = 0
    let last = -1
    let lastY = window.scrollY
    let idle = 0
    let nap = 0
    const measure = () => {
      const y = window.scrollY
      tops = sections.current.map((section) => (section ? section.getBoundingClientRect().top + y : Infinity))
      // The bar sits right under the header, whatever height the header has at this size.
      // Only its top row counts: the phone menu, when open, also makes the header taller.
      const header = document.querySelector<HTMLElement>('.portfolio-header')
      const row = header?.firstElementChild?.getBoundingClientRect()
      if (header && row) {
        const style = getComputedStyle(header)
        const head = row.bottom - header.getBoundingClientRect().top + parseFloat(style.paddingBottom) + parseFloat(style.borderBottomWidth)
        document.documentElement.style.setProperty('--story-head', `${Math.round(head)}px`)
      }
      const box = root.current?.getBoundingClientRect()
      end = box ? box.bottom + y : 1
    }
    const paint = () => {
      frame = 0
      const y = window.scrollY
      const line = y + window.innerHeight * 0.45
      const count = Math.min(mountedRef.current, tops.length)
      let index = 0
      while (index + 1 < count && tops[index + 1] <= line) index++
      const from = tops[index] ?? 0
      const to = index + 1 < tops.length ? tops[index + 1] : end - window.innerHeight * 0.55
      const t = Math.min(1, Math.max(0, (line - from) / Math.max(1, to - from)))
      const pos = Math.min(1, (index + t) / Math.max(1, chapters.length - 1))
      position.current = { index, offset: Math.round(y - from) }
      const nav = navRef.current
      if (nav) {
        nav.style.setProperty('--pos', pos.toFixed(4))
        if (pos >= 0.995) {
          window.clearTimeout(idle); window.clearTimeout(nap)
          nav.dataset.pose = 'cheer'
        } else if (y !== lastY) {
          nav.dataset.pose = y < lastY ? 'back' : 'on'
          window.clearTimeout(idle); window.clearTimeout(nap)
          const settle = (pose: string) => () => { if (nav.dataset.pose !== 'cheer') nav.dataset.pose = pose }
          idle = window.setTimeout(settle('rest'), 260)
          nap = window.setTimeout(settle('sleep'), 9000)
        }
      }
      lastY = y
      if (index !== last) {
        last = index
        setActive(index)
        const href = chapters[index]?.href
        if (href && window.location.pathname !== href) {
          // null state: Next.js syncs usePathname (header, tracking) with a URL it did not set itself.
          window.history.replaceState(null, '', href + window.location.search)
        }
      }
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(paint) }
    const relayout = () => { measure(); schedule() }
    const observer = new ResizeObserver(relayout)
    if (root.current) observer.observe(root.current)
    // The sticky header grows while the phone menu is open and pushes the whole story down.
    const header = document.querySelector('.portfolio-header')
    if (header) observer.observe(header)
    relayout()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', relayout)
    return () => {
      cancelAnimationFrame(frame); window.clearTimeout(idle); window.clearTimeout(nap); observer.disconnect()
      document.documentElement.style.removeProperty('--story-head')
      window.removeEventListener('scroll', schedule); window.removeEventListener('resize', relayout)
    }
  }, [chapters])

  // Header links and any in-site link to a chapter scroll inside the story.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!anchor || anchor.target === '_blank') return
      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin || url.search || url.hash) return
      const index = chapters.findIndex((chapter) => chapter.href === url.pathname)
      if (index < 0) return
      // Only preventDefault: the link's own handlers (closing the phone menu) still run, and
      // Next's Link skips navigation for a prevented click.
      event.preventDefault()
      goToRef.current(index)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [chapters])

  const current = STORY_CHAPTERS.find((c) => c.href === chapters[active]?.href)
  const timeline = (
    <nav ref={navRef} data-pose="rest" className="story-timeline" aria-label={lang === 'vi' ? 'Dòng thời gian câu chuyện' : 'Story timeline'}>
      <span className="story-timeline-label" aria-hidden="true">~/story</span>
      <span className="story-timeline-current" aria-hidden="true">
        <b>{String(active + 1).padStart(2, '0')}</b> {current?.title[lang]}
      </span>
      <div className="story-timeline-track">
        <div className="story-timeline-rail" aria-hidden="true">
          <i className="story-timeline-fill" />
          <span className="story-timeline-rider">
            {RIDER_POSES.map(([pose, strip]) => (
              <PixelGracie key={pose} strip={strip} className={`story-timeline-gracie is-${pose}`} size={22} />
            ))}
          </span>
        </div>
        <ol className="story-timeline-list">
          {chapters.map((chapter, index) => {
            const meta = STORY_CHAPTERS.find((c) => c.href === chapter.href)
            const state = index < active ? 'read' : index === active ? 'here' : 'ahead'
            return (
              <li key={chapter.href} data-state={state}>
                <a
                  href={chapter.href}
                  aria-current={index === active ? 'location' : undefined}
                  aria-label={`${String(index + 1).padStart(2, '0')} · ${meta?.title[lang] ?? chapter.href}`}
                  onClick={(event) => { event.preventDefault(); event.stopPropagation(); goTo(index) }}
                >
                  <span className="story-timeline-dot" aria-hidden="true" />
                  <span className="story-timeline-name" aria-hidden="true">
                    <span className="story-timeline-no">{String(index + 1).padStart(2, '0')}</span>
                    <span className="story-timeline-title">{meta?.title[lang] ?? chapter.href}</span>
                  </span>
                </a>
              </li>
            )
          })}
        </ol>
      </div>
    </nav>
  )

  return (
    <div ref={root} className="story-flow">
      {isClient ? createPortal(timeline, document.body) : null}
      {chapters.map((chapter, index) => {
        const meta = STORY_CHAPTERS.find((c) => c.href === chapter.href)
        return (
          <section
            key={chapter.href}
            ref={(node) => { sections.current[index] = node }}
            className="story-flow-chapter"
            data-chapter-index={index}
            aria-label={meta ? `${String(index + 1).padStart(2, '0')} · ${meta.title[lang]}` : undefined}
          >
            {index > 0 && meta ? (
              <header className="story-flow-divider" data-unfold="">
                {CHAPTER_POSE[chapter.href] ? <PixelGracie strip={CHAPTER_POSE[chapter.href]} className="story-flow-gracie" size={56} /> : null}
                <span className="story-flow-prompt">{STORY_CHAPTERS[index - 1]?.dir ?? '~'} $ cd {meta.dir}</span>
                <span className="story-flow-chapter-no">{lang === 'vi' ? 'Chương' : 'Chapter'} {String(index + 1).padStart(2, '0')}</span>
                <span className="story-flow-chapter-title">{meta.title[lang]}</span>
                <span className="story-flow-chapter-blurb">{meta.blurb[lang]}</span>
                {STORY_INSIGHTS[chapter.href] ? (
                  <p className="story-flow-insight">
                    <span className="story-flow-insight-who">gracie ›</span> {STORY_INSIGHTS[chapter.href][lang]}
                  </p>
                ) : null}
              </header>
            ) : null}
            {index < mounted ? chapter.content : <div className="story-flow-placeholder" aria-hidden="true" />}
          </section>
        )
      })}
      <footer className="story-flow-end" data-unfold="">
        <PixelGracie strip="wave" className="story-flow-gracie" size={64} />
        <span className="story-flow-prompt">~/arcade $ exit</span>
        <p>{lang === 'vi' ? 'Hết câu chuyện. Cảm ơn bạn đã đọc tới đây.' : 'That is the whole story. Thanks for reading this far.'}</p>
        <button type="button" onClick={() => scrollToChapter(sections.current[0])}>{lang === 'vi' ? '↑ Đọc lại từ đầu' : '↑ Start again'}</button>
      </footer>
    </div>
  )
}
