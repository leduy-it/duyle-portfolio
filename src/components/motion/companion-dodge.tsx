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
    // Anything you can press that overlaps her box makes her step aside.
    const UNDER = 'a[href], button, input, textarea, select, [role="button"], [data-companion-avoid]'
    const check = () => {
      frame = 0
      const row = document.querySelector<HTMLElement>('.gracie-launcher-row')
      const box = row?.getBoundingClientRect()
      if (!row || !box || !box.width) { root.removeAttribute('data-companion-yield'); return }
      const hit = [...document.querySelectorAll<HTMLElement>(UNDER)].some((el) => {
        if (el.closest('.gracie-companion, header')) return false
        const r = el.getBoundingClientRect()
        if (!r.width || r.left >= box.right || r.right <= box.left || r.top >= box.bottom || r.bottom <= box.top) return false
        const st = getComputedStyle(el)
        return st.visibility !== 'hidden' && parseFloat(st.opacity) > 0.1
      })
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
