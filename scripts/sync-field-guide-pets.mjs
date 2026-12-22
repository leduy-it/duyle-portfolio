import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'

const source = resolve(process.argv[2] ?? '../hatch-pet-plus')
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))
const guide = readJson('src/data/pets/field-guide.json')
const catalogPath = 'src/data/pets/atlas-catalog.json'
const ids = new Set(process.argv.length > 3 ? process.argv.slice(3) : Object.keys(guide))
for (const id of ids) {
  if (!Object.hasOwn(guide, id)) throw new Error(`Unknown field-guide pet ${id}`)
}
const catalog = readJson(catalogPath).filter(({ id }) => !ids.has(id))
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim()
const revision = git('rev-parse', 'HEAD')
const spriteName = (name) => typeof name === 'string' && basename(name) === name && name.endsWith('.webp')
const packs = Object.entries(guide).filter(([id]) => ids.has(id)).map(([id, field]) => {
  const directory = resolve(source, 'pets', id)
  if (git('status', '--porcelain', '--', `pets/${id}`)) {
    throw new Error(`Commit ${id} before syncing its pet pack`)
  }
  const manifest = readJson(resolve(directory, 'pet.json'))
  const { displayName: name, spriteVersionNumber, spritesheetPath: file } = manifest
  const stages = manifest.stages?.map(({ name, minLevel, spritesheetPath }) => ({
    name, minLevel, spritesheetPath,
  })) ?? [{ name, minLevel: 0, spritesheetPath: file }]
  if (manifest.id !== id || !name || spriteVersionNumber !== 2 || !spriteName(file) ||
      stages[0]?.spritesheetPath !== file ||
      stages.some(({ name, minLevel, spritesheetPath }, i) => !name || !Number.isInteger(minLevel) ||
        (i === 0 ? minLevel !== 0 : minLevel <= stages[i - 1].minLevel) || !spriteName(spritesheetPath))) {
    throw new Error(`Invalid pet manifest for ${id}`)
  }
  const files = ['pet.json', ...new Set(stages.map(({ spritesheetPath }) => spritesheetPath))]
  for (const filename of files) {
    git('cat-file', '-e', `HEAD:pets/${id}/${filename}`)
  }
  return {
    directory,
    files,
    entry: { id, name, file, description: field.description, stages, descriptionVi: field.descriptionVi,
      pixelArt: field.pixelArt ?? true, motionStyle: field.motionStyle },
  }
})

for (const { directory, files, entry } of packs) {
  const output = resolve('public/pets/hatch-pet-plus', entry.id)
  mkdirSync(output, { recursive: true })
  for (const filename of files) copyFileSync(resolve(directory, filename), resolve(output, filename))
  catalog.push(entry)
}
const serializedCatalog = JSON.stringify(catalog, null, 2).replace(
  /[^\x20-\x7e\n]/g, (character) => '\\u' + character.charCodeAt(0).toString(16).padStart(4, '0'),
)
writeFileSync(catalogPath, serializedCatalog + '\n')
console.log(`Synced ${packs.length} field-guide pets from hatch-pet-plus ${revision}`)
