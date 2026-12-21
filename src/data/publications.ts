export interface Publication {
  id: string
  title: string
  venue: string
  venueShort?: string
  publisher?: string
  detail: string
  detail_vi: string
  year: number
  status: 'published' | 'accepted'
  authors?: string[]
  url?: string
}

/** Source: CV (leduy-it/leduy-resume) and LinkedIn Publications, December 2026. */
export const publications: Publication[] = [
  {
    id: 'jabes-2026',
    title: 'Human–AI Collaboration: A Multidisciplinary Meta-Analysis',
    venue: 'Journal of Asian Business and Economic Studies',
    venueShort: 'JABES',
    publisher: 'UEH',
    detail: '37(9), 4–22 · September 2026',
    detail_vi: '37(9), 4–22 · tháng 9/2026',
    year: 2026,
    status: 'published',
    authors: ['Ngô Minh Vũ', 'Lê Văn Duy', 'Nguyễn Thế Huy', 'Vương Thúy Ngọc'],
    url: 'https://submit-jabes.ueh.edu.vn/index.php/jabes/en/article/view/1511',
  },
  {
    id: 'idt-credit-scoring',
    title:
      'Validation-First XAI for Cost-Sensitive Ensemble Credit Scoring: Evidence from Vietnamese Banking Sector',
    venue: 'Intelligent Decision Technologies',
    publisher: 'Sage',
    detail: 'Accepted for publication',
    detail_vi: 'Đã được chấp nhận đăng',
    year: 2026,
    status: 'accepted',
  },
]
