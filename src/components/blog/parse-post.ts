// Reads the text of a blog post. The format is described in docs/blog-guide.md.
// It returns plain data, never HTML, so a post cannot add markup of its own.

export type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'strong'; children: Inline[] }
  | { kind: 'em'; children: Inline[] }
  | { kind: 'link'; href: string; children: Inline[] }
  | { kind: 'ref'; index: number }

export type Block =
  | { kind: 'p'; content: Inline[] }
  | { kind: 'h2'; id: string; content: Inline[] }
  | { kind: 'h3'; content: Inline[] }
  | { kind: 'list'; ordered: boolean; start: number; items: Inline[][] }
  | { kind: 'quote'; content: Inline[] }
  | { kind: 'table'; head: Inline[][]; rows: Inline[][][] }
  | { kind: 'code'; language: string; text: string }
  | { kind: 'chart'; id: string; isDiagram: boolean }
  | { kind: 'agentic-gates' }
  | { kind: 'references' }

const ANCHOR = /^\[\[(CHART|DIAGRAM|REFERENCES|AGENTIC-GATES)(?::([a-z0-9-]+))?\]\]$/i
const FENCE = /^```([\w+#-]*)$/
const BULLET = /^- +/
const NUMBER = /^(\d{1,3})\. +/
const QUOTE = /^>(?: +|$)/
const TABLE_RULE = /^\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)*\|?$/
// One level of brackets is allowed inside an address, as in /wiki/Recall_(measure).
const LINK = /\[([^[\]\n]+)\]\((https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\)/iy
const REF = /\[(\d{1,3})\]/y
const WORD = /[\p{L}\p{N}]/u

/** The address when it is a valid http(s) URL, otherwise undefined. */
export function safeHref(url: string | undefined): string | undefined {
  if (!url || !/^https?:\/\//i.test(url)) return undefined
  try {
    return new URL(url).href
  } catch {
    return undefined
  }
}

/** Where the emphasis opened at `from` ends, or -1 when it does not end. */
function closeOf(text: string, mark: string, from: number): number {
  if (/^(\s|$)/.test(text.slice(from, from + 1))) return -1
  for (let i = from; i < text.length; i++) {
    if (text[i] === '`') {
      const end = text.indexOf('`', i + 1)
      if (end > 0) i = end
      continue
    }
    if (text[i] !== '*') continue
    let run = 1
    while (text[i + run] === '*') run++
    // `***` can close one mark inside another, so the outer mark takes the last stars.
    const fits = run === mark.length || run === 3
    const at = i + run - mark.length
    if (fits && at > from && !/\s/.test(text[i - 1]) && (mark === '**' || !WORD.test(text[i + run] ?? ''))) return at
    i += run - 1
  }
  return -1
}

/** Reads bold, italics, code, links and `[n]`. `references` is how many references `[n]` may point at. */
export function parseInline(text: string, references = 0): Inline[] {
  const out: Inline[] = []
  let plain = ''
  const push = (node: Inline) => {
    if (plain) out.push({ kind: 'text', text: plain })
    plain = ''
    out.push(node)
  }

  for (let i = 0; i < text.length; ) {
    const char = text[i]
    if (char === '`') {
      const end = text.indexOf('`', i + 1)
      if (end > i + 1) {
        push({ kind: 'code', text: text.slice(i + 1, end) })
        i = end + 1
        continue
      }
    }
    if (char === '*') {
      const mark = text[i + 1] === '*' ? '**' : '*'
      const from = i + mark.length
      const end = mark === '*' && WORD.test(text[i - 1] ?? '') ? -1 : closeOf(text, mark, from)
      if (end > from) {
        push({ kind: mark === '**' ? 'strong' : 'em', children: parseInline(text.slice(from, end), references) })
        i = end + mark.length
      } else {
        plain += mark
        i = from
      }
      continue
    }
    if (char === '[') {
      LINK.lastIndex = REF.lastIndex = i
      const link = LINK.exec(text)
      const href = safeHref(link?.[2])
      if (link && href) {
        push({ kind: 'link', href, children: parseInline(link[1]) })
        i += link[0].length
        continue
      }
      const ref = REF.exec(text)
      const index = Number(ref?.[1])
      if (ref && index >= 1 && index <= references) {
        push({ kind: 'ref', index })
        i += ref[0].length
        continue
      }
    }
    plain += char
    i++
  }
  if (plain) out.push({ kind: 'text', text: plain })
  return out
}

