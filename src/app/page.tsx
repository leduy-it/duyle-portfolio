import { HomeView } from '@/components/home/home-view'
import { StoryFlow } from '@/components/story/story-flow'
import ExperiencePage from '@/app/experience/page'
import BlogPage from '@/app/blog/page'
import LifePage from '@/app/life/page'
import CinemaPage from '@/app/movie/page'
import PetsPage from '@/app/pets/page'
import ArcadePage from '@/app/arcade/page'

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
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profile).replace(/</g, '\\u003c') }} /><StoryFlow chapters={[
    { href: '/', content: <HomeView /> },
    { href: '/experience', content: <ExperiencePage /> },
    { href: '/blog', content: <BlogPage /> },
    { href: '/life', content: <LifePage /> },
    { href: '/movie', content: <CinemaPage /> },
    { href: '/pets', content: <PetsPage /> },
    { href: '/arcade', content: <ArcadePage searchParams={Promise.resolve({})} /> },
  ]} /></>
}
