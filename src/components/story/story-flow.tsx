'use client'

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useLocale } from '@/lib/i18n'
import { STORY_CHAPTERS } from '@/lib/story-chapters'
import { storyFlow } from '@/lib/story-flow-store'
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

function scrollToChapter(section: HTMLElement | null | undefined) {
  section?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' })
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
  const rail = useRef<HTMLOListElement>(null)
  const progress = useRef<HTMLDivElement>(null)
  const rootHref = chapters[0]?.href ?? '/'
  const isClient = useIsClient()

  // Before the first paint: the page transition must not key on the changing URL.
  useIsoLayoutEffect(() => {
    storyFlow.set(rootHref)
    return () => {
      storyFlow.set(null)
    }
  }, [rootHref])

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const index = Number((entry.target as HTMLElement).dataset.chapterIndex)
        setMounted((count) => Math.max(count, index + 1))
      }
    }, { rootMargin: '0px 0px 150% 0px' })
    sections.current.forEach((section) => section && observer.observe(section))
    return () => observer.disconnect()
  }, [chapters])

  // A jump to a chapter far ahead mounts everything up to it first, then scrolls once layout is final.
  useEffect(() => {
    const target = pendingJump.current
    if (target === null || mounted <= target) return
    pendingJump.current = null
    requestAnimationFrame(() => scrollToChapter(sections.current[target]))
  }, [mounted])

  const goTo = (index: number) => {
    if (index < mounted) { scrollToChapter(sections.current[index]); return }
    pendingJump.current = index
    setMounted(index + 1)
  }

  const goToRef = useRef(goTo)
  useEffect(() => { goToRef.current = goTo })

  // Which chapter is being read: the one crossing the middle band of the screen.
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const index = Number((entry.target as HTMLElement).dataset.chapterIndex)
        // A placeholder still waiting for its chapter is not a chapter being read.
        if (index >= mountedRef.current) continue
        setActive(index)
        const href = chapters[index]?.href
        if (href && window.location.pathname !== href) {
          // null state: Next.js syncs usePathname (header, tracking) with a URL it did not set itself.
          window.history.replaceState(null, '', href + window.location.search)
        }
      }
    }, { rootMargin: '-45% 0px -54% 0px' })
    sections.current.forEach((section) => section && observer.observe(section))
    return () => observer.disconnect()
  }, [chapters])

  // Overall progress through the story, painted through one CSS variable.
  useEffect(() => {
    let frame = 0
    const paint = () => {
      frame = 0
      const doc = document.documentElement
      const max = Math.max(1, doc.scrollHeight - window.innerHeight)
      progress.current?.style.setProperty('--story-read', Math.min(1, window.scrollY / max).toFixed(4))
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(paint) }
    paint()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll) }
  }, [])

  // Keep the current chapter in view on the phone rail.
  useEffect(() => {
    const list = rail.current
    const item = list?.children[active] as HTMLElement | undefined
    if (!list || !item || list.scrollWidth <= list.clientWidth) return
    list.scrollTo({ left: item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2, behavior: reduceMotion() ? 'auto' : 'smooth' })
  }, [active])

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
      event.preventDefault()
      event.stopPropagation()
      goToRef.current(index)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [chapters])

  const timeline = (
    <nav className="story-timeline" aria-label={lang === 'vi' ? 'Dòng thời gian câu chuyện' : 'Story timeline'}>
      <div ref={progress} className="story-timeline-progress" aria-hidden="true"><i /></div>
      <span className="story-timeline-label" aria-hidden="true">~/story</span>
      <ol ref={rail} className="story-timeline-list">
        {chapters.map((chapter, index) => {
          const meta = STORY_CHAPTERS.find((c) => c.href === chapter.href)
          const state = index < active ? 'read' : index === active ? 'here' : 'ahead'
          return (
            <li key={chapter.href} data-state={state}>
              <a
                href={chapter.href}
                aria-current={index === active ? 'location' : undefined}
                onClick={(event) => { event.preventDefault(); event.stopPropagation(); goTo(index) }}
              >
                <span className="story-timeline-dot" aria-hidden="true" />
                <span className="story-timeline-no">{String(index + 1).padStart(2, '0')}</span>
                <span className="story-timeline-title">{meta?.title[lang] ?? chapter.href}</span>
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )

  return (
    <div className="story-flow">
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
                <span className="story-flow-prompt">{STORY_CHAPTERS[index - 1]?.dir ?? '~'} $ cd {meta.dir}</span>
                <span className="story-flow-chapter-no">{lang === 'vi' ? 'Chương' : 'Chapter'} {String(index + 1).padStart(2, '0')}</span>
                <span className="story-flow-chapter-title">{meta.title[lang]}</span>
                <span className="story-flow-chapter-blurb">{meta.blurb[lang]}</span>
              </header>
            ) : null}
            {index < mounted ? chapter.content : <div className="story-flow-placeholder" aria-hidden="true" />}
          </section>
        )
      })}
      <footer className="story-flow-end" data-unfold="">
        <span className="story-flow-prompt">~/arcade $ exit</span>
        <p>{lang === 'vi' ? 'Hết câu chuyện. Cảm ơn bạn đã đọc tới đây.' : 'That is the whole story. Thanks for reading this far.'}</p>
        <button type="button" onClick={() => scrollToChapter(sections.current[0])}>{lang === 'vi' ? '↑ Đọc lại từ đầu' : '↑ Start again'}</button>
      </footer>
    </div>
  )
}
