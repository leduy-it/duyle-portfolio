'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { PixelGracie } from './pixel-gracie'

/**
 * Two pieces, both mounted once in the root layout:
 * - GracieBoot: server-rendered splash on a full load or reload. It fades itself out with CSS alone,
 *   never takes pointer events, and is skipped under reduced motion.
 * - GracieRouteBar: on an in-site link click, Gracie runs along a thin bar at the top until the new
 *   route renders. DOM attributes only, no React state per frame.
 */
export function GracieBoot() {
  return (
    <div className="gracie-boot" aria-hidden="true">
      <div className="gracie-boot-card">
        <span className="gracie-boot-runner"><PixelGracie strip="walk" size={56} /></span>
        <span className="gracie-boot-track"><i /></span>
        <span className="gracie-boot-label">leduy.py<b>_</b></span>
      </div>
    </div>
  )
}

function isInternalNavigation(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null
  const anchor = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
  if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return null
  const url = new URL(anchor.href, location.href)
  if (url.origin !== location.origin) return null
  if (url.pathname === location.pathname) return null
  return url.pathname
}

export function GracieRouteBar() {
  const pathname = usePathname()
  const bar = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const start = (event: MouseEvent) => {
      if (!isInternalNavigation(event) || !bar.current) return
      window.clearTimeout(timer.current)
      bar.current.dataset.state = 'loading'
      // Never leave the bar running if the navigation is cancelled.
      timer.current = window.setTimeout(() => { if (bar.current) bar.current.dataset.state = 'done' }, 8000)
    }
    document.addEventListener('click', start, true)
    return () => document.removeEventListener('click', start, true)
  }, [])

  useEffect(() => {
    const node = bar.current
    if (!node || node.dataset.state !== 'loading') return
    window.clearTimeout(timer.current)
    node.dataset.state = 'done'
    timer.current = window.setTimeout(() => { node.dataset.state = 'idle' }, 520)
  }, [pathname])

  return (
    <div ref={bar} className="gracie-route-bar" data-state="idle" aria-hidden="true">
      <div className="gracie-route-fill">
        <PixelGracie strip="walk" size={30} className="gracie-route-runner" />
      </div>
    </div>
  )
}
