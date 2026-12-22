'use client'
import { MotionPet, motionCatalog } from './motion-pet'
import { AtlasPet, type PetLane } from './atlas-pet'
import { useSyncExternalStore } from 'react'
import { gracieRoot, onLevelChange } from '@/components/motion/gracie-level'

const BASE = '/pets/hatch-pet-plus/bunny'
export type GraciePose =
  'rest' | 'doze' | 'sleep' | 'idle' | 'greeting' | 'thinking' | 'ready' | 'error' | 'left' | 'right' | 'waiting'
const lanes: Record<GraciePose, PetLane> = {
  rest: 'idle', doze: 'idle', sleep: 'idle',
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
  // A levelled-up Gracie is a different atlas. Of the motion clips she has only her two naps so far.
  const root = useSyncExternalStore(onLevelChange, () => gracieRoot(), () => BASE)
  const levelled = pet === 'bunny' && root !== BASE
  const tags = `gracie-pet-${pet} gracie-pose-${pose}`
  if (!reducedMotion && (pose === 'doze' || pose === 'sleep' || (pose === 'rest' && !levelled)) && motionCatalog[pet]?.[pose]) return <span className={`gracie-art ${tags} ${className}`}><MotionPet pet={pet} clip={pose} root={levelled ? root : undefined} /></span>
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
