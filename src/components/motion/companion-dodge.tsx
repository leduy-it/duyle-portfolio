'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Keeps the floating companion out of the way, on every page and size:
 * - while the reader scrolls down it steps aside, and comes back when they stop or scroll up;
 * - at rest, if a link, a button, a field or anything marked `data-companion-avoid` lies under it, it yields.
 * One passive scroll listener writing attributes on <html>; the check runs once when scrolling settles.
 */
export function CompanionDodge() {
  const pathname = usePathname()
  useEffect(() => {
    const root = document.documentElement
    let last = window.scrollY, idle: number | undefined, frame = 0
    // What sits right under her? Sample a few points of the launcher and look beneath it.
    const UNDER = 'a[href], button, input, textarea, select, [role="button"], [data-companion-avoid]'
    const check = () => {
      frame = 0
      const row = document.querySelector<HTMLElement>('.gracie-launcher-row')
      const box = row?.getBoundingClientRect()
      if (!row || !box || !box.width) { root.removeAttribute('data-companion-yield'); return }
      const points: [number, number][] = [[.5, .5], [.1, .1], [.5, .1], [.9, .1], [.1, .5], [.9, .5], [.1, .9], [.5, .9], [.9, .9]].map(([x, y]) => [box.left + box.width * x, box.top + box.height * y])
      const hit = points.some(([x, y]) => document.elementsFromPoint(x, y).some((el) => !row.contains(el) && !el.closest('.gracie-companion') && !!el.closest(UNDER)))
      root.toggleAttribute('data-companion-yield', hit)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(check) }
    const onScroll = () => {
      const y = window.scrollY
      if (y > last + 4) root.setAttribute('data-scrolling-down', '')
      else if (y < last - 4) root.removeAttribute('data-scrolling-down')
      last = y
      window.clearTimeout(idle)
      idle = window.setTimeout(() => { root.removeAttribute('data-scrolling-down'); schedule() }, 650)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    schedule()
    const settle = window.setTimeout(schedule, 1200) // after fonts, images and reveals settle
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', schedule)
      window.clearTimeout(idle); window.clearTimeout(settle); cancelAnimationFrame(frame)
      root.removeAttribute('data-companion-yield'); root.removeAttribute('data-scrolling-down')
    }
  }, [pathname])
  return null
}
