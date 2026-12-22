// Reads the little Markdown a chat answer uses: bold, italics, code, links,
// headings and lists. It returns text ranges and never HTML, so an answer
// cannot add markup of its own.
const word = /[\p{L}\p{N}]/u
const listItem = /^([ \t]*)(?:[-*+•]|(\d{1,2})[.)])[ \t]+/
const heading = /^#{1,6}[ \t]+/
const rule = /^[ \t]*([-*_])\1{2,}[ \t]*$/

export type TextSpan = { start: number; end: number; strong?: boolean; em?: boolean; code?: boolean; href?: string }
export type ListItem = { depth: number; value?: number; lines: TextSpan[][] }
export type TextBlock =
  | { type: 'p' | 'h'; lines: TextSpan[][]; items?: undefined }
  | { type: 'ul' | 'ol'; items: ListItem[]; lines?: undefined }

function inline(source: string, from: number, to: number, base: Partial<TextSpan> = {}): TextSpan[] {
  const spans: TextSpan[] = []
  let strong = false,
    em = "",
    start = from
  const push = (end: number, extra?: Partial<TextSpan>) => {
    if (end > start)
      spans.push({
        ...base,
        start,
        end,
        ...(strong && { strong }),
        ...(em && { em: true }),
        ...extra,
      })
  }
  for (let i = from; i < to;) {
    const char = source[i],
      double = source[i + 1] === char
    // Skip `length` marks, after closing the text before them.
    const mark = (length: number) => {
      push(i)
      start = i += length
    }
    if (char === "\\" && /[\\`*_[\]#-]/.test(source[i + 1] ?? "")) {
      mark(1)
      i++
      continue
    }
    if (char === "`") {
      const close = source.indexOf("`", i + 1)
      if (close > i + 1 && close < to) {
        mark(1)
        push(close, { code: true })
        start = i = close + 1
        continue
      }
    }
    if (char === "[") {
      const link = /\[([^\]\n]+)\]\(([^)\s]*)(?:\)|$)/y
      link.lastIndex = i
      const match = link.exec(source)
      if (match && link.lastIndex <= to) {
        push(i)
        spans.push(
          ...inline(source, i + 1, i + 1 + match[1].length, {
            ...base,
            ...(strong && { strong }),
            href: match[2],
          }),
        )
        start = i = link.lastIndex
        continue
      }
    }
    if (char === "*" || char === "_") {
      const size = double ? 2 : 1,
        before = i > from ? source[i - 1] : " ",
        next = i + size < to ? source[i + size] : undefined,
        opens = !word.test(before) && next && !/\s/.test(next),
        closes = !/\s/.test(before)
      if (double) {
        // An answer that is still arriving may open bold and close it later.
        if (strong ? closes : opens || (!next && to === source.length)) {
          mark(2)
          strong = !strong
          continue
        }
      } else if (em === char ? closes && !(next && word.test(next)) : !em) {
        const rest = source.slice(i + 1, to)
        const ends =
          char === "*" ? /[^\s*]\*(?!\*)/ : /[^\s_]_(?![\p{L}\p{N}_])/u
        if (em || (opens && ends.test(rest))) {
          mark(1)
          em = em ? "" : char
          continue
        }
      }
      i += size
      continue
    }
    i++
  }
  push(to)
  return spans
}

export function readMarkdown(source: string): TextBlock[] {
  const blocks: TextBlock[] = []
  let open: TextBlock | null = null,
    offset = 0
  for (const line of source.split("\n")) {
    const from = offset,
      to = from + line.trimEnd().length
    offset += line.length + 1
    if (to === from) {
      // A blank line ends a paragraph. A list may go on after it.
      if (open?.type === "p") open = null
      continue
    }
    if (rule.test(line)) {
      open = null
      continue
    }
    const item = listItem.exec(line)
    if (item) {
      const type = item[2] ? "ol" : "ul",
        depth = item[1].replace(/\t/g, "  ").length > 1 ? 1 : 0
      if (!open?.items || (open.type !== type && !depth))
        blocks.push((open = { type, items: [] }))
      open.items.push({
        depth,
        ...(item[2] && { value: Number(item[2]) }),
        lines: [inline(source, from + item[0].length, to)],
      })
      continue
    }
    const title = heading.exec(line)
    if (title) {
      blocks.push({
        type: "h",
        lines: [inline(source, from + title[0].length, to)],
      })
      open = null
      continue
    }
    const indent = /^[ \t]*/.exec(line)![0].length
    const spans = inline(source, from + indent, to)
    if (open?.items && indent > 1) open.items[open.items.length - 1].lines.push(spans)
    else if (open?.type === "p") open.lines.push(spans)
    else blocks.push((open = { type: "p", lines: [spans] }))
  }
  return blocks
}
