import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { parseInline, parsePost, plainText, safeHref, viewPosition, type Block, type Inline } from '../src/components/blog/parse-post'
import type { BlogPost } from '../src/components/blog/types'
import posts from '../src/data/blog-posts.json'
import { FIXTURE_POST } from './fixtures/blog-post'

// Write the marks back in a short notation that is easy to compare.
const show = (nodes: Inline[]): string =>
  nodes
    .map((node) => {
      if (node.kind === 'text') return node.text
      if (node.kind === 'code') return `<c>${node.text}</c>`
      if (node.kind === 'ref') return `<ref ${node.index}>`
      const inner = show(node.children)
      return node.kind === 'link' ? `<a ${node.href}>${inner}</a>` : node.kind === 'strong' ? `<b>${inner}</b>` : `<i>${inner}</i>`
    })
    .join('')
const line = (text: string, references = 9) => show(parseInline(text, references))
const only = <K extends Block['kind']>(source: string, kind: K) => {
  const blocks = parsePost(source)
  assert.deepEqual(blocks.map((block) => block.kind), [kind])
  return blocks[0] as Extract<Block, { kind: K }>
}

test('bold, italics, code and references are read', () => {
  assert.equal(line('a **b c** d `e_f` *g h* [2].'), 'a <b>b c</b> d <c>e_f</c> <i>g h</i> <ref 2>.')
  assert.equal(line('**A *title* inside**'), '<b>A <i>title</i> inside</b>')
  assert.equal(line('**ends with *title***'), '<b>ends with <i>title</i></b>')
  assert.equal(line('**`a**b` and [1]**'), '<b><c>a**b</c> and <ref 1></b>')
  assert.equal(line('[1][2]'), '<ref 1><ref 2>')
})

test('marks that do not belong to a pair stay as text', () => {
  for (const text of ['2 * 3 * 4', '2*3*4', '**open', 'a ** b ** c', '*', '**', '``', '`open', 'snake_case_name', '>99% and <1%']) assert.equal(line(text), text)
})

test('a reference needs an entry in the list and is not read inside code', () => {
  assert.equal(line('[3] [0]', 2), '[3] [0]')
  assert.equal(line('`rows[1]`'), '<c>rows[1]</c>')
  assert.equal(show((parsePost('see [1]', 2)[0] as Extract<Block, { kind: 'p' }>).content), 'see [1]')
  assert.equal(show((parsePost('see [1]\n\n[[REFERENCES]]', 2)[0] as Extract<Block, { kind: 'p' }>).content), 'see <ref 1>')
})

test('only http and https addresses become links', () => {
  assert.equal(line('[docs](https://example.com/a_(b)?c=1)'), '<a https://example.com/a_(b)?c=1>docs</a>')
  for (const url of ['javascript:alert(1)', 'data:text/html,x', '//example.com', '/blog', 'mailto:a@b.c', 'https://']) {
    assert.equal(line(`[x](${url})`), `[x](${url})`)
    assert.equal(safeHref(url), undefined)
  }
  assert.equal(line('[1](https://example.com/)'), '<a https://example.com/>1</a>')
})

test('HTML stays text', () => {
  const text = '<img src=x onerror=alert(1)> <b>hi</b>'
  assert.deepEqual(parsePost(text), [{ kind: 'p', content: [{ kind: 'text', text }] }])
})

test('headings get ids in order, whatever the language', () => {
  const blocks = parsePost('## Một câu hỏi?\n\n### Nhỏ hơn\n\n## Một câu hỏi?\nText right after')
  assert.deepEqual(blocks.map((block) => (block.kind === 'h2' ? block.id : block.kind)), ['section-1', 'h3', 'section-2', 'p'])
  assert.equal(plainText(parseInline('A **bold** `x` title [1]', 1)), 'A bold x title')
})

test('a list needs a marker on every line', () => {
  assert.deepEqual(only('- a\n- **b**', 'list').items.map(show), ['a', '<b>b</b>'])
  const ordered = only('3. a\n4. b', 'list')
  assert.deepEqual([ordered.ordered, ordered.start], [true, 3])
  only('Intro\n- a', 'p')
  only('- a\n1. b', 'p')
})

test('a quote joins its lines and a sign before a number is not a quote', () => {
  assert.equal(show(only('> a\n> b', 'quote').content), 'a b')
  only('>99% precision', 'p')
})

