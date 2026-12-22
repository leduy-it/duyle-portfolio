'use client'
import { useEffect, useRef, useState } from 'react'
import { useCompanionSelection } from '@/lib/pets/companion-selection'
import { useCompanionPreference } from '@/lib/pets/companion-preference'
import catalog from '@/data/pets/atlas-catalog.json'
import fieldGuide from '@/data/pets/field-guide.json'
import { isDiscoverablePet } from '@/data/pets/catalog'
import { AtlasPet, LANES, type PetLane } from './atlas-pet'
import { formClips } from '@/lib/pets/appearance'
import { GracieForm } from './gracie-form'
import { MotionPet, clipsFor } from './motion-pet'
import './field-guide.css'

const regions = {
  all: { en: 'All regions', vi: 'Mọi vùng' },
  rainwood: { en: 'Rainwood', vi: 'Rừng mưa' },
  emberridge: { en: 'Ember Ridge', vi: 'Sườn núi lửa' },
  tideline: { en: 'Tideline', vi: 'Bờ triều' },
  saltwind: { en: 'Saltwind', vi: 'Đồi muối' },
} as const
type Region = keyof typeof regions
const notesFor = (id: string) => Object.hasOwn(fieldGuide, id)
  ? fieldGuide[id as keyof typeof fieldGuide]
  : undefined
const featuredIds = new Set(['galequill', 'spindlefin'])
const featuredPets = catalog.filter(({ id }) => featuredIds.has(id))
const discoverablePets = catalog.filter(({ id }) => isDiscoverablePet(id))
const browsePets = [
  ...featuredPets,
  ...discoverablePets.filter(({ id }) => !featuredIds.has(id) && notesFor(id)),
  ...discoverablePets.filter(({ id }) => !notesFor(id)),
]

