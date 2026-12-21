// Usage: node scripts/compose-card-art.cjs [outDir] [slug]
// Composes one pixel picture per experience card: a real Gracie frame from the site's sprites plus
// hand-drawn pixel props. Logical canvas 128x128 cells, 3 px a cell (Gracie's own pixel size),
// then scaled 2x with nearest neighbour.
const sharp = require('sharp')
const ROOT = 'public/pets/hatch-pet-plus/bunny'
const OUT = process.argv[2] || 'public/images/experience/art'
const C = 6 // props are drawn at 6 px a cell, twice Gracie's pixel, so they read beside her
const PAL = {
  k: '#071013', w: '#e8fffb', t: '#66fcf1', T: '#2a8f88', d: '#16323a', o: '#ff9933', O: '#c46a12',
  y: '#ffd54a', Y: '#c99a1c', g: '#5fd068', G: '#2f8a3a', r: '#e2483d', R: '#9b2a22', b: '#4b8cf0',
  B: '#2a4f8f', s: '#24303d', S: '#6b7f95', p: '#f3ead2', P: '#cbbf9f', m: '#f7e7a1', n: '#d98c4a',
  N: '#8a5220', v: '#a98bff', h: '#ff8fb1',
}

function bitmap(rows) {
  const w = Math.max(...rows.map((r) => r.length))
  let rects = ''
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (PAL[ch]) rects += `<rect x="${x * C}" y="${y * C}" width="${C}" height="${C}" fill="${PAL[ch]}"/>`
  }))
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * C}" height="${rows.length * C}" shape-rendering="crispEdges">${rects}</svg>`)
}

// Gracie at 1.5x so she leads each picture.
async function frame(file, col, row, fw = 192, fh = 208) {
  const cut = await sharp(`${ROOT}/${file}`).extract({ left: col * fw, top: row * fh, width: fw, height: fh }).png().toBuffer()
  return sharp(cut).resize(fw * 1.5, fh * 1.5, { kernel: 'nearest' }).png().toBuffer()
}

function background() {
  // Dark navy with a faint teal dot on every 8th cell, like the site's grid.
  let dots = ''
  for (let y = 4; y < 128; y += 8) for (let x = 4; x < 128; x += 8) dots += `<rect x="${x * C}" y="${y * C}" width="${C}" height="${C}" fill="#66fcf1" opacity=".09"/>`
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384"><rect width="384" height="384" fill="#0e1a26"/>${dots}</svg>`)
}

const P = {}

P.trophy = [
  '..kkkkkkkkkkkk..',
  'kkkywwyyyyyyyykkk',
  'kyykywyyyyyyykyyk',
  'kykkywyyyyyyykkyk',
  'kyk.kywyyyyyyk.yk',
  '.kyk.kyyyyyyyk.ky',
  '..kkk.kyyyyyk.kk.',
  '......kYyyyYk....',
  '.......kYyYk.....',
  '........kyk......',
  '........kyk......',
  '......kkYYYkk....',
  '.....kyyyyyyyk...',
  '.....kYYYYYYYk...',
  '.....kkkkkkkkk...',
]

P.phone = [
  'kkkkkkkkkkkkkkkk',
  'kBBBBBBBBBBBBBBk',
  'kBkkkkkkkkkkkkBk',
  'kBkddddddddddkBk',
  'kBkdttdoodyydkBk',
  'kBkdttdoodyydkBk',
  'kBkddddddddddkBk',
  'kBkddddddddddkBk',
  'kBkddddddddgdkBk',
  'kBkdddddddgddkBk',
  'kBkdgdddddgddkBk',
  'kBkddgdddgdddkBk',
  'kBkdddgdgddddkBk',
  'kBkddddgdddddkBk',
  'kBkddddddddddkBk',
  'kBkkkkkkkkkkkkBk',
  'kBBBBBBkkBBBBBBk',
  'kBBBBBBBBBBBBBBk',
  'kkkkkkkkkkkkkkkk',
]

