import './org-logo.css'

/** Official logos, small accents beside a name (see public/images/logos/SOURCES.md). */
const LOGOS: Record<string, { src: string; alt: string }[]> = {
  growtrics: [{ src: '/images/logos/growtrics.svg', alt: 'Growtrics' }],
  smartpay: [{ src: '/images/logos/smartpay.webp', alt: 'SmartPay' }],
  'zalo-ai-challenge': [{ src: '/images/logos/zalo-ai-challenge.webp', alt: 'Zalo AI Challenge' }],
  'soict-hackathon': [{ src: '/images/logos/soict.webp', alt: 'SoICT' }, { src: '/images/logos/naver.webp', alt: 'NAVER' }],
  'hcmc-dost-award': [{ src: '/images/logos/hcmc-dost.webp', alt: 'HCMC Department of Science & Technology' }],
  'jabes-2026': [{ src: '/images/logos/jabes.webp', alt: 'JABES' }],
}

/** A small logo on a fixed dark plate, so white marks read in both themes. Renders nothing without one. */
export function OrgLogo({ id, size = 'sm' }: { id: string; size?: 'sm' | 'md' }) {
  const logos = LOGOS[id]
  if (!logos) return null
  return (
    <span className={`org-logos org-logos-${size}`}>
      {logos.map((logo) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={logo.src} src={logo.src} alt={logo.alt} className="org-logo" loading="lazy" decoding="async" />
      ))}
    </span>
  )
}

/** Growtrics only: the Talotrace line Duy asked for. */
/** `link={false}` inside a card that is itself a link (no nested anchors). */
export function TalotraceNote({ vi, link = true }: { vi: boolean; link?: boolean }) {
  return (
    <span className="talotrace-note">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/logos/talotrace.svg" alt="" width={16} height={16} />
      <span>
        {vi ? 'Cũng tham gia ' : 'Also worked on '}
        {link ? <a href="https://talotrace.ai" target="_blank" rel="noopener noreferrer">Talotrace</a> : <b>Talotrace</b>}
        {vi ? ', sản phẩm con của Growtrics' : ', a Growtrics product'}
      </span>
    </span>
  )
}

/** Who is in each card's picture: Gracie from Growtrics on, her earlier drafts before that. */
const MASCOT: Record<string, { name: string; era?: string }> = {
  'soict-hackathon': { name: 'v0.1', era: '2023' },
  smartpay: { name: 'v0.2', era: '2024' },
  'gmo-runsystem': { name: 'v0.3', era: '2024–25' },
  'mlops-platform': { name: 'v0.4' },
  'hcmc-dost-award': { name: 'v0.9', era: '2025' },
  growtrics: { name: 'Gracie' },
  'zalo-ai-challenge': { name: 'Gracie' },
}

export function MascotTag({ id, vi }: { id: string; vi: boolean }) {
  const m = MASCOT[id]
  if (!m) return null
  const pre = m.name !== 'Gracie'
  return (
    <span className="mascot-tag" data-pre={pre || undefined}>
      {vi ? 'linh vật · ' : 'mascot · '}
      {pre ? (vi ? `tiền Gracie ${m.name}` : `pre-Gracie ${m.name}`) : 'Gracie'}
      {m.era ? ` · ${m.era}` : ''}
    </span>
  )
}
