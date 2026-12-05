import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { downloadGiphyMedia, giphyMediaUrl, giphyVideoUrl, prepareGiphyScene, giphySceneSource, resolveGiphyScene } from '../src/services/aitoGiphyMedia.js'

const gif = 'https://media1.giphy.com/media/qa/giphy.gif?cid=mock&rid=gif'
const mp4 = 'https://media1.giphy.com/media/qa/giphy.mp4?cid=mock&rid=video'
const item = { id: 'qa', images: { original: { url: gif, mp4 } } }
const response = type => new Response(new Blob(['media'], { type }), { status: 200 })

test('save scene independently selects the MP4 while image references prefer the GIF', async () => {
  const requests = []
  const fetchMedia = async (url, options) => {
    requests.push([url, options])
    return response(url === mp4 ? 'video/mp4' : 'image/gif')
  }
  const scene = await downloadGiphyMedia(item, { fetchMedia })
  const base = await downloadGiphyMedia(item, { imageOnly: true, fetchMedia })
  assert.equal(scene.name, 'giphy-qa.mp4')
  assert.equal(scene.type, 'video/mp4')
  assert.equal(base.type, 'image/gif')
  assert.deepEqual(requests.map(([url]) => url), [mp4, gif])
  for (const [, options] of requests) {
    assert.equal(options.credentials, 'omit')
    assert.equal(options.redirect, 'error')
    assert.equal(options.cache, 'no-store')
  }
  assert.equal(await prepareGiphyScene(scene, { post: () => assert.fail('MP4 needs no conversion') }), scene)
  const options = { responseType: 'blob', signal: undefined, timeout: 120000 }
  const fromGif = await prepareGiphyScene(base, {
    post: async (path, form, config) => {
      assert.equal(path, '/giphy/export')
      assert.equal(form.get('format'), 'mp4')
      assert.equal(form.get('start'), '0')
      assert.equal(form.get('duration'), '30')
      assert.equal(form.get('file').type, 'image/gif')
      assert.equal(form.has('walletId'), false)
      assert.equal(form.has('confirmedAitoTokens'), false)
      assert.deepEqual(config, options)
      return { data: new Blob(['video'], { type: 'video/mp4' }) }
    },
  })
  assert.equal(fromGif.type, 'video/mp4')
  assert.equal(fromGif.name, 'giphy-qa.mp4')
})

test('GIPHY URL validation preserves provider URLs exactly and excludes other hosts', async () => {
  assert.equal(giphyMediaUrl(mp4), mp4)
  for (const bad of ['http://media1.giphy.com/a', 'https://giphy.com.example.com/a', 'https://example.com/a', 'https://name@giphy.com/a', 'https://media.giphy.com:9999/a', 'javascript:alert(1)']) {
    assert.equal(giphyMediaUrl(bad), '')
  }
  assert.equal(giphyVideoUrl({ video: { assets: { source: { url: 'https://example.com/not-allowed' }, '720p': { url: mp4 } } } }), mp4)
  await assert.rejects(downloadGiphyMedia({ id: 'x', images: { original: { url: 'https://example.com/excluded' } } }, { fetchMedia: () => assert.fail('Must not fetch third-party URL') }), /indisponível|disponível/)
  await assert.rejects(downloadGiphyMedia(item, { fetchMedia: async () => response('text/html') }), /formato/)
  await assert.rejects(downloadGiphyMedia(item, { fetchMedia: async () => new Response('x', { headers: { 'Content-Length': String(36 * 1024 * 1024) } }) }), /35 MB/)
})

