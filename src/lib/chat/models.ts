// Checked live on 2026-12-22: every reply came from the free router, in 2.4 to 5.6 s, after the
// named models failed. Ling Flash has been withdrawn, so the router goes first.
export const CHAT_MODEL_CANDIDATES = [
  'openrouter/free',
  'google/gemma-4-31b-it:free',
  'google/gemma-4-26b-a4b-it:free',
] as const
export function getModelChain(): string[] {
  const override = process.env.OPENROUTER_MODEL?.trim()
  const freeOverride = override === 'openrouter/free' || override?.endsWith(':free')
  return [...new Set([...(freeOverride && override ? [override] : []), ...CHAT_MODEL_CANDIDATES])].slice(0, 3)
}
