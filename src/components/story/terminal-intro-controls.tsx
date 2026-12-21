'use client'

import { useEffect } from 'react'

/** Marks the intro as seen for this session; any tap, scroll or key anywhere closes it. */
export function TerminalIntroControls() {
  useEffect(() => {
    const intro = document.querySelector<HTMLElement>('.terminal-intro')
    if (!intro || document.documentElement.dataset.intro === 'seen') return
    try { sessionStorage.setItem('gracie-intro', '1') } catch { /* private mode: plays every load */ }
    const skip = () => { intro.dataset.skip = 'true'; cleanup() }
    const onKey = (event: KeyboardEvent) => { if (!event.metaKey && !event.ctrlKey) skip() }
    const passive = { passive: true } as const
    const cleanup = () => {
      window.removeEventListener('pointerdown', skip)
      window.removeEventListener('wheel', skip)
      window.removeEventListener('touchmove', skip)
      window.removeEventListener('keydown', onKey)
    }
    window.addEventListener('pointerdown', skip, passive)
    window.addEventListener('wheel', skip, passive)
    window.addEventListener('touchmove', skip, passive)
    window.addEventListener('keydown', onKey)
    const done = window.setTimeout(cleanup, 3200)
    return () => { window.clearTimeout(done); cleanup() }
  }, [])
  return null
}
