// Pre-Gracie: Gracie's earlier drafts, one per era of Duy's work. Same bunny, same frames, only her
// blue fur is recoloured, so every animation stays exactly as clean as Gracie's own.
// Usage: node scripts/card-art/pre-gracie.cjs [variant] -> writes scripts/card-art/.sprites/<variant>/
// Then render a scene with it: GRACIE_ROOT=scripts/card-art/.sprites/<variant> node scripts/card-art/<slug>.cjs
const sharp = require('sharp')
const fs = require('fs')
const path = require('path')

const SRC = 'public/pets/hatch-pet-plus/bunny'
/** Hue in degrees, saturation and lightness multipliers for the fur. */
const VARIANTS = {
  'v0.1': { hue: 140, sat: 0.55, light: 1.0 }, // 2023: sage green prototype
  'v0.2': { hue: 168, sat: 0.85, light: 1.04 }, // 2024: mint
  'v0.3': { hue: 268, sat: 0.7, light: 1.06 }, // 2024–2025: lavender
  'v0.4': { hue: 215, sat: 0.12, light: 1.0 }, // undated: grey prototype
  'v0.9': { hue: 228, sat: 0.75, light: 1.12 }, // 2025: periwinkle, nearly Gracie
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}
function hslToRgb(h, s, l) {
  h /= 360
  if (s === 0) return [l, l, l].map((v) => Math.round(v * 255))
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p }
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(v * 255))
}

async function recolor(file, out, v) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue
    const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2])
    // Gracie's fur and its dark outline are the blues (hue 200–245); pink, white, brown stay.
    if (h < 198 || h > 248 || s < 0.22) continue
    const [r, g, b] = hslToRgb(v.hue, Math.min(1, s * v.sat), Math.min(0.97, l * v.light))
    data[i] = r; data[i + 1] = g; data[i + 2] = b
  }
  fs.mkdirSync(path.dirname(out), { recursive: true })
  await sharp(data, { raw: info }).webp({ lossless: true }).toFile(out)
}

;(async () => {
  const only = process.argv[2]
  for (const [name, v] of Object.entries(VARIANTS)) {
    if (only && only !== name) continue
    const dest = path.join('scripts/card-art/.sprites', name)
    await recolor(path.join(SRC, 'spritesheet.webp'), path.join(dest, 'spritesheet.webp'), v)
    for (const clip of fs.readdirSync(path.join(SRC, 'motion')).filter((f) => f.endsWith('.webp'))) {
      await recolor(path.join(SRC, 'motion', clip), path.join(dest, 'motion', clip), v)
    }
    console.log(name, '->', dest)
  }
})()
