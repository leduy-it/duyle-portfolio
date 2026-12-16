import assert from 'node:assert/strict'
import test from 'node:test'
import { LANES, atlasFrameTimes, frameAt, lookSector, petCadence } from '../src/lib/pets/motion'

test('pet cadence respects atlas frame counts and grounded species travel more slowly', () => {
  const counts = [6, 8, 8, 4, 5, 8, 6, 6, 6]
  for (const [i, lane] of LANES.entries()) {
    for (const pet of ['bunny', 'mossback', 'nimbus', 'unlisted']) {
      assert.equal(atlasFrameTimes(pet, lane).length, counts[i])
    }
  }
  const total = (pet: string) => atlasFrameTimes(pet, 'running-right').reduce((a, b) => a + b, 0)
  assert(total('bunny') < total('unlisted'))
  assert(total('unlisted') < total('mossback'))
  assert.deepEqual(atlasFrameTimes('bunny', 'running-right'), atlasFrameTimes('bunny', 'running-left'))
  assert(petCadence('grove-evo', 'stage-1.webp').speed > petCadence('grove-evo', 'stage-2.webp').speed)
})

test('look directions settle inside the dead zone and resist flicker across the wraparound', () => {
  assert.equal(lookSector(1, -5, 60, 15), null)
  assert.equal(lookSector(60, 0, 60, null), 4)
  assert.equal(lookSector(0, 60, 60, null), 8)
  assert.equal(lookSector(-60, 0, 60, null), 12)
  assert.equal(lookSector(-12, -60, 60, 0), 0)
  assert.equal(lookSector(-12, -60, 60, 15), 15)
  assert.equal(lookSector(-17, -60, 60, 0), 15)
})

test('expedition playback keeps a frame for its full hold and loops to the first pose', () => {
  const times = [100, 50, 180]
  for (const [elapsed, expected] of [[0, 0], [99, 0], [100, 1], [149, 1], [150, 2], [329, 2], [330, 0]]) {
    assert.equal(frameAt(times, elapsed), expected)
  }
})
