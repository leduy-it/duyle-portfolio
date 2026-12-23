import { plainText, type Block } from './parse-post'

/** Links to every `##` heading: one line that opens on a phone, a plain list on wider screens. */
export function PostContents({ blocks, label }: { blocks: Block[]; label: string }) {
  const sections = blocks.filter((block) => block.kind === 'h2')
  if (sections.length < 2) return null

  const list = (
    <ol>
      {sections.map((section, index) => (
        <li key={section.id}>
          <a href={`#${section.id}`}>
            <span aria-hidden="true">{index + 1}</span>
            <span>{plainText(section.content)}</span>
          </a>
        </li>
      ))}
    </ol>
  )
  return (
    <nav className="post-contents" aria-label={label}>
      <details>
        <summary>{label} ({sections.length})</summary>
        {list}
      </details>
      <div className="post-contents-wide">
        <p className="text-[rgb(var(--text-primary))]">{label}</p>
        {list}
      </div>
    </nav>
  )
}
