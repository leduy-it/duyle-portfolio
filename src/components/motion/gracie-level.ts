/**
 * Gracie's level, earned by the carrots she eats in the click play. Saved in a first-party cookie
 * on this site (one year), so it survives reloads and new tabs; nothing is sent anywhere else.
 *
 * Each level past the first is a whole new Gracie atlas, made with the hatch-pet evolution
 * pipeline (public/pets/gracie-stages/SOURCE.md). A host only picks which sheet to read:
 * there are no outfit layers drawn on top of her.
 */
const COOKIE = 'gracie_carrots'
const OLD_KEY = 'gracie.carrots.v1'
const EVENT = 'gracie-level'

/** Carrots needed to reach level 2, 3 and 4. Kept small: a few clicks each. */
export const LEVEL_STEPS = [3, 8, 15]
export const MAX_LEVEL = LEVEL_STEPS.length + 1

/**
 * Levels whose atlas exists. A level not listed falls back to the highest listed one below it,
 * so a level can be counted before its art ships.
 */
const STAGES: Record<number, string> = {
  1: '/pets/hatch-pet-plus/bunny',
  2: '/pets/gracie-stages/lv2',
}

export const levelFor = (eaten: number) => 1 + LEVEL_STEPS.filter((n) => eaten >= n).length

export function readCarrots(): number {
  if (typeof document === 'undefined') return 0
  const m = document.cookie.match(/(?:^|;\s*)gracie_carrots=(\d+)/)
  if (m) return Number(m[1])
  // Carry over the count saved by v2.6.0, once.
  try {
    const old = Math.max(0, Number(JSON.parse(localStorage.getItem(OLD_KEY) ?? '{}').eaten) || 0)
    if (old) { writeCarrots(old); localStorage.removeItem(OLD_KEY) }
    return old
  } catch { return 0 }
}

function writeCarrots(n: number) {
  document.cookie = `${COOKIE}=${n}; Max-Age=31536000; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
}

export function currentLevel() { return levelFor(readCarrots()) }

/** Where this level's Gracie lives: a folder shaped like hatch-pet-plus/bunny. */
export function gracieRoot(level = currentLevel()) {
  for (let l = level; l >= 1; l--) if (STAGES[l]) return STAGES[l]
  return STAGES[1]
}

/** Shows the level on <html data-gracie-level> and tells every Gracie to swap her sheet. */
export function showLevel(level = currentLevel()) {
  if (level > 1) document.documentElement.dataset.gracieLevel = String(level)
  else delete document.documentElement.dataset.gracieLevel
  window.dispatchEvent(new Event(EVENT))
  return level
}

export function onLevelChange(fn: () => void) {
  window.addEventListener(EVENT, fn)
  return () => window.removeEventListener(EVENT, fn)
}

/** Counts one eaten carrot; returns the new level when it just went up. */
export function eatCarrot(): number | null {
  const before = readCarrots()
  writeCarrots(before + 1)
  const was = levelFor(before), now = levelFor(before + 1)
  if (now > was) { showLevel(now); return now }
  return null
}
