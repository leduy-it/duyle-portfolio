'use client'

import { useId, useState, type ReactNode } from 'react'
import Link from 'next/link'
import experience from '@/data/experience.json'
import { publications } from '@/data/publications'
import { useLocale } from '@/lib/i18n'
import { PixelGracie, type PixelGracieStrip } from '@/components/motion/pixel-gracie'
import './experience-ledger.css'

/** Official logos, small accents beside a name (see public/images/logos/SOURCES.md). */
const LOGOS: Record<string, { src: string; alt: string }[]> = {
  growtrics: [{ src: '/images/logos/growtrics.svg', alt: 'Growtrics' }],
  smartpay: [{ src: '/images/logos/smartpay.webp', alt: 'SmartPay' }],
  'zalo-ai-challenge': [{ src: '/images/logos/zalo-ai-challenge.webp', alt: 'Zalo AI Challenge' }],
  'soict-hackathon': [{ src: '/images/logos/soict.webp', alt: 'SoICT' }, { src: '/images/logos/naver.webp', alt: 'NAVER' }],
  'hcmc-dost-award': [{ src: '/images/logos/hcmc-dost.webp', alt: 'HCMC Department of Science & Technology' }],
  'jabes-2026': [{ src: '/images/logos/jabes.webp', alt: 'JABES' }],
}

/** Cards with an animated picture (`<slug>-motion.webp`); the still is the reduced-motion fallback. */
const MOTION = new Set<string>(['growtrics', 'gmo-runsystem', 'smartpay', 'mlops-platform', 'zalo-ai-challenge', 'soict-hackathon', 'hcmc-dost-award'])

const AWARDS = ['zalo-ai-challenge', 'hcmc-dost-award', 'soict-hackathon']

let anchorTimer = 0

type Entry = (typeof experience)[number] & { missions_vi?: string[]; title_vi?: string; dates_vi?: string }
const bySlug = new Map((experience as Entry[]).map((e) => [e.slug, e]))

function Logos({ slug }: { slug: string }) {
  const logos = LOGOS[slug]
  if (!logos) return null
  return (
    <span className="ledger-logos">
      {logos.map((logo) => (
        // Plain img: tiny, fixed-height marks that never need resizing by the image service.
        // eslint-disable-next-line @next/next/no-img-element
        <img key={logo.src} src={logo.src} alt={logo.alt} className="ledger-logo" loading="lazy" decoding="async" />
      ))}
    </span>
  )
}

/**
 * One row of the ledger: a small pixel picture, the name and a tiny logo. Details stay closed until
 * the row is tapped; then they open in place (no overlay) with the large picture. The animated
 * picture loads only after the first open, and reduced motion keeps the still and skips the slide.
 */
function LedgerRow({ slug, thumb, kicker, title, org, children, art, artAlt }: {
  slug: string
  thumb: ReactNode
  kicker: string
  title: string
  org: string
  children: ReactNode
  art?: string
  artAlt: string
}) {
  const [open, setOpen] = useState(false)
  const [seen, setSeen] = useState(false)
  const panel = useId()
  const toggle = () => {
    // While the panel grows or shrinks, the browser's scroll anchoring would hold on to content
    // below it and scroll the page, moving the row away from the finger. Off during the slide.
    const root = document.documentElement
    root.style.overflowAnchor = 'none'
    window.clearTimeout(anchorTimer)
    anchorTimer = window.setTimeout(() => { root.style.overflowAnchor = '' }, 600)
    setOpen((o) => !o); setSeen(true)
  }
  return (
    <li className="ledger-row" data-open={open || undefined} data-slug={slug}>
      <button type="button" className="ledger-head" aria-expanded={open} aria-controls={panel} onClick={toggle}>
        <span className="ledger-thumb" aria-hidden="true">{thumb}</span>
        <span className="ledger-text">
          <span className="ledger-kicker">{kicker}</span>
          <span className="ledger-title">{title}</span>
          <span className="ledger-org"><Logos slug={slug} /><span>{org}</span></span>
        </span>
        <span className="ledger-chevron" aria-hidden="true" />
      </button>
      <div id={panel} className="ledger-panel" inert={!open}>
        <div className="ledger-panel-inner">
          <div className="ledger-body">
            {art && seen ? (
              <picture className="ledger-art">
                {MOTION.has(slug) ? <source media="(prefers-reduced-motion: reduce)" srcSet={art} /> : null}
                <img src={MOTION.has(slug) ? art.replace(/\.webp$/, '-motion.webp') : art} alt={artAlt} width={768} height={768} decoding="async" />
              </picture>
            ) : null}
            <div className="ledger-detail">{children}</div>
          </div>
        </div>
      </div>
    </li>
  )
}

