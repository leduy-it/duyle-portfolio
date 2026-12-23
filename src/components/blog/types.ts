export interface ChartMeta {
  id: string
  filename: string
  filename_vi?: string
  alt_en?: string
  alt_vi?: string
  read_en?: string
  read_vi?: string
  caption_en?: string
  caption_vi?: string
}

export interface Reference {
  key: string
  title: string
  authors: string
  year: number | string
  venue?: string
  url?: string
  note_en?: string
  note_vi?: string
}

/** What the list needs to show a post. */
export interface BlogPostSummary {
  title: string
  title_vi?: string
  slug: string
  date: string
  excerpt: string
  excerpt_vi?: string
  image?: string
  imageAlt?: string
  imageAlt_vi?: string
  tags?: string[]
  readingMinutes?: number
  reader_en?: string
  reader_vi?: string
}

export interface BlogPost extends BlogPostSummary {
  content: string
  content_vi?: string
  charts?: ChartMeta[]
  references?: Reference[]
  view_en?: string
  view_vi?: string
  key_takeaways_en?: string[]
  key_takeaways_vi?: string[]
}
