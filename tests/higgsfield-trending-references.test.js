import test from 'node:test'
import assert from 'node:assert/strict'
import { aitoTrendingVideos, aitoTrendingVideo } from '../src/data/higgsfieldReferenceCollections.js'
import { downloadTrendingVideo, downloadUgcVideo } from '../src/services/aitoTrendingVideos.js'
import { ugcCreators } from '../src/data/ugcCreators.js'

test('Trending Aito contains 91 unique curated video references, without a live ranking', () => {
  const expectedIds = [
    'reference-01', 'reference-02', 'reference-03', 'reference-04', 'reference-05',
    'reference-07', 'reference-08', 'reference-09', 'reference-10', 'reference-11',
    'reference-12', 'reference-14', 'reference-15', 'reference-16', 'reference-17',
    'reference-18', 'reference-19', 'reference-20', 'reference-22', 'reference-23',
    'reference-24',
  ]
  const mediaHosts = new Set([
    'cdn.higgsfield.ai', 'static-public-media.higgsfield.ai',
    'd2ol7oe51mr4n9.cloudfront.net', 'd8j0ntlcm91z4.cloudfront.net',
  ])
  assert.deepEqual(aitoTrendingVideos.slice(0, 21).map(video => video.id), expectedIds)
  assert.equal(aitoTrendingVideos.length, 91)
  assert.equal(new Set(aitoTrendingVideos.map(video => video.url)).size, 91)
  assert.equal(new Set(aitoTrendingVideos.map(video => video.id)).size, 91)

  for (const video of aitoTrendingVideos) {
    assert.deepEqual(Object.keys(video).sort(), video.id === 'reference-15' ? ['coverTime', 'id', 'title', 'url'] : ['id', 'title', 'url'])
    assert.ok(video.title.length >= 5)
    assert.doesNotMatch(video.title, /(?:Inspiração|Animação)\s+\d+$/)
    if (video.coverTime !== undefined) assert.ok(video.coverTime > 0 && video.coverTime < 5)
    const url = new URL(video.url)
    assert.equal(url.protocol, 'https:')
    assert.ok(mediaHosts.has(url.hostname))
    assert.equal(url.search, '')
    assert.equal(url.hash, '')
    assert.ok(url.pathname.endsWith('.mp4') || url.pathname.startsWith('/what-if-styles/published/'))
    assert.doesNotMatch(video.url, /master\.m3u8|\/community\?|zcea1ceb3/)
  }
  assert.equal(new URL(aitoTrendingVideo('reference-07').url).pathname,
    '/what-if-styles/published/347fd63031df07e3167b9a8233f889c89d4a6c2f14c3a5895e1a76b9271ad923')
})

test('Trending Aito resolves references by stable identifier only', () => {
  for (const video of aitoTrendingVideos) {
    assert.strictEqual(aitoTrendingVideo(video.id), video)
  }
  assert.equal(aitoTrendingVideo('reference-06'), undefined)
  assert.equal(aitoTrendingVideo('reference-13'), undefined)
  assert.equal(aitoTrendingVideo('reference-21'), undefined)
  assert.equal(aitoTrendingVideo('https://example.com/video.mp4'), undefined)
  assert.equal(aitoTrendingVideo(null), undefined)
})

test('Recriar retrieves a curated MP4 directly and produces a project-ready File without credentials', async t => {
  const clip = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112])
  const signal = new AbortController().signal
  const fetcher = t.mock.method(globalThis, 'fetch', async (url, config) => {
    assert.equal(url, aitoTrendingVideo('reference-07').url)
    assert.equal(config.credentials, 'omit')
    assert.equal(config.redirect, 'error')
    assert.equal(config.referrerPolicy, 'no-referrer')
    assert.equal(config.signal, signal)
    return new Response(clip, { headers: { 'Content-Type': 'video/mp4', 'Content-Length': `${clip.byteLength}` } })
  })
  const file = await downloadTrendingVideo('reference-07', signal)
  assert.ok(file instanceof File)
  assert.equal(file.name, 'trending-aito-reference-07.mp4')
  assert.equal(file.type, 'video/mp4')
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()), clip)
  await assert.rejects(downloadTrendingVideo('https://example.com/movie.mp4', signal), /não está disponível/)
  assert.equal(fetcher.mock.callCount(), 1)
})

test('Trending refuses an expired, oversized, wrong-type or truncated original', async t => {
  let response
  t.mock.method(globalThis, 'fetch', async () => response)
  response = new Response('', { status: 404, headers: { 'Content-Type': 'text/html' } })
  await assert.rejects(downloadTrendingVideo('reference-01'), /arquivo original/)
  response = new Response('fake', { headers: { 'Content-Type': 'video/mp4', 'Content-Length': `${61 * 1024 * 1024}` } })
  await assert.rejects(downloadTrendingVideo('reference-01'), /60 MB/)
  response = new Response('fake', { headers: { 'Content-Type': 'video/webm' } })
  await assert.rejects(downloadTrendingVideo('reference-01'), /MP4 válido/)
  response = new Response('fake', { headers: { 'Content-Type': 'video/mp4', 'Content-Length': '100' } })
  await assert.rejects(downloadTrendingVideo('reference-01'), /incompleto/)
})

test('UGC imports only its own curated videos as reusable MP4 files', async t => {
  assert.equal(ugcCreators.length, 11)
  assert.equal(new Set(ugcCreators.map(item => item.url)).size, 11)
  const reference = ugcCreators[0]
  const fetcher = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, reference.url)
    assert.equal(options.credentials, 'omit')
    return new Response(new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]), { headers: { 'Content-Type': 'video/mp4' } })
  })
  const file = await downloadUgcVideo(reference.id)
  assert.equal(file.name, 'ugc-' + reference.id + '.mp4')
  assert.equal(file.type, 'video/mp4')
  await assert.rejects(downloadUgcVideo(reference.url), /não está disponível/)
  await assert.rejects(downloadTrendingVideo(reference.id), /não está disponível/)
  assert.equal(fetcher.mock.callCount(), 1)
})
