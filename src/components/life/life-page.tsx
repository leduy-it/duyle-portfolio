'use client'

import { facebookHighlightCollections } from '@/data/facebook-highlights'
import Image from 'next/image'
import Link from 'next/link'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { Fragment, useEffect, useRef, useState } from 'react'
import { lifeHighlights, lifeStories, type LifeHighlight, type LifeStory } from '@/data/life-stories'
import { trackLifeAction } from '@/lib/tracking/life-client'
import { useLocale } from '@/lib/i18n'
import styles from './life-page.module.css'
import { PixelGracie } from '@/components/motion/pixel-gracie'

const words = {
  en: {
    eyebrow: 'THE PERSONAL ARCHIVE / 2021 — NOW',
    title: 'Life, in frames.',
    intro: 'Little days, places, and passing thoughts. A visual diary that keeps growing alongside the work.',
    start: 'Scroll through the days',
    index: 'THE TIMELINE',
    indexTitle: 'The days between everything else.',
    indexBody: 'Photos and short moments, newest first. Videos play here with their original sound.',
    watch: 'Watch on Facebook',
    source: 'Open original post',
    storyNote: 'Saved here with its original sound.',
    highlights: 'THE HIGHLIGHTS',
    highlightsTitle: 'A few moments that stayed.',
    highlightsBody: 'Pinned moments and scenery stories. Photos and videos play here; original sound is kept when available. Choose a saved moment below.',
    sound: 'Sound on',
    social: 'More in the moment',
    socialBody: 'Follow along where the days happen first.',
    back: 'Back to the portfolio',
    video: 'VIDEO STORY',
  },
  vi: {
    eyebrow: 'NHẬT KÝ CÁ NHÂN / 2021 — NAY',
    title: 'Cuộc sống qua khung hình.',
    intro: 'Những ngày bình thường, nơi đã đi qua và suy nghĩ thoáng chốc. Một nhật ký hình ảnh lớn dần cùng công việc.',
    start: 'Cuộn qua từng ngày',
    index: 'DÒNG THỜI GIAN',
    indexTitle: 'Những ngày giữa mọi hành trình.',
    indexBody: 'Ảnh và khoảnh khắc ngắn, mới nhất ở trên. Video phát ngay tại đây cùng âm thanh gốc.',
    watch: 'Xem trên Facebook',
    source: 'Mở bài đăng gốc',
    storyNote: 'Đã lưu ở đây cùng âm thanh gốc.',
    highlights: 'HIGHLIGHT',
    highlightsTitle: 'Vài khoảnh khắc còn ở lại.',
    highlightsBody: 'Khoảnh khắc đã ghim và story cảnh. Xem ảnh, phát video ngay tại đây; giữ âm thanh gốc khi có. Chọn một khoảnh khắc đã lưu bên dưới.',
    sound: 'Bật tiếng',
    social: 'Theo dõi những ngày tiếp theo',
    socialBody: 'Gặp nhau ở nơi những khoảnh khắc xuất hiện đầu tiên.',
    back: 'Về trang portfolio',
    video: 'VIDEO STORY',
  },
} as const

function SavedVideo({ src, poster, label, targetId, className }: {
  src: string; poster: string; label: string; targetId: string; className?: string
}) {
  const video = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState(false)
  const [failed, setFailed] = useState(false)
  const { locale } = useLocale()
  return <>
    <video ref={video} className={className} src={src} poster={poster} controls playsInline preload="none" aria-label={label}
      onPlay={() => { setStarted(true); setFailed(false); trackLifeAction('life_video_play', targetId) }}
      onEnded={() => trackLifeAction('life_video_complete', targetId)} />
    {!started && <button type="button" className={styles.videoStart} aria-label={`${locale === 'vi' ? 'Phát story' : 'Play story'}: ${label}`}
      onClick={() => { setFailed(false); video.current?.play().catch(() => setFailed(true)) }}><span aria-hidden="true">▶</span></button>}
    {failed && <span role="status" className={styles.videoError}>{locale === 'vi' ? 'Chưa phát được. Thử lại nhé.' : 'Unable to play. Please try again.'}</span>}
  </>
}