test('WebP animation is converted without falling back to a still and failures are explicit', async () => {
  const simulated = new Uint8Array(21)
  simulated.set(new TextEncoder().encode('VP8X'), 12)
  simulated[20] = 2
  const durations = []
  const post = async (_path, data) => { durations.push(data.get('duration')); return { data: new Blob(['video'], { type: 'video/mp4' }) } }
  await prepareGiphyScene(new File([simulated], 'animated.webp', { type: 'image/webp' }), { post })
  simulated[20] = 0
  await prepareGiphyScene(new File([simulated], 'static.webp', { type: 'image/webp' }), { post })
  assert.deepEqual(durations, ['30', '5'])
  await assert.rejects(prepareGiphyScene(new File(['gif'], 'x.gif', { type: 'image/gif' }), { post: async () => ({ data: new Blob(['not-video'], { type: 'image/gif' }) }) }), /preservar a animação/)
})

test('project restore resolves a provider ID fresh with documented, rated endpoint (GIF and clips)', async () => {
  const requests = []
  const fetchMedia = async (url, config) => {
    requests.push([url, config.cache])
    if (url.includes('api.giphy.com')) return Response.json({ data: { ...item, rating: 'pg-13', ...(url.includes('/content/') ? { video: { assets: { '360p': { url: mp4 } } } } : {}) } })
    return response('video/mp4')
  }
  const loadApiKey = async () => 'synthetic-public-key'
  const post = () => assert.fail('MP4 needs no conversion')
  assert.equal((await resolveGiphyScene('qa', { loadApiKey, fetchMedia, post })).type, 'video/mp4')
  assert.equal((await resolveGiphyScene('qa', { type: 'clip', loadApiKey, fetchMedia, post })).type, 'video/mp4')
  assert.deepEqual(requests.map(([url, cache]) => [new URL(url).pathname, cache]), [
    ['/v1/gifs/qa', 'no-store'], ['/media/qa/giphy.mp4', 'no-store'], ['/v1/content/qa','no-store'], ['/media/qa/giphy.mp4','no-store'],
  ])
  assert.equal(new URL(requests[0][0]).searchParams.get('rating'), 'pg-13')
  await assert.rejects(resolveGiphyScene('https://example.com', { loadApiKey, fetchMedia, post }), /inválida/)
  await assert.rejects(resolveGiphyScene('qa', { loadApiKey, fetchMedia: async () => Response.json({ data: { ...item, rating: 'r' } }), post }), /não está mais disponível/)
  await assert.rejects(resolveGiphyScene('qa', { loadApiKey, fetchMedia: async () => Response.json({ data: [] }), post }), /não está mais disponível/)
  assert.deepEqual(giphySceneSource({ ...item, username:'qa', url:'https://giphy.com/gifs/qa' }, 'videos'), { provider:'GIPHY', id:'qa', type:'clip', creator:'qa', url:'https://giphy.com/gifs/qa' })
})

test('both GIPHY surfaces wire the direct card scene action and the shortcut opens the tool gallery', () => {
  const source = name => readFileSync(new URL('../src/components/' + name, import.meta.url), 'utf8')
  const gallery = source('AitoGiphyGallery.vue')
  const refs = source('AitoGiphyReferences.vue')
  const workshop = source('AitoStickerWorkshop.vue')
  const tools = source('AitoStudioTools.vue')
  assert.match(gallery, /class="giphy-tile__scene"[\s\S]*?@click="pick\(item, 'scene', true\)"/)
  assert.match(gallery, /scene \? !props\.saveScenes \|\| props\.sceneDisabled : props\.disabled/)
  assert.match(gallery, /emit\('scene', \{ file, title: title\(item\), source: selectedSource \}\)/)
  assert.match(refs, /@click\.stop\.prevent="emit\('open'\)"/)
  assert.match(refs, /Ver Tudo/)
  assert.match(refs, /background: #050505; color: #fff/)
  assert.match(refs, /@scene="emit\('scene', \$event\)"/)
  assert.match(workshop, /section !== 'giphy'/)
  assert.match(workshop, /gallerySection\.value\?\.scrollIntoView/)
  assert.match(workshop, /:save-scenes="studio === 'video'"/)
  assert.match(tools, /:section="section" :active="active" :scene-disabled=/)
})
