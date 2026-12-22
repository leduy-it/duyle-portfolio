import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { WAYS, otherWay } from '../src/lib/chat/ways'

test('Gracie never makes words the same way twice in a row, and uses every way', () => {
  for (const last of WAYS) {
    const seen = new Set([0, 0.34, 0.67, 0.999, 1].map(n => otherWay(last, () => n)))
    assert.ok(!seen.has(last))
    assert.equal(seen.size, WAYS.length - 1)
  }
})
test('every way has its strip', () => {
  for (const way of WAYS) assert.ok(existsSync(`public/pets/hatch-pet-plus/bunny/strips/make-${way}.webp`), way)
})
