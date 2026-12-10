import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { marketingReferences, filterMarketingReferences, marketingReferencePrompt } from '../src/data/marketingReferences.js'
import { loadLibraryReference } from '../src/services/aitoiaLibraryReference.js'

test('campaign references lead the gallery and every reference has unique artwork and searchable metadata', () => {
  const campaign = marketingReferences.slice(0, 31)
  assert.deepEqual(campaign.slice(0, 4).map(item => item.id), ['ritual-cor-de-sol', 'essenciais-de-bolsa', 'revista-rosa', 'perfil-em-recortes'])
  assert.ok(campaign.slice(-6).every(item => item.category === 'Automotivo'))
  assert.deepEqual(marketingReferences.slice(31, 36).map(item => item.id), ['pele-de-manha', 'make-em-camadas', 'vlog-de-sabado', 'test-drive-cobre', 'apto-varanda'])
  assert.equal(marketingReferences.length, 80)
  assert.equal(filterMarketingReferences('', 'Barbearia').length, 2)
  assert.equal(filterMarketingReferences('', 'Culinária').length, 4)
  assert.equal(filterMarketingReferences('lava-rapido', 'Automotivo').length, 1)
  assert.equal(filterMarketingReferences('polimento', 'Automotivo').length, 1)
  assert.equal(new Set(marketingReferences.map(item => item.id)).size, marketingReferences.length)
  const images = new Set()
  for (const item of marketingReferences) {
    assert.ok(item.description && item.tags.length >= 3)
    const bytes = readFileSync(new URL('../public/marketing-referencias/' + item.id + '.webp', import.meta.url))
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', item.id)
    images.add(createHash('sha256').update(bytes).digest('hex'))
    assert.match(marketingReferencePrompt(item), /peça publicitária original/)
  }
  assert.equal(images.size, marketingReferences.length)
})

test('new campaign references import into a studio project with their matching artwork and prompt', async () => {
  for (const item of marketingReferences.slice(0, 31)) {
    const reference = await loadLibraryReference('marketing', item.id, {
      fetchAsset: async path => new Response(readFileSync(new URL('../public' + path, import.meta.url))),
    })
    assert.equal(reference.title, item.label)
    assert.equal(reference.file.name, item.id + '.webp')
    assert.equal(reference.file.type, 'image/webp')
    assert.ok(reference.prompt.includes(item.description))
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
