// Gracie's level outfits, drawn in her own 192x208 sprite frame (4 px cells, 48 x 52) so each
// piece sits on her. Pieces are placed where her idle frames hold still: the scarf and its flower
// pin at the neck (moves at most 2 px), the cape behind her body, and the crown floating above her
// ears, so head tilts never shift anything. Writes public/pets/outfits/lv2..lv6.svg and cape.svg.
// Usage: node scripts/gracie-outfits.mjs
import { writeFileSync, mkdirSync } from 'node:fs'

const U = 4
const OUT = 'public/pets/outfits'
const K = '#071013'
const rects = (cells, color) => [...cells].map(([x, y]) => `<rect x="${x * U}" y="${y * U}" width="${U}" height="${U}" fill="${color}"/>`).join('')
const span = (y, x0, x1) => Array.from({ length: x1 - x0 + 1 }, (_, i) => [x0 + i, y])
const outline = (cells) => {
  const has = new Set(cells.map(([x, y]) => `${x},${y}`))
  const out = new Map()
  for (const [x, y] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const k = `${x + dx},${y + dy}`
    if (!has.has(k)) out.set(k, [x + dx, y + dy])
  }
  return [...out.values()]
}
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 208" width="192" height="208" shape-rendering="crispEdges">${body}</svg>\n`

// Level 2: a red scarf with a hanging tail.
const scarf = [...span(35, 17, 31), ...span(36, 16, 31)]
const scarfDark = span(37, 17, 30)
const tail = [[27, 38], [28, 38], [27, 39], [28, 39], [28, 40], [29, 40], [28, 41], [29, 41]]
const scarfAll = [...scarf, ...scarfDark, ...tail]
const lv2 = rects(outline(scarfAll), K) + rects(scarf, '#e2483d') + rects(scarfDark, '#9b2a22') + rects(tail, '#e2483d')

// Level 3: a flower pinned on the scarf.
const petals = [[21, 34], [23, 34], [20, 35], [24, 35], [21, 36], [23, 36], [22, 33], [22, 37]]
const centre = [[22, 34], [21, 35], [22, 35], [23, 35], [22, 36]]
const lv3 = rects(outline([...petals, ...centre]), K) + rects(petals, '#ff8fb1') + rects(centre, '#ffd54a')

// Level 5: a crown floating just above her ear tips (her highest pixel is y = 40).
const crownGold = [...span(8, 20, 27), ...span(7, 20, 27), [20, 6], [23, 6], [24, 6], [27, 6], [20, 5], [27, 5], [23, 5], [24, 5]]
const crownGem = [[23, 7], [24, 7]]
const crownShine = [[21, 7]]
const lv5 = rects(outline([...crownGold, ...crownGem]), K) + rects(crownGold, '#ffd54a') + rects(crownGem, '#e2483d') + rects(crownShine, '#fff4c2')

// Level 6: four gold sparkles around her.
const star = (x, y) => [[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]
const lv6 = [[7, 16], [41, 14], [43, 31], [8, 44], [40, 46]].map(([x, y], i) => rects(i % 2 ? [[x, y]] : star(x, y), i % 2 ? '#fff4c2' : '#ffd54a')).join('')

const pieces = { 2: lv2, 3: lv3, 5: lv5, 6: lv6 }
mkdirSync(OUT, { recursive: true })
for (let lv = 2; lv <= 6; lv++) {
  const body = Object.entries(pieces).filter(([k]) => Number(k) <= lv).map(([, v]) => v).join('')
  writeFileSync(`${OUT}/lv${lv}.svg`, svg(body))
}

// Level 4: a cape behind her, showing at both sides of her body.
const cape = []
for (let y = 36; y < 50; y++) {
  const w = 2 + Math.floor((y - 36) / 3)
  for (let x = 16 - w + 2; x <= 16; x++) cape.push([x, y])
  for (let x = 31; x <= 31 + w - 2; x++) cape.push([x, y])
}
writeFileSync(`${OUT}/cape.svg`, svg(rects(outline(cape), K) + rects(cape, '#7d5cff') + rects(cape.filter(([x, y]) => (x + y) % 5 === 0), '#5a3fd1')))
console.log('outfits written')
