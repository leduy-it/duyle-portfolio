/** The ways Gracie makes the words of a reply. Each is one six-frame strip in bunny/strips/make-*.webp. */
export const WAYS = ['pencil', 'brush', 'forge', 'garden'] as const
export type Way = (typeof WAYS)[number]

/** Any way but the last one, so two replies in a row never look the same. */
export function otherWay(last: Way | null, random = Math.random): Way {
  const rest = WAYS.filter(way => way !== last)
  return rest[Math.min(rest.length - 1, Math.floor(random() * rest.length))]
}

let way: Way | null = null
/** Picks the way for the next reply and fetches its strip while she is still thinking. */
export function prepareWay() {
  way = otherWay(way)
  if (typeof Image !== 'undefined') new Image().src = `/pets/hatch-pet-plus/bunny/strips/make-${way}.webp`
}
export function currentWay(): Way { return (way ??= otherWay(null)) }
