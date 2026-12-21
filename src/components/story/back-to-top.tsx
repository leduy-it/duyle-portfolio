'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { useLocale } from '@/lib/i18n'

/** Bottom-left "back to top" with a ring that shows how far down the page the reader is. */
export function BackToTop() {
  const pathname = usePathname()
  const { locale } = useLocale()
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const node = button.current
    if (!node) return
    let frame = 0
    const update = () => {
      frame = 0
      const doc = document.documentElement
      const max = Math.max(1, doc.scrollHeight - window.innerHeight)
      node.style.setProperty('--read', Math.min(1, window.scrollY / max).toFixed(3))
      node.dataset.visible = window.scrollY > window.innerHeight * 1.2 ? 'true' : 'false'
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [pathname])

  return (
    <button
      ref={button}
      type="button"
      className="back-to-top"
      data-visible="false"
      aria-label={locale === 'vi' ? 'Lên đầu trang' : 'Back to top'}
      onClick={() => {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
        document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
      }}
    >
      <span className="back-to-top-ring" aria-hidden="true" />
      <span aria-hidden="true">↑</span>
    </button>
  )
}