function SlicedMedia({ story }: { story: LifeStory }) {
  const ref = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 90%', 'start 25%'] })
  const topX = useTransform(scrollYProgress, [0, 0.55, 1], [-44, 0, 0])
  const middleX = useTransform(scrollYProgress, [0, 0.55, 1], [48, 0, 0])
  const bottomX = useTransform(scrollYProgress, [0, 0.55, 1], [-28, 0, 0])
  const slicesOpacity = useTransform(scrollYProgress, [0, 0.52, 0.8], [1, 1, 0])

  if (!story.image || !story.imageAlt) return null

  return (
    <div ref={ref} className={styles.photoStage}>
      <div className={styles.photoBackdrop} style={{ backgroundImage: `url(${story.image})` }} aria-hidden="true" />
      <div className={styles.photoFull}>
        {story.kind === 'video' && story.video ? (
          <SavedVideo className={styles.localVideo} src={story.video} poster={story.image} label={story.imageAlt} targetId={story.id} />
        ) : (
          <Image src={story.image} alt={story.imageAlt} fill sizes="(max-width: 780px) 100vw, 58vw" />
        )}
      </div>
      {!reducedMotion && [topX, middleX, bottomX].map((x, index) => (
        <motion.div
          key={index}
          aria-hidden="true"
          className={styles.photoSlice}
          style={{ x, opacity: slicesOpacity, clipPath: `inset(${index * 33.333}% 0 ${100 - (index + 1) * 33.333}% 0)` }}
        >
          <Image src={story.image!} alt="" fill sizes="(max-width: 780px) 100vw, 58vw" />
        </motion.div>
      ))}
      <span className={styles.frameCorner} aria-hidden="true" />
    </div>
  )
}

/** Stories grouped into chapters by year, newest first, keeping their original order and index. */
const chapters = lifeStories.reduce<{ year: string; stories: { story: LifeStory; index: number }[] }[]>((out, story, index) => {
  const year = story.date.slice(0, 4)
  const last = out[out.length - 1]
  if (last?.year === year) last.stories.push({ story, index })
  else out.push({ year, stories: [{ story, index }] })
  return out
}, [])
const pad = (n: number) => String(n).padStart(2, '0')

/** Gracie walks down the timeline rail with the reader: she walks while you scroll, rests when you stop,
 *  and carries a small compass (story number, total, year). DOM attributes only while scrolling. */
function LifeGuide({ active, locale }: { active: number; locale: 'en' | 'vi' }) {
  const track = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let last = window.scrollY
    let timer: number | undefined
    const onScroll = () => {
      const node = track.current
      if (!node) return
      const y = window.scrollY
      if (Math.abs(y - last) < 2) return
      node.dataset.moving = y > last ? 'down' : 'up'
      last = y
      window.clearTimeout(timer)
      timer = window.setTimeout(() => { delete node.dataset.moving }, 220)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); window.clearTimeout(timer) }
  }, [])
  const story = lifeStories[active]
  return (
    <div ref={track} className={styles.guideTrack} aria-hidden="true">
      <div className={styles.guide}>
        <span className={styles.guideWalk}><PixelGracie strip="walk" /></span>
        <span className={styles.guideRest}><PixelGracie strip="idle" /></span>
        {story && <span className={styles.guideCompass} key={story.id}>
          <span><b>{pad(active + 1)}</b><i>/{pad(lifeStories.length)}</i></span>
          <small>{story.date.slice(0, 4)}</small>
        </span>}
      </div>
      {story && <span className={styles.guideChip} key={`chip-${story.id}`}>
        <b>{pad(active + 1)}/{pad(lifeStories.length)}</b> {story.date.slice(0, 4)} · {story.title[locale]}
      </span>}
    </div>
  )
}

