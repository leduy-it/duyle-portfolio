'use client'
import { useSyncExternalStore } from 'react'
import catalog from '@/data/pets/atlas-catalog.json'
import { chooseForm, currentForm, onLevelChange } from '@/components/motion/gracie-level'
const KEY = 'duy:companion:selection:v1',
  EVENT = 'duy:companion-selection'
let memory = ''
function snapshot() {
  try {
    return localStorage.getItem(KEY) || memory
  } catch {
    return memory
  }
}
function subscribe(callback: () => void) {
  window.addEventListener('storage', callback)
  window.addEventListener(EVENT, callback)
  return () => {
    window.removeEventListener('storage', callback)
    window.removeEventListener(EVENT, callback)
  }
}
export function useCompanionSelection() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => '')
  // Gracie wears one outfit everywhere, whether it was picked in her chat or in the studio.
  const outfit = useSyncExternalStore(onLevelChange, currentForm, () => 1) - 1
  let value: { id?: string; stage?: number } = {}
  try {
    value = JSON.parse(raw || '{}')
  } catch {}
  const pet = catalog.find((p) => p.id === value.id) || catalog.find((p) => p.id === 'bunny')!
  const isGracie = pet.id === 'bunny'
  const stage = isGracie ? outfit : Number.isInteger(value.stage)
    ? Math.max(0, Math.min(pet.stages.length - 1, value.stage!))
    : 0
  const form = pet.stages[stage]
  return {
    pet,
    stage,
    // The plain sheet name follows her outfit, see AtlasPet.
    file: isGracie ? 'spritesheet.webp' : form.spritesheetPath,
    name: isGracie ? 'Gracie' : form.name,
    setCompanion: (id: string, nextStage?: number) => {
      const next = catalog.find((p) => p.id === id)
      if (!next) return
      memory = JSON.stringify({
        id,
        stage: Math.max(0, Math.min(next.stages.length - 1, nextStage ?? 0)),
      })
      if (id === 'bunny' && nextStage !== undefined) chooseForm(nextStage + 1)
      try {
        localStorage.setItem(KEY, memory)
      } catch {}
      window.dispatchEvent(new Event(EVENT))
    },
  }
}
