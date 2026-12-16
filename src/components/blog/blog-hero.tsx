'use client'

import { useLocale } from '@/lib/i18n'
import { RESEARCH_EN, RESEARCH_VI } from '@/data/showcase-covers'
import { FeaturedCarousel } from '@/components/showcase/featured-carousel'

export default function BlogHero() {
  const { locale } = useLocale()
  return <FeaturedCarousel label={locale === 'vi' ? 'NGHIÊN CỨU / GHI CHÚ' : 'RESEARCH / FIELD NOTES'} items={locale === 'vi' ? RESEARCH_VI : RESEARCH_EN} />
}
