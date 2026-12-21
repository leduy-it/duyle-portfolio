import type { Metadata } from 'next'
import { buildMetadataOg } from '@/lib/og-meta'

export const metadata: Metadata = buildMetadataOg({
  title: 'Experience — Duy Le | AI Engineer',
  description: 'Explore Duy Le’s work in AI engineering, document understanding and intelligent agents.',
  route: 'experience',
})

const article = {
  '@context': 'https://schema.org',
  '@type': 'ScholarlyArticle',
  name: 'Human–AI Collaboration: A Multidisciplinary Meta-Analysis',
  alternativeHeadline: 'Cộng tác giữa con người và trí tuệ nhân tạo: Phân tích tổng hợp đa ngành',
  url: 'https://submit-jabes.ueh.edu.vn/index.php/jabes/en/article/view/1511',
  datePublished: '2026-09',
  author: [
    { '@type': 'Person', name: 'Ngô Minh Vũ' },
    { '@type': 'Person', '@id': 'https://duyle.me/#person', name: 'Lê Văn Duy' },
    { '@type': 'Person', name: 'Nguyễn Thế Huy' },
    { '@type': 'Person', name: 'Vương Thúy Ngọc' },
  ],
  isPartOf: { '@type': 'Periodical', name: 'Journal of Asian Business and Economic Studies', alternateName: 'Tạp chí Nghiên cứu Kinh tế và Kinh doanh Châu Á' },
}

export default function ExperienceLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(article).replace(/</g, '\\u003c') }} />
      {children}
    </>
  )
}
