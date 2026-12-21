import assert from 'node:assert/strict'
import test from 'node:test'
import { createMetaPixel } from '../src/services/metaPixel.js'
import { observeGeneration, privateRegistrationAttribution, trackRegistration } from '../src/services/aitoiaMilestones.js'

const hosts = ['https://aitoia.app', 'https://aitosoftwares.com']
const requestId = '00112233-4455-4677-8899-aabbccddeeff'
const completed = { requestId, status: 'completed', available: true, prompt: 'private' }
const options = { headers: { 'X-Aito-Request-Id': requestId } }
const json = data => ({ data: { data } })
const audio = { data: new Blob(['sample']), headers: {} }

function fixture() {
  const owner = { kind: 'client' }
  const checks = [], events = []
  const browser = { location: new URL('/videostudio', hosts[0]) }
  const pixel = { enabled: () => true, track: (...args) => events.push(args) }
  const claim = async id => { checks.push(id); return json({ firstGeneration: true }) }
  const run = (path, response, extra) => observeGeneration(pixel, {
    browser, owner, claim, path, response, current: () => true, ...extra,
  })
  return { run, checks, events, browser, pixel }
}

test('Google registration on both domains requires a new user, consent and a successful public redirect', async () => {
  for (const origin of hosts) {
    const calls = []
    const browser = { location: new URL('/auth/google/callback', origin), localStorage: { getItem: () => 'accepted' } }
    const pixel = createMetaPixel(browser, { id: '123456', load: async () => (...args) => calls.push(args) })
    assert.deepEqual(privateRegistrationAttribution(pixel, 'user', '/chat'), {})
    assert.deepEqual(privateRegistrationAttribution(pixel, 'affiliate', '/apps'), {})
    assert.deepEqual(privateRegistrationAttribution(pixel, 'user', '/app?tab=products&token=secret'), {})
    assert.deepEqual(privateRegistrationAttribution(pixel, 'customer', ''), {})
    for (const target of ['', '/app', '/apps', '/app?tab=products', '/apps?tab=profile', '/app?tab=tickets']) {
      assert.deepEqual(privateRegistrationAttribution(pixel, 'user', target), {
        metaAttribution: { consent: true, sourceUrl: origin + '/links' },
      })
    }
    await trackRegistration(pixel, 'user', true, browser.location.href)
    assert.equal(calls.length, 0)
    const paths = ['/chat', '/videostudio', '/marketing-studio', '/aitotokens?pacote=500', '/links', '/aitolearn', '/whatsapp-solucoes?comprar=1']
    for (const path of paths) {
      browser.location = new URL(path, origin)
      await trackRegistration(pixel, 'user', undefined, browser.location.href)
      await trackRegistration(pixel, 'user', 'true', browser.location.href)
      await trackRegistration(pixel, 'affiliate', true, browser.location.href)
      await trackRegistration(pixel, 'user', true, browser.location.href)
    }
    pixel.setConsent('rejected')
    await trackRegistration(pixel, 'user', true, browser.location.href)
    assert.deepEqual(privateRegistrationAttribution(pixel, 'user', '/apps'), {})
    assert.deepEqual(calls.filter(call => call[2] === 'CompleteRegistration'),
      Array(paths.length).fill(['trackSingle', '123456', 'CompleteRegistration', {}]))
  }
})

test('successful media asks Aito to confirm the first generation, forwarding only the event name to the pixel', async () => {
  for (const [path, response] of [
    ['/aitoia/images/generations', json({ image: { data: 'private' } })],
    ['/aitoia/marketing/generations', json({ image: { data: 'private' } })],
    ['/aitoia/marketing/jobs/' + requestId, json({ ...completed, imageCount: 2 })],
    ['/aitoia/video/generations/clip-id', json(completed)],
    ['/aitoia/video/studio/gpt-video/generations', json(completed)],
    ['/aitoia/video/studio/gpt-video/generations/' + requestId, json(completed)],
    ['/aitoia/video/voice', audio], ['/aitoia/video/voice-clone/speech', audio],
    ['/aitoia/video/elevenlabs/generate', audio], ['/aitoia/video/elevenlabs/generations/' + requestId, audio],
  ]) {
    const { run, checks, events } = fixture()
    const extra = path.endsWith(requestId) ? {} : { options }
    await Promise.all([run(path, response, extra), run(path, response, extra)])
    assert.deepEqual(checks, [requestId], path)
    assert.deepEqual(events, [['FirstGeneration']], path)
  }
})

test('video lists only report an observed transition to completion', async () => {
  const { run, checks, events } = fixture()
  const path = '/aitoia/video/generations'
  const history = json({ jobs: [completed] })
  await run(path, history)
  await run('/aitoia/video/studio/remakes', json({ ...completed, status: 'queued', active: true }))
  await run(path, json({ jobs: [{ ...completed, status: 'in_progress' }] }))
  assert.deepEqual(checks, [])
  await run(path, history)
  await run(path, history)
  assert.deepEqual(checks, [requestId])
  assert.deepEqual(events, [['FirstGeneration']])
})

test('no generation event for incomplete results, cancelled requests, unrelated usage or unconsented accounts', async () => {
  const { run, checks, events, browser, pixel } = fixture()
  const path = '/aitoia/video/generations/clip'
  for (const status of ['pending', 'queued', 'processing', 'failed', 'nsfw', 'uncertain', 'canceled', 'reconciliation']) {
    await run(path, json({ ...completed, status }))
  }
  await run(path, json({ ...completed, available: false }))
  await run('/aitoia/marketing/jobs/' + requestId, json({ ...completed, imageCount: 0 }))
  await run('/aitoia/marketing/generations', json({ requestId, status: 'pending' }))
  await run('/aitoia/video/voice-clone/speech', { ...audio, headers: { 'x-aito-audio-incomplete': 'true' } }, { options })
  for (const other of ['/aitoia/responses', '/aitoia/video/generations/quote', '/aitoia/marketing/quote', '/aitoia/video/elevenlabs/voices', '/aitoia/history']) {
    await run(other, json(completed))
  }
  await run(path, json(completed), { owner: { kind: 'admin' } })
  await run(path, json(completed), { options: { signal: AbortSignal.abort() } })
  await run(path, json(completed), { current: () => false })
  browser.location = new URL('/apps', hosts[1])
  await run(path, json(completed))
  browser.location = new URL('/chat', hosts[1])
  pixel.enabled = () => false
  await run(path, json(completed))
  assert.deepEqual(checks, [])
  assert.deepEqual(events, [])
})

test('failed and negative claims never affect a generation, and consent is checked again before reporting', async () => {
  const path = '/aitoia/video/generations/clip'
  for (const claim of [async () => { throw Error('offline') }, async () => json({ firstGeneration: false })]) {
    const { run, events } = fixture()
    await run(path, json(completed), { claim })
    assert.deepEqual(events, [])
  }
  const { run, events, pixel } = fixture()
  await run(path, json(completed), { claim: async () => { pixel.enabled = () => false; return json({ firstGeneration: true }) } })
  assert.deepEqual(events, [])
})

test('a historical account stops checking for the rest of that session', async () => {
  const { run, events, checks } = fixture()
  const path = '/aitoia/video/generations/clip'
  await run(path, json(completed), { claim: async () => json({ firstGeneration: false, done: true }) })
  await run(path, json({ ...completed, requestId: 'another-generation' }))
  assert.deepEqual(checks, [])
  assert.deepEqual(events, [])
})
