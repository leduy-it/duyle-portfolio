import { replyLanguage } from './language'

/** Short questions offered after an answer. Every one can be answered from the public knowledge. */
const questions = {
  who: ['Who is Michael?', 'Duy là ai?'],
  work: ['Where has Michael worked?', 'Duy đã làm ở đâu?'],
  growtrics: ['What did he build at Growtrics?', 'Duy làm gì ở Growtrics?'],
  ocr: ['How good is his OCR work?', 'OCR của Duy đạt kết quả gì?'],
  latency: ['How did he cut latency?', 'Duy giảm độ trễ thế nào?'],
  platform: ['What does his MLOps platform do?', 'MLOps platform của Duy làm gì?'],
  awards: ['Which awards has he won?', 'Duy có giải thưởng gì?'],
  papers: ['What has he published?', 'Duy có công trình nghiên cứu nào?'],
  style: ['What is his work style?', 'Phong cách làm việc của Duy ra sao?'],
  start: ['Where should a recruiter start?', 'Nhà tuyển dụng nên xem gì trước?'],
  contact: ['How do I reach Michael?', 'Liên hệ Duy thế nào?'],
  films: ['Which film should I watch?', 'Gợi ý một phim đi'],
  photos: ['Show me a photo of him', 'Cho xem ảnh của Duy'],
  games: ['Any games here?', 'Ở đây có game gì chơi?'],
  gracie: ['What are your five levels?', 'Gracie có mấy cấp độ?'],
} as const
type Topic = keyof typeof questions

const paths: Record<Topic, Topic[]> = {
  who: ['work', 'awards', 'photos'],
  work: ['growtrics', 'ocr', 'platform'],
  growtrics: ['ocr', 'style', 'awards'],
  ocr: ['latency', 'platform', 'growtrics'],
  latency: ['ocr', 'platform', 'style'],
  platform: ['latency', 'ocr', 'contact'],
  awards: ['papers', 'growtrics', 'photos'],
  papers: ['awards', 'work', 'style'],
  style: ['work', 'start', 'contact'],
  start: ['work', 'awards', 'contact'],
  contact: ['start', 'work', 'photos'],
  films: ['games', 'photos', 'gracie'],
  photos: ['who', 'films', 'work'],
  games: ['gracie', 'films', 'work'],
  gracie: ['games', 'who', 'films'],
}
// Specific subjects first, so "OCR at Growtrics" follows OCR.
const patterns: [Topic, RegExp][] = [
  ['latency', /\b(latency|faster|do tre|toc do)\b/],
  ['ocr', /\b(ocr|runsystem|gmo|document ai|nhan dang)\b/],
  ['platform', /\b(mlops|gpu|kubernetes|platform)\b/],
  ['growtrics', /\b(growtrics|talotrace|edtech)\b/],
  ['awards', /\b(awards?|prizes?|hackathon|zalo|lifemate|wise|giai thuong|giai nhat)\b/],
  ['papers', /\b(papers?|publish(ed)?|publications?|research|jabes|nghien cuu|bai bao|cong trinh)\b/],
  ['start', /\b(recruiters?|hiring|hire|tuyen dung|resume|cv)\b/],
  ['contact', /\b(contact|reach|email|schedule|lien he|hen gap)\b/],
  ['films', /\b(films?|movies?|cinema|phim)\b/],
  ['games', /\b(games?|arcade|play|choi)\b/],
  ['gracie', /\b(gracie|levels?|pets?|bunny|tho|cap do|thu cung)\b/],
  ['photos', /\b(photos?|pictures?|portraits?|handsome|dep trai|hinh|anh cua)\b/],
  ['style', /\b(style|team|alone|phong cach|lam nhom)\b/],
  ['work', /\b(work(ed|s)?|experience|projects?|build|built|career|smartpay|stack|kinh nghiem|lam o dau|cong viec|du an)\b/],
  ['who', /\b(who|la ai|about him)\b/],
]
const plain = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()

export const topicOf = (question: string): Topic | undefined => patterns.find(([, pattern]) => pattern.test(plain(question)))?.[0]

/** Up to three questions that lead on from the last one and have not been asked yet. */
export function followUps(asked: string[]): string[] {
  const last = asked.at(-1)
  if (!last) return []
  const language = replyLanguage(last) === 'vi' ? 1 : 0
  const topic = topicOf(last)
  const done = new Set(asked.map(topicOf))
  const order: Topic[] = [...(topic ? paths[topic] : []), 'work', 'awards', 'films', 'contact']
  return [...new Set(order)].filter(name => !done.has(name)).slice(0, 3).map(name => questions[name][language])
}

/** True once a streaming reply holds more than its "[Michael's agent]" prefix. */
export const hasAnswer = (text: string) => text.replace(/^\s*\[[^\]]*\]?\s*/, '').trim().length > 0

export const allFollowUps = Object.entries(questions) as [Topic, readonly [string, string]][]
