import experience from '@/data/experience.json'
import blogPosts from '@/data/blog-posts.json'
import films from '@/data/films.json'
import { arcadeGames } from '@/data/arcade-games'
import { lifeStories } from '@/data/life-stories'

/**
 * Gracie's one-line insight at the top of each chapter. Every number is counted from the site's
 * own data at build time, so a line can never claim more than the chapter shows.
 */
type Line = { en: string; vi: string }

const AWARDS = new Set(['zalo-ai-challenge', 'soict-hackathon', 'hcmc-dost-award'])
const year = (dates: string) => Number(dates.match(/20\d\d/)?.[0] ?? NaN)

const dated = experience.filter((e) => e.slug !== 'whats-next' && Number.isFinite(year(e.dates ?? '')))
const roles = dated.filter((e) => !AWARDS.has(e.slug))
const awards = dated.filter((e) => AWARDS.has(e.slug))
const firstYear = Math.min(...dated.map((e) => year(e.dates)))
const lifeYears = lifeStories.map((s) => Number(s.date.slice(0, 4))).filter(Number.isFinite)

export const STORY_INSIGHTS: Record<string, Line> = {
  '/experience': {
    en: `${roles.length} roles and ${awards.length} awards since ${firstYear}. Scroll the years first, then open any card.`,
    vi: `${roles.length} vị trí và ${awards.length} giải thưởng từ ${firstYear}. Lướt qua các năm trước, rồi mở thẻ nào cũng được.`,
  },
  '/blog': {
    en: `${blogPosts.length} long-form notes. Take your time with them.`,
    vi: `${blogPosts.length} bài viết dài. Cứ đọc từ từ.`,
  },
  '/life': {
    en: `${lifeStories.length} small stories, ${Math.min(...lifeYears)} to ${Math.max(...lifeYears)}. I walk beside them as you scroll.`,
    vi: `${lifeStories.length} câu chuyện nhỏ, từ ${Math.min(...lifeYears)} đến ${Math.max(...lifeYears)}. Bạn cuộn, mình đi cạnh.`,
  },
  '/movie': {
    en: `${films.length} films on the wall, each picked by Duy.`,
    vi: `${films.length} bộ phim trên tường, phim nào cũng do Duy chọn.`,
  },
  '/pets': {
    en: 'Hatch an egg and raise your own crew here. I am one of the pets too.',
    vi: 'Ở đây bạn ấp trứng và nuôi đàn thú cưng của riêng mình. Mình cũng là một bé trong đó.',
  },
  '/arcade': {
    en: `${arcadeGames.length} small games, no account needed. Pick one and I will cheer.`,
    vi: `${arcadeGames.length} trò chơi nhỏ, không cần tài khoản. Chọn một trò, mình cổ vũ.`,
  },
}
