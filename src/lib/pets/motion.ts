import catalog from '@/data/pets/atlas-catalog.json'

export const LANES = [
  'idle',
  'running-right',
  'running-left',
  'waving',
  'jumping',
  'failed',
  'waiting',
  'running',
  'review',
] as const

export type PetLane = (typeof LANES)[number]
type MotionStyle = 'nimble' | 'heavy' | 'float' | 'steady'

const styles = {
  nimble: { step: 0.86, hop: 0.94, rest: 0.94, speed: 22, range: 20 },
  heavy: { step: 1.22, hop: 1.15, rest: 1.13, speed: 13, range: 13 },
  float: { step: 1.06, hop: 1.2, rest: 1.13, speed: 17, range: 19 },
  steady: { step: 1, hop: 1, rest: 1, speed: 16, range: 17 },
} satisfies Record<MotionStyle, Record<string, number>>

const defaultStyles: Partial<Record<string, MotionStyle>> = {
  bunny: 'nimble',
  inko: 'nimble',
  firetail: 'nimble',
  pip: 'nimble',
  volt: 'nimble',
  cobble: 'heavy',
  kiln: 'heavy',
  mossback: 'heavy',
  'grove-evo': 'heavy',
  'bot-3d-toy': 'heavy',
  blip: 'float',
  nimbus: 'float',
  wisp: 'float',
}

const catalogStyles = new Map<string, MotionStyle>()
for (const pet of catalog) {
  if ('motionStyle' in pet) {
    const style = pet.motionStyle
    if (style === 'nimble' || style === 'heavy' || style === 'float' || style === 'steady') {
      catalogStyles.set(pet.id, style)
    }
  }
}

const durations: Record<PetLane, number[]> = {
  idle: [440, 120, 150, 175, 150, 360],
  'running-right': [100, 95, 105, 100, 100, 95, 105, 100],
  'running-left': [100, 95, 105, 100, 100, 95, 105, 100],
  waving: [120, 135, 165, 235],
  jumping: [105, 110, 145, 105, 190],
  failed: [100, 115, 140, 150, 160, 160, 130, 230],
  waiting: [260, 135, 160, 150, 160, 300],
  running: [150, 115, 115, 120, 105, 180],
  review: [220, 145, 160, 180, 150, 280],
}

export function petCadence(pet: string, file?: string) {
  if (pet === 'grove-evo' && file === 'stage-1.webp') return styles.nimble
  if (pet === 'volt' && file === 'stage-2.webp') return styles.steady
  return styles[catalogStyles.get(pet) ?? defaultStyles[pet] ?? 'steady']
}

export function atlasFrameTimes(pet: string, lane: PetLane, file?: string) {
  const cadence = petCadence(pet, file)
  if (lane === 'running-left' || lane === 'running-right') {
    return durations[lane].map((ms) => Math.round(ms * cadence.step))
  }
  if (lane === 'jumping') return durations[lane].map((ms) => Math.round(ms * cadence.hop))
  if (lane === 'idle' || lane === 'waiting') {
    return durations[lane].map((ms) => Math.round(ms * cadence.rest))
  }
  return durations[lane]
}

export function frameAt(times: readonly number[], elapsedMs: number) {
  let remaining = elapsedMs % times.reduce((total, ms) => total + ms, 0)
  for (const [index, ms] of times.entries()) {
    if (remaining < ms) return index
    remaining -= ms
  }
  return 0
}

export function lookSector(dx: number, dy: number, size: number, previous: number | null) {
  if (Math.hypot(dx, dy) < size * 0.14) return null
  const direction = Math.atan2(dx, -dy) / (Math.PI / 8)
  if (previous !== null) {
    const offset = ((direction - previous + 24) % 16) - 8
    if (Math.abs(offset) <= 0.64) return previous
  }
  return (Math.round(direction) + 16) % 16
}
