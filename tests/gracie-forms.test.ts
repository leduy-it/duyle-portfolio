import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { LEVEL_STEPS, MAX_LEVEL, gracieRoot, levelFor, pickForm } from '../src/components/motion/gracie-level'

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
