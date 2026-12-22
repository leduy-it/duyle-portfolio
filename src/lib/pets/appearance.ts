import catalog from '@/data/pets/atlas-catalog.json'
import type { Species } from '@/data/pets/catalog'

const aliases: Partial<Record<Species, string>> = {
  gracie: 'bunny',
  ember: 'firetail',
  mochi: 'nimbus',
  pip: 'grove-evo',
  boba: 'dewel',
  tofu: 'volt',
  'classic-pip': 'pip',
}

/** Where a sheet lives. Gracie's later forms have a folder of their own and use a full path. */
export const sheetPath = (pet: string, file: string) =>
  file.startsWith('/') ? file : `/pets/hatch-pet-plus/${pet}/${file}`

const EVOLVED = '/pets/gracie-stages/'
const EVOLVED_CLIPS = ['ideas', 'doze', 'sleep']
/** The folder and the names of the motion clips drawn for a form, or every clip of the pet. */
export const formClips = (file: string) => file.startsWith(EVOLVED)
  ? { root: file.slice(0, file.lastIndexOf('/')), only: EVOLVED_CLIPS }
  : { root: undefined, only: undefined }

export function petAppearance(species: Species, stage = 0) {
  const pet = aliases[species] ?? species
  const forms = catalog.find((entry) => entry.id === pet)?.stages
  return {
    pet,
    file: forms?.[Math.min(stage, forms.length - 1)]?.spritesheetPath ?? 'spritesheet.webp',
  }
}
