/**
 * Gracie's level, earned by the carrots she eats in the click play. Kept in this browser only
 * (localStorage); nothing is sent anywhere. Each level adds one piece to her outfit.
 */
const KEY = 'gracie.carrots.v1'
/** Carrots needed to reach level 2, 3, 4, 5 and 6. */
export const LEVEL_STEPS = [5, 15, 30, 60, 100]
export const MAX_LEVEL = LEVEL_STEPS.length + 1

const levelFor = (eaten: number) => 1 + LEVEL_STEPS.filter((n) => eaten >= n).length

export function readCarrots(): number {
  try { return Math.max(0, Number(JSON.parse(localStorage.getItem(KEY) ?? '{}').eaten) || 0) } catch { return 0 }
}

/** Shows the saved level on <html data-gracie-level>, which the outfit styles read. */
export function showLevel(level = levelFor(readCarrots())) {
  if (level > 1) document.documentElement.dataset.gracieLevel = String(level)
  else delete document.documentElement.dataset.gracieLevel
  return level
}

/** Counts one eaten carrot; returns the new level when it just went up. */
export function eatCarrot(): number | null {
  const before = readCarrots()
  const eaten = before + 1
  try { localStorage.setItem(KEY, JSON.stringify({ eaten })) } catch { /* private mode: level lasts this visit */ }
  const was = levelFor(before), now = levelFor(eaten)
  showLevel(now)
  return now > was ? now : null
}
