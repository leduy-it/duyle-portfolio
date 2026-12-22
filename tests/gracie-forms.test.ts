import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { LEVEL_STEPS, MAX_LEVEL, gracieRoot, levelFor, pickForm } from '../src/components/motion/gracie-level'
import catalog from '../src/data/pets/atlas-catalog.json'
import { nextGrowth, topStage } from '../src/data/pets/catalog'
import { petAppearance } from '../src/lib/pets/appearance'
import { evolvePet } from '../src/lib/pets/progression'
import { createStarterSave, readPetSave, serializePetSave } from '../src/lib/pets/save'

test('Gracie has five levels, each with its own art', () => {
  assert.equal(MAX_LEVEL, 5)
  const roots = [1, 2, 3, 4, 5].map((n) => gracieRoot(n))
  assert.equal(new Set(roots).size, 5)
  assert.equal(roots[0], '/pets/hatch-pet-plus/bunny')
  for (const root of roots) for (const file of ['spritesheet.webp', 'motion/doze.webp', 'motion/sleep.webp'])
    assert.ok(existsSync(`public${root}/${file}`), `${root}/${file}`)
})

test('carrots raise the level one step at a time', () => {
  assert.equal(levelFor(0), 1)
  LEVEL_STEPS.forEach((n, i) => { assert.equal(levelFor(n - 1), i + 1); assert.equal(levelFor(n), i + 2) })
  assert.equal(levelFor(999), 5)
})

test('every form is free to wear at any level', () => {
  assert.equal(pickForm(4, null), 4)
  for (const level of [1, 3, 5]) for (const form of [1, 2, 3, 4, 5]) assert.equal(pickForm(level, form), form)
  assert.equal(pickForm(4, 6), 4)
  assert.equal(pickForm(2, 0), 2)
})

test('the evolution studio and the pet world show all five of her forms', () => {
  const gracie = catalog.find((pet) => pet.id === 'bunny')!
  assert.equal(gracie.stages.length, MAX_LEVEL)
  for (const { spritesheetPath } of gracie.stages) assert.ok(existsSync(`public${spritesheetPath}`), spritesheetPath)
  const sheets = gracie.stages.map((_, stage) => petAppearance('gracie', stage).file)
  assert.equal(new Set(sheets).size, MAX_LEVEL)
  assert.equal(topStage('gracie'), MAX_LEVEL - 1)
  assert.equal(nextGrowth('gracie', MAX_LEVEL - 1), undefined)
  // Every other pet keeps its three ranks.
  assert.equal(nextGrowth('pip', 2), undefined)
  assert.ok(nextGrowth('pip', 1))
})

test('she grows to her last form and the save is read back', () => {
  const now = Date.now()
  let save = createStarterSave(now)
  const id = save.pets.find((pet) => pet.species === 'gracie')!.id
  save = { ...save, coins: 5000, materials: 5000, pets: save.pets.map((pet) => ({ ...pet, xp: 999 })) }
  for (let i = 0; i < 6; i++) save = evolvePet(save, id, now)
  assert.equal(save.pets.find((pet) => pet.id === id)!.stage, MAX_LEVEL - 1)
  assert.deepEqual(readPetSave(serializePetSave(save), now)?.pets, save.pets)
  const other = { ...save, pets: save.pets.map((pet) => pet.species === 'gracie' ? pet : { ...pet, stage: 3 as const }) }
  assert.equal(readPetSave(JSON.stringify(other), now), null)
})
