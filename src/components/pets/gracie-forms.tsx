'use client'

import { useState, useSyncExternalStore } from 'react'
import { LEVEL_STEPS, MAX_LEVEL, chooseForm, currentForm, currentLevel, onLevelChange, readCarrots } from '@/components/motion/gracie-level'
import './gracie-forms.css'

const NAMES: [string, string][] = [
  ['Original', 'Bản gốc'],
  ['Red scarf', 'Khăn đỏ'],
  ['Violet cape', 'Áo choàng tím'],
  ['Golden crown', 'Vương miện vàng'],
  ['Night sky', 'Trời đêm'],
]
const subscribe = (fn: () => void) => onLevelChange(fn)

/** Her five forms. Every form already reached stays available, the original one first. */
export function GracieForms({ vi }: { vi: boolean }) {
  const [open, setOpen] = useState(false)
  const level = useSyncExternalStore(subscribe, currentLevel, () => 1)
  const form = useSyncExternalStore(subscribe, currentForm, () => 1)
  const eaten = readCarrots()
  const left = level < MAX_LEVEL ? Math.max(1, LEVEL_STEPS[level - 1] - eaten) : 0
  return <>
    <button type="button" className="gracie-forms-toggle" aria-expanded={open} aria-controls="gracie-forms"
      data-track="pet:forms" onClick={() => setOpen(!open)}>
      Lv {level}<span aria-hidden="true">{open ? '▴' : '▾'}</span>
      <span className="sr-only">{vi ? ', xem các dạng của Gracie' : ', see Gracie’s forms'}</span>
    </button>
    {open && <div id="gracie-forms" className="gracie-forms">
      <ul>
        {NAMES.map(([en, viName], i) => {
          const n = i + 1, locked = n > level, name = vi ? viName : en
          const need = locked ? LEVEL_STEPS[i - 1] : 0
          return <li key={n}>
            <button type="button" disabled={locked} aria-pressed={n === form} data-track={`pet:form-${n}`}
              onClick={() => chooseForm(n)}
              aria-label={locked
                ? (vi ? `Cấp ${n}, mở khi ăn đủ ${need} củ cà rốt` : `Level ${n}, unlocks at ${need} carrots`)
                : (vi ? `Cấp ${n}: ${name}` : `Level ${n}: ${name}`)}>
              <i aria-hidden="true" style={{ backgroundPosition: `${i * 25}% 0` }} />
              <span aria-hidden="true">{locked ? `${need} 🥕` : `Lv ${n}`}</span>
            </button>
          </li>
        })}
      </ul>
      <p>{left
        ? (vi ? `Bấm vào chỗ trống trên trang để thả cà rốt. Còn ${left} củ nữa là lên Lv ${level + 1}.` : `Click an empty spot on the page to drop carrots. ${left} more to reach Lv ${level + 1}.`)
        : (vi ? 'Đủ cả năm dạng. Chọn dạng nào cũng được.' : 'All five forms reached. Wear any of them.')}</p>
    </div>}
  </>
}
