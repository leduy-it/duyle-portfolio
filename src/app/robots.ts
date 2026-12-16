import type { MetadataRoute } from 'next'
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/admin'] }, sitemap: 'https://duyle.me/sitemap.xml', host: 'https://duyle.me' }
}
