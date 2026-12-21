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
  doi?: string
  note?: string
  note_vi?: string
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
    url: 'https://doi.org/10.24311/jabes/2026.37.9.1',
    doi: '10.24311/jabes/2026.37.9.1',
    note: 'Second of four authors. The original paper is in Vietnamese.',
    note_vi: 'Tác giả thứ 2/4. Bản gốc viết bằng tiếng Việt.',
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
