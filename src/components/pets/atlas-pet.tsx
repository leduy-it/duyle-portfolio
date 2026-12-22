'use client'
import { useEffect, useRef } from 'react'
import catalog from '@/data/pets/atlas-catalog.json'
import { sheetPath } from '@/lib/pets/appearance'
import { LANES, atlasFrameTimes, lookSector, type PetLane } from '@/lib/pets/motion'
import { gracieRoot, onLevelChange } from '@/components/motion/gracie-level'
import './atlas-pet.css'

export { LANES, type PetLane }
const pixelPets = new Set(catalog.filter((pet) => 'pixelArt' in pet && pet.pixelArt).map(({ id }) => id))

export function AtlasPet({
  pet = 'bunny',
  file = 'spritesheet.webp',
  lane = 'idle',
  className = '',
  reducedMotion = false,
  follow = false,
}: {
  pet?: string
  file?: string
  lane?: PetLane
  className?: string
  reducedMotion?: boolean
  follow?: boolean
}) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const baseRow = LANES.indexOf(lane)
    const waveRow = LANES.indexOf('waving')
    const baseTimes = atlasFrameTimes(pet, lane, file)
    const waveTimes = atlasFrameTimes(pet, 'waving', file)
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const active = () => visible && !document.hidden && !reducedMotion && !media.matches
    let visible = false
    let hover = el.matches(':hover')
    let frame = 0
    let waveFrame: number | null = null
    let direction: number | null = null
    let frameTimer = 0
    let lookTimer = 0
    let pointerTick = 0
    let pointerX = 0
    let pointerY = 0

    const paint = (row: number, col: number) => {
      if (el.dataset.frame === `${row}:${col}`) return
      el.style.backgroundPosition = `${(col / 7) * 100}% ${(row / 10) * 100}%`
      el.dataset.frame = `${row}:${col}`
    }
    const tick = () => {
      if (!active() || direction !== null) return
      if (waveFrame !== null && waveFrame < waveTimes.length) {
        paint(waveRow, waveFrame)
        frameTimer = window.setTimeout(tick, waveTimes[waveFrame++])
        return
      }
      waveFrame = null
      paint(baseRow, frame)
      frameTimer = window.setTimeout(tick, baseTimes[frame])
      frame = (frame + 1) % baseTimes.length
    }
    const clearLook = () => {
      cancelAnimationFrame(pointerTick)
      pointerTick = 0
      clearTimeout(lookTimer)
      direction = null
    }
    const restart = () => {
      clearTimeout(frameTimer)
      clearLook()
      frame = 0
      waveFrame = null
      paint(baseRow, 0)
      tick()
    }
    const enter = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || hover) return
      hover = true
      if (!active() || lane !== 'idle') return
      clearTimeout(frameTimer)
      clearLook()
      frame = 0
      waveFrame = 0
      tick()
    }
    const leave = () => {
      hover = false
      if (waveFrame !== null) restart()
    }
    const endLook = () => {
      if (direction === null) return
      clearLook()
      frame = 0
      tick()
    }
    const updateLook = () => {
      pointerTick = 0
      const rect = el.getBoundingClientRect()
      const next = lookSector(
        pointerX - rect.x - rect.width / 2,
        pointerY - rect.y - rect.height / 2,
        Math.min(rect.width, rect.height),
        direction,
      )
      if (next === null) {
        endLook()
        return
      }
      direction = next
      clearTimeout(frameTimer)
      paint(9 + Math.floor(next / 8), next % 8)
      clearTimeout(lookTimer)
      lookTimer = window.setTimeout(endLook, 760)
    }
    const pointer = (event: PointerEvent) => {
      if (!active() || lane !== 'idle' || hover || event.pointerType === 'touch') return
      pointerX = event.clientX
      pointerY = event.clientY
      if (!pointerTick) pointerTick = requestAnimationFrame(updateLook)
    }
    // Gracie (the bunny) wears her current outfit, unless a form is named by its full path.
    const sheetUrl = () => `url('${pet === 'bunny' && file === 'spritesheet.webp' ? `${gracieRoot()}/${file}` : sheetPath(pet, file)}')`
    const stopLevel = onLevelChange(() => { if (visible) el.style.backgroundImage = sheetUrl() })
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) el.style.backgroundImage = sheetUrl()
      restart()
    })
    observer.observe(el)
    if (lane === 'idle') {
      el.addEventListener('pointerenter', enter)
      el.addEventListener('pointerleave', leave)
      if (follow) window.addEventListener('pointermove', pointer, { passive: true })
    }
    document.addEventListener('visibilitychange', restart)
    media.addEventListener('change', restart)
    restart()
    return () => {
      clearTimeout(frameTimer)
      clearLook()
      observer.disconnect()
      el.removeEventListener('pointerenter', enter)
      el.removeEventListener('pointerleave', leave)
      window.removeEventListener('pointermove', pointer)
      document.removeEventListener('visibilitychange', restart)
      stopLevel()
      media.removeEventListener('change', restart)
    }
  }, [lane, follow, reducedMotion, pet, file])
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={`atlas-pet ${className}`}
      data-pet={pet}
      data-lane={lane}
      data-pixel={pixelPets.has(pet) || undefined}
    />
  )
}