/** The timeline owns the active story, so moving between stories never re-renders the rest of the page. */
function LifeTimeline({ locale }: { locale: 'en' | 'vi' }) {
  const [active, setActive] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  // The rail fills down to the story Gracie has reached.
  useEffect(() => {
    const node = root.current
    const row = node?.querySelectorAll<HTMLElement>('[data-life-entry]')[active]
    if (node && row) node.style.setProperty('--rail-fill', `${row.offsetTop + 13}px`)
  }, [active])
  // While Gracie guides the story, the floating companion steps aside.
  useEffect(() => {
    const node = root.current
    if (!node) return
    const io = new IntersectionObserver(([entry]) => document.documentElement.toggleAttribute('data-gracie-guiding', entry.isIntersecting), { rootMargin: '-35% 0px -35% 0px' })
    io.observe(node)
    return () => { io.disconnect(); document.documentElement.removeAttribute('data-gracie-guiding') }
  }, [])
  const moments = (n: number) => locale === 'vi' ? `${n} khoảnh khắc` : `${n} ${n === 1 ? 'moment' : 'moments'}`
  return (
    <div ref={root} className={styles.timeline}>
      <LifeGuide active={active} locale={locale} />
      {chapters.map((chapter) => (
        <Fragment key={chapter.year}>
          <div className={styles.chapter} data-chapter={chapter.year}>
            <div className={styles.railCell}><span className={styles.chapterNode} aria-hidden="true" /></div>
            <div className={styles.chapterLabel}>
              <span data-unfold>{chapter.year}</span>
              <small data-unfold>{moments(chapter.stories.length)}</small>
            </div>
          </div>
          {chapter.stories.map(({ story, index }) => <StoryRow story={story} index={index} locale={locale} active={index === active} onReach={setActive} key={story.id} />)}
        </Fragment>
      ))}
    </div>
  )
}

function StoryRow({ story, index, locale, active, onReach }: { story: LifeStory; index: number; locale: 'en' | 'vi'; active: boolean; onReach: (index: number) => void }) {
  const copy = words[locale]
  const rowRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const node = rowRef.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        trackLifeAction('life_story_view', story.id)
        observer.disconnect()
      }
    }, { threshold: 0.35 })
    observer.observe(node)
    // A thin band across the middle of the screen decides which story Gracie is standing at.
    const reach = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) onReach(index) }, { rootMargin: '-45% 0px -50% 0px' })
    reach.observe(node)
    return () => { observer.disconnect(); reach.disconnect() }
  }, [story.id, index, onReach])
  return (
    <article ref={rowRef} className={styles.storyRow} data-life-entry data-active={active || undefined} id={story.id}>
      <div className={styles.railCell}>
        <span className={styles.railNumber}>{String(index + 1).padStart(2, '0')}</span>
        <span className={styles.railDot} aria-hidden="true" />
      </div>
      <div className={styles.storyContent}>
        <div className={styles.storyMeta} data-unfold>
          <time dateTime={story.date}>{story.displayDate}</time>
          <span>{story.source}</span>
        </div>
        <h3 data-unfold>{story.title[locale]}</h3>
        <p data-unfold>{story.summary[locale]}</p>
        {story.kind === 'photo' || story.kind === 'video' ? (
          <SlicedMedia story={story} />
        ) : (
          <a data-unfold="frame" className={styles.videoFrame} href={story.sourceUrl} target="_blank" rel="noopener noreferrer" aria-label={`${copy.watch}: ${story.title[locale]}`}>
            <span className={styles.videoOrnament} aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /></span>
            <span className={styles.videoPlay} aria-hidden="true">▶</span>
            <span className={styles.videoLabel}>{copy.video} <span>↗</span></span>
          </a>
        )}
        {story.attachments?.map(item => <figure data-unfold="frame" className={styles.attachment} key={item.image}>
          <Image src={item.image} alt={item.alt} width={800} height={566} sizes="(max-width: 780px) 85vw, 520px" />
        </figure>)}
        <div className={`${styles.storyFooter} tap-row`}>
          {story.kind === 'video' ? <small>{copy.storyNote}</small> : (
            <a href={story.sourceUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackLifeAction('life_source_click', story.id)}>
              {story.kind === 'external-video' ? copy.watch : copy.source} <span aria-hidden="true">↗</span>
            </a>
          )}
          {story.kind === 'external-video' && <small>{copy.storyNote}</small>}
        </div>
      </div>
    </article>
  )
}

