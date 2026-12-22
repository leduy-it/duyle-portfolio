'use client'

import { useState, useSyncExternalStore } from 'react'
import { LEVEL_STEPS, MAX_LEVEL, chooseForm, currentForm, currentLevel, onLevelChange, readCarrots } from '@/components/motion/gracie-level'
import './gracie-forms.css'

const NAMES: [string, string][] = [
  ['Classic', 'Bản gốc'],
  ['Red scarf', 'Khăn đỏ'],
  ['Violet cape', 'Áo tím'],
  ['Gold crown', 'Vương miện'],
  ['Night sky', 'Trời đêm'],
]
const subscribe = (fn: () => void) => onLevelChange(fn)

/** Her wardrobe: all five forms, free to wear from the first visit. Carrots only raise her level. */
export function GracieForms({ vi }: { vi: boolean }) {
  const [open, setOpen] = useState(false)
  const level = useSyncExternalStore(subscribe, currentLevel, () => 1)
  const form = useSyncExternalStore(subscribe, currentForm, () => 1)
  const left = level < MAX_LEVEL ? Math.max(1, LEVEL_STEPS[level - 1] - readCarrots()) : 0
  return <>
    <button type="button" className="gracie-forms-toggle" aria-expanded={open} aria-controls="gracie-forms"
      data-track="pet:forms" onClick={() => setOpen(!open)}>
      {vi ? 'Tủ đồ' : 'Outfits'}<span aria-hidden="true">{open ? '▴' : '▾'}</span>
    </button>
    {open && <div id="gracie-forms" className="gracie-forms" role="group" aria-label={vi ? 'Chọn đồ cho Gracie' : 'Pick Gracie’s outfit'}>
      <ul>
        {NAMES.map(([en, viName], i) => <li key={en}>
          <button type="button" aria-pressed={i + 1 === form} data-track={`pet:form-${i + 1}`} onClick={() => chooseForm(i + 1)}>
            <i aria-hidden="true" style={{ backgroundPosition: `${i * 25}% 0` }} />
            <span>{vi ? viName : en}</span>
          </button>
        </li>)}
      </ul>
      <p>{vi ? 'Chọn bộ nào cũng được.' : 'Pick any outfit.'}{' '}
        {left
          ? (vi ? `Bấm chỗ trống trên trang để cho ăn, còn ${left} củ là lên Lv ${level + 1}.` : `Click empty space to feed her: ${left} more to Lv ${level + 1}.`)
          : (vi ? 'Gracie đã lên cấp cao nhất.' : 'She has reached her top level.')}</p>
    </div>}
  </>
}
