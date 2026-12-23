import type { BlogPost } from '../../src/components/blog/types'

const content = `A short first paragraph that names the problem. The second sentence gives the answer [1].

## Lists and marks

A paragraph with **bold words**, \`inline_code\`, *a title*, a [link](https://example.com/docs) and two references [1][2].

- First point with **bold**
- Second point with \`code | bar\`

1. Do this first
2. Then do this

### A smaller heading

> A quote that runs
> over two lines.

## A table and some code

| Check | Before | After | What it tells you |
| --- | --- | --- | --- |
| Schema | 12 | 3 | The fields are there |
| Evidence | \`a | b\` | 7 | The source supports the answer |

\`\`\`python
def gate(score, limit=0.98):
    if score >= limit:

        return "publish"
    return "hold"  # a long comment that has to scroll inside the code box and never push the page wider
\`\`\`

## A figure

[[CHART:first]]

[[DIAGRAM:second]]

[[REFERENCES]]`

/** Uses every field and every kind of block. It borrows the slug and figures of a live post. */
export const FIXTURE_POST: BlogPost = {
  title: 'A fixture post that uses every field',
  title_vi: 'Bài mẫu dùng mọi trường dữ liệu',
  slug: 'why-we-retrained-the-ocr-backbone',
  date: '2026-01-02',
  excerpt: 'Only for tests.',
  tags: ['test', 'fixture'],
  readingMinutes: 1,
  reader_en: 'For people who check this page: you will see every kind of block once.',
  reader_vi: 'Dành cho người kiểm tra trang này: bạn sẽ thấy mỗi loại khối một lần.',
  view_en: 'A page should stay out of the way. The words and the figures do the work.',
  view_vi: 'Trang đọc nên lùi lại phía sau. Chữ và hình mới là phần chính.',
  key_takeaways_en: ['Write the rule first.', 'Test it on real posts.', 'Remove what nobody reads.'],
  key_takeaways_vi: ['Viết quy tắc trước.', 'Thử trên bài thật.', 'Bỏ phần không ai đọc.'],
  content,
  content_vi: content.replace('## A figure', '## Một hình minh họa: đọc thế nào?'),
  charts: [
    { id: 'first', filename: 'chart-error-distribution.svg', filename_vi: 'diagram-pipeline.svg', alt_en: 'First figure', alt_vi: 'Hình một', read_en: 'Read it from left to right.', read_vi: 'Đọc từ trái sang phải.', caption_en: 'Concept drawing.', caption_vi: 'Hình minh họa ý tưởng.' },
    { id: 'second', filename: 'diagram-pipeline.svg' },
  ],
  references: [
    { key: 'one', title: 'First source', authors: 'A. Author', year: 2020, url: 'https://example.com/one' },
    { key: 'two', title: 'Second source', authors: 'B. Author', year: 2021, url: 'javascript:alert(1)' },
  ],
}
