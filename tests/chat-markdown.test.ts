import assert from "node:assert/strict"
import test from "node:test"
import { readMarkdown, type TextSpan } from "../src/lib/chat/markdown"

// Write the blocks back in a short notation that is easy to compare.
function show(source: string) {
  const spans = (line: TextSpan[]) =>
    line
      .map(({ start, end, strong, em, code, href }) => {
        let text = source.slice(start, end)
        if (code) text = `<c>${text}</c>`
        if (em) text = `<i>${text}</i>`
        if (strong) text = `<b>${text}</b>`
        return href === undefined ? text : `<a ${href}>${text}</a>`
      })
      .join("")
  return readMarkdown(source).map((block) =>
    block.items
      ? [
          block.type,
          ...block.items.map(
            ({ depth, value = "", lines }) =>
              ">".repeat(depth) + value + "|" + lines.map(spans).join("/"),
          ),
        ]
      : [block.type, ...block.lines.map(spans)],
  )
}

test("an answer with a bold list becomes a list", () => {
  assert.deepEqual(
    show(
      "Michael đã nhận:\n\n- **2026 Zalo AI Challenge**: giải nhất\n- **WISE HCMC+**\n\nHết.",
    ),
    [
      ["p", "Michael đã nhận:"],
      ["ul", "|<b>2026 Zalo AI Challenge</b>: giải nhất", "|<b>WISE HCMC+</b>"],
      ["p", "Hết."],
    ],
  )
  assert.deepEqual(show("1. One\n\n2) Two\n   more\n  - inner"), [
    ["ol", "1|One", "2|Two/more", ">|inner"],
  ])
})

test("headings, rules, code, italics and links lose their marks", () => {
  assert.deepEqual(show("## Awards\nText\n---\n`npm test` and *soft* _too_"), [
    ["h", "Awards"],
    ["p", "Text"],
    ["p", "<c>npm test</c> and <i>soft</i> <i>too</i>"],
  ])
  assert.deepEqual(show("See **[the CV](/cv.pdf)** or [half](/arri"), [
    ["p", "See <a /cv.pdf><b>the CV</b></a> or <a /arri>half</a>"],
  ])
})

test("ordinary text keeps its symbols", () => {
  for (const text of [
    "Written in C++, 5 * 3 = 15, 2**10 and snake_case_name.",
    "94% to 98% - about 40% faster",
    "<b>literal</b> & 2026. Next",
    "[trợ lí của Duy]",
    "a ` b",
  ])
    assert.deepEqual(show(text), [["p", text]])
  assert.deepEqual(show("\\*not bold\\*"), [["p", "*not bold*"]])
  assert.deepEqual(readMarkdown(" \n "), [])
})

test("marks stay hidden while an answer is still arriving", () => {
  assert.deepEqual(show("- **Zalo AI"), [["ul", "|<b>Zalo AI</b>"]])
  assert.deepEqual(show("Done **"), [["p", "Done "]])
})