function HighlightCard({ item, locale }: { item: LifeHighlight; locale: 'en' | 'vi' }) {
  return (
    <article className={styles.highlightCard} style={{maxWidth: item.width ? Math.min(300, item.width / 2) : undefined}} data-highlight id={item.id}>
      <div data-unfold="frame" className={styles.highlightMedia} style={item.width && item.height ? {aspectRatio: `${item.width} / ${item.height}`} : undefined}>
        {item.video ? <SavedVideo src={item.video} poster={item.poster} label={`${item.title[locale]} — ${item.source}`} targetId={item.id} /> : <a href={item.poster} target="_blank" rel="noopener noreferrer" aria-label={item.title[locale]}><Image src={item.poster} alt={item.title[locale]} width={item.width || 480} height={item.height || 852} sizes="(max-width: 768px) 240px, 300px" /></a>}
      </div>
      <div className={styles.highlightInfo}>
        <span>{item.source} / {item.collection || ''} / {item.date || (locale === 'vi' ? 'Chưa xác minh ngày' : 'Date unverified')}</span>
        <h3>{item.title[locale]}</h3>
        {item.audio !== 'original' && <small>{locale === 'vi' ? 'Bản lưu hiện có không có âm thanh.' : 'The available archive has no audio.'}</small>}
      </div>
    </article>
  )
}