function Still({ slug }: { slug: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/images/experience/art/${slug}.webp`} alt="" width={56} height={56} loading="lazy" decoding="async" />
}

function EntryDetail({ entry, vi, extra }: { entry: Entry; vi: boolean; extra?: ReactNode }) {
  const missions = (vi && entry.missions_vi?.length ? entry.missions_vi : entry.missions) ?? []
  return (
    <>
      {missions.length ? (
        <ul className="ledger-missions">
          {missions.map((m, i) => <li key={i}>{m}</li>)}
        </ul>
      ) : null}
      {extra}
      {entry.skills?.length ? (
        <p className="ledger-skills">{entry.skills.map((s) => <span key={s}>{s}</span>)}</p>
      ) : null}
      <Link href={`/experience/${entry.slug}`} className="ledger-link">
        {vi ? 'Mở log đầy đủ' : 'Open the full log'} <span aria-hidden="true">→</span>
      </Link>
    </>
  )
}

const pick = (entry: Entry, vi: boolean) => (vi && entry.title_vi ? entry.title_vi : entry.title)
const dates = (entry: Entry, vi: boolean) => (vi ? entry.dates.replace(/Present/i, 'Nay') : entry.dates)

/** Work: every role, newest first, each with its own picture. */
export function WorkLedger() {
  const { locale } = useLocale()
  const vi = locale === 'vi'
  const roles = (experience as Entry[]).filter((e) => e.slug !== 'whats-next' && !AWARDS.includes(e.slug))
  return (
    <section className="ledger" aria-labelledby="ledger-work">
      <p className="ledger-section-kicker">{vi ? '02 / Công việc' : '02 / Work'}</p>
      <h2 id="ledger-work" className="ledger-section-title">{vi ? 'Những nơi đã làm' : 'Where I have worked'}</h2>
      <p className="ledger-section-sub">{vi ? 'Chạm vào một dòng để mở chi tiết.' : 'Tap a row to open it.'}</p>
      <ol className="ledger-list">
        {roles.map((e) => (
          <LedgerRow
            key={e.slug}
            slug={e.slug}
            thumb={<Still slug={e.slug} />}
            kicker={`${vi ? 'Công việc' : 'Role'} · ${e.dates ? dates(e, vi) : vi ? 'Bảo mật' : 'Confidential'}`}
            title={pick(e, vi)}
            org={e.company}
            art={`/images/experience/art/${e.slug}.webp`}
            artAlt={vi ? `Tranh pixel: Gracie ở ${e.company}` : `Pixel picture: Gracie at ${e.company}`}
          >
            <EntryDetail
              entry={e}
              vi={vi}
              extra={e.slug === 'growtrics' ? (
                <p className="ledger-note">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/logos/talotrace.svg" alt="" className="ledger-note-mark" width={18} height={18} />
                  <span>
                    {vi ? (
                      <>Anh cũng tham gia <a href="https://talotrace.ai" target="_blank" rel="noopener noreferrer">Talotrace</a>, một sản phẩm con của Growtrics.</>
                    ) : (
                      <>I also worked on <a href="https://talotrace.ai" target="_blank" rel="noopener noreferrer">Talotrace</a>, a product of Growtrics.</>
                    )}
                  </span>
                </p>
              ) : null}
            />
          </LedgerRow>
        ))}
      </ol>
    </section>
  )
}

const PAPER_STRIP: Record<string, PixelGracieStrip> = { 'jabes-2026': 'writing', 'idt-credit-scoring': 'thinking' }

/** Publications & Awards: papers first, then awards, each opening in place. */
export function HonorsLedger() {
  const { locale } = useLocale()
  const vi = locale === 'vi'
  const awards = AWARDS.map((slug) => bySlug.get(slug)).filter((e): e is Entry => !!e)
  return (
    <section className="ledger" aria-labelledby="ledger-honors">
      <p className="ledger-section-kicker">{vi ? '03 / Bài báo & Giải thưởng' : '03 / Publications & Awards'}</p>
      <h2 id="ledger-honors" className="ledger-section-title">{vi ? 'Bài báo và giải thưởng' : 'Publications and awards'}</h2>
      <ol className="ledger-list">
        {publications.map((paper) => {
          const venue = paper.venueShort ? `${paper.venue} (${paper.venueShort})` : paper.venue
          return (
            <LedgerRow
              key={paper.id}
              slug={paper.id}
              thumb={<PixelGracie strip={PAPER_STRIP[paper.id] ?? 'thinking'} size={40} />}
              kicker={`${vi ? 'Bài báo' : 'Paper'} · ${paper.status === 'accepted' ? (vi ? 'Đã nhận đăng' : 'Accepted') : paper.year}`}
              title={paper.title}
              org={paper.publisher ? `${paper.venueShort ?? paper.venue} · ${paper.publisher}` : paper.venue}
              artAlt=""
            >
              <p className="ledger-meta"><em>{venue}</em>{paper.publisher ? `, ${paper.publisher}` : ''} · {vi ? paper.detail_vi : paper.detail}</p>
              {paper.authors ? (
                <p className="ledger-authors">
                  {paper.authors.map((name, i) => (
                    <span key={name}>{i > 0 ? ', ' : ''}{name === 'Lê Văn Duy' ? <strong>{name}</strong> : name}</span>
                  ))}
                </p>
              ) : null}
              {paper.note ? <p className="ledger-note-plain">{vi ? paper.note_vi : paper.note}</p> : null}
              {paper.url ? (
                <a className="ledger-link" href={paper.url} target="_blank" rel="noopener noreferrer">
                  {paper.doi ? `DOI ${paper.doi}` : vi ? 'Đọc bài' : 'Read the paper'} <span aria-hidden="true">↗</span>
                </a>
              ) : null}
            </LedgerRow>
          )
        })}
        {awards.map((e) => (
          <LedgerRow
            key={e.slug}
            slug={e.slug}
            thumb={<Still slug={e.slug} />}
            kicker={`${vi ? 'Giải thưởng' : 'Award'} · ${dates(e, vi)}`}
            title={pick(e, vi)}
            org={e.company}
            art={`/images/experience/art/${e.slug}.webp`}
            artAlt={vi ? `Tranh pixel: ${e.title}` : `Pixel picture: ${e.title}`}
          >
            <EntryDetail entry={e} vi={vi} />
          </LedgerRow>
        ))}
      </ol>
    </section>
  )
}
