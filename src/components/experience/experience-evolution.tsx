'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import Link from 'next/link'
import experience from '@/data/experience.json'
import { useLocale } from '@/lib/i18n'
import { PixelGracie } from '@/components/motion/pixel-gracie'
import './experience-evolution.css'

const AWARDS = new Set(['zalo-ai-challenge', 'soict-hackathon', 'hcmc-dost-award'])
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** Months counted from January of year 0, so spans can be compared and measured. */
type Month = number
const toMonth = (year: number, month: number): Month => year * 12 + month

/** Reads "Mon YYYY", "YYYY" or "Present". A bare year has no month. */
function readPoint(text: string) {
  const year = Number(text.match(/20\d\d/)?.[0] ?? NaN)
  if (!Number.isFinite(year)) return null
  const month = MONTHS.indexOf(text.trim().slice(0, 3).toLowerCase())
  return { year, month: month < 0 ? null : month }
}

type Role = { slug: string; title: string; company: string; from: Month; to: Month | null; label: string }
type Award = { slug: string; title: string; company: string; at: Month; exact: boolean; label: string }

const roles: Role[] = []
const awards: Award[] = []
for (const e of experience) {
  if (e.slug === 'whats-next' || !e.dates) continue
  const [startText, endText] = e.dates.split(/\s[–-]\s/)
  const start = readPoint(startText)
  if (!start) continue
  if (AWARDS.has(e.slug)) {
    // A bare year sits in the middle of that year, labelled with the year only.
    const exact = start.month !== null
    awards.push({ slug: e.slug, title: e.title, company: e.company, at: toMonth(start.year, exact ? start.month! : 5.5), exact, label: startText })
    continue
  }
  const end = endText && !/present/i.test(endText) ? readPoint(endText) : null
  roles.push({
    slug: e.slug, title: e.title, company: e.company,
    from: toMonth(start.year, start.month ?? 0),
    to: end ? toMonth(end.year, end.month ?? 11) : null,
    label: e.dates,
  })
}
roles.sort((a, b) => a.from - b.from)
awards.sort((a, b) => a.at - b.at)

/** The last month the data itself reaches; "Present" runs at least this far. */
const dataEnd = Math.max(...roles.map((r) => r.to ?? r.from), ...awards.map((a) => Math.ceil(a.at)))
const firstYear = Math.floor(Math.min(...roles.map((r) => r.from), ...awards.map((a) => a.at)) / 12)

const noSubscribe = () => () => {}
const clientMonth = () => {
  const d = new Date()
  return Math.max(dataEnd, toMonth(d.getFullYear(), d.getMonth()))
}

function duration(months: number, vi: boolean) {
  const y = Math.floor(months / 12)
  const m = months % 12
  if (vi) return [y ? `${y} năm` : '', m ? `${m} tháng` : ''].filter(Boolean).join(' ')
  return [y ? `${y} yr` : '', m ? `${m} mo` : ''].filter(Boolean).join(' ')
}

/**
 * Evolution: a month-by-month axis from the first entry to now. Each role is a bar as long as it
 * lasted (start to end, or to now while it runs), each award a single mark. Built only from
 * experience.json; swipe or scroll sideways when it does not fit.
 */
export function ExperienceEvolution() {
  const { locale } = useLocale()
  const vi = locale === 'vi'
  // "Now" comes from the clock only in the browser; the server and hydration use the data's end.
  const now = useSyncExternalStore(noSubscribe, clientMonth, () => dataEnd)
  const nowAt = now + 1 // the end of the current month
  const lastYear = Math.floor(now / 12)
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i)
  const start = firstYear * 12
  // The axis ends at now, so a new year adds only the months that have passed.
  const total = nowAt - start
  const pct = (m: number) => `${((m - start) / total) * 100}%`

  // When the chart is wider than the screen, open it at "now"; older years are a swipe back.
  const track = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = track.current
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = el.scrollWidth
  }, [now])

  return (
    <section className="evo" aria-labelledby="evo-title" data-unfold="">
      <div className="evo-head">
        <p className="evo-kicker">{vi ? '01 / Hành trình' : '01 / Evolution'}</p>
        <h2 id="evo-title" className="evo-title">{years[0]} → {vi ? 'nay' : 'now'}</h2>
        <p className="evo-sub">
          {vi
            ? 'Mỗi thanh dài đúng bằng thời gian làm ở đó; mỗi giải là một mốc. Vuốt ngang để xem lại các năm, chạm để mở.'
            : 'Each bar runs as long as the role did; each award is a single mark. Swipe sideways through the years; tap to open.'}
        </p>
      </div>
      <div ref={track} className="evo-track" tabIndex={0} aria-label={vi ? 'Dòng thời gian theo tháng' : 'Timeline by month'}>
        <div className="evo-chart" style={{ '--months': total, '--year-w': `${(12 / total) * 100}%` } as React.CSSProperties}>
          <ol className="evo-axis" aria-hidden="true" style={{ gridTemplateColumns: years.map((y) => `${Math.min(12, nowAt - y * 12)}fr`).join(' ') }}>
            {years.map((year) => <li key={year}>{year}</li>)}
          </ol>

          <ol className="evo-roles" aria-label={vi ? 'Công việc' : 'Roles'}>
            {roles.map((r) => {
              const end = r.to === null ? nowAt : r.to + 1
              const months = Math.round(end - r.from)
              const running = r.to === null
              return (
                <li key={r.slug} className="evo-role" style={{ '--from': pct(r.from), '--len-n': months / total } as React.CSSProperties}>
                  <Link href={`/experience/${r.slug}`} className="evo-role-link" data-running={running || undefined}>
                    <span className="evo-role-text">
                      <span className="evo-meta">
                        {r.label.replace(/Present/i, vi ? 'Nay' : 'Present')} · {duration(months, vi)}
                      </span>
                      <span className="evo-stop-title">{r.title}</span>
                      <span className="evo-company">{r.company}</span>
                    </span>
                    <span className="evo-bar" aria-hidden="true">
                      {running ? <PixelGracie strip="walk-e" className="evo-gracie" size={30} /> : null}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ol>

          <ol className="evo-awards" aria-label={vi ? 'Giải thưởng' : 'Awards'}>
            {awards.map((a, i) => {
              // Marks near the right edge hang their label to the left so it stays on the chart, and
              // neighbours alternate between two rows so their labels never meet.
              const flip = (a.at - start) / total > 0.7
              return (
                <li key={a.slug} className="evo-award" data-flip={flip || undefined} style={{ '--at': pct(a.at + (a.exact ? 0.5 : 0)), '--lane': i % 2 } as React.CSSProperties}>
                  <Link href={`/experience/${a.slug}`} className="evo-award-link">
                    <span className="evo-dot" aria-hidden="true" />
                    <span className="evo-meta">{vi ? 'Giải thưởng' : 'Award'} · {a.label}</span>
                    <span className="evo-stop-title">{a.title}</span>
                    <span className="evo-company">{a.company}</span>
                  </Link>
                </li>
              )
            })}
          </ol>

          <span className="evo-now" style={{ '--at': pct(nowAt) } as React.CSSProperties} aria-hidden="true">
            <span>{vi ? 'nay' : 'now'}</span>
          </span>
        </div>
      </div>
    </section>
  )
}
