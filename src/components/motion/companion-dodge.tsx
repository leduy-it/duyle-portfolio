'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/**
 * Keeps the floating companion out of the way, on every page and size:
 * - while the reader scrolls down it steps aside, and comes back when they stop or scroll up;
 * - at rest, if a link, a button, a field or anything marked `data-companion-avoid` lies under it, it shrinks
 *   into the corner, and steps out only when even the small size would cover something.
 * One passive scroll listener writing attributes on <html>; the check runs once when scrolling settles.
 */
export function CompanionDodge() {
  const pathname = usePathname()
  useEffect(() => {
    const root = document.documentElement
    let last = window.scrollY, idle: number | undefined, frame = 0
    // Anything you can press that overlaps her box makes her step aside.
    const UNDER = 'a[href], button, input, textarea, select, [role="button"], [data-companion-avoid]'
    // Her full-size box, measured while she is not shrunk (the tucked state changes the rect).
    let full: DOMRect | null = null
    const TUCK = 0.5
    const overlaps = (box: { left: number; right: number; top: number; bottom: number }) =>
      [...document.querySelectorAll<HTMLElement>(UNDER)].some((el) => {
        if (el.closest('.gracie-companion, header')) return false
        const r = el.getBoundingClientRect()
        const w = Math.min(r.right, box.right) - Math.max(r.left, box.left), h = Math.min(r.bottom, box.bottom) - Math.max(r.top, box.top)
        if (!r.width || w <= 0 || h <= 0) return false
        // A big card with one corner under her is still easy to press; a button, link or field is not.
        const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2
        const centreCovered = cx > box.left && cx < box.right && cy > box.top && cy < box.bottom
        if (!el.hasAttribute('data-companion-avoid') && !centreCovered && (w * h) / (r.width * r.height) < 0.25) return false
        const st = getComputedStyle(el)
        return st.visibility !== 'hidden' && parseFloat(st.opacity) > 0.1
      })
    const check = () => {
      frame = 0
      const row = document.querySelector<HTMLElement>('.gracie-launcher-row')
      if (!row) { root.removeAttribute('data-companion-yield'); return }
      if (!root.hasAttribute('data-companion-yield') && !root.hasAttribute('data-scrolling-down')) full = row.getBoundingClientRect()
      if (!full || !full.width) return
      if (!overlaps(full)) { root.removeAttribute('data-companion-yield'); return }
      // Tucked: the same corner, half the size. Only when even that would sit on a control does she step out.
      const tucked = { right: full.right, bottom: full.bottom, left: full.right - full.width * TUCK, top: full.bottom - full.height * TUCK }
      root.setAttribute('data-companion-yield', overlaps(tucked) ? 'hide' : 'tuck')
    }
    const onResize = () => { full = null; root.removeAttribute('data-companion-yield'); requestAnimationFrame(() => schedule()) }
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
    window.addEventListener('resize', onResize, { passive: true })
    schedule()
    const settle = window.setTimeout(schedule, 1200) // after fonts, images and reveals settle
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      window.clearTimeout(idle); window.clearTimeout(settle); cancelAnimationFrame(frame)
      root.removeAttribute('data-companion-yield'); root.removeAttribute('data-scrolling-down')
    }
  }, [pathname])
  return null
}
