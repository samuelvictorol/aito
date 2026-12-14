import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { sortVideoModelsByPrice, videoModelRate } from '../src/services/aitoVideoModelSorting.js'

test('orders known model rates in both directions, including estimated quotes; unavailable quotes remain last', () => {
  const models = [
    { id: 'unknown' },
    { id: 'high', estimatedAitoTokensPerSecond: 1200 },
    { id: 'low', options: [{ seconds: 10, priceUsdCents: 10 }, { seconds: 5, priceUsdCents: 20 }] },
    { id: 'medium', estimatedAitoTokensPerSecond: 600 }
  ]
  assert.equal(videoModelRate(models[2], 50000), 500)
  assert.deepEqual(sortVideoModelsByPrice(models, 50000).map(model => model.id), ['low','medium','high','unknown'])
  assert.deepEqual(sortVideoModelsByPrice(models, 50000, 'desc').map(model => model.id), ['high','medium','low','unknown'])
  assert.equal(models[0].id, 'unknown')
  assert.equal(videoModelRate(models[2], null), Infinity)
})

test('the full studio catalog shares a stable remake model list with the mounted editor', () => {
  const studio = readFileSync(new URL('../src/pages/AitoIAVideoStudioPage.vue', import.meta.url), 'utf8')
  assert.match(studio, /const remakeCatalogModels = computed\(\(\) => sortVideoModelsByPrice\(options\.value\?\.remakeModels/)
  assert.match(studio, /<AitoStudioVideoRemake[\s\S]*?:models="remakeCatalogModels"/)
  assert.match(studio, /modelGalleryScene\.value == null \? remakeCatalogModels\.value\s*:\s*remakeEditor\.value\?\.catalogModelsFor/)
})
