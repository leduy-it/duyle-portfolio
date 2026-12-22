'use client'

import { validChatSources, type ChatSource } from '@/lib/chat/sources'
import { replyLanguage } from '@/lib/chat/language'
import Image from 'next/image'
import Link from 'next/link'
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { readMarkdown, type TextSpan } from '@/lib/chat/markdown'
import { currentWay } from '@/lib/chat/ways'
import { cardsFromReply, safeChatHref, type ChatCard } from '@/lib/chat/catalog'
import './rich-message.css'
import './chat-ink.css'

/** How long freshly written text keeps its ink effect before it becomes plain text. */
const INK_MS = 560
/** How long Gracie stays for her finishing flourish after the stream ends. */
const FLOURISH_MS = 720

type InkChunk = { start: number; end: number; born: number }

/**
 * Tracks the text that arrived in the last INK_MS as a few chunks (at most one per painted frame), so the
 * newest characters can be drawn as fresh ink while everything older is a single plain string.
 * The DOM never grows with the answer: old chunks fold back into plain text on the next render.
 */
function useInk(length: number, writing: boolean) {
  const [chunks, setChunks] = useState<InkChunk[]>([])
  const seen = useRef(length)
  // Runs before paint, so new text is never painted plain first.
  useLayoutEffect(() => {
    const previous = seen.current
    seen.current = length
    const now = performance.now()
    setChunks(list => {
      if (length < previous) return []
      const kept = list.filter(chunk => now - chunk.born < INK_MS)
      return writing && length > previous ? [...kept, { start: previous, end: length, born: now }] : kept
    })
  }, [length, writing])
  // After the last token, fold the remaining ink back once its animation has played.
  useEffect(() => {
    if (writing) return
    const timer = window.setTimeout(() => setChunks(list => (list.length ? [] : list)), INK_MS)
    return () => window.clearTimeout(timer)
  }, [writing])
  return chunks
}

/** Small Gracie at the writing head: follows the caret across lines and wraps, then signs off. */
function GracieWriter({ anchor, writing }: { anchor: RefObject<HTMLSpanElement | null>; writing: boolean }) {
  const self = useRef<HTMLSpanElement>(null)
  const [present, setPresent] = useState(writing)
  const [way, setWay] = useState(currentWay)
  if (writing && !present) { setPresent(true); setWay(currentWay()) }
  useEffect(() => {
    if (writing || !present) return
    const timer = window.setTimeout(() => setPresent(false), FLOURISH_MS)
    return () => window.clearTimeout(timer)
  }, [writing, present])
  // One read and one write per painted frame: place Gracie just right of the caret, inside the text column.
  useLayoutEffect(() => {
    const node = self.current, mark = anchor.current
    const host = node?.offsetParent as HTMLElement | null
    if (!node || !mark || !host || !writing) return
    const box = host.getBoundingClientRect(), caret = mark.getBoundingClientRect()
    const width = node.offsetWidth
    const x = Math.min(caret.right - box.left + 3, host.clientWidth - width)
    // Her ears stay below the line above. Under her there is no text yet.
    const y = caret.top - box.top - 2
    node.style.transform = `translate3d(${Math.max(0, x).toFixed(1)}px, ${y.toFixed(1)}px, 0)`
    node.dataset.placed = 'true'
  })
  if (!present) return null
  return <span ref={self} className="chat-writer" data-way={way} data-state={writing ? 'writing' : 'done'} aria-hidden="true"><i /></span>
}

