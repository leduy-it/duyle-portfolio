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


export default function HomePage() {
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profile).replace(/</g, '\\u003c') }} /><HomeView /></>
}
