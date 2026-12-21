'use client'

import { useSyncExternalStore } from 'react'

/**
 * While the full-scroll story is on screen, the URL follows the chapter being read (history.replaceState),
 * so usePathname changes without a navigation. Anything keyed by the pathname (the page transition) reads
 * the flow's root here instead, so the story is never torn down and rebuilt while scrolling.
 */
let flowRoot: string | null = null
const listeners = new Set<() => void>()

export const storyFlow = {
  set(root: string | null) {
    if (flowRoot === root) return
    flowRoot = root
    if (typeof document !== 'undefined') {
      if (root) document.documentElement.setAttribute('data-story-flow', '')
      else document.documentElement.removeAttribute('data-story-flow')
    }
    listeners.forEach((listener) => listener())
  },
  get: () => flowRoot,
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  },
}

export function useStoryFlowRoot(): string | null {
  return useSyncExternalStore(storyFlow.subscribe, storyFlow.get, () => null)
}
