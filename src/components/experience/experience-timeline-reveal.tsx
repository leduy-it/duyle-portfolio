'use client'

import type { ReactNode } from 'react'

export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const
export const EASE_OUT_QUART = [0.25, 1, 0.5, 1] as const
export const SPRING_SOFT = {
  type: 'spring',
  stiffness: 140,
  damping: 22,
} as const

interface ExperienceRevealProps {
  children: ReactNode
  className?: string
  delay?: number
  x?: number
  y?: number
  duration?: number
  amount?: number
  index?: number
}

/** Rise-in on scroll, through the site-wide ScrollUnfold observer. Motion props are kept for the old API. */
export function ExperienceReveal({ children, className, delay = 0 }: ExperienceRevealProps) {
  return <div className={className} data-unfold="" data-unfold-delay={Math.round(delay * 1000)}>{children}</div>
}

interface ExperienceTimelineRevealProps {
  children: ReactNode
  className?: string
  delay?: number
  direction?: 'left' | 'right'
}

export function ExperienceTimelineReveal({
  children,
  className,
  delay = 0,
  direction = 'left',
}: ExperienceTimelineRevealProps) {
  return (
    <ExperienceReveal
      className={className}
      delay={delay}
      index={direction === 'right' ? 1 : 0}
    >
      {children}
    </ExperienceReveal>
  )
}
