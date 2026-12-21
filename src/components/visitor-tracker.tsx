'use client'

import { useEffect, useRef } from 'react'
import { actionTarget, trackAction } from '@/lib/tracking/action-client'
import { usePathname } from 'next/navigation'
import { storyFlow } from '@/lib/story-flow-store'

const ADMIN_FLAG_KEY = 'pf_admin_self'

function isAdminClient(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(ADMIN_FLAG_KEY) === '1'
  } catch {
    return false
  }
}

export function VisitorTracker() {
  const pathname = usePathname()
  const lastSentRef = useRef<{ key: string; at: number } | null>(null)
  const storyChapters = useRef(new Set<string>())

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (typeof navigator !== 'undefined' && navigator.doNotTrack === '1') return

    if (pathname.startsWith('/admin')) return
    const fullPath = pathname
    const now = Date.now()
    const last = lastSentRef.current
    if (last && last.key === fullPath && now - last.at < 1500) return
    // In the one-page story, scrolling back and forth over a chapter counts it once.
    if (storyFlow.get()) {
      if (storyChapters.current.has(fullPath)) return
      storyChapters.current.add(fullPath)
    } else storyChapters.current.clear()

    const headers: Record<string, string> = { 'content-type': 'application/json' }
    if (isAdminClient()) headers['x-admin-self'] = '1'

    const t = window.setTimeout(() => {
      lastSentRef.current = { key: fullPath, at: Date.now() }
      fetch('/api/track', {
        method: 'POST',
        headers,
        keepalive: true,
        body: JSON.stringify({
          path: fullPath,
          source: new URLSearchParams(window.location.search).get('utm_source'),
          medium: new URLSearchParams(window.location.search).get('utm_medium'),
          campaign: new URLSearchParams(window.location.search).get('utm_campaign'),
          referrer: typeof document !== 'undefined' ? document.referrer || null : null,
          screenWidth: window.innerWidth,
          screenHeight: window.innerHeight,
          locale: typeof navigator !== 'undefined' ? navigator.language || null : null,
          ts: new Date().toISOString(),
        }),
      }).catch(() => {
        /* swallow — analytics must never break the page */
      })
    }, 200)

    return () => window.clearTimeout(t)
  }, [pathname])

  useEffect(() => {
    if (pathname.startsWith('/admin')) return
    const clicked = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest('button,a,[role="button"],[data-track]') : null
      if (!target || target.closest('[data-no-track]') || target instanceof HTMLButtonElement && target.disabled) return
      const {targetId,details} = actionTarget(target)
      trackAction('ui_click',targetId,details)
    }
    document.addEventListener('click',clicked,true)
    return () => { document.removeEventListener('click',clicked,true) }
  },[pathname])
  return null
}

export function setAdminSelfFlag(on: boolean) {
  if (typeof window === 'undefined') return
  try {
    if (on) window.localStorage.setItem(ADMIN_FLAG_KEY, '1')
    else window.localStorage.removeItem(ADMIN_FLAG_KEY)
  } catch {
    /* ignore */
  }
}
