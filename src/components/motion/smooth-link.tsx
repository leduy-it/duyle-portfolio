'use client'

import Link, { type LinkProps } from 'next/link'
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react'

type SmoothLinkProps = Omit<ComponentPropsWithoutRef<'a'>, keyof LinkProps | 'href'> & LinkProps & { children: ReactNode }

/** PageTransition owns route motion; one layer avoids competing page snapshots. */
export const SmoothLink = forwardRef<HTMLAnchorElement, SmoothLinkProps>(function SmoothLink(
  { children, ...props }, ref
) {
  return <Link ref={ref} {...props}>{children}</Link>
})
