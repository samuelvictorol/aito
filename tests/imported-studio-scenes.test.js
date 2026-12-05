import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { snapshotLinkedComponent, storedComponentMedia } from '../src/services/aitoiaGiphyAttribution.js'

test('linked GIPHY component discards only its temporary provider file and preserves user attachments', () => {
  const downloaded = new File(['video'], 'giphy-demo.mp4', { type: 'video/mp4' })
  const extra = new File(['user image'], 'extra.png', { type: 'image/png' })
  const attribution = { provider: 'GIPHY', creator: 'QA', title: 'GIF', href: 'https://giphy.com/gifs/demo', id: 'demo', type: 'gif' }
  const component = { id: 'component', sourceClipId: 'clip', type: 'Cenas', attribution, linkedGiphyLoaded: true, file: downloaded, files: [downloaded, extra] }
  assert.deepEqual(storedComponentMedia(component), [extra])
  const snapshot = snapshotLinkedComponent(component)
  assert.deepEqual(snapshot.attribution, attribution)
  assert.equal(snapshot.sourceClipId, 'clip')
  assert.equal(snapshot.file, extra)
  assert.deepEqual(snapshot.files, [extra])
  assert.equal('linkedGiphyLoaded' in snapshot, false)
  assert.deepEqual(storedComponentMedia({ ...snapshot, linkedGiphyLoaded: false }), [extra])
  assert.equal(snapshotLinkedComponent({ ...component, files: [downloaded] }).file, null)
})

test('imports preserve library and component relationships, and tools slot is immediately before GIPHY', async () => {
  const page = await readFile(new URL('../src/pages/AitoIAVideoStudioPage.vue', import.meta.url), 'utf8')
  const tools = await readFile(new URL('../src/components/AitoStudioTools.vue', import.meta.url), 'utf8')
  const workshop = await readFile(new URL('../src/components/AitoStickerWorkshop.vue', import.meta.url), 'utf8')
  assert.match(page, /<template #before-giphy>\s*<AitoTrendingVideos/)
  assert.match(tools, /<template #before-giphy><slot name="before-giphy"/)
  assert.match(workshop, /<slot name="before-giphy" \/>\s*<div ref="gallerySection"/)
  assert.match(page, /components: projectComponents.value.map\(snapshotLinkedComponent\)/)
  assert.match(page, /clips: clipLibrary.value.map\([\s\S]*?linkedGiphyScene\(clip\) && \{ file: undefined, remoteUrl: undefined \}/)
  assert.match(page, /restorePreviouslyImportedScenes\(project.expiresAt\)/)
  assert.doesNotMatch(page, /Aguardando API e cotação oficial de AitoTokens|Criar animações e cartoons/)
})
