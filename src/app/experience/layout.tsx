import type { Metadata } from 'next'
import { buildMetadataOg } from '@/lib/og-meta'

export const metadata: Metadata = buildMetadataOg({
  title: 'Experience — Duy Le | AI Engineer',
  description: 'Explore Duy Le’s work in AI engineering, document understanding and intelligent agents.',
  route: 'experience',
})

export default function ExperienceLayout({ children }: { children: React.ReactNode }) {
  return children
}