P.speech = [
  '.kkkkkkkkkkkkk.',
  'kwwwwwwwwwwwwwk',
  'kwwwwwwwtwwwwwk',
  'kwwwwtwwtwwtwwk',
  'kwwtwtwttwwtwtk',
  'kwwtwtwttwttwtk',
  'kwwwwtwwtwwtwwk',
  'kwwwwwwwtwwwwwk',
  'kwwwwwwwwwwwwwk',
  '.kkkkwwkkkkkkk.',
  '...kwwk........',
  '..kwk..........',
  '..kk...........',
]

P.sparkle = ['..y..', '..y..', 'yywyy', '..y..', '..y..']
P.star = ['.m.', 'mwm', '.m.']

P.moon = [
  '....kkkkk...',
  '..kkmmmmkk..',
  '.kmmmmmk....',
  '.kmmmmk.....',
  'kmmmmk......',
  'kmmmmk......',
  'kmmmmk......',
  'kmmmmmk.....',
  '.kmmmmmk....',
  '.kmmmmmmkkk.',
  '..kkmmmmmmk.',
  '....kkkkkk..',
]

// A handwritten "ữ": u with a horn and a tilde, inside a dashed detection box.
P.glyph = [
  't.t.t.t.t.t.t.t.t.t.t',
  '.....................',
  't......ww....w......t',
  '......w..w..w........',
  't.........ww........t',
  '.....................',
  't...ww.......ww.www.t',
  '....ww.......wwww....',
  't...ww.......ww.....t',
  '....ww.......ww......',
  't...ww.......ww.....t',
  '....www.....www......',
  't....wwwwwwwwww.....t',
  '......wwww...ww......',
  't...................t',
  't.t.t.t.t.t.t.t.t.t.t',
]

P.medalBronze = [
  'kkk.......kkk',
  'krrk.....kbbk',
  '.krrk...kbbk.',
  '..krrk.kbbk..',
  '...krrkbbk...',
  '....kkkkk....',
  '..kknnnnnkk..',
  '.knnnnnnnnNk.',
  'knnnwwwwnnnNk',
  'knnnnnnwnnnNk',
  'knnnnwwwnnnNk',
  'knnnnnnwnnnNk',
  'knnnwwwwnnnNk',
  '.knnnnnnnnNk.',
  '..kkNNNNNkk..',
  '....kkkkk....',
]

P.paper = [
  'kkkkkkkkkkkkkk',
  'kppppppppppkkk',
  'kpSSSSSpppkpPk',
  'kpppppppppkkkk',
  'kpSSpSSSSSpPPk',
  'kppppppppppppk',
  'kpSSSSpSSSSppk',
  'kppppppppppppk',
  'kpSSSpSSSSSppk',
  'kppppppppppppk',
  'kpSSSSSSpSSppk',
  'kppppppppppppk',
  'kpSSpSSSSSpppk',
  'kppppppppppppk',
  'kPPPPPPPPPPPPk',
  'kkkkkkkkkkkkkk',
]

P.scan = ['tttttttttttttttttt', 'TTTTTTTTTTTTTTTTTT']

P.arrow = ['...kk...', '...ktk..', 'kkkkttk.', 'kttttttk', 'kkkkttk.', '...ktk..', '...kk...']

P.boxes = [
  'kkkkkkk.kkkkkkk',
  'ktttttk.koooook',
  'ktTTTtk.koOOOok',
  'ktttttk.koooook',
  'kkkkkkk.kkkkkkk',
  '...............',
  'kkkkkkk.kkkkkkk',
  'koooook.ktttttk',
  'koOOOok.ktTTTtk',
  'koooook.ktttttk',
  'kkkkkkk.kkkkkkk',
  '...............',
  'kkkkkkk.kkkkkkk',
  'ktttttk.ktttttk',
  'ktTTTtk.ktTTTtk',
  'ktttttk.ktttttk',
  'kkkkkkk.kkkkkkk',
]

P.chip = [
  '.k.k.k.k.k.',
  'kkkkkkkkkkk',
  'kSSSSSSSSSk',
  'kSkkkkkkkSk',
  'kSktttttkSk',
  'kSktwtttkSk',
  'kSktttttkSk',
  'kSkkkkkkkSk',
  'kSSSSSSSSSk',
  'kkkkkkkkkkk',
  '.k.k.k.k.k.',
]