export function ChatReplyText({ text, sources, onNavigate, trailing, writing = false, still = false }: {
  text: string; sources?: ChatSource[]; onNavigate?: (newTab?: boolean) => void; trailing?: ReactNode
  /** The reply is still streaming: draw fresh text as ink and let Gracie write it. */
  writing?: boolean
  /** Reduced motion: plain text, no Gracie at the caret. */
  still?: boolean
}) {
  const verified = validChatSources(sources)
  const clean = text.replace(/\[\[(?:card:)?[a-z0-9-]+\]\]/gi, '').replace(/\[\[[^\]]*$/, '')
  const animate = !still
  const ink = useInk(clean.length, writing && animate)
  const anchor = useRef<HTMLSpanElement>(null)
  const fresh = animate ? ink : []
  // Fresh ink is tracked by position in the source text, so a span is cut where a chunk begins or ends.
  const inked = ({ start, end }: TextSpan) => {
    const parts: ReactNode[] = []
    let cursor = start
    for (const chunk of fresh) {
      const from = Math.max(cursor, chunk.start), to = Math.min(end, chunk.end)
      if (to <= from) continue
      parts.push(clean.slice(cursor, from), <span className="chat-ink" key={`ink-${chunk.start}`}>{clean.slice(from, to)}</span>)
      cursor = to
    }
    parts.push(clean.slice(cursor, end))
    return parts
  }
  const drawn = (lines: TextSpan[][]) => lines.map((spans, line) => <Fragment key={line}>{line > 0 && '\n'}{spans.map(span => {
    let node: ReactNode = inked(span)
    if (span.code) node = <code>{node}</code>
    if (span.em) node = <em>{node}</em>
    if (span.strong) node = <strong>{node}</strong>
    const href = span.href === undefined ? undefined : safeChatHref(span.href) || verified.find(source => source.url === span.href)?.url
    return href ? <Link className="chat-inline-link" href={href} key={span.start} onClick={() => onNavigate?.()}>{node}</Link> : <Fragment key={span.start}>{node}</Fragment>
  })}</Fragment>)
  const blocks = readMarkdown(clean)
  // The caret and Gracie's anchor sit right after the last word, inside its block.
  const caret = <>{trailing}{animate && (writing || ink.length > 0) && <span ref={anchor} className="chat-ink-anchor" />}</>
  return <>{blocks.map((block, index) => {
    const last = index === blocks.length - 1
    if (!block.items) return <span className={`chat-block${block.type === 'h' ? ' chat-heading' : ''}`} key={index}>{drawn(block.lines)}{last && caret}</span>
    return <span className="chat-block chat-list" role="list" key={index}>{block.items.map((item, i) => <span className="chat-item" role="listitem" data-mark={item.value === undefined ? '•' : `${item.value}.`} data-inner={item.depth > 0 || undefined} key={i}><span>{drawn(item.lines)}{last && i === block.items.length - 1 && caret}</span></span>)}</span>
  })}{blocks.length === 0 && caret}{animate && <GracieWriter anchor={anchor} writing={writing} />}{verified.length > 0 && <span className="mt-3 block space-y-1 border-t border-[rgb(var(--border))] pt-2 text-xs" data-web-sources>{verified.map((source,index) => <a key={source.url} className="chat-inline-link block" href={source.url} target="_blank" rel="noopener noreferrer">[{index + 1}] {source.title} ↗</a>)}</span>}</>
}

export function ChatReplyCards({ text, question, vi, onNavigate, streaming = false }: {
  text: string; question?: string; vi: boolean; onNavigate?: (newTab?: boolean) => void; streaming?: boolean
}) {
  vi = question ? replyLanguage(question) === 'vi' : vi
  const cards = streaming ? [] : cardsFromReply(text, question)
  const [preview, setPreview] = useState<ChatCard | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (preview && dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [preview])
  if (!cards.length) return null
  return <div className="chat-cards" data-chat-cards>
    {cards.map(card => <article className="chat-card" key={card.id} data-chat-card={card.id}>
      {card.video ? <video className="chat-card-media" src={card.video} poster={card.image} controls playsInline preload="none" aria-label={card.title[vi ? 'vi' : 'en']} />
        : card.image ? <button type="button" className="chat-card-preview" onClick={() => setPreview(card)} aria-label={`${vi ? 'Xem ảnh' : 'Preview image'}: ${card.title[vi ? 'vi' : 'en']}`}>
          <Image className="chat-card-media" src={card.image} alt={card.title[vi ? 'vi' : 'en']} width={640} height={400} sizes="(max-width: 480px) 85vw, 350px" />
          <span aria-hidden="true">⤢</span>
        </button> : null}
      <div className="chat-card-body">
        <span className="chat-card-source">{card.source || card.category}</span>
        <h4>{card.title[vi ? 'vi' : 'en']}</h4>
        <p>{card.description[vi ? 'vi' : 'en']}</p>
        <div className="chat-card-actions">
          <Link href={card.href} onClick={() => onNavigate?.()}>{vi ? 'Khám phá' : 'Explore'} <span aria-hidden="true">→</span></Link>
          <Link href={card.href} target="_blank" rel="noopener noreferrer" onClick={() => onNavigate?.(true)} aria-label={`${vi ? 'Mở tab mới' : 'Open in new tab'}: ${card.title[vi ? 'vi' : 'en']}`} title={vi ? 'Mở tab mới' : 'Open in new tab'}>↗</Link>
        </div>
      </div>
    </article>)}
    {preview && <dialog ref={dialog} className="chat-media-dialog" aria-label={preview.title[vi ? 'vi' : 'en']} onClose={() => setPreview(null)} onClick={e => { if (e.target === e.currentTarget) dialog.current?.close() }}>
      <button type="button" onClick={() => dialog.current?.close()} aria-label={vi ? 'Đóng ảnh' : 'Close preview'}>×</button>
      <Image src={preview.image!} alt={preview.title[vi ? 'vi' : 'en']} width={1200} height={850} sizes="90vw" />
      <p>{preview.title[vi ? 'vi' : 'en']}</p>
    </dialog>}
  </div>
}
