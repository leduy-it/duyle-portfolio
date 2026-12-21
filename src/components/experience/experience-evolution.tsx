'use client'

import Link from 'next/link'
import experience from '@/data/experience.json'
import { useLocale } from '@/lib/i18n'
import { PixelGracie } from '@/components/motion/pixel-gracie'
import './experience-evolution.css'

const AWARDS = new Set(['zalo-ai-challenge', 'soict-hackathon', 'hcmc-dost-award'])
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

type Stop = { slug: string; title: string; company: string; year: number; month: number; label: string; kind: 'work' | 'award' }

/** Year and month of where an entry starts, read from its "Mon YYYY – …" dates. */
function start(dates: string) {
  const year = Number(dates.match(/20\d\d/)?.[0] ?? NaN)
  const month = MONTHS.indexOf(dates.slice(0, 3).toLowerCase())
  return { year, month: month < 0 ? 0 : month, label: dates.split(/\s[–-]\s/)[0] }
}

const stops: Stop[] = experience
  .filter((e) => e.slug !== 'whats-next' && e.dates)
  .map((e) => {
    const s = start(e.dates)
    return { slug: e.slug, title: e.title, company: e.company, year: s.year, month: s.month, label: s.label, kind: AWARDS.has(e.slug) ? 'award' as const : 'work' as const }
  })
  .filter((s) => Number.isFinite(s.year))
  .sort((a, b) => a.year - b.year || a.month - b.month)

const years = Array.from(new Set(stops.map((s) => s.year)))

/**
 * Evolution: every dated role and award on one line, year by year, built only from experience.json.
 * Swipe or drag it sideways on any screen; each stop opens its own card.
 */
export function ExperienceEvolution() {
  const { locale } = useLocale()
  const vi = locale === 'vi'
  return (
    <section className="evo" aria-labelledby="evo-title" data-unfold="">
      <div className="evo-head">
        <p className="evo-kicker">{vi ? '01 / Hành trình' : '01 / Evolution'}</p>
        <h2 id="evo-title" className="evo-title">{years[0]} → {years[years.length - 1]}</h2>
        <p className="evo-sub">{vi ? 'Mỗi năm một bước. Vuốt ngang để xem hết, chạm vào mốc để mở.' : 'One step a year. Swipe sideways to see it all; tap a stop to open it.'}</p>
      </div>
      <div className="evo-track" tabIndex={0} aria-label={vi ? 'Dòng thời gian theo năm' : 'Timeline by year'}>
        <ol className="evo-years">
          {years.map((year, i) => (
            <li key={year} className="evo-year">
              <span className="evo-year-label">{year}</span>
              <ol className="evo-stops">
                {stops.filter((s) => s.year === year).map((s) => (
                  <li key={s.slug} data-kind={s.kind}>
                    <Link href={`/experience/${s.slug}`} className="evo-stop">
                      <span className="evo-dot" aria-hidden="true" />
                      <span className="evo-meta">{s.kind === 'award' ? (vi ? 'Giải thưởng' : 'Award') : (vi ? 'Công việc' : 'Role')} · {s.label}</span>
                      <span className="evo-stop-title">{s.title}</span>
                      <span className="evo-company">{s.company}</span>
                    </Link>
                  </li>
                ))}
              </ol>
              {i === years.length - 1 ? <PixelGracie strip="writing" className="evo-gracie" size={44} /> : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
