'use client'

import { useLocale } from '@/lib/i18n'
import { CINEMA_EN, CINEMA_VI } from '@/data/showcase-covers'
import { FeaturedCarousel } from '@/components/showcase/featured-carousel'

export default function PhotographyHero() {
  const { locale } = useLocale()
  return <FeaturedCarousel cinema label={locale === 'vi' ? 'ĐIỆN ẢNH' : 'CINEMA'} items={locale === 'vi' ? CINEMA_VI : CINEMA_EN} />
}
