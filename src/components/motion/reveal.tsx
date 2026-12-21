import { Children, type ReactNode } from 'react'

type RevealProps = {
  children: ReactNode
  className?: string
  /** Seconds, kept for the old API. */
  delay?: number
  /** Kept for the old API; reveals always play once. */
  once?: boolean
  /** Seconds between children; each child rises in on its own. */
  staggerChildren?: number
  /** Kept for the old API; the site-wide observer decides when an element is in view. */
  threshold?: number
}

/** Rise-in on scroll, through the site-wide ScrollUnfold observer (no per-element JS). */
export function Reveal({ children, className, delay = 0, staggerChildren = 0 }: RevealProps) {
  if (staggerChildren > 0 && Children.count(children) > 1) {
    return (
      <div className={className}>
        {Children.map(children, (child, index) => (
          <div data-unfold="" data-unfold-delay={Math.round((delay + staggerChildren * (index % 6)) * 1000)}>{child}</div>
        ))}
      </div>
    )
  }
  return <div className={className} data-unfold="" data-unfold-delay={Math.round(delay * 1000)}>{children}</div>
}
