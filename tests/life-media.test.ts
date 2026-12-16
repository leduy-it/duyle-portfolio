import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { facebookHighlightCollections } from '../src/data/facebook-highlights'
import { chatCatalog } from '../src/lib/chat/catalog'

test('downloaded pinned stories play locally and only the unavailable cafe remains pending', () => {
  const items = facebookHighlightCollections.flatMap(group => [...group.items])
  const saved = items.filter(item => item.archiveStatus !== 'needs-original')
  assert.equal(saved.length, 13)
  assert.deepEqual(items.filter(item => item.archiveStatus === 'needs-original').map(item => item.id), ['fb-myday-5'])
  for (const item of saved) {
    for (const field of ['video', 'image'] as const) {
      if (field in item) assert.ok(existsSync(`public${item[field as keyof typeof item]}`), item.id)
    }
  }
})

test('chat previews the newly archived Facebook mirror without inventing an unknown date', () => {
  const card = chatCatalog.find(item => item.id === 'highlight-fb-myday-2')
  assert.ok(card)
  assert.ok(card?.video?.startsWith('/videos/life/'))
  assert.equal(card.href, '/life#fb-myday-2')
  assert.match(card.description.en, /unknown|unverified/i)
})
