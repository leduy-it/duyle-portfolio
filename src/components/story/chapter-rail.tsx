'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { useLocale } from '@/lib/i18n'
import { STORY_CHAPTERS } from '@/lib/story-chapters'

/**
 * The whole story as a horizontal timeline. Swipe on touch, scroll sideways on a trackpad,
 * drag with a mouse, or use the arrow keys; it snaps chapter by chapter either way.
 */
export function ChapterRail({ activeIndex }: { activeIndex: number }) {
  const { locale } = useLocale()
  const lang = locale === 'vi' ? 'vi' : 'en'
  const track = useRef<HTMLOListElement>(null)

  // Start with the current chapter in the middle.
  useEffect(() => {
    const list = track.current
    const item = list?.children[activeIndex] as HTMLElement | undefined
    if (!list || !item) return
    list.scrollLeft = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2
  }, [activeIndex])

  // Mouse drag to scroll; a drag never counts as a click on the chapter under the pointer.
  useEffect(() => {
    const list = track.current
    if (!list) return
    let startX = 0
    let startScroll = 0
    let dragging = false
    let moved = false
    const down = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return
      dragging = true
      moved = false
      startX = event.clientX
      startScroll = list.scrollLeft
      list.dataset.dragging = 'true'
    }
    const move = (event: PointerEvent) => {
      if (!dragging) return
      const dx = event.clientX - startX
      if (Math.abs(dx) > 4) moved = true
      list.scrollLeft = startScroll - dx
    }
    const up = () => {
      if (!dragging) return
      dragging = false
      list.dataset.dragging = 'false'
    }
    const click = (event: MouseEvent) => {
      if (moved) { event.preventDefault(); event.stopPropagation(); moved = false }
    }
    list.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    list.addEventListener('click', click, true)
    return () => {
      list.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      list.removeEventListener('click', click, true)
    }
  }, [])

  const step = (direction: 1 | -1) => {
    const list = track.current
    const first = list?.children[0] as HTMLElement | undefined
    if (!list || !first) return
    list.scrollBy({ left: direction * (first.offsetWidth + 12), behavior: 'smooth' })
  }

  return (
    <nav className="chapter-rail" aria-label={lang === 'vi' ? 'Các chương' : 'Chapters'}>
      <div className="chapter-rail-head">
        <span>{lang === 'vi' ? '~/câu-chuyện' : '~/story'} · {STORY_CHAPTERS.length} {lang === 'vi' ? 'chương' : 'chapters'}</span>
        <span className="chapter-rail-buttons">
          <button type="button" onClick={() => step(-1)} aria-label={lang === 'vi' ? 'Chương trước' : 'Previous chapters'}>←</button>
          <button type="button" onClick={() => step(1)} aria-label={lang === 'vi' ? 'Chương sau' : 'Next chapters'}>→</button>
        </span>
      </div>
      <ol
        ref={track}
        className="chapter-rail-track"
        data-dragging="false"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') { event.preventDefault(); step(1) }
          if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1) }
        }}
      >
        {STORY_CHAPTERS.map((chapter, i) => {
          const state = i < activeIndex ? 'read' : i === activeIndex ? 'here' : 'ahead'
          return (
            <li key={chapter.href} data-state={state}>
              <Link href={chapter.href} draggable={false} aria-current={i === activeIndex ? 'page' : undefined}>
                <span className="chapter-rail-no">{String(i + 1).padStart(2, '0')}</span>
                <span className="chapter-rail-title">{chapter.title[lang]}</span>
                <span className="chapter-rail-dir">{chapter.dir}</span>
              </Link>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