export function LifePage() {
  const { locale } = useLocale()
  const copy = words[locale]

  return (
    <div className={styles.lifePage}>
      <section className={styles.hero} aria-labelledby="life-title">
        <div className={styles.heroBackdrop} aria-hidden="true" />
        <div className={styles.heroImage}>
          <Image src="/images/life/instagram-leaf-portrait-2021.jpg" alt="Duy holding a leaf in a black-and-white portrait" fill priority sizes="(max-width: 780px) 100vw, 50vw" />
        </div>
        <div className={styles.heroVeil} aria-hidden="true" />
        <div className={styles.heroInner}>
          <p className={styles.eyebrow}><span aria-hidden="true">✳</span> {copy.eyebrow}</p>
          <h1 id="life-title">{copy.title}</h1>
          <p className={styles.heroIntro}>{copy.intro}</p>
          <nav className={styles.archiveNav} aria-label={locale === 'vi' ? 'Mở nhanh kho lưu trữ' : 'Archive shortcuts'}>
            <a href="#timeline" className={styles.startLink}><PixelGracie strip="wave" size={26} /> {copy.start}</a>
            <a href="#highlights">{locale === 'vi' ? 'Highlight đã lưu' : 'Saved highlights'} ↓</a>
            <a href="#facebook-collections">Facebook · 3 {locale === 'vi' ? 'bộ' : 'collections'}</a>
            <a href="#fb-laptop-2023">2023 · {locale === 'vi' ? 'Bên laptop' : 'At the laptop'}</a>
          </nav>
        </div>
        <div className={styles.heroIndex} aria-hidden="true"><span>LEDUY.PY</span><span>01 / LIFE</span></div>
      </section>

      <section className={styles.timelineSection} id="timeline" aria-labelledby="timeline-title">
        <div className={styles.sectionIntro}>
          <p className={styles.eyebrow}>{copy.index}</p>
          <h2 id="timeline-title">{copy.indexTitle}</h2>
          <p>{copy.indexBody}</p>
        </div>
        <LifeTimeline locale={locale} />
      </section>

      <section id="highlights" className={styles.highlightsSection} aria-labelledby="highlights-title">
        <div className={styles.highlightsIntro}>
          <p className={styles.eyebrow}>{copy.highlights}</p>
          <h2 id="highlights-title">{copy.highlightsTitle}</h2>
          <p>{copy.highlightsBody}</p>
          <span className={styles.soundLabel}>♫ {copy.sound}</span>
        </div>
        <div className={styles.highlightTrack}>
          {lifeHighlights.map(item => <HighlightCard item={item} locale={locale} key={item.id} />)}
        </div>
      </section>

      <section className={styles.timelineSection} id="facebook-collections" aria-labelledby="facebook-collections-title">
        <div className={styles.sectionIntro}>
          <p className={styles.eyebrow}>FACEBOOK / HIGHLIGHTS</p>
          <h2 id="facebook-collections-title">{locale === 'vi' ? 'Những bộ story đã ghim.' : 'The pinned collections.'}</h2>
          <p>{locale === 'vi' ? 'Ba bộ, mười bốn khoảnh khắc. Mười ba thẻ đã lưu tại đây; story quán cà phê đang được bổ sung.' : 'Three collections, fourteen moments. Thirteen cards are saved here; the café story is being added.'}</p>
        </div>
        <div className="mx-auto max-w-6xl space-y-14 px-6">
          {facebookHighlightCollections.map(collection=><article key={collection.id} className="border-t border-[rgb(var(--border))] pt-5" data-fb-collection={collection.id}>
            <h3 className="mb-5 text-xl font-medium">{collection.title} <span className="text-xs text-[rgb(var(--text-muted))]">/ {collection.items.length}</span></h3>
            <ol className={styles.collectionGrid}>{collection.items.map((item,index)=><li key={item.id} data-fb-highlight={item.id} id={item.id} data-unfold={item.image ? undefined : ''}>
              {item.image ? <HighlightCard locale={locale} item={{id:`media-${item.id}`,date:item.date || '',source:'Facebook',sourceUrl:collection.sourceUrl,title:item.title,poster:item.image,video:item.video,width:item.width,height:item.height,audio:item.audio,collection:item.savedFrom === 'Instagram' ? `${collection.title} · IG archive` : collection.title}} /> : <p className="text-sm"><span className="mr-2 text-xs tabular-nums text-[rgb(var(--text-muted))]">{String(index+1).padStart(2,'0')}</span>{item.title[locale]}</p>}
              {item.archiveStatus === 'needs-original' && <small className="text-[rgb(var(--text-muted))]">{locale === 'vi' ? 'Video sẽ được bổ sung' : 'Video coming to the archive'}</small>}
            </li>)}</ol>
          </article>)}
        </div>
      </section>

      <section id="profile-archive" className={styles.timelineSection} aria-labelledby="profile-archive-title">
        <div className={styles.sectionIntro}>
          <p className={styles.eyebrow}>{locale === 'vi' ? 'ẢNH HỒ SƠ' : 'PROFILE ARCHIVE'}</p>
          <h2 id="profile-archive-title">{locale === 'vi' ? 'Một vài phiên bản của mình.' : 'A few versions of me.'}</h2>
          <p>{locale === 'vi' ? 'Những ảnh đại diện đã lưu, ngay cả khi ảnh trên mạng xã hội thay đổi.' : 'Profile photos kept here, even when the social avatar changes.'}</p>
        </div>
        <div className="mx-auto grid max-w-2xl grid-cols-2 gap-6 px-6">
          {[{image:'/images/profile/telegram-leduyai-2026.jpg',source:'Telegram @leduyAI',size:320},{image:'/images/life/linkedin-portrait.jpeg',source:'LinkedIn',size:400}].map(item=><figure key={item.source} className="text-center" data-unfold="frame">
            <Image src={item.image} width={item.size} height={item.size} sizes="(max-width: 600px) 40vw, 256px" alt={`${locale === 'vi' ? 'Duy' : 'Michael Le'} — ${item.source}`} className="mx-auto aspect-square w-full max-w-40 rounded-2xl object-cover" />
            <figcaption className="mt-3 text-xs text-[rgb(var(--text-muted))]">{item.source}</figcaption>
          </figure>)}
        </div>
      </section>

      <section className={styles.outro} data-unfold>
        <div>
          <Image className={styles.outroPortrait} src="/images/life/linkedin-portrait.jpeg" width={64} height={64} alt="Duy at a lakeside" />
          <p className={styles.eyebrow}>KEEP IN TOUCH</p>
          <h2>{copy.social}</h2>
          <p>{copy.socialBody}</p>
        </div>
        <div className={styles.socials}>
          <a href="https://www.instagram.com/leduy.py/" target="_blank" rel="noopener noreferrer">Instagram <span>↗</span></a>
          <a href="https://fb.com/duyekko" target="_blank" rel="noopener noreferrer">Facebook <span>↗</span></a>
          <a href="https://www.linkedin.com/in/leduy-it/" target="_blank" rel="noopener noreferrer">LinkedIn <span>↗</span></a>
        </div>
      </section>
      <div className={`${styles.back} tap-row`}><Link href="/">← {copy.back}</Link></div>
    </div>
  )
}
