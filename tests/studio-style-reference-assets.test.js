import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { studioStyles } from '../src/data/studioStyleReferences.js'

test('every studio style reference has a local WebP thumbnail and reusable image and scene prompts', async () => {
  assert.equal(new Set(studioStyles.map(style => style.id)).size, studioStyles.length)
  for (const style of studioStyles) {
    assert.ok(style.label && style.imagePrompt?.length > 50 && style.scenePrompt?.length > 50, style.id)
    const image = await readFile(new URL(`../public/marketing-estilos/${style.id}.webp`, import.meta.url))
    assert.equal(image.toString('ascii', 0, 4), 'RIFF')
    assert.equal(image.toString('ascii', 8, 12), 'WEBP')
  }
  assert.ok(studioStyles.some(style => style.id === 'massinha'))
  assert.ok(studioStyles.some(style => style.id === 'ukiyo-e'))
})

test('Explore shows styles, UGC, Trending and GIPHY and can save videos from each gallery', async () => {
  const page = await readFile(new URL('../src/pages/AitoIAVideoStudioPage.vue', import.meta.url), 'utf8')
  const creators = page.indexOf('<AitoTrendingVideos ugc')
  const trending = page.indexOf('<AitoTrendingVideos :key')
  const giphy = page.indexOf('<AitoGiphyReferences')
  const styles = page.indexOf('<AitoMarketingStyles')
  assert.ok(styles > 0 && creators > styles && trending > creators && giphy > trending)
  assert.match(page, /<AitoTrendingVideos ugc[^>]+@select-reference="openUgcCreator"/)
  assert.match(page, /addTrendingScene\(id, false, 'ugc'\)/)
  assert.match(page, /async function addTrendingScene[\s\S]*?ugc \? downloadUgcVideo : downloadTrendingVideo[\s\S]*?download\(id, AbortSignal\.any\(\[signal, AbortSignal\.timeout\(90000\)\]\)\)[\s\S]*?await storeImportedScene\(file, signal,[\s\S]*?await saveProject\(\)/)
  assert.match(page, /<AitoGiphyReferences[\s\S]*?@scene="addStickerScene"/)
  assert.match(page, /async function addStickerScene[\s\S]*?await storeImportedScene\(file, signal,[\s\S]*?await saveProject\(\)/)
  assert.match(page, /async function storeImportedScene[\s\S]*?await insertClip\(file, signal, asset\)[\s\S]*?storeClip\([\s\S]*?addClipComponent\(clip\)/)
  const imported = page.slice(page.indexOf('async function storeImportedScene'), page.indexOf('async function useStickerReference'))
  assert.match(imported, /if \(details.kind === 'upload'\) \{\s+const inserted = await insertClip/)
  assert.equal(imported.match(/await insertClip/g)?.length, 1)
  assert.match(imported, /if \(details.kind !== 'upload' && reveal\) openComponents\('Cenas', false, clip.id\)/)
  assert.match(page, /file: linkedGiphyScene\(scene\) \? undefined : media\?\.file/)
  assert.match(page, /media: linkedGiphyScene\(scene\) \|\| unavailableScene\(scene\) \? undefined/)
  assert.match(page, /resolveGiphyScene\(id, \{ type: source.type, post, loadApiKey/)
})

test('style references start as a draggable carousel and can display the entire gallery', async () => {
  const source = await readFile(new URL('../src/components/AitoMarketingStyles.vue', import.meta.url), 'utf8')
  assert.match(source, /const showAll = ref\(false\)/)
  assert.match(source, /v-grab-scroll class="style-guide__grid"/)
  assert.match(source, /showAll \? 'Ver carrossel' : 'Ver todos'/)
  assert.match(source, /\.style-guide__grid--all\s*\{[^}]*grid-auto-flow:row/)
  assert.match(source, /@click="copyStyle\(style\)"/)
})

test('remake mode shows Trending and GIPHY and can select a source without running a paid generation', async () => {
  const page = await readFile(new URL('../src/pages/AitoIAVideoStudioPage.vue', import.meta.url), 'utf8')
  const remake = await readFile(new URL('../src/components/AitoStudioVideoRemake.vue', import.meta.url), 'utf8')
  const giphy = await readFile(new URL('../src/components/AitoGiphyGallery.vue', import.meta.url), 'utf8')
  assert.match(page, /const referenceGalleriesVisible = exploreVisible/)
  assert.match(page, /:remake="remakeMode"[\s\S]*?addTrendingScene\(id, remakeMode\)/)
  assert.match(page, /:preserve-animation="remakeMode"/)
  assert.match(page, /remakeEditor.value\?\.chooseFile\(remakeFile\)/)
  assert.match(page, /remakeEditor.value\?\.chooseFile\(file\)/)
  assert.match(remake, /defineExpose\(\{[^}]*\bchooseFile\b[^}]*\bhasSource:/)
  assert.match(remake, /label="Usar componente como vídeo-base"/)
  assert.match(giphy, /if \(scene \|\| \(!sticker && props.preserveAnimation\)\)[\s\S]*?prepareGiphyScene\(file/)
})
