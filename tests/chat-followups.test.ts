import assert from 'node:assert/strict'
import test from 'node:test'
import { allFollowUps, followUps, hasAnswer, topicOf } from '../src/lib/chat/followups'
import { replyLanguage } from '../src/lib/chat/language'

test('every follow-up keeps its topic and language', () => {
  const wrong: unknown[] = []
  for (const [topic, both] of allFollowUps)
    both.forEach((question, i) => {
      if (topicOf(question) !== topic || replyLanguage(question) !== (i ? 'vi' : 'en'))
        wrong.push([question, topic, topicOf(question), replyLanguage(question)])
    })
  assert.deepEqual(wrong, [])
})

test('follow-ups lead on without repeating a question', () => {
  assert.deepEqual(followUps([]), [])
  const first = followUps(['Duy có giải thưởng gì?'])
  assert.equal(first.length, 3)
  const next = followUps(['Duy có giải thưởng gì?', first[0]])
  assert.ok(!next.includes(first[0]) && !next.includes('Duy có giải thưởng gì?'))
  assert.equal(followUps(['asdf']).length, 3)
})

test('a prefix alone is not an answer', () => {
  assert.equal(hasAnswer("[Michael's agent]\n\n"), false)
  assert.equal(hasAnswer('[trợ lí'), false)
  assert.equal(hasAnswer("[Michael's agent]\n\nHe"), true)
})