P.qr = [
  'kkkkkkkkkkkkkkk',
  'kwwwwwwwwwwwwwk',
  'kwkkkwwkwwkkkwk',
  'kwkwkwkwkwkwkwk',
  'kwkkkwwkwwkkkwk',
  'kwwwwkwkkwwwwwk',
  'kwkwkkwwkkwkkwk',
  'kwwkwwkwkwkwwwk',
  'kwkkkwkkwwkwkwk',
  'kwkwkwwkwkkwwwk',
  'kwkkkwkwkwwkkwk',
  'kwwwwwwwwwwwwwk',
  'kkkkkkkkkkkkkkk',
  '.....kSSk......',
  '.....kSSk......',
  '...kkkkkkkk....',
  '...kSSSSSSk....',
  '...kkkkkkkk....',
]

P.speaker = [
  '.kkkkkkkkk.......',
  'kSSSSSSSSSk...t..',
  'kSkkkkkkkSk.t..t.',
  'kSkssssskSk..t..t',
  'kSkstwtskSk..t..t',
  'kSkssssskSk..t..t',
  'kSkkkkkkkSk.t..t.',
  'kSSSSSSSSSk...t..',
  '.kkkkkkkkk.......',
]

P.shield = [
  'kkkkkkkkkkk',
  'kgggggggggk',
  'kgggggggwgk',
  'kggggggwggk',
  'kgwgggwgggk',
  'kggwgwggggk',
  '.kggwggggk.',
  '.kgggggggk.',
  '..kgggggk..',
  '...kgggk...',
  '....kkk....',
]

P.coin = ['.kkkk.', 'kyyyYk', 'kywyYk', 'kyyyYk', 'kYYYYk', '.kkkk.']

P.counter = [
  'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  'kooooooooooooooooooooooooooook',
  'kOOOOOOOOOOOOOOOOOOOOOOOOOOOOk',
  'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
]

P.rack = [
  'kkkkkkkkkkkkkkkkkkkk',
  'kSSSSSSSSSSSSSSSSSSk',
  'kSkkkkkkkkkkkkkkkkSk',
  'kSkgtttttttttkgggkSk',
  'kSkkkkkkkkkkkkkkkkSk',
  'kSkgtttttttttkggokSk',
  'kSkkkkkkkkkkkkkkkkSk',
  'kSkgtttttttttkgookSk',
  'kSkkkkkkkkkkkkkkkkSk',
  'kSkotttttttttkgggkSk',
  'kSkkkkkkkkkkkkkkkkSk',
  'kSkgtttttttttkgggkSk',
  'kSkkkkkkkkkkkkkkkkSk',
  'kSSSSSSSSSSSSSSSSSSk',
  'kkSkkkkkkkkkkkkkkSkk',
  '.kk..............kk.',
]

P.crate = [
  'kkkkkkkkkkkk',
  'kooooooooook',
  'koOkkkkkkOok',
  'koOooooooOok',
  'koOkkkkkkOok',
  'kooooooooook',
  'kkkkkkkkkkkk',
]
P.crateT = P.crate.map((r) => r.replace(/o/g, 't').replace(/O/g, 'T'))

P.gauge = [
  'kkkkkkkkkkkkkkkk',
  'kggggggggggooook',
  'kkkkkkkkkkkkkkkk',
]

P.cards = [
  'kkkkkkkkk.kkkkkkkkk.kkkkkkkkk',
  'kwwwwwwwk.kwwwwwwwk.kwwwwwwwk',
  'kwwkkkwwk.kwwkkkwwk.kwwkkkwwk',
  'kwkwwwkwk.kwkwwwkwk.kwkwwwkwk',
  'kwwwwwkwk.kwwwwwkwk.kwwwwwkwk',
  'kwwwwkwwk.kwwwwkwwk.kwwwwkwwk',
  'kwwwkwwwk.kwwwkwwwk.kwwwkwwwk',
  'kwwwwwwwk.kwwwwwwwk.kwwwwwwwk',
  'kwwwkwwwk.kwwwkwwwk.kwwwkwwwk',
  'kwwwwwwwk.kwwwwwwwk.kwwwwwwwk',
  'kkkkkkkkk.kkkkkkkkk.kkkkkkkkk',
  '.............................',
  'kkkkkkkkk.kkkkkkkkk.kkkkkkkkk',
  'kwwwwwwwk.kwwwwwwwk.kwwwwwwwk',
  'kwwkkkwwk.kwwkkkwwk.kwwkkkwwk',
  'kwkwwwkwk.kwkwwwkwk.kwkwwwkwk',
  'kwwwwwkwk.kwwwwwkwk.kwwwwwkwk',
  'kwwwwkwwk.kwwwwkwwk.kwwwwkwwk',
  'kwwwkwwwk.kwwwkwwwk.kwwwkwwwk',
  'kwwwwwwwk.kwwwwwwwk.kwwwwwwwk',
  'kwwwkwwwk.kwwwkwwwk.kwwwkwwwk',
  'kwwwwwwwk.kwwwwwwwk.kwwwwwwwk',
  'kkkkkkkkk.kkkkkkkkk.kkkkkkkkk',
]

