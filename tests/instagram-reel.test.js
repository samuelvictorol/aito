import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fetchReelFile, instagramLink, reelIsPending, stageReel, takeStagedReel } from '../src/services/instagramReel.js'

test('a pasted Instagram link in the chat or studio uses the same canonical location', () => {
  const expected = 'https://www.instagram.com/reel/AbC_45-1/'
  for (const input of ['https://instagram.com/reel/AbC_45-1', 'www.instagram.com/marca.oficial/reel/AbC_45-1?igsh=share',
    'Baixe este vídeo (https://www.instagram.com/reel/AbC_45-1/).']) assert.equal(instagramLink(input), expected)
  for (const input of ['https://example.com/?url=https://instagram.com/reel/a', 'https://instagram.com.example.org/reel/a',
    'https://instagram.com/accounts/login', 'https://instagram.com/share/reel/token', 'um texto sem link', null])
    assert.equal(instagramLink(input), '')
})

test('only active conversions continue polling', () => {
  for (const status of ['queued', 'processing']) assert.equal(reelIsPending({ status }), true)
  for (const status of ['ready', 'expired', 'failed']) assert.equal(reelIsPending({ status }), false)
})

test('the studio can take a cached download only once for the matching account and job', () => {
  const reel = { file: new Blob(['fixture'], { type: 'video/mp4' }), title: 'Cena' }
  stageReel('owner', 'job', reel)
  assert.equal(takeStagedReel('other', 'job'), null)
  assert.equal(takeStagedReel('owner', 'another'), null)
  assert.equal(takeStagedReel('owner', 'job'), reel)
  assert.equal(takeStagedReel('owner', 'job'), null)
})

test('importing an existing conversion reads the MP4 and rejects an empty or invalid response', async () => {
  const controller = new AbortController()
  const get = async (path, options) => {
    assert.equal(path, '/aitoia/reels/jobs/job%2F1/video')
    assert.equal(options.signal, controller.signal)
    assert.equal(options.responseType, 'blob')
    return { data: new Blob(['fixture'], { type: 'video/mp4' }) }
  }
  const file = await fetchReelFile({ get }, 'job/1', controller.signal)
  assert.equal(file.type, 'video/mp4')
  assert.equal(await file.text(), 'fixture')
  for (const data of [new Blob([], { type: 'video/mp4' }), new Blob(['oops'], { type: 'text/html' })]) {
    await assert.rejects(fetchReelFile({ get: async () => ({ data }) }, 'job'), /incompleto/)
  }
})

test('recognizes the Instagram share URL for server-side resolution', () => {
  assert.equal(instagramLink('https://www.instagram.com/share/FY0uTzoPS '), 'https://www.instagram.com/share/FY0uTzoPS/');
});
