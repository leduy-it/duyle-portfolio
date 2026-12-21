/**
 * The site read as one story. Each top-level page is a chapter; reaching the end of one and
 * scrolling on opens the next. Order matches the header navigation.
 */
export interface StoryChapter {
  href: string
  /** Shell-style name shown in the terminal lines, e.g. `cd ~/experience`. */
  dir: string
  title: { en: string; vi: string }
  /** One plain sentence, so the terminal style never hides what the chapter is. */
  blurb: { en: string; vi: string }
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    href: '/',
    dir: '~',
    title: { en: 'About', vi: 'Giới thiệu' },
    blurb: { en: 'Who Duy is, and a chat with his agent.', vi: 'Duy là ai, và trò chuyện với trợ lý của Duy.' },
  },
  {
    href: '/experience',
    dir: '~/experience',
    title: { en: 'Experience', vi: 'Kinh nghiệm' },
    blurb: { en: 'Where he has worked, what he shipped, the awards and papers.', vi: 'Những nơi Duy đã làm, sản phẩm đã ship, giải thưởng và bài báo.' },
  },
  {
    href: '/blog',
    dir: '~/blog',
    title: { en: 'Writing & research', vi: 'Viết & nghiên cứu' },
    blurb: { en: 'Notes on agents, OCR and what he is learning.', vi: 'Ghi chép về agent, OCR và những gì Duy đang học.' },
  },
  {
    href: '/life',
    dir: '~/life',
    title: { en: 'Life', vi: 'Đời thường' },
    blurb: { en: 'Photos and small moments, year by year.', vi: 'Ảnh và những khoảnh khắc nhỏ, theo từng năm.' },
  },
  {
    href: '/movie',
    dir: '~/cinema',
    title: { en: 'Cinema', vi: 'Điện ảnh' },
    blurb: { en: 'The films he keeps coming back to.', vi: 'Những bộ phim Duy hay xem lại.' },
  },
  {
    href: '/pets',
    dir: '~/pets',
    title: { en: 'Pets', vi: 'Thú cưng' },
    blurb: { en: 'Gracie and the rest of the crew.', vi: 'Gracie và cả nhóm thú cưng.' },
  },
  {
    href: '/arcade',
    dir: '~/arcade',
    title: { en: 'Arcade', vi: 'Arcade' },
    blurb: { en: 'Small games to play before you go.', vi: 'Vài trò chơi nhỏ trước khi rời đi.' },
  },
]

export function chapterIndex(pathname: string): number {
  return STORY_CHAPTERS.findIndex((chapter) => chapter.href === pathname)
}