P.growth = [
  '..............kkkk',
  '.............kgggk',
  '..............kggk',
  '.............kgkgk',
  '............kgk.kk',
  '.......kkk.kgk....',
  '......kgk.kgk.....',
  '.kkk.kgkkkgk......',
  'kgggkgk.kgk.......',
  'kgkggk..kk........',
  'kgk.kk............',
  'kk................',
]

P.bars = [
  '..............kkkkk',
  '..............ktttk',
  '.........kkkkkktttk',
  '.........ktttkktttk',
  '....kkkkkktttkktttk',
  '....ktttkktttkktttk',
  'kkkkktttkktttkktttk',
  'ktttktttkktttkktttk',
  'kkkkkkkkkkkkkkkkkkk',
]

P.certificate = [
  'kkkkkkkkkkkkkkkkkkkkkk',
  'kOOOOOOOOOOOOOOOOOOOOk',
  'kOppppppppppppppppppOk',
  'kOppkkkkkkkkkkkkkkppOk',
  'kOppppppppppppppppppOk',
  'kOpppSSSSSSSSSSSSpppOk',
  'kOppppppppppppppppppOk',
  'kOppSSSSSSSSSSSSSSppOk',
  'kOppppppppppppppppppOk',
  'kOppSSSSSSSSSppkkkkpOk',
  'kOpppppppppppkrrrrkpOk',
  'kOppSSSSSSpppkrrwrkpOk',
  'kOppppppppppppkrrkppOk',
  'kOOOOOOOOOOOOkrkkrkOOk',
  'kkkkkkkkkkkkkkrk.krkkk',
  '..............kk..kk..',
]

P.sprout = [
  '..kk...kk..',
  '.kggk.kggk.',
  'kgggGkGgggk',
  '.kgggGgggk.',
  '..kkkGkkk..',
  '....kGk....',
  '....kGk....',
  '..kkkkkkk..',
  '..kNNNNNk..',
  '..kNnnnNk..',
  '...kNNNk...',
  '...kkkkk...',
]

P.candles = [
  '..............kk.....kk',
  '..............kk....kggk',
  '.....kk......kggk...kggk',
  '....krrk.....kggk...kggk',
  '....krrk..kk.kggk...kggk',
  '....krrk.kggkkggk...kggk',
  '....krrk.kggk.kk.....kk.',
  '.....kk..kggk...........',
  '..........kk............',
]

P.rocket = [
  '....kk....',
  '...kwwk...',
  '..kwwwwk..',
  '..kwttwk..',
  '..kwttwk..',
  '..kwwwwk..',
  '.kkwwwwkk.',
  'krkwwwwkrk',
  'kk.kkkk.kk',
  '...kook...',
  '....yy....',
]

P.arrowDown = [
  '..kkk..',
  '..ktk..',
  '..ktk..',
  'kkktkkk',
  'ktttttk',
  '.ktttk.',
  '..ktk..',
  '...k...',
]