/** The words of a line without its marks or reference numbers. */
export function plainText(content: Inline[]): string {
  return content
    .map((node) => (node.kind === 'ref' ? '' : 'children' in node ? plainText(node.children) : node.text))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Where the author's view is shown as a pull quote: before the middle `##` heading.
 * Posts often end on the same thought, so a quote at the end would say it twice in a row.
 * A post with fewer than four sections shows it before the references, or last.
 */
export function viewPosition(blocks: Block[]): number {
  const sections = blocks.flatMap((block, index) => (block.kind === 'h2' ? [index] : []))
  if (sections.length >= 4) return sections[Math.floor(sections.length / 2)]
  const references = blocks.findIndex((block) => block.kind === 'references')
  return references < 0 ? blocks.length : references
}

/** Splits a table row. A bar inside `code` or written `\|` stays in its cell. */
function cells(line: string): string[] {
  const row = line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '')
  const parts = row.match(/(?:`[^`]*`|\\\||[^|])+|(?<=\||^)(?=\||$)/g) ?? []
  return parts.map((cell) => cell.replace(/\\\|/g, '|').trim())
}

export function parsePost(content: string, referenceCount = 0): Block[] {
  const lines = content.replace(/\r\n?/g, '\n').split('\n').map((line) => line.trimEnd())
  // `[n]` needs a list to jump to.
  const references = lines.some((line) => /^\[\[REFERENCES\]\]$/i.test(line.trim())) ? referenceCount : 0
  const read = (text: string) => parseInline(text, references)
  const blocks: Block[] = []
  let sections = 0

  const addChunk = (chunk: string[]) => {
    const [first, ...rest] = chunk
    if (first === undefined) return

    const anchor = ANCHOR.exec(first)
    const heading = /^(###?) +(.+)$/.exec(first)
    if (anchor || heading) {
      if (heading?.[1] === '##') blocks.push({ kind: 'h2', id: `section-${++sections}`, content: read(heading[2]) })
      else if (heading) blocks.push({ kind: 'h3', content: read(heading[2]) })
      else if (anchor) {
        const name = anchor[1].toUpperCase()
        if (name === 'REFERENCES') blocks.push({ kind: 'references' })
        else if (name === 'AGENTIC-GATES') blocks.push({ kind: 'agentic-gates' })
        else if (anchor[2]) blocks.push({ kind: 'chart', id: anchor[2], isDiagram: name === 'DIAGRAM' })
      }
      addChunk(rest)
      return
    }

    for (const marker of [BULLET, NUMBER]) {
      if (!chunk.every((line) => marker.test(line))) continue
      blocks.push({
        kind: 'list',
        ordered: marker === NUMBER,
        start: Number(NUMBER.exec(first)?.[1] ?? 1),
        items: chunk.map((line) => read(line.replace(marker, ''))),
      })
      return
    }

    if (chunk.every((line) => QUOTE.test(line))) {
      blocks.push({ kind: 'quote', content: read(chunk.map((line) => line.replace(QUOTE, '')).join(' ').trim()) })
      return
    }

    if (chunk.length > 1 && first.includes('|') && TABLE_RULE.test(chunk[1])) {
      const head = cells(first)
      if (cells(chunk[1]).length === head.length) {
        const rows = chunk.slice(2).map((line) => {
          const row = cells(line)
          return head.map((_, column) => read(row[column] ?? ''))
        })
        blocks.push({ kind: 'table', head: head.map(read), rows })
        return
      }
    }

    blocks.push({ kind: 'p', content: read(chunk.join(' ')) })
  }

  let chunk: string[] = []
  const flush = () => {
    addChunk(chunk)
    chunk = []
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const fence = FENCE.exec(line.trim())
    if (fence) {
      flush()
      // A fence that is never closed runs to the end of the post.
      const close = lines.findIndex((other, at) => at > i && other.trim() === '```')
      const end = close < 0 ? lines.length : close
      blocks.push({ kind: 'code', language: fence[1], text: lines.slice(i + 1, end).join('\n') })
      i = end
    } else if (line.trim() === '') flush()
    else chunk.push(line.trim())
  }
  flush()
  return blocks
}
