import { allowRequest } from '@/lib/server/redis'
import { normalizeText } from './documents'
import { publicSourceUrl, type ChatSource } from './sources'

export interface WebEvidence extends ChatSource { text: string }
export type WebSearchResult = { status: 'ok' | 'unavailable' | 'skipped'; evidence: WebEvidence[] }
const cache = new Map<string, { evidence: WebEvidence[]; expires: number }>()
const inFlight = new Map<string, Promise<WebSearchResult>>()

export function shouldSearchWeb(question: string): boolean {
  const text = normalizeText(question)
  if (/\b(search|look up|browse|verify|sources|citations|latest|current|today|this week|tim tren mang|tra cuu|dan nguon|moi nhat|hien nay|hom nay)\b/.test(text)) return true
  if (/\b(duy|michael|michalle|gracie|portfolio|leduy|pet|pets|arcade|my photos|your photos|anh cua|dep trai)\b/.test(text)) return false
  return text.trim().length >= 22 && /[?]|\b(explain|compare|recommend|research|how|what|why|rag|ocr|llm|ai|giai thich|so sanh|tai sao|the nao|kien thuc|phim|movie)\b/.test(text)
}
export function parseWebResults(payload: unknown): WebEvidence[] {
  const data = payload && typeof payload === 'object' && 'data' in payload ? (payload as { data: unknown }).data : []
  if (!Array.isArray(data)) return []
  const seen = new Set<string>()
  return data.flatMap(item => {
    const url = publicSourceUrl(item?.url)
    if (!url || seen.has(url) || typeof item.title !== 'string') return []
    seen.add(url)
    const text = [item.description, item.content].filter(value => typeof value === 'string').join('\n').slice(0, 1800)
    return [{ url, title: item.title.slice(0, 160), text }]
  }).slice(0, 3)
}

export async function searchWeb(question: string, signal?: AbortSignal): Promise<WebSearchResult> {
  if (!shouldSearchWeb(question)) return { status: 'skipped', evidence: [] }
  const key = process.env.JINA_API_KEY
  if (!key) return { status: 'unavailable', evidence: [] }
  // Only the latest question is sent to search, never the conversation, email or profile.
  const query = question.replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, '[email omitted]').slice(0, 400).trim()
  const hit = cache.get(query)
  if (hit && hit.expires > Date.now()) return { status: 'ok', evidence: hit.evidence }
  const pending = inFlight.get(query)
  if (pending) return pending
  const task = (async (): Promise<WebSearchResult> => {
    try {
      if (!(await allowRequest('jina-search', 'public-global-budget', 25, 86400))) return { status: 'unavailable', evidence: [] }
      const response = await fetch(`https://s.jina.ai/?q=${encodeURIComponent(query)}`, {
        headers: { Authorization: `Bearer ${key}`, Accept: 'application/json', 'X-Respond-With': 'no-content' },
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(10_000)]) : AbortSignal.timeout(10_000),
        cache: 'no-store',
      })
      if (!response.ok) return { status: 'unavailable', evidence: [] }
      const evidence = parseWebResults(await response.json())
      if (!evidence.length) return { status: 'unavailable', evidence: [] }
      if (cache.size >= 100) cache.delete(cache.keys().next().value!)
      cache.set(query, { evidence, expires: Date.now() + 15 * 60_000 })
      return { status: 'ok', evidence }
    } catch { return { status: 'unavailable', evidence: [] } }
  })()
  inFlight.set(query, task)
  try { return await task } finally { inFlight.delete(query) }
}
