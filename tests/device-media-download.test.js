import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { isAppleMobile, deviceMediaFile, canShareDeviceMedia, shareDeviceMedia } from '../src/services/aitoiaDeviceMedia.js'

test('identifies iPhone and desktop-mode iPad, not ordinary desktop browsers', () => {
  assert.equal(isAppleMobile({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' }), true)
  assert.equal(isAppleMobile({ userAgent: 'Mozilla/5.0 (iPad)', platform: 'iPad' }), true)
  assert.equal(isAppleMobile({ platform: 'MacIntel', maxTouchPoints: 5 }), true)
  assert.equal(isAppleMobile({ platform: 'MacIntel', maxTouchPoints: 0 }), false)
  assert.equal(isAppleMobile({ platform: 'Win32', maxTouchPoints: 0 }), false)
})

test('creates real MIME-correct files for native photo sharing and safe download names', async () => {
  const gif = deviceMediaFile(new Blob(['GIF89a'], { type: 'image/gif' }), 'GIF/Legal.mp4')
  assert.ok(gif instanceof File)
  assert.equal(gif.name, 'GIF_Legal.gif')
  assert.equal(gif.type, 'image/gif')
  assert.equal(await gif.text(), 'GIF89a')
  const mp4 = deviceMediaFile(new Blob(['video'], { type: 'video/mp4; codecs=avc1' }), 'cena.webm')
  assert.equal(mp4.name, 'cena.mp4')
  assert.equal(mp4.type, 'video/mp4')
  assert.equal(deviceMediaFile(mp4), mp4)
  assert.throws(() => deviceMediaFile(new Blob()), /preparar o arquivo/)
})

test('native sharing is invoked synchronously with the prepared File only and fails safely if unsupported', async () => {
  const file = new File(['video'], 'cena.mp4', { type: 'video/mp4' })
  let received
  const browser = { canShare: ({ files }) => files[0] === file, share: data => { received = data; return Promise.resolve() } }
  assert.equal(canShareDeviceMedia(file, browser), true)
  const operation = shareDeviceMedia(file, browser)
  assert.deepEqual(received, { files: [file] })
  await operation
  assert.equal(canShareDeviceMedia(file, {}), false)
  assert.equal(canShareDeviceMedia(file, { canShare: () => { throw Error('disabled') }, share: () => {} }), false)
  assert.throws(() => shareDeviceMedia(file, {}), /não permite/)
})

test('downloads are wired to the shared device picker without adding media to projects', async () => {
  const gallery = await readFile(new URL('../src/components/AitoGiphyGallery.vue', import.meta.url), 'utf8')
  const trending = await readFile(new URL('../src/components/AitoTrendingVideos.vue', import.meta.url), 'utf8')
  const card = await readFile(new URL('../src/components/AitoTrendingVideoCard.vue', import.meta.url), 'utf8')
  const page = await readFile(new URL('../src/pages/AitoIAVideoStudioPage.vue', import.meta.url), 'utf8')
  const dialog = await readFile(new URL('../src/components/AitoDeviceMediaDownload.vue', import.meta.url), 'utf8')
  assert.match(gallery, /function downloadItem[\s\S]*?downloadGiphyMedia\(item/)
  assert.match(gallery, /giphy-tile__download/)
  assert.match(trending, /function downloadVideo[\s\S]*?props.ugc \? downloadUgcVideo : downloadTrendingVideo[\s\S]*?download\(item.id/)
  assert.match(card, /trending-card__download/)
  assert.match(page, /function downloadGenerated[\s\S]*?saveDeviceMedia\(file, name, previous.title\)/)
  assert.match(dialog, /if \(!apple\) saveFile\(\)/)
  assert.match(dialog, /@click="savePhotos"/)
  assert.match(dialog, /Salvar no Fotos/)
  assert.match(dialog, /Baixar em Arquivos/)
})
