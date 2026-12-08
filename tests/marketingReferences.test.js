import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { marketingReferences, filterMarketingReferences, marketingReferencePrompt } from '../src/data/marketingReferences.js'

test('campaign references lead the gallery and every reference has unique artwork and searchable metadata', () => {
  assert.deepEqual(marketingReferences.slice(0, 5).map(item => item.id), ['pele-de-manha', 'make-em-camadas', 'vlog-de-sabado', 'test-drive-cobre', 'apto-varanda'])
  assert.equal(marketingReferences.length, 41)
  assert.equal(new Set(marketingReferences.map(item => item.id)).size, marketingReferences.length)
  for (const item of marketingReferences) {
    assert.ok(item.description && item.tags.length >= 3)
    assert.ok(existsSync(new URL('../public/marketing-referencias/' + item.id + '.webp', import.meta.url)))
    assert.match(marketingReferencePrompt(item), /peça publicitária original/)
  }
})

test('search combines accent-insensitive keywords and segment filters', () => {
  assert.equal(filterMarketingReferences(null).length, marketingReferences.length)
  assert.ok(filterMarketingReferences('festa eletronica').length >= 4)
  assert.ok(filterMarketingReferences('dentista', 'Saúde').length >= 3)
  assert.equal(filterMarketingReferences('dentista', 'Automotivo').length, 0)
  assert.ok(filterMarketingReferences('loja de ferramentas').length >= 2)
  assert.equal(filterMarketingReferences('inexistente').length, 0)
})

test('marketing gallery precedes styles and GIPHY references remain in video only', () => {
  const marketing = readFileSync(new URL('../src/pages/AitoIAMarketingStudioPage.vue', import.meta.url), 'utf8')
  const video = readFileSync(new URL('../src/pages/AitoIAVideoStudioPage.vue', import.meta.url), 'utf8')
  assert.ok(marketing.indexOf('<AitoMarketingReferences') < marketing.indexOf('<AitoMarketingStyles'))
  assert.doesNotMatch(marketing, /AitoGiphyReferences/)
  assert.match(video, /<AitoGiphyReferences/)
})
