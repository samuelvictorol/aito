import assert from 'node:assert/strict'
import test from 'node:test'
import { access, readFile } from 'node:fs/promises'
import { factoryOffers, factoryQuoteTotal, parseFactoryPlan, factoryReferences, factoryPlanPrompt, factoryScenePrompt, normalizeFactoryDraft } from '../src/services/aitoContentFactory.js'
import { zipAitoIAFiles } from '../src/services/aitoiaArchive.js'
import { readStudioProject } from '../src/services/aitoiaStudioArchive.js'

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

test('the Aito factory automatically selects a compatible offer without a manual model picker', async () => {
  const model = (id, priceUsdCents) => ({ id, generateAudio: true, options: [{ id: 'vertical', format: '9:16', seconds: 5, priceUsdCents }] })
  assert.equal(factoryOffers([model('expensive', 20), model('cheap', 8)], '9:16', true)[0].model.id, 'cheap')
  const page = await readFile(new URL('../src/pages/AitoIAVideoStudioPage.vue', import.meta.url), 'utf8')
  assert.match(page, /const factoryChoice = computed\(\(\) => factoryChoices.value\[0\]\)/)
  assert.doesNotMatch(page, /factoryModel|factoryPickerModels/)
  assert.match(page, /Content Factory oficial \(Claude \+ Higgsfield MCP\) exige uma conexão separada/)
  assert.match(page, /Fluxo automático/)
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

test('all 15 style references use curated directions, distinct public MP4 links and local covers', async () => {
  assert.equal(factoryReferences.length, 15)
  assert.equal(new Set(factoryReferences.map(item => item.video)).size, 15)
  for (const item of factoryReferences) {
    assert.match(item.video, /^https:\/\/static-public-media\.higgsfield\.ai\/what-if-styles\/published\/[a-f\d]{64}$/)
    assert.ok(item.direction.length > 50)
    await access(new URL(`../public${item.poster}`, import.meta.url))
  }
})

test('selected visual inspiration guides original content without forwarding third party media URLs or replacing user copy', () => {
  const selected = factoryReferences[1]
  const context = { topic: 'Storytelling da cafeteria: café fresquinho. Copy: Venha hoje!', style: 'Histórias', referenceId: selected.id, audio: true }
  const plan = factoryPlanPrompt(context)
  assert.ok(plan.includes(selected.direction))
  assert.ok(plan.includes(context.topic))
  assert.ok(plan.includes('não o contrário'))
  assert.ok(!plan.includes(selected.video))
  const scene = factoryScenePrompt({ prompt: 'Plano da cafeteria.', narration: 'Venha hoje!' }, context)
  assert.ok(scene.includes(selected.direction))
  assert.ok(scene.includes('Venha hoje!'))
  assert.ok(!scene.includes(selected.video))
  assert.ok(factoryScenePrompt({ prompt: 'Plano.' }, { ...context, audio: false }).endsWith('Sem áudio.'))
  assert.match(factoryPlanPrompt({ ...context, referenceId: '' }), /direção visual original/)
})

test('factory drafts persist safe reference IDs and editable rows without saving quote tokens', () => {
  const rows = parseFactoryPlan(JSON.stringify({ scenes: Array.from({ length: 3 }, () => ({ title: 'Cena', prompt: 'Visual', narration: 'Copy' })) }))
  const draft = normalizeFactoryDraft({ topic: 'Tema', style: 'Histórias', referenceId: factoryReferences[0].id, audio: false, model: 'modelo', rows,
    sent: true, quotes: [{ billedUsdCents: 1, quoteToken: 'sensitive' }] })
  assert.deepEqual(draft.rows, rows)
  assert.equal(draft.referenceId, factoryReferences[0].id)
  assert.equal(draft.sent, true)
  assert.equal(draft.audio, false)
  assert.ok(!('quotes' in draft))
  assert.deepEqual(normalizeFactoryDraft({ ...draft, rows: [rows[0], rows[0], rows[1]], referenceId: 'https://example.invalid/test' }).rows, [])
  assert.equal(normalizeFactoryDraft({ referenceId: 'https://example.invalid/test' }).referenceId, '')
})

test('Factory selection and reviewed content survive project ZIP import without importing purchase quotes', async () => {
  const rows = parseFactoryPlan(JSON.stringify({ scenes: Array.from({ length: 3 }, () => ({ title: 'Cena', prompt: 'Visual', narration: 'Copy' })) }))
  const factory = { topic: 'Tema', style: 'Histórias', referenceId: factoryReferences[2].id, audio: true, rows, quotes: [{ quoteToken: 'ignored' }] }
  const manifest = { format: 'aitoia-video', version: 8, aspectRatio: '9:16', scenes: [{}], configuration: { factory } }
  const archive = await zipAitoIAFiles([{ name: 'projeto.json', blob: new Blob([JSON.stringify(manifest)]) }])
  const project = await readStudioProject(archive, 'video')
  assert.equal(project.factory.topic, 'Tema')
  assert.equal(project.factory.referenceId, factory.referenceId)
  assert.deepEqual(project.factory.rows, rows)
  assert.ok(!('quotes' in project.factory))
})
