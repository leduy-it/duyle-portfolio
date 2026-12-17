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

export function petAppearance(species: Species, stage = 0) {
  const pet = aliases[species] ?? species
  const forms = catalog.find((entry) => entry.id === pet)?.stages
  return {
    pet,
    file: forms?.[Math.min(stage, forms.length - 1)]?.spritesheetPath ?? 'spritesheet.webp',
  }
}
