import type { CSSProperties } from 'react'
import './gracie-motion.css'

/** Strips cut from Gracie's own atlas, 96x104 per frame (see public/pets/hatch-pet-plus/SOURCE.md). */
const strips = {
  walk: { frames: 8, ms: 960 },
  wave: { frames: 4, ms: 720 },
  idle: { frames: 6, ms: 1300 },
  thinking: { frames: 6, ms: 1500 },
  writing: { frames: 6, ms: 840 },
} as const

export type PixelGracieStrip = keyof typeof strips

/** Small pixel Gracie, stepped by CSS only. Stops on its first frame under reduced motion. */
export function PixelGracie({ strip = 'walk', size, className = '', style }: {
  strip?: PixelGracieStrip
  /** CSS pixels wide; leave out to size it from CSS. */
  size?: number
  className?: string
  style?: CSSProperties
}) {
  const { frames, ms } = strips[strip]
  return (
    <span
      aria-hidden="true"
      className={`pixel-gracie ${className}`}
      data-strip={strip}
      style={{
        width: size,
        backgroundImage: `url('/pets/hatch-pet-plus/bunny/strips/${strip}.webp')`,
        backgroundSize: `${frames * 100}% 100%`,
        animationDuration: `${ms}ms`,
        animationTimingFunction: `steps(${frames})`,
        ['--strip-end' as string]: `${(frames / (frames - 1)) * 100}%`,
        ...style,
      }}
    />
  )
}
