import type { MetadataRoute } from 'next'
import posts from '@/data/blog-posts.json'
import experience from '@/data/experience.json'
import films from '@/data/films.json'

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['', '/experience', '/blog', '/movie', '/life', '/pets', '/arcade',
    ...posts.map(({ slug }) => `/blog/${encodeURIComponent(slug)}`),
    ...experience.map(({ slug }) => `/experience/${encodeURIComponent(slug)}`),
    ...films.map(({ slug }) => `/movie/${encodeURIComponent(slug)}`)]
  return paths.map((path) => ({ url: `https://duyle.me${path}` }))
}
