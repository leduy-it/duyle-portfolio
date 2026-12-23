import { Fragment } from 'react'
import type { Inline } from './parse-post'

/** Shows parsed text. React escapes every string, so nothing in a post becomes HTML. */
export function PostInline({ content }: { content: Inline[] }) {
  return content.map((node, index) => {
    if (node.kind === 'text') return <Fragment key={index}>{node.text}</Fragment>
    if (node.kind === 'code') return <code key={index} className="post-inline-code">{node.text}</code>
    if (node.kind === 'ref') return <a key={index} href={`#ref-${node.index}`} className="post-ref">[{node.index}]</a>
    const inner = <PostInline content={node.children} />
    if (node.kind === 'strong') return <strong key={index} className="post-inline-strong">{inner}</strong>
    if (node.kind === 'em') return <em key={index}>{inner}</em>
    return <a key={index} href={node.href} target="_blank" rel="noopener noreferrer" className="post-inline-link">{inner}</a>
  })
}