const SCENES = {
  'zalo-ai-challenge': async () => [
    { input: await frame('motion/celebrate.webp', 2, 0), left: -42, top: 76 },
    { input: bitmap(P.speech), left: 168, top: 54 },
    { input: bitmap(P.phone), left: 276, top: 30 },
    { input: bitmap(P.trophy), left: 264, top: 270 },
    { input: bitmap(P.sparkle), left: 240, top: 258 },
    { input: bitmap(P.sparkle), left: 240, top: 18 },
    { input: bitmap(P.star), left: 30, top: 30 },
    { input: bitmap(P.star), left: 120, top: 18 },
  ],
  'soict-hackathon': async () => [
    { input: bitmap(P.moon), left: 18, top: 12 },
    { input: bitmap(P.star), left: 120, top: 24 },
    { input: bitmap(P.star), left: 174, top: 84 },
    { input: bitmap(P.star), left: 108, top: 102 },
    { input: bitmap(P.glyph), left: 246, top: 12 },
    { input: await frame('spritesheet.webp', 2, 7), left: -24, top: 76 },
    { input: bitmap(P.medalBronze), left: 294, top: 258 },
    { input: bitmap(P.sparkle), left: 270, top: 246 },
  ],
  'gmo-runsystem': async () => [
    { input: await frame('spritesheet.webp', 3, 8), left: -48, top: 76 },
    { input: bitmap(P.paper), left: 222, top: 12 },
    { input: bitmap(P.scan), left: 216, top: 66 },
    { input: bitmap(P.arrowDown), left: 243, top: 120 },
    { input: bitmap(P.boxes), left: 222, top: 174 },
    { input: bitmap(P.chip), left: 318, top: 300 },
    { input: bitmap(P.sparkle), left: 330, top: 18 },
  ],
  smartpay: async () => [
    { input: await frame('spritesheet.webp', 2, 3), left: -48, top: 76 },
    { input: bitmap(P.counter), left: 204, top: 336 },
    { input: bitmap(P.qr), left: 210, top: 228 },
    { input: bitmap(P.speaker), left: 282, top: 282 },
    { input: bitmap(P.shield), left: 252, top: 36 },
    { input: bitmap(P.coin), left: 336, top: 96 },
    { input: bitmap(P.coin), left: 216, top: 138 },
    { input: bitmap(P.sparkle), left: 330, top: 24 },
  ],
  'mlops-platform': async () => [
    { input: await frame('motion/carry.webp', 2, 0), left: -48, top: 76 },
    { input: bitmap(P.chip), left: 180, top: 18 },
    { input: bitmap(P.gauge), left: 270, top: 54 },
    { input: bitmap(P.rack), left: 258, top: 84 },
    { input: bitmap(P.crate), left: 228, top: 330 },
    { input: bitmap(P.crateT), left: 306, top: 330 },
    { input: bitmap(P.crateT), left: 267, top: 288 },
  ],
  growtrics: async () => [
    { input: bitmap(P.paper), left: 12, top: 18 },
    { input: bitmap(P.paper), left: 24, top: 8 },
    { input: bitmap(P.arrow), left: 120, top: 48 },
    { input: bitmap(P.cards), left: 192, top: 8 },
    { input: await frame('spritesheet.webp', 0, 7), left: -24, top: 76 },
    { input: bitmap(P.growth), left: 270, top: 168 },
    { input: bitmap(P.bars), left: 264, top: 306 },
    { input: bitmap(P.sparkle), left: 246, top: 156 },
  ],
  'hcmc-dost-award': async () => [
    { input: await frame('spritesheet.webp', 2, 4), left: -48, top: 66 },
    { input: bitmap(P.certificate), left: 240, top: 18 },
    { input: bitmap(P.rocket), left: 312, top: 144 },
    { input: bitmap(P.sprout), left: 174, top: 300 },
    { input: bitmap(P.candles), left: 234, top: 300 },
    { input: bitmap(P.sparkle), left: 204, top: 12 },
    { input: bitmap(P.star), left: 36, top: 36 },
    { input: bitmap(P.star), left: 150, top: 54 },
  ],
}

;(async () => {
  const only = process.argv[3]
  for (const [slug, build] of Object.entries(SCENES)) {
    if (only && only !== slug) continue
    const layers = await build()
    const flat = await sharp(background()).composite(layers).png().toBuffer()
    await sharp(flat).resize(768, 768, { kernel: 'nearest' }).webp({ lossless: true }).toFile(`${OUT}/${slug}.webp`)
    console.log(slug)
  }
})()
