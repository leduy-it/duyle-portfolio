import crypto from 'node:crypto'
import { cookies } from 'next/headers'
const COOKIE_NAME = 'pf_admin',
  TTL_SECONDS = 60 * 60 * 24 * 7
const localSecret = crypto.randomBytes(32).toString('hex')
function getAdminSecret() {
  const secret = process.env.ADMIN_SECRET
  if (secret && secret.length >= 32) return secret
  if (process.env.NODE_ENV !== 'production') return localSecret
  throw Error('admin_unconfigured')
}
function normalizePassphrase(value: string) {
  return value.normalize('NFKC').trim().toLowerCase()
}
export function getAdminPassphrase() {
  return normalizePassphrase(process.env.ADMIN_PASSPHRASE || '')
}
export function adminConfigured() {
  return Boolean(
    getAdminPassphrase() &&
    (process.env.NODE_ENV !== 'production' || (process.env.ADMIN_SECRET?.length || 0) >= 32)
  )
}
function constantEqual(a: string, b: string) {
  return crypto.timingSafeEqual(
    crypto.createHash('sha256').update(a).digest(),
    crypto.createHash('sha256').update(b).digest()
  )
}
export function timingSafeEqualStr(a: string, b: string) {
  return constantEqual(normalizePassphrase(a), normalizePassphrase(b))
}
export function passphraseMatches(provided: string) {
  return (
    adminConfigured() &&
    provided.length <= 256 &&
    Boolean(provided.trim()) &&
    timingSafeEqualStr(provided, getAdminPassphrase())
  )
}
/** "admin" sees everything. "counts" sees the numbers, never what visitors wrote. */
export type AdminRole = 'admin' | 'counts'
/** The owner's own name opens the counts. It is no secret and is not meant to be one. */
export function isCountsWord(provided: string) {
  const letters = provided
    .normalize('NFD')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/[^a-z]/g, '')
  return provided.length <= 40 && /^(?:leduy|duyle){1,2}$/.test(letters)
}
export function roleFor(provided: string): AdminRole | null {
  if (passphraseMatches(provided)) return 'admin'
  return adminConfigured() && isCountsWord(provided) ? 'counts' : null
}
function sign(payload: string) {
  return crypto.createHmac('sha256', getAdminSecret()).update(payload).digest('base64url')
}
export function buildAdminCookie(role: AdminRole = 'admin') {
  if (!adminConfigured()) throw Error('admin_unconfigured')
  const expiry = Math.floor(Date.now() / 1000) + TTL_SECONDS,
    payload = `${role}|${expiry}`
  return {
    name: COOKIE_NAME,
    value: `${payload}|${sign(payload)}`,
    maxAge: TTL_SECONDS,
  }
}
export function adminCookieRole(value: string | undefined): AdminRole | null {
  if (!value || value.length > 200 || !adminConfigured()) return null
  const [role, expiryStr, sig, ...extra] = value.split('|')
  if (
    extra.length ||
    (role !== 'admin' && role !== 'counts') ||
    !/^\d{10,11}$/.test(expiryStr || '') ||
    !/^[A-Za-z0-9_-]{43}$/.test(sig || '')
  )
    return null
  const expiry = Number(expiryStr),
    now = Math.floor(Date.now() / 1000)
  if (expiry <= now || expiry > now + TTL_SECONDS + 60) return null
  try {
    return constantEqual(sign(`${role}|${expiryStr}`), sig) ? role : null
  } catch {
    return null
  }
}
/** Only the full passphrase counts here. */
export function verifyAdminCookieValue(value: string | undefined) {
  return adminCookieRole(value) === 'admin'
}
export async function adminRole() {
  const store = await cookies()
  return adminCookieRole(store.get(COOKIE_NAME)?.value)
}
/** The full passphrase. Anything that shows what visitors wrote asks for this. */
export async function isAdminRequest() {
  return (await adminRole()) === 'admin'
}
/** Either way in. Enough for counts, and for leaving the owner's own visits out. */
export async function isOwnerRequest() {
  return (await adminRole()) !== null
}
export const ADMIN_COOKIE_NAME = COOKIE_NAME
