import assert from 'node:assert/strict'
import test from 'node:test'
import { marketingImageModelOptions, resolveMarketingModel } from '../src/services/aitoiaMarketingModels.js'
import { marketingComponentGroups, marketingComponentType, isMarketingProjectComponent } from '../src/services/aitoiaMarketingComponents.js'
import { exportMarketingProject, readStudioProject } from '../src/services/aitoiaStudioArchive.js'

test('marketing model selector uses estimated per-image prices in ascending order, without inventing unknown estimates', () => {
  const catalog = { openaiAvailable: true, model: 'GPT Image', openaiEstimatedAitoTokensByFormat: { feed: 400, story: 650 },
    imageModels: [
      { id: 'edit', familyLabel: 'Studio', label: 'Edit', minReferences: 1, maxReferences: 2, estimatedAitoTokensPerImage: 900 },
      { id: 'missing', familyLabel: 'Studio', label: 'Outro' },
      { id: 'economy', familyLabel: 'Studio', label: 'Texto', estimatedAitoTokensPerImage: 200 },
    ] }
  const models = marketingImageModelOptions(catalog, 'feed')
  assert.deepEqual(models.map(model => model.id), ['economy', 'openai', 'edit', 'missing'])
  assert.equal(models[3].estimatedAitoTokensPerImage, null)
  assert.equal(marketingImageModelOptions(catalog, 'story')[1].estimatedAitoTokensPerImage, 650)
  assert.match(models[2].description, /Requer 1/)
  const disabled = marketingImageModelOptions({ ...catalog, openaiAvailable: false }, 'feed')
  assert.equal(disabled.at(-1).id, 'openai')
  assert.equal(disabled.at(-1).disable, true)
})

test('predefined marketing project groups include logo, typography, product and service, with no placeholder media', () => {
  assert.deepEqual(marketingComponentGroups.map(group => group.name), ['Logo', 'Produto', 'Serviço', 'Tipografia'])
  for (const group of marketingComponentGroups) {
    assert.equal(marketingComponentType(group.name), group.name)
    assert.equal(isMarketingProjectComponent(group.name), true)
    assert.equal(group.items, undefined)
    assert.ok(group.description.length > 10 && group.textPlaceholder.length > 10)
  }
  assert.equal(marketingComponentType('tipo inexistente'), 'Marca')
})

test('new marketing projects prefer available Ads Studio even after a partial catalog and preserve a saved choice', () => {
  const ads = { id: 'higgsfield/ads-studio/v1.0', familyId: 'ads-studio', familyLabel: 'Ads Studio', label: 'Imagem', estimatedAitoTokensPerImage: 600 }
  const options = marketingImageModelOptions({ imageModels: [ads], openaiEstimatedAitoTokensByFormat: { feed: 100 } }, 'feed')
  assert.equal(resolveMarketingModel(marketingImageModelOptions(null, 'feed')), undefined)
  assert.equal(resolveMarketingModel(options).id, ads.id)
  assert.equal(resolveMarketingModel(options, 'modelo-antigo').id, ads.id)
  assert.equal(resolveMarketingModel(options, 'openai').id, 'openai')
  const partial = marketingImageModelOptions({ openaiAvailable: true }, 'feed')
  assert.equal(resolveMarketingModel(partial, ads.id).id, 'openai')
  assert.equal(resolveMarketingModel(options, ads.id).id, ads.id)
  assert.equal(resolveMarketingModel(marketingImageModelOptions({ openaiAvailable: false }, 'feed')), undefined)
})

test('OpenAI image options migrate a saved legacy selection and keep prices scoped to each model and format', () => {
  const catalog = {
    model: 'gpt-image-2.5-flare',
    openaiAvailable: true,
    openaiImageModels: [
      { id: 'gpt-image-2.6-flare', label: 'GPT Image 2.6 Flare', estimatedAitoTokensByFormat: { feed: 250, story: 450 } },
      { id: 'gpt-image-2.6-sunburst', label: 'GPT Image 2.6 Sunburst', estimatedAitoTokensByFormat: { feed: 600 } },
      { id: 'gpt-image-2.5-flare', label: 'GPT Image 2.5 Flare', estimatedAitoTokensByFormat: { feed: 400 } },
    ],
  }
  const options = marketingImageModelOptions(catalog, 'feed')
  assert.deepEqual(options.map(option => option.id), ['gpt-image-2.6-flare', 'gpt-image-2.5-flare', 'gpt-image-2.6-sunburst'])
  assert.equal(resolveMarketingModel(options, 'openai').id, catalog.model)
  assert.equal(resolveMarketingModel(options, 'gpt-image-2.6-sunburst').estimatedAitoTokensPerImage, 600)
  const story = marketingImageModelOptions(catalog, 'story')
  assert.equal(resolveMarketingModel(story, 'gpt-image-2.6-sunburst').estimatedAitoTokensPerImage, null)
})

test('marketing ZIP preserves populated builtin groups, font names, multiple image references and selection state', async () => {
  const png = new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+rLf0AAAAASUVORK5CYII=', 'base64')], { type: 'image/png' })
  const project = { title: 'Campanha', formatId: 'feed', prompt: '', palette: [], images: [], references: [], selectedKit: ['logo', 'font'] }
  const zip = await exportMarketingProject(project, [
    { id: 'logo', label: 'Símbolo', type: 'Logo', text: 'Versões da marca', files: [new File([png], 'clara.png', { type: 'image/png' }), new File([png], 'escura.png', { type: 'image/png' })] },
    { id: 'font', label: 'Fontes', type: 'Tipografia', text: 'Montserrat e Inter', files: [] },
    { id: 'product', label: 'Camisas', type: 'Produto', text: 'Algodão', files: [new File([png], 'camisa.png', { type: 'image/png' })] },
    { id: 'service', label: 'Entrega', type: 'Serviço', text: 'Entrega nacional', files: [] },
  ])
  const copy = await readStudioProject(zip, 'marketing')
  assert.deepEqual(copy.projectKit.map(item => item.type), ['Logo', 'Tipografia', 'Produto', 'Serviço'])
  assert.equal(copy.projectKit[0].files.length, 2)
  assert.equal(copy.projectKit[1].text, 'Montserrat e Inter')
  assert.deepEqual(copy.selectedKit, copy.projectKit.slice(0, 2).map(item => item.id))
})

test('custom groups survive ZIP import, including empty groups, without shadowing built-in types', async () => {
  const project = { title: 'Campanha', formatId: 'feed', customTypes: [' Figurinos ', 'FIGURINOS', 'Locações', 'logo', 'Sons'], selectedKit: ['one'] }
  const zip = await exportMarketingProject(project, [{ id: 'one', label: 'Jaqueta', type: 'Figurinos', text: 'Jeans azul' }])
  const copy = await readStudioProject(zip, 'marketing')
  assert.deepEqual(copy.customTypes, ['Figurinos', 'Locações'])
  assert.equal(copy.projectKit[0].type, 'Figurinos')
  assert.deepEqual(copy.selectedKit, [copy.projectKit[0].id])
})
