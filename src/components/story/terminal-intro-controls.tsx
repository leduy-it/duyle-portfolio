'use client'

import { useEffect } from 'react'

/** Marks the intro as seen for this session and lets any tap or key skip it. */
export function TerminalIntroControls() {
  useEffect(() => {
    const intro = document.querySelector<HTMLElement>('.terminal-intro')
    if (!intro || document.documentElement.dataset.intro === 'seen') return
    try { sessionStorage.setItem('gracie-intro', '1') } catch { /* private mode: plays every load */ }
    const skip = () => { intro.dataset.skip = 'true'; cleanup() }
    const onKey = (event: KeyboardEvent) => { if (!event.metaKey && !event.ctrlKey) skip() }
    const cleanup = () => {
      intro.removeEventListener('pointerdown', skip)
      window.removeEventListener('keydown', onKey)
    }
    intro.addEventListener('pointerdown', skip)
    window.addEventListener('keydown', onKey)
    const done = window.setTimeout(cleanup, 3200)
    return () => { window.clearTimeout(done); cleanup() }
  }, [])
  return null
}
