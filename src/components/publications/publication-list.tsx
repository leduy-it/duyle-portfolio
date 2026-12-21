'use client'

import { publications } from '@/data/publications'
import { useLocale } from '@/lib/i18n'

interface PublicationListProps {
  headingId: string
  heading?: string
  className?: string
}

export function PublicationList({ headingId, heading = 'Publications', className = '' }: PublicationListProps) {
  const { locale } = useLocale()

  return (
    <section data-unfold aria-labelledby={headingId} className={className}>
      <h2 id={headingId} className="font-mono text-xs uppercase tracking-[0.22em] text-[rgb(var(--accent))]">
        {heading}
      </h2>
      <ol className="mt-4 space-y-5">
        {publications.map((paper) => {
          const venue = paper.venueShort ? `${paper.venue} (${paper.venueShort})` : paper.venue
          const by = paper.publisher ? `${venue}, ${paper.publisher}` : venue
          return (
            <li key={paper.id} className="measure border-l-2 border-[rgb(var(--accent)/0.5)] pl-4">
              <p className="text-sm font-semibold leading-snug text-[rgb(var(--text-primary))] sm:text-base">
                {paper.url ? (
                  <a className="hover:text-[rgb(var(--accent))] hover:underline" href={paper.url} target="_blank" rel="noopener noreferrer">
                    {paper.title}
                  </a>
                ) : (
                  paper.title
                )}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[rgb(var(--text-secondary))] sm:text-sm">
                <span className="italic">{by}</span> · {locale === 'vi' ? paper.detail_vi : paper.detail}
              </p>
              {paper.authors ? (
                <p className="mt-1 text-xs leading-relaxed text-[rgb(var(--text-muted))]">
                  {paper.authors.map((name, index) => (
                    <span key={name}>
                      {index > 0 ? ', ' : ''}
                      {name === 'Lê Văn Duy' ? <strong className="font-semibold text-[rgb(var(--text-secondary))]">{name}</strong> : name}
                    </span>
                  ))}
                </p>
              ) : null}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
