import './gracie-motion.css'

/**
 * Slow pixel sky behind every page. Pixels are box-shadows on one 2px element per layer, placed with a
 * fixed seed (same markup on server and client) and repeated one screen lower, so a translateY loop is
 * seamless. Only transform and opacity animate; under reduced motion it is a still field.
 */
function pixels(count: number, seed: number, alpha: [number, number]) {
  let s = seed
  const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
  const out: string[] = []
  for (let i = 0; i < count; i++) {
    const x = (rand() * 100).toFixed(2)
    const y = (rand() * 100).toFixed(2)
    const a = (alpha[0] + rand() * (alpha[1] - alpha[0])).toFixed(2)
    const tone = rand() > 0.82 ? 'var(--accent-warm, 255 153 51)' : 'var(--accent)'
    out.push(`${x}vw ${y}vh rgb(${tone} / ${a})`, `${x}vw calc(${y}vh + 100vh) rgb(${tone} / ${a})`)
  }
  return out.join(',')
}

const far = pixels(46, 7, [0.12, 0.3])
const near = pixels(18, 41, [0.22, 0.45])
const twinkle = pixels(10, 97, [0.35, 0.6])

export function LivingBackground() {
  return (
    <div className="living-bg" aria-hidden="true">
      <span className="living-bg-glow" />
      <span className="living-bg-layer living-bg-far" style={{ boxShadow: far }} />
      <span className="living-bg-layer living-bg-near" style={{ boxShadow: near }} />
      <span className="living-bg-layer living-bg-twinkle" style={{ boxShadow: twinkle }} />
    </div>
  )
}
