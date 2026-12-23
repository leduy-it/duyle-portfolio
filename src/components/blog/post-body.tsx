import dynamic from 'next/dynamic'
import type { Locale } from '@/lib/i18n'
import type { LocaleKey } from '@/data/i18n-strings'
import { parseInline, plainText, safeHref, viewPosition, type Block, type Inline } from './parse-post'
import { PostInline } from './post-inline'
import type { BlogPost, ChartMeta, Reference } from './types'

const AgenticGateVisual = dynamic(() => import('./agentic-gate-visual'), { ssr: false })

type Translate = (key: LocaleKey) => string
type Reveal = { 'data-prose-reveal': true; 'data-reveal-index': number }

interface Props {
  post: BlogPost
  blocks: Block[]
  locale: Locale
  t: Translate
}

/** The text of a post, block by block, with the author's view between two of them. */
export function PostBody({ post, blocks, locale, t }: Props) {
  const view = (locale === 'vi' && post.view_vi) || post.view_en
  const viewAt = viewPosition(blocks)
  const viewNode = view ? <PostView key="view" text={view} label={t('blog.view')} index={viewAt} /> : null

  return (
    <>
      {blocks.map((block, index) => {
        const reveal: Reveal = { 'data-prose-reveal': true, 'data-reveal-index': index }
        const node = renderBlock(block, index, reveal, { post, locale, t })
        return index === viewAt ? [viewNode, node] : node
      })}
      {viewAt === blocks.length ? viewNode : null}
    </>
  )
}

function renderBlock(block: Block, key: number, reveal: Reveal, { post, locale, t }: Omit<Props, 'blocks'>) {
  switch (block.kind) {
    case 'p':
      return <p key={key} {...reveal}><PostInline content={block.content} /></p>
    case 'h2':
      return <h2 key={key} id={block.id} {...reveal}><PostInline content={block.content} /></h2>
    case 'h3':
      return <h3 key={key} {...reveal}><PostInline content={block.content} /></h3>
    case 'quote':
      return <blockquote key={key} {...reveal}><PostInline content={block.content} /></blockquote>
    case 'list': {
      const items = block.items.map((item, index) => <li key={index}><PostInline content={item} /></li>)
      return block.ordered
        ? <ol key={key} start={block.start} {...reveal}>{items}</ol>
        : <ul key={key} {...reveal}>{items}</ul>
    }
    case 'table':
      return <PostTable key={key} head={block.head} rows={block.rows} label={t('blog.table')} reveal={reveal} />
    case 'code':
      return (
        <div key={key} className="post-scroll" role="region" aria-label={`${t('blog.code')} ${block.language}`.trim()} tabIndex={0} {...reveal}>
          <pre><code>{block.text}</code></pre>
        </div>
      )
    case 'chart': {
      const meta = post.charts?.find(({ id }) => id === block.id)
      return meta ? <PostFigure key={key} slug={post.slug} meta={meta} isDiagram={block.isDiagram} locale={locale} t={t} reveal={reveal} /> : null
    }
    case 'agentic-gates':
      return <AgenticGateVisual key={key} />
    case 'references':
      return post.references?.length ? <PostReferences key={key} references={post.references} locale={locale} label={t('blog.references')} reveal={reveal} /> : null
  }
}

function PostTable({ head, rows, label, reveal }: { head: Inline[][]; rows: Inline[][][]; label: string; reveal: Reveal }) {
  // Each column is at least as wide as its text, up to a limit. With three or more columns the limit is lower,
  // so the last one is still in view on a phone. Long text wraps and short numbers stay whole.
  const limit = head.length > 2 ? 10 : 14
  const widths = head.map((cell, column) => Math.min(limit, Math.max(...[cell, ...rows.map((row) => row[column])].map((content) => plainText(content).length))))
  return (
    <div className="post-scroll" role="region" aria-label={`${label}: ${head.map(plainText).filter(Boolean).join(', ')}`} tabIndex={0} {...reveal}>
      <table>
        <thead>
          <tr>{head.map((cell, column) => <th key={column} scope="col" style={{ minWidth: `${widths[column]}ch` }}><PostInline content={cell} /></th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>{row.map((cell, column) => <td key={column}><PostInline content={cell} /></td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function PostFigure({ slug, meta, isDiagram, locale, t, reveal }: { slug: string; meta: ChartMeta; isDiagram: boolean; locale: Locale; t: Translate; reveal: Reveal }) {
  const vi = locale === 'vi'
  const file = (vi && meta.filename_vi) || meta.filename
  const alt = (vi && meta.alt_vi) || meta.alt_en || meta.id
  const read = (vi && meta.read_vi) || meta.read_en
  const caption = (vi && meta.caption_vi) || meta.caption_en
  return (
    <figure className="post-figure" {...reveal}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/images/blog/charts/${slug}/${file}`} alt={alt} loading="lazy" />
      {read || caption ? (
        <figcaption>
          {read ? <p className="post-figure-read"><b>{t('blog.howToRead')}</b> <PostInline content={parseInline(read)} /></p> : null}
          {caption ? (
            <p className="post-figure-source">
              <span className="mr-2 text-[rgb(var(--accent))]">{t(isDiagram ? 'blog.figure' : 'blog.chart')} ·</span>
              <PostInline content={parseInline(caption)} />
            </p>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  )
}

function PostView({ text, label, index }: { text: string; label: string; index: number }) {
  return (
    <aside className="post-view" aria-label={label} data-prose-reveal data-reveal-index={index}>
      <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-[rgb(var(--accent))]">{label}</p>
      <blockquote><PostInline content={parseInline(text)} /></blockquote>
    </aside>
  )
}

function PostReferences({ references, locale, label, reveal }: { references: Reference[]; locale: Locale; label: string; reveal: Reveal }) {
  return (
    <section className="post-references" {...reveal}>
      <h2 className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-[rgb(var(--accent))]">{label}</h2>
      <ol className="space-y-4 text-sm leading-relaxed text-[rgb(var(--text-secondary))]">
        {references.map((reference, index) => {
          const note = (locale === 'vi' && reference.note_vi) || reference.note_en
          const href = safeHref(reference.url)
          return (
            <li key={reference.key} id={`ref-${index + 1}`} className="measure flex gap-3">
              <span className="w-7 shrink-0 text-[rgb(var(--text-muted))]">[{index + 1}]</span>
              <span className="min-w-0 flex-1">
                <span className="text-[rgb(var(--text-primary))]">{reference.authors}</span>{' '}
                <span className="text-[rgb(var(--text-muted))]">({reference.year}).</span>{' '}
                {href
                  ? <a href={href} target="_blank" rel="noopener noreferrer" className="post-inline-link">{reference.title}</a>
                  : <span className="text-[rgb(var(--text-primary))]">{reference.title}</span>}
                {reference.venue ? <span className="text-[rgb(var(--text-muted))]"> · {reference.venue}</span> : null}
                {note ? <span className="mt-1 block text-[0.8125rem] text-[rgb(var(--text-muted))]">{note}</span> : null}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
