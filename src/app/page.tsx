import { HomeView } from '@/components/home/home-view'

const profile = {
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  '@id': 'https://duyle.me/#webpage',
  url: 'https://duyle.me/',
  mainEntity: {
    '@type': 'Person',
    '@id': 'https://duyle.me/#person',
    name: 'Lê Văn Duy',
    alternateName: ['Le Van Duy', 'Duy Le', 'Michael Le', 'duyle'],
    jobTitle: 'AI Engineer',
    email: 'levduyit@gmail.com',
    url: 'https://duyle.me/',
    sameAs: ['https://github.com/leduy-it', 'https://www.linkedin.com/in/leduy-it/', 'https://www.instagram.com/leduy.py/', 'https://www.facebook.com/duyekko'],
  },
}

const article = {
  '@context': 'https://schema.org',
  '@type': 'ScholarlyArticle',
  name: 'Cộng tác giữa con người và trí tuệ nhân tạo: Phân tích tổng hợp đa ngành',
  url: 'https://jabes.ueh.edu.vn/Home/SearchArticle?article_Id=6b00591d-9202-4832-8977-507b4968814d',
  datePublished: '2026-09',
  author: [
    { '@type': 'Person', name: 'Ngô Minh Vũ' },
    { '@type': 'Person', '@id': 'https://duyle.me/#person', name: 'Lê Văn Duy' },
    { '@type': 'Person', name: 'Nguyễn Thế Huy' },
    { '@type': 'Person', name: 'Vương Thúy Ngọc' },
  ],
  isPartOf: { '@type': 'Periodical', name: 'Journal of Asian Business and Economic Studies', alternateName: 'Tạp chí Nghiên cứu Kinh tế và Kinh doanh Châu Á' },
}

export default function HomePage() {
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(article).replace(/</g, '\\u003c') }} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profile).replace(/</g, '\\u003c') }} /><HomeView /></>
}
