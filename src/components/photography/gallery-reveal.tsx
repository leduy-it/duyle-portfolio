'use client'

import type { Transition } from 'motion/react'
import type { HTMLAttributes, ReactNode } from 'react'

export const APPLE_EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const
export const APPLE_EASE_OUT_QUART = [0.25, 1, 0.5, 1] as const
export const SOFT_SPRING: Transition = {
  type: 'spring',
  stiffness: 140,
  damping: 22,
}
interface GalleryRevealProps extends HTMLAttributes<HTMLDivElement> {
  /** Kept for the old API. */
  index?: number
  /** Kept for the old API. */
  amount?: number | 'some' | 'all'
  children: ReactNode
  /** Seconds. */
  delay?: number
  /** Kept for the old API. */
  once?: boolean
}

/** Card rise-in on scroll, through the site-wide ScrollUnfold observer. */
export function GalleryReveal({ children, delay = 0, index: _index, amount: _amount, once: _once, ...rest }: GalleryRevealProps) {
  return <div data-unfold="" data-unfold-delay={Math.round(delay * 1000)} {...rest}>{children}</div>
}
