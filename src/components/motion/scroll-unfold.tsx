'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import './gracie-motion.css'

/**
 * One observer for the whole site. Mark any element with `data-unfold` ("frame" opens like a shutter,
 * anything else rises in). Content stays visible by default: only elements still below the fold when
 * this runs are held back, so nothing in view ever blinks and nothing is stuck hidden without JS.
 * Elements entering together are staggered one after another; `data-unfold-delay` (ms) adds a fixed delay.
 */
export function ScrollUnfold() {
  const pathname = usePathname()

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const seen = new WeakSet<Element>()
    const observer = new IntersectionObserver((entries) => {
      let order = 0
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const el = entry.target as HTMLElement
        el.style.setProperty('--unfold-delay', `${Number(el.dataset.unfoldDelay || 0) + Math.min(order++, 6) * 110}ms`)
        el.dataset.unfoldState = 'shown'
        observer.unobserve(el)
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 })

    const scan = () => {
      const fold = window.innerHeight
      document.querySelectorAll<HTMLElement>('[data-unfold]').forEach((el) => {
        if (seen.has(el)) return
        seen.add(el)
        if (el.getBoundingClientRect().top < fold) return
        el.dataset.unfoldState = 'pending'
        observer.observe(el)
      })
    }

    // A fast scroll or an anchor jump can carry an element past the screen between two observer checks,
    // and a slow first load can delay the observer. When scrolling settles, show anything already reached.
    let settle: number | undefined
    const sweep = () => {
      window.clearTimeout(settle)
      settle = window.setTimeout(() => {
        document.querySelectorAll<HTMLElement>('[data-unfold-state="pending"]').forEach((el) => {
          // Above the screen, or on it but missed by the observer (slow first load): show now.
          if (el.getBoundingClientRect().top < window.innerHeight) { el.dataset.unfoldState = 'shown'; observer.unobserve(el) }
        })
      }, 160)
    }
    window.addEventListener('scroll', sweep, { passive: true })

    let frame = requestAnimationFrame(scan)
    const mutations = new MutationObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(scan)
    })
    const main = document.querySelector('main') ?? document.body
    mutations.observe(main, { childList: true, subtree: true })

    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(settle)
      window.removeEventListener('scroll', sweep)
      mutations.disconnect()
      observer.disconnect()
      // Anything still waiting is shown, so a fast route change can never leave it hidden.
      document.querySelectorAll<HTMLElement>('[data-unfold-state="pending"]').forEach((el) => { el.dataset.unfoldState = 'shown' })
    }
  }, [pathname])

  return null
}
