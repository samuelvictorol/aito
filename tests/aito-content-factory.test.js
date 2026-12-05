import assert from 'node:assert/strict'
import test from 'node:test'
import { factoryOffers, factoryQuoteTotal, parseFactoryPlan } from '../src/services/aitoContentFactory.js'

test('Content Factory offers only 5-second vertical text models and respects audio support', () => {
  const model = { id: 'video', generateAudio: true, options: [
    { id: 'h', seconds: 5, format: '16:9', priceUsdCents: 1 },
    { id: 'long', seconds: 10, format: '9:16', priceUsdCents: 1 },
    { id: 'v', seconds: 5, format: '9:16', priceUsdCents: 12 },
    { id: 'v2', seconds: 5, format: '9:16', priceUsdCents: 20 },
  ] }
  assert.deepEqual(factoryOffers([model, { ...model, mode: 'reference' }, { ...model, generateAudio: false }], '9:16', true).map(x => x.offer.id), ['v'])
  assert.equal(factoryOffers([model, { ...model, generateAudio: false }], '9:16', false).length, 1)
})

test('factory validates exactly three complete scenes and generates stable unique IDs', () => {
  const scene = { title: 'Cena', prompt: 'Cenário', narration: 'Narração curta' }
  const rows = parseFactoryPlan(JSON.stringify({ scenes: [scene, scene, scene] }))
  assert.equal(new Set(rows.map(row => row.id)).size, 3)
  assert.equal(rows.every(row => row.duration === 5), true)
  assert.throws(() => parseFactoryPlan(JSON.stringify({ scenes: [scene] })), /três cenas/)
  assert.throws(() => parseFactoryPlan(JSON.stringify({ scenes: [scene, {}, scene] })), /narração/)
})

test('only a complete valid set of server prices can be presented for confirmation', () => {
  const quote = billedUsdCents => ({ billedUsdCents })
  assert.equal(factoryQuoteTotal([quote(10), quote(20), quote(30)]), 60)
  assert.equal(factoryQuoteTotal([quote(10)]), null)
  assert.equal(factoryQuoteTotal([quote(10), quote(-1), quote(30)]), null)
  assert.equal(factoryQuoteTotal([quote(10), quote(NaN), quote(30)]), null)
})