test('a table keeps bars inside code, fills short rows and needs its rule row', () => {
  const table = only('| A | B |\n|---|:---:|\n| `x | y` | 1 \\| 2 |\n| z |\n| | w |', 'table')
  assert.deepEqual(table.head.map(show), ['A', 'B'])
  assert.deepEqual(table.rows.map((row) => row.map(show)), [['<c>x | y</c>', '1 | 2'], ['z', ''], ['', 'w']])
  only('a | b\nc | d', 'p')
})

test('fenced code keeps blank lines, spaces and marks', () => {
  assert.deepEqual(only('```python\nif x:\n\n    **y**\n## z\n```', 'code'), { kind: 'code', language: 'python', text: 'if x:\n\n    **y**\n## z' })
  assert.equal(only('```\nopen', 'code').text, 'open')
  assert.deepEqual(parsePost('a\n```\nb\n```\nc').map((block) => block.kind), ['p', 'code', 'p'])
})

test('anchors are read and unknown ones stay text', () => {
  assert.deepEqual(parsePost('[[CHART:a-1]]\n\n[[DIAGRAM:b]]\n\n[[AGENTIC-GATES]]\n\n[[REFERENCES]]'), [
    { kind: 'chart', id: 'a-1', isDiagram: false },
    { kind: 'chart', id: 'b', isDiagram: true },
    { kind: 'agentic-gates' },
    { kind: 'references' },
  ])
  only('[[SOMETHING]]', 'p')
})

test('Windows line ends and extra blank lines change nothing', () => {
  assert.deepEqual(parsePost('a\r\n\r\n\r\n- b\r\n- c\r\n'), parsePost('a\n\n- b\n- c'))
})

test('the view sits before the middle section, or before the references in a short post', () => {
  const post = (sections: number, end = '\n\n[[REFERENCES]]') => parsePost('intro' + Array.from({ length: sections }, (_, i) => `\n\n## ${i + 1}\n\ntext`).join('') + end)
  const heading = (sections: number) => {
    const block = post(sections)[viewPosition(post(sections))]
    return block.kind === 'h2' ? plainText(block.content) : block.kind
  }
  assert.deepEqual([2, 3, 4, 5, 6, 8].map(heading), ['references', 'references', '3', '3', '4', '5'])
  assert.equal(viewPosition(post(1, '')), 3)
})

test('the fixture uses every kind of block', () => {
  const kinds = new Set(parsePost(FIXTURE_POST.content, 2).map((block) => block.kind))
  assert.deepEqual([...kinds].sort(), ['chart', 'code', 'h2', 'h3', 'list', 'p', 'quote', 'references', 'table'])
})

// The posts are written by hand. This finds text the page would show with its marks still in it.
for (const post of posts as BlogPost[]) {
  test(`post is well formed: ${post.slug}`, () => {
    const structure: string[] = []
    for (const source of [post.content, post.content_vi ?? '']) {
      const blocks = parsePost(source, post.references?.length)
      structure.push(blocks.map((block) => (block.kind === 'chart' ? block.id : block.kind)).filter((kind) => kind !== 'p').join(' '))
      const texts: Inline[][] = []
      for (const block of blocks) {
        if ('content' in block) texts.push(block.content)
        if (block.kind === 'list') texts.push(...block.items)
        if (block.kind === 'table') texts.push(...block.head, ...block.rows.flat())
        if (block.kind === 'chart') {
          const chart = post.charts?.find(({ id }) => id === block.id)
          assert.ok(chart, `no chart entry for ${block.id}`)
          for (const file of [chart.filename, chart.filename_vi]) {
            if (file) assert.ok(existsSync(`public/images/blog/charts/${post.slug}/${file}`), `missing figure ${file}`)
          }
        }
      }
      const loose = (nodes: Inline[]): string => nodes.map((node) => ('children' in node ? loose(node.children) : node.kind === 'text' ? node.text : '')).join('')
      for (const text of texts.map(loose)) assert.doesNotMatch(text, /\*\*|`|\[\d+\]|\]\(|\[\[|^\||^#{1,6} |(^| )- \*\*/, `marks left in the text: ${text.slice(0, 120)}`)
    }
    assert.equal(structure[0], structure[1], 'English and Vietnamese have different blocks')
    for (const reference of post.references ?? []) if (reference.url) assert.ok(safeHref(reference.url), `bad address: ${reference.url}`)
  })
}
