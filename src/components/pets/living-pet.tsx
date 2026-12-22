'use client'
import { useEffect, useRef, useState } from 'react'
import type { Species } from '@/data/pets/catalog'
import { formClips, petAppearance } from '@/lib/pets/appearance'
import { petCadence } from '@/lib/pets/motion'
import { AtlasPet, type PetLane } from './atlas-pet'
import { MotionPet, clipsFor } from './motion-pet'

const directions = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']
const forward = 4
const origin = { x: 0, y: 0, duration: 0 }
const idle = { clip: '', still: false, lane: 'idle' as PetLane }

export function LivingPet({ species, stage, enabled = true }: { species: Species; stage: number; enabled?: boolean }) {
  const appearance = petAppearance(species, stage)
  return <LivingPetMotion key={`${species}/${stage}/${enabled}`} {...appearance} enabled={enabled} />
}

function LivingPetMotion({ pet, file, enabled }: ReturnType<typeof petAppearance> & { enabled: boolean }) {
  const root = useRef<HTMLSpanElement>(null)
  const [position, setPosition] = useState(origin)
  const [pose, setPose] = useState(idle)
  useEffect(() => {
    const node = root.current
    if (!node || !enabled) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const clips = clipsFor(pet, file)
    const cadence = petCadence(pet, file)
    let position = origin
    let visible = false
    let timer = 0
    let heading = forward

    function later(action: () => void, ms: number) {
      timer = window.setTimeout(action, ms)
    }

    function play(name: string, next: () => void) {
      const clip = clips?.[name]
      if (!clip) {
        next()
        return
      }
      setPose({ ...idle, clip: name })
      later(next, clip.frames * clip.frameMs)
    }

    function turn(target: number, done: () => void) {
      const delta = (target - heading + 8) % 8
      if (!delta || !clips) { heading = target; done(); return }
      heading = (heading + (delta <= 4 ? 1 : -1) + 8) % 8
      const next = `walk-${directions[heading]}`
      if (clips[next]) setPose({ ...idle, clip: next, still: true })
      later(() => turn(target, done), 76)
    }

    function stroll() {
      const quiet = Math.random() < 0.24 ? (Math.random() < 0.25 ? 'sleep' : 'rest') : ''
      if (quiet && clips?.[quiet]) {
        setPose({ ...idle, clip: quiet })
        later(schedule, quiet === 'sleep' ? 10000 : 5500)
        return
      }
      const next = {
        x: Math.round((Math.random() * 2 - 1) * cadence.range),
        y: clips ? Math.round(Math.random() * 18 - 9) : 0,
      }
      const dx = next.x - position.x
      const dy = next.y - position.y
      const distance = Math.hypot(dx, dy)
      if (distance < 8) {
        later(stroll, 2300)
        return
      }
      const direction = (Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) + 8) % 8
      const walk = `walk-${directions[direction]}`
      function proceed() {
        const duration = Math.max(760, Math.round(distance * 1000 / cadence.speed))
        setPose({ ...idle, clip: clips?.[walk] ? walk : '', lane: dx >= 0 ? 'running-right' : 'running-left' })
        position = { ...next, duration }
        setPosition(position)
        later(() => turn(forward, () => play('stop-s', schedule)), duration)
      }
      turn(direction, () => {
        if (direction === forward) play('start-s', proceed)
        else proceed()
      })
    }

    function schedule() {
      clearTimeout(timer)
      heading = forward
      setPose(idle)
      if (media.matches) {
        position = origin
        setPosition(origin)
      }
      if (!visible || document.hidden || media.matches) return
      later(stroll, (8000 + Math.random() * 10000) * cadence.rest)
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule() })
    observer.observe(node)
    document.addEventListener('visibilitychange', schedule)
    media.addEventListener('change', schedule)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
      document.removeEventListener('visibilitychange', schedule)
      media.removeEventListener('change', schedule)
    }
  }, [enabled, pet, file])
  return <span ref={root} className="living-pet" style={{
    transform: `translate(${position.x}px, ${position.y}px)`,
    transitionDuration: `${position.duration}ms`,
  }}>
    {pose.clip ? <MotionPet pet={pet} clip={pose.clip} still={pose.still} root={formClips(file).root} /> : <AtlasPet pet={pet} file={file} follow={pose.lane === 'idle'} lane={pose.lane} />}
  </span>
}
