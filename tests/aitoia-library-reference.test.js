import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { studioStyles } from '../src/data/studioStyleReferences.js'
import { marketingReferences, marketingReferencePrompt } from '../src/data/marketingReferences.js'
import { libraryReferenceType, libraryReferenceMetadata, loadLibraryReference } from '../src/services/aitoiaLibraryReference.js'
import { exportMarketingProject, readStudioProject } from '../src/services/aitoiaStudioArchive.js'

const assets = async path => {
  assert.match(path, /^\/marketing-(?:estilos|referencias)\/[a-z\d-]+\.webp$/)
  return new Response(await readFile(new URL('../public' + path, import.meta.url)), { headers: { 'Content-Type': 'image/webp' } })
}

test('style and marketing references produce local, project-ready images and prompts', async () => {
  for (const style of studioStyles) {
    const image = await loadLibraryReference('style', style.id, { fetchAsset: assets })
    const scene = libraryReferenceMetadata('style', style.id, 'scene')
    assert.equal(image.prompt, style.imagePrompt)
    assert.equal(scene.prompt, style.scenePrompt)
    assert.equal(image.file.type, 'image/webp')
    assert.equal(image.title, style.label)
  }
  for (const reference of marketingReferences) {
    const asset = await loadLibraryReference('marketing', reference.id, { fetchAsset: assets })
    assert.equal(asset.title, reference.label)
    assert.equal(asset.prompt, marketingReferencePrompt(reference))
    assert.equal(asset.file.type, 'image/webp')
  }
})

test('reference loading rejects invalid IDs, unavailable assets and non-WebP SPA fallback', async () => {
  let fetchCalls = 0
  await assert.rejects(loadLibraryReference('style', '../test', { fetchAsset: () => { fetchCalls++; return null } }), /indisponível/)
  assert.equal(fetchCalls, 0)
  await assert.rejects(loadLibraryReference('style', studioStyles[0].id, { fetchAsset: () => new Response('', { status: 404 }) }), /carregar/)
  await assert.rejects(loadLibraryReference('style', studioStyles[0].id, { fetchAsset: () => new Response('<html>fallback</html>') }), /validar/)
})

test('marketing ZIP retains the Reference component group, image and prompt alongside ordinary components', async () => {
  const { file, prompt, title } = await loadLibraryReference('style', studioStyles[0].id, { fetchAsset: assets })
  const project = { title: 'Teste', formatId: 'feed', prompt: '', references: [], images: [], palette: [], selectedKit: ['ref'] }
  const exported = await exportMarketingProject(project, [
    { id: 'brand', label: 'Marca teste', text: 'Logo', type: 'Marca', files: [] },
    { id: 'ref', label: title, text: prompt, type: libraryReferenceType, files: [file] },
  ])
  const restored = await readStudioProject(exported, 'marketing')
  assert.equal(restored.projectKit[0].type, undefined)
  const reference = restored.projectKit.find(item => item.type === libraryReferenceType)
  assert.ok(reference)
  assert.equal(reference.text, prompt)
  assert.equal(reference.label, title)
  assert.equal(reference.selected, undefined)
  assert.ok(restored.selectedKit.includes(reference.id))
  assert.deepEqual(await reference.blob.arrayBuffer(), await file.arrayBuffer())
})

test('both reference UI collections have distinct copy and project save actions in both studios', async () => {
  for (const component of ['AitoMarketingReferences', 'AitoMarketingStyles']) {
    const source = await readFile(new URL('../src/components/' + component + '.vue', import.meta.url), 'utf8')
    assert.match(source, /label="Copiar prompt"/)
    assert.match(source, /label="Usar referência"/)
    assert.match(source, /emit\('use-reference'/)
  }
  for (const page of ['AitoIAMarketingStudioPage', 'AitoIAVideoStudioPage']) {
    const source = await readFile(new URL('../src/pages/' + page + '.vue', import.meta.url), 'utf8')
    if (page === 'AitoIAMarketingStudioPage') assert.match(source, /<AitoMarketingReferences[^>]+@use-reference="saveLibraryReference"/)
    else assert.doesNotMatch(source, /<AitoMarketingReferences/)
    assert.match(source, /<AitoMarketingStyles[^>]+@use-reference="saveLibraryReference"/)
    assert.match(source, /position: 'top', message: 'Referência salva em Componentes › Referências\.'/)
    assert.match(source, /await saveProject\(\)/)
  }
})
