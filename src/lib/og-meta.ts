export function ogImageForRoute(
  route:
    | 'home'
    | 'experience'
    | 'blog'
    | 'cinema'
    | 'experience-detail'
    | 'blog-detail'
    | 'cinema-detail'
): string {
  return `/og/${route}.png`
}

export function buildMetadataOg(args: {
  title: string
  description: string
  route:
    | 'home'
    | 'experience'
    | 'blog'
    | 'cinema'
    | 'experience-detail'
    | 'blog-detail'
    | 'cinema-detail'
  url?: string
}) {
  const defaultPaths: Partial<Record<typeof args.route, string>> = { home: '/', experience: '/experience', blog: '/blog', cinema: '/movie' }
  const url = args.url ?? defaultPaths[args.route]
  return {
    ...(url ? { alternates: { canonical: url } } : {}),
    title: args.title,
    description: args.description,
    openGraph: {
      title: args.title,
      description: args.description,
      type: 'website',
      url,
      images: [
        {
          url: ogImageForRoute(args.route),
          width: 1200,
          height: 630,
          alt: args.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: args.title,
      description: args.description,
      images: [ogImageForRoute(args.route)],
    },
  }
}