const stateNames: Record<string, [string, string]> = {
  idle: ['Idle', 'Thảnh thơi'], 'running-right': ['Scamper →', 'Chạy →'], 'running-left': ['← Scamper', '← Chạy'],
  waving: ['Say hello', 'Chào bạn'], jumping: ['Little jump', 'Nhảy vui'], failed: ['Oops', 'Úi chà'],
  waiting: ['Hang out', 'Đợi chút'], running: ['At work', 'Làm việc'], review: ['Curious', 'Tò mò'],
  ideas: ['Idea', 'Nảy ý tưởng'],
  'walk-n': ['↑ Walk', '↑ Đi'], 'walk-ne': ['↗ Walk', '↗ Đi'], 'walk-e': ['→ Walk', '→ Đi'],
  'walk-se': ['↘ Walk', '↘ Đi'], 'walk-s': ['↓ Walk', '↓ Đi'], 'walk-sw': ['↙ Walk', '↙ Đi'],
  'walk-w': ['← Walk', '← Đi'], 'walk-nw': ['↖ Walk', '↖ Đi'],
  'start-s': ['First step', 'Bước đầu'], 'stop-s': ['Slow down', 'Dừng lại'],
  rest: ['Take a seat', 'Ngồi nghỉ'], doze: ['Nodding off', 'Gật gù'], sleep: ['Sweet dreams', 'Ngủ ngon'], carry: ['Special delivery', 'Mang quà'], celebrate: ['Celebrate', 'Ăn mừng'],
}
export function SourceGallery({ vi }: { vi: boolean }) {
  const companion = useCompanionSelection()
  const { setVisible } = useCompanionPreference()
  const [selected, setSelected] = useState(featuredPets[0]?.id ?? 'inko')
  const [stage, setStage] = useState(0)
  const [region, setRegion] = useState<Region>('all')
  const [motionClip, setMotionClip] = useState('')
  const [lane, setLane] = useState<PetLane>('idle')
  const [clipReplay, setClipReplay] = useState(0)
  const [evolving, setEvolving] = useState(false)
  const [guided, setGuided] = useState(false)
  const setButton = useRef<HTMLButtonElement>(null)
  const preview = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let frame = 0
    const openGuide = () => {
      const params = new URLSearchParams(window.location.hash.slice(1))
      const entry = catalog.find(p => p.id === params.get('companion'))
      if (!entry) return
      const formIndex = Number(params.get('form')) - 1
      setSelected(entry.id)
      setStage(Number.isInteger(formIndex) && entry.stages[formIndex] ? formIndex : 0)
      setLane('idle')
      setMotionClip('')
      setEvolving(false)
      setGuided(true)
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        preview.current?.scrollIntoView({ behavior: 'auto', block: 'start' })
        setButton.current?.focus({ preventScroll: true })
      })
    }
    openGuide()
    window.addEventListener('hashchange', openGuide)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('hashchange', openGuide) }
  }, [])
  const pet = catalog.find((p) => p.id === selected)!
  const form = pet.stages[stage] || pet.stages[0]
  const clips = clipsFor(pet.id, form.spritesheetPath) ?? {}
  const notes = notesFor(pet.id)
  const language = vi ? 'vi' : 'en'
  const visiblePets = region === 'all' ? browsePets : browsePets.filter((p) => notesFor(p.id)?.region === region)
  const story = vi && 'descriptionVi' in pet ? pet.descriptionVi : pet.description
  const evolve = (next: number) => {
    if (next === stage) return
    setMotionClip('')
    setLane('idle')
    setEvolving(true)
    setStage(next)
  }
  const choose = (id: string) => {
    setSelected(id)
    setMotionClip('')
    setLane('idle')
    setStage(0)
    setEvolving(false)
    setGuided(false)
  }
  return (
    <section className="pet-source-gallery" id="evolution-studio">
      <div className="studio-heading">
        <div>
          <span className="pet-eyebrow">03 / THE EVOLUTION STUDIO</span>
          <h2>{vi ? 'Nhỏ hôm nay. Huyền thoại ngày mai.' : 'Small today. Legendary tomorrow.'}</h2>
        </div>
        <span className="studio-counter">
          {browsePets.length} <small>{vi ? 'PET' : 'SPECIMENS'}</small>
        </span>
      </div>
      <div className="studio-field-picks" role="group" aria-label={vi ? 'Loài mới' : 'New species'}>
        {featuredPets.map((entry) => (
          <button key={entry.id} type="button" className="studio-field-pick"
            aria-pressed={selected === entry.id} onClick={() => choose(entry.id)}>
            <AtlasPet pet={entry.id} file={entry.file} />
            <span>
              <strong>{entry.name}</strong>
              <small>{notesFor(entry.id)?.habitat[language]}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="evolution-studio" ref={preview} id="companion-preview">
        <div className="studio-stage">
          <div className="studio-stage-top">
            <span>SPECIMEN / {pet.id.toUpperCase()}</span>
            <span className="studio-live">● LIVE PREVIEW</span>
          </div>
          <div className="studio-orbit orbit-one" />
          <div className="studio-orbit orbit-two" />
          <div className={`studio-pet${evolving ? ' studio-pet--evolving' : ''}`} key={`${selected}:${stage}`}>
            {motionClip && clips[motionClip] ? (
              <MotionPet key={clipReplay} pet={pet.id} clip={motionClip} root={formClips(form.spritesheetPath).root} />
            ) : (
              <AtlasPet pet={pet.id} file={form.spritesheetPath} lane={lane} follow />
            )}
          </div>
          <div className="studio-platform" />
          <span className="studio-spark spark-a">✧</span>
          <span className="studio-spark spark-b">✦</span>
          <div className="studio-stage-caption">
            <span>
              {String(stage + 1).padStart(2, '0')} / {String(pet.stages.length).padStart(2, '0')}
            </span>
            <strong>{form.name}</strong>
            <small>
              {vi
                ? 'Rê chuột để pet nhìn theo · chạm để khám phá'
                : 'Move your cursor. Catch their eye.'}
            </small>
          </div>
        </div>
        <div className="studio-console">
          <span className="pet-eyebrow">
            {vi ? 'PHÒNG THÍ NGHIỆM NHỎ' : 'A LITTLE LAB. A BIG WHAT IF.'}
          </span>
          <h3>
            {form.name}
            <span>✳</span>
          </h3>
          <p>{story}</p>
          {notes && (
            <dl className="studio-field-facts">
              <dt>{vi ? 'Hệ' : 'Element'}</dt>
              <dd>{notes.element[language]}</dd>
              <dt>{vi ? 'Nơi sống' : 'Habitat'}</dt>
              <dd>{notes.habitat[language]}</dd>
            </dl>
          )}
          <p>
            {vi
              ? 'Xem trước mọi chuyển động và hình thái có sẵn. Không mất xu, không thay đổi tiến trình của bạn.'
              : 'Try every move. Meet every form. This is a preview — your coins and progress stay yours.'}
          </p>
          <div className="evolution-forms">
            {pet.stages.map((f, i) => (
              <button key={f.spritesheetPath} aria-pressed={stage === i} onClick={() => evolve(i)}>
                {pet.id === 'bunny' ? <GracieForm index={i} /> : <AtlasPet pet={pet.id} file={f.spritesheetPath} />}
                <span>
                  <small>
                    {vi ? 'DẠNG' : 'FORM'} {i + 1} · LV {f.minLevel}
                  </small>
                  <strong>{f.name}</strong>
                </span>
                <b>{stage === i ? '●' : '↗'}</b>
              </button>
            ))}
          </div>
          {pet.stages.length > 1 ? (
            <button
              className="studio-evolve"
              onClick={() => evolve((stage + 1) % pet.stages.length)}
            >
              {vi ? 'Xem chuyển hóa' : 'Preview evolution'} <span>✦</span>
            </button>
          ) : (
            <p className="studio-unbuilt">
              {vi
                ? 'Pet này có một hình thái. Chọn một nhánh bên dưới để xem tiến hóa.'
                : 'This pet has one form. Choose an evolution line below to explore other forms.'}
            </p>
          )}
          {guided && <p id="companion-guide" className="companion-guide" role="status">
            {vi ? `Xem thử ${form.name}, rồi bấm nút sáng bên dưới để chọn đi cùng bạn.` : `Preview ${form.name}, then use the highlighted button to choose your companion.`}
            <button type="button" onClick={() => setGuided(false)} aria-label={vi ? 'Ẩn hướng dẫn' : 'Dismiss guide'}>×</button>
          </p>}
          <button
            ref={setButton}
            className={`set-companion ${guided ? 'is-guided' : ''}`}
            aria-describedby={guided ? 'companion-guide' : undefined}
            onClick={() => {
              companion.setCompanion(pet.id, stage)
              setVisible(true)
              setGuided(false)
              if (window.location.hash.startsWith('#companion=')) window.history.replaceState(null, '', '#companion-preview')
            }}
          >
            {companion.pet.id === pet.id && companion.stage === stage
              ? vi
                ? '✓ Đang đi cùng bạn'
                : '✓ Your current companion'
              : vi
                ? `Chọn ${form.name} đi cùng bạn`
                : `Set ${form.name} as companion`}{' '}
            <span>↗</span>
          </button>
          <div className="studio-lines">
            {discoverablePets
              .filter((p) => p.stages.length > 1)
              .map((p) => (
                <button key={p.id} aria-pressed={selected === p.id} onClick={() => choose(p.id)}>
                  {p.id === 'grove-evo' ? 'Grove' : p.name} <span>{p.stages.length} {vi ? 'hình thái' : 'forms'}</span>
                </button>
              ))}
          </div>
        </div>
      </div>
      <div className="studio-motion-bar">
        <span>{vi ? 'CHUYỂN ĐỘNG' : 'MOTION LAB'}</span>
        <div className="pet-source-controls" aria-label="Animation states">
          {Object.keys(clips).map(clip => <button key={clip} aria-pressed={motionClip === clip} onClick={() => { setMotionClip(clip); setClipReplay(v => v + 1) }}>{stateNames[clip]?.[vi ? 1 : 0] || clip} ✦</button>)}
          {LANES.map((value) => (
            <button key={value} aria-pressed={!motionClip && lane === value} onClick={() => { setMotionClip(''); setLane(value) }}>
              {stateNames[value]?.[vi ? 1 : 0] || value}
            </button>
          ))}
        </div>
      </div>
      <div className="studio-roster-heading">
        <h3>{vi ? 'Chọn bạn đồng hành' : 'The whole curious family'}</h3>
        <a
          href="https://github.com/leduy-it/hatch-pet-plus/blob/main/docs/FIELD-GUIDE.md"
          target="_blank"
          rel="noopener noreferrer"
        >
          {vi ? 'Sổ tay trên GitHub' : 'Field guide on GitHub'} ↗
        </a>
      </div>
      <div className="pet-source-controls studio-region-picker" role="group" aria-label={vi ? 'Lọc theo vùng' : 'Filter by region'}>
        {(Object.keys(regions) as Region[]).map((id) => (
          <button key={id} type="button" aria-pressed={region === id} onClick={() => setRegion(id)}>
            {regions[id][language]}
          </button>
        ))}
      </div>
      <div className="pet-source-grid">
        {visiblePets.map((p) => {
          const entry = notesFor(p.id)
          return (
            <button
              type="button"
              className="pet-source-card"
              key={p.id}
              aria-pressed={selected === p.id}
              onClick={() => {
                choose(p.id)
                document.getElementById('evolution-studio')?.scrollIntoView({
                  behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? 'auto'
                    : 'smooth',
                })
              }}
            >
                {p.stages.length > 1 && <span className="studio-evolution-tag">{vi ? 'Tiến hóa' : 'Evolves'}</span>}
              <AtlasPet pet={p.id} file={p.file} />
              <strong>{p.name}</strong>
              {entry && <small className="specimen-element">{entry.element[language]}</small>}
              <small>
                {p.stages.length > 1
                  ? `${p.stages.length} ${vi ? 'hình thái' : 'forms'} ↗`
                  : vi ? '9 động tác · 16 hướng nhìn' : '9 moves · 16 looks'}
              </small>
            </button>
          )
        })}
      </div>
    </section>
  )
}
