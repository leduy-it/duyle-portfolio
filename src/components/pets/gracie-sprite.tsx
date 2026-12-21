'use client'
import { MotionPet, motionCatalog } from './motion-pet'
import { AtlasPet, type PetLane } from './atlas-pet'
export type GraciePose =
  'rest' | 'sleep' | 'idle' | 'greeting' | 'thinking' | 'ready' | 'error' | 'left' | 'right' | 'waiting'
const lanes: Record<GraciePose, PetLane> = {
  rest: 'idle', sleep: 'idle',
  idle: 'idle',
  greeting: 'waving',
  thinking: 'running',
  ready: 'review',
  error: 'failed',
  left: 'running-left',
  right: 'running-right',
  waiting: 'waiting',
}
export function GracieSprite({
  pet = 'bunny',
  file = 'spritesheet.webp',
  pose = 'idle',
  reducedMotion = false,
  className = '',
}: {
  pet?: string
  file?: string
  pose?: GraciePose
  stage?: number
  reducedMotion?: boolean
  className?: string
}) {
  // Pet and pose classes let level outfits show only on standing Gracie (see gracie-motion.css).
  const tags = `gracie-pet-${pet} gracie-pose-${pose}`
  if (!reducedMotion && (pose === 'rest' || pose === 'sleep') && motionCatalog[pet]?.[pose]) return <span className={`gracie-art ${tags} ${className}`}><MotionPet pet={pet} clip={pose} /></span>
  return (
    <AtlasPet
      pet={pet}
      file={file}
      lane={lanes[pose]}
      reducedMotion={reducedMotion}
      follow
      className={`gracie-art ${tags} ${className}`}
    />
  )
}
