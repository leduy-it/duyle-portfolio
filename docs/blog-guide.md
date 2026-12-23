# Writing a post on duyle.me

Posts live in `src/data/blog-posts.json`. The page is `src/components/blog/blog-post-view.tsx`, and the text is read by `src/components/blog/parse-post.ts`. Figures live in `public/images/blog/charts/<slug>/`.

## What a post should do

Someone who reads only the headings, the figures and the takeaways should still get the argument.

1. **First two sentences:** the problem and the answer.
2. **Headings that state the point.** "The average hid the slow requests" says more than "Latency analysis".
3. **One or two figures, three at most.** Each one answers one question.
4. **A section with your own view:** what you believe now and where you think this is going.
5. **Something to use tomorrow:** a checklist, a small table or a decision rule.

Aim for 600 to 900 English words. Write in the first person, with short sentences and one idea per paragraph. Write the Vietnamese as Vietnamese, not line by line from the English, and keep the usual English tech terms.

Say only what you can support. Give every number a source, a benchmark in this repository or the word "made-up". Never name a confidential employer, customer or system.

## Fields

Fields without a language suffix are English, and `_vi` holds the Vietnamese. Fields marked * are required.

| Field | What it is |
| --- | --- |
| `title`*, `title_vi` | The point of the post |
| `slug`*, `date`* | The address and `YYYY-MM-DD`. Do not change them after publishing |
| `excerpt`*, `excerpt_vi` | One or two sentences for the list and search results |
| `reader_en`, `reader_vi` | One sentence: who it is for and what they will be able to do. Shown under the title and in the list |
| `key_takeaways_en`, `key_takeaways_vi` | Three actions or rules, at most 22 words each. Shown before the text |
| `view_en`, `view_vi` | Your view in two or three sentences. Shown as a pull quote before the middle `##` heading, or before the references when there are fewer than four |
| `content`*, `content_vi` | The text, in the format below |
| `charts` | One entry per figure, see "Figures" |
| `references` | The sources, in the order they are numbered |
| `image`, `imageAlt`, `imageAlt_vi` | The cover, drawn at 16:9 |
| `tags` | Up to three show in the list |
| `readingMinutes` | English words divided by 220, rounded up |

If a Vietnamese field is missing, the page shows the English one. The other fields can be left out.

## Text format

Leave one blank line between blocks.

| Block | How to write it |
| --- | --- |
| Paragraph | Plain text. One line break inside it becomes a space |
| Section | `## Heading`. It also goes into the contents list |
| Smaller heading | `### Heading` |
| List | Every line starts with `- ` or `1. `. Put the sentence that introduces it in its own paragraph |
| Quote | Every line starts with `> ` |
| Table | A header row, a `\| --- \| --- \|` row, then the rows. Write `\\|` for a bar inside a cell |
| Code | Between two lines of three backticks. The first may name the language |
| Figure | `[[CHART:id]]` or `[[DIAGRAM:id]]`, alone in its block |
| Gate model | `[[AGENTIC-GATES]]` |
| References | `[[REFERENCES]]`, once, at the end |

Inside a line you can use `**bold**`, `*a title*`, `` `code` ``, `[text](https://address)` and `[1]`.

- `[1]` jumps to the first entry in `references`, `[2]` to the second. It stays plain text when that entry or `[[REFERENCES]]` is missing.
- Links need a full `http://` or `https://` address. Anything else stays as text.
- HTML is shown as text. Lists inside lists, images inside text and headings below `###` are not supported.

Wide tables and code scroll inside their own box. Even so, keep a table to three columns when you can, because many people read on a phone.

## Figures

```json
{
  "id": "gate-simulation",
  "filename": "gate-simulation.svg",
  "filename_vi": "gate-simulation.vi.svg",
  "alt_en": "What the figure shows, for someone who cannot see it",
  "read_en": "One sentence: how to read it and what to notice.",
  "caption_en": "The source, or \"Concept drawing\"."
}
```

Add `alt_vi`, `read_vi` and `caption_vi`. Use `filename_vi` when the figure has many words; without it both languages share `filename`.

- Draw an SVG about 720 units wide. On a phone it fills the screen, so 20 units become about 10 pixels. Make labels at least 20 units.
- Any height works, because the page keeps the figure's own shape. 2:1 is the best fit for a phone.
- Paint a background over the whole view box. The page has a light and a dark theme, and the figure looks the same in both.
- Use at most about 12 labels. Put them next to what they name, not in a legend and never over a line.
- Keep text contrast at 4.5:1 or more, and never let colour alone carry the meaning.
- Add a `<title>`.
- Draw a curve only from data you have. Without data, make a concept drawing with no numbers on the axes and say so in the caption.

## Benchmarks

Add one only when it settles a claim in the post. Put it in `benchmarks/<slug>/` with a README: question, method, machine, versions, command, raw results and limits. Use public or synthetic data. Report the number of runs and the spread. If the result disagrees with the post, change the post.

## Checklist

- [ ] The first two sentences give the problem and the answer.
- [ ] Headings, figures and takeaways make sense on their own.
- [ ] Every number has a source, and every reference link opens.
- [ ] English and Vietnamese say the same thing, block by block.
- [ ] Figures are readable on a phone, 375 pixels wide.
- [ ] `npm test` passes. It finds missing figures, text with its marks still showing, unsafe links, and English and Vietnamese posts whose blocks differ.
- [ ] You looked at the page in both themes and both languages.
- [ ] Shipping follows [AGENTS.md](../AGENTS.md).
