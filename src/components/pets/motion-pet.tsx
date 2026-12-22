'use client'
import { useEffect, useRef, type CSSProperties } from 'react'
import catalog from '@/data/pets/motion-catalog.json'
import { formClips } from '@/lib/pets/appearance'
import { AtlasPet } from './atlas-pet'

type MotionClip = { file: string; frames: number; frameMs: number; direction: string; loop: boolean }
export const motionCatalog: Record<string, Record<string, MotionClip>> = catalog

/** The clips that show this form. A later Gracie has fewer; her sheet covers the other moves. */
export function clipsFor(pet: string, file: string): Record<string, MotionClip> | undefined {
  const { only } = formClips(file), clips = motionCatalog[pet]
  return only && clips ? Object.fromEntries(Object.entries(clips).filter(([name]) => only.includes(name))) : clips
}

/** `root` points at another folder holding the same clips, for a levelled-up Gracie. */
export function MotionPet({ pet, clip, still = false, root }: { pet: string; clip: string; still?: boolean; root?: string }) {
  const motion = motionCatalog[pet]?.[clip]
  if (!motion) return <AtlasPet pet={pet} />
  return <MotionStrip key={`${root ?? pet}/${clip}`} pet={pet} motion={motion} still={still} root={root} />
}

function MotionStrip({ pet, motion, still, root }: { pet: string; motion: MotionClip; still: boolean; root?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    let visible = false
    function sync() { node!.style.animationPlayState = visible && !document.hidden ? 'running' : 'paused' }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
    observer.observe(node)
    document.addEventListener('visibilitychange', sync)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', sync) }
  }, [])
  const steps = motion.loop ? motion.frames : motion.frames - 1
  return <span ref={ref} aria-hidden="true" className="atlas-pet motion-pet" data-pet={pet} style={{
    backgroundImage: `url('${root ?? `/pets/hatch-pet-plus/${pet}`}/motion/${motion.file}')`,
    backgroundSize: `${motion.frames * 100}% 100%`,
    '--motion-end': motion.loop ? `${motion.frames / (motion.frames - 1) * 100}%` : '100%',
    animationDuration: `${steps * motion.frameMs}ms`,
    animationTimingFunction: `steps(${Math.max(1, steps)})`,
    animationIterationCount: motion.loop ? 'infinite' : 1,
    animationFillMode: 'forwards',
    animationName: still || motion.frames <= 1 ? 'none' : 'motion-strip',
    animationPlayState: 'paused',
    ...(still ? { backgroundPosition: '0 0' } : {}),
  } as CSSProperties} />
}
