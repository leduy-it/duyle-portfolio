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
const FORM_COOKIE = 'gracie_form'
const EVENT = 'gracie-level'

/** Carrots needed to reach levels 2 to 5. Kept small: a few clicks each. */
export const LEVEL_STEPS = [3, 8, 15, 25]
export const MAX_LEVEL = LEVEL_STEPS.length + 1

/** One folder per level, each shaped like hatch-pet-plus/bunny. The first is the original Gracie. */
const STAGES = [
  '/pets/hatch-pet-plus/bunny',
  '/pets/gracie-stages/lv2',
  '/pets/gracie-stages/lv3',
  '/pets/gracie-stages/lv4',
  '/pets/gracie-stages/lv5',
]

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

const YEAR = 31536000
function saveCookie(name: string, value: number, age = YEAR) {
  document.cookie = `${name}=${value}; Max-Age=${age}; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
}
function writeCarrots(n: number) { saveCookie(COOKIE, n) }

export function currentLevel() { return levelFor(readCarrots()) }

/**
 * The form she wears. Levelling up never takes an earlier form away: a visitor can go back to any
 * form they have reached, the original included. With no choice made she wears her newest one.
 */
export function pickForm(level: number, chosen: number | null) {
  return chosen && chosen >= 1 && chosen <= level ? chosen : level
}
function readChoice() {
  if (typeof document === 'undefined') return null
  const m = document.cookie.match(/(?:^|;\s*)gracie_form=(\d+)/)
  return m ? Number(m[1]) : null
}
export function currentForm() { return pickForm(currentLevel(), readChoice()) }

/** Wears a form already reached. Choosing the newest one clears the choice, so she keeps evolving. */
export function chooseForm(form: number) {
  const level = currentLevel()
  if (form < 1 || form > level) return
  saveCookie(FORM_COOKIE, form, form === level ? 0 : YEAR)
  showLevel(level)
}

/** Where a form's art lives. */
export function gracieRoot(form = currentForm()) {
  return STAGES[Math.min(STAGES.length, Math.max(1, form)) - 1]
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
