import assert from 'node:assert/strict'
import test from 'node:test'
import { canRemoveGeneration, followGeneration, forgetLocalGeneration, generationIdentity, localGenerationActivity } from '../src/services/aitoiaGenerationActivity.js'
import { revealGeneratedVideo } from '../src/services/aitoiaGeneratedFocus.js'
import { canRetryVideoSubmission, generationFileAvailable, generationFileDeadline, masterGenerationPlan, updateTrackedVideoJob } from '../src/services/aitoiaVideoJobs.js'
import { mergeVideoGeneration } from '../src/services/aitoiaVideoRelease.js'

test('only Master requests append scenes and transitions after polling and restoring the project', () => {
  const jobs = ['scene', 'transition'].map(kind => ({
    kind, appendToMaster: true, requestId: kind, componentPrompt: 'Gerar ' + kind, status: 'submitting',
  }))
  const restored = JSON.parse(JSON.stringify(jobs))
  for (const job of restored) {
    const completed = mergeVideoGeneration(job, { id: job.requestId, status: 'completed' })
    assert.deepEqual(masterGenerationPlan(completed, [], []), {
      saved: false, placed: false, moved: false, prompt: job.componentPrompt,
    })
    assert.equal(masterGenerationPlan({ ...completed, appendToMaster: false }, [], []), null)
    assert.equal(masterGenerationPlan({ ...completed, scriptTarget: { id: 'story' } }, [], []), null)
  }
})

test('a replay detects a previously saved component and clip independently', () => {
  const job = { id: 'render', appendToMaster: true }
  const components = [{ type: 'Cenas', sourceClipId: job.id }]
  const segments = [{ id: 'first', clipId: job.id }, { id: 'second', clipId: job.id }]
  assert.equal(masterGenerationPlan(job, [], components).saved, true)
  assert.equal(masterGenerationPlan(job, [], components).placed, false)
  assert.equal(masterGenerationPlan(job, segments, []).placed, true)
  assert.equal(masterGenerationPlan(job, segments, []).saved, false)
  assert.deepEqual(masterGenerationPlan(job, segments, components), { saved: true, placed: true, moved: false, prompt: '' })
})

test('a transition requested at a cut can only be inserted between the original adjacent scenes', () => {
  const job = { id: 'bridge', afterSceneId: 'a', timelineTransition: { beforeSceneId: 'b', prompt: 'Dissolver' } }
  const a = { id: 'a' }, b = { id: 'b' }
  assert.equal(masterGenerationPlan(job, [a, b], []).moved, false)
  assert.equal(masterGenerationPlan(job, [a, { id: 'c' }, b], []).moved, true)
  assert.equal(masterGenerationPlan(job, [b], []).moved, true)
  assert.equal(masterGenerationPlan(job, [b, a], []).moved, true)
})

test('project imports use the earliest actual file deadline even when the clip is linked on another device', () => {
  const now = Date.now()
  const provider = new Date(now + 60000).toISOString()
  const orphan = now + 30000
  const job = { id: 'remote', status: 'completed', available: true, expiresAt: provider,
    associatedProjects: [{ id: 'on-another-device', expiresAt: now + 86400000 }] }
  assert.equal(generationFileDeadline(job), Date.parse(provider))
  assert.equal(generationFileAvailable(job, now), true)
  assert.equal(generationFileAvailable(job, Date.parse(provider)), false)
  assert.equal(generationFileDeadline({ ...job, orphanExpiresAt: orphan }), orphan)
  assert.equal(generationFileAvailable({ ...job, orphanExpiresAt: orphan }, orphan), false)
  assert.equal(generationFileAvailable({ ...job, status: 'queued' }, now), false)
  assert.equal(generationFileAvailable({ ...job, available: false }, now), false)
  assert.equal(generationFileAvailable({ status: 'completed' }, now), false)
})

test('three submissions retain independent project placements as provider IDs arrive', () => {
  const first = { requestId: 'first', status: 'submitting', scriptTarget: { id: 'scene-a' } }
  const second = { requestId: 'second', status: 'submitting', afterSceneId: 'scene-b' }
  const third = { requestId: 'third', status: 'submitting', afterSceneId: 'scene-c' }
  const jobs = [first, second, third]
  const accepted = updateTrackedVideoJob(jobs, { ...second, id: 'second-id', status: 'queued' })
  assert.deepEqual(accepted.map(job => job.status), ['submitting', 'queued', 'submitting'])
  assert.deepEqual(accepted.map(job => job.scriptTarget?.id || job.afterSceneId), ['scene-a', 'scene-b', 'scene-c'])
  const updated = updateTrackedVideoJob(accepted, { ...accepted[1], requestId: undefined, status: 'in_progress' })
  assert.equal(updated.length, 3)
  assert.equal(updated[1].status, 'in_progress')
  assert.equal(jobs[1].status, 'submitting')
})

test('a fourth request rejected by the customer queue does not enter recovery', () => {
  assert.equal(canRetryVideoSubmission({ response: { status: 429, data: { code: 'AITO_MEDIA_ACTIVE' } } }), false)
  assert.equal(canRetryVideoSubmission({ response: { status: 503 } }), true)
})

test('removing a failed request without a provider id preserves other requests and other accounts', async () => {
  localGenerationActivity.value = []
  const failed = async requestId => {
    await assert.rejects(followGeneration('alice', '/aitoia/video/studio/remakes', {
      headers: { 'X-Aito-Request-Id': requestId },
    }, () => true, async () => { throw { response: { status: 422, data: { message: 'Referência recusada.' } } } }))
  }
  await failed('failed-1')
  await failed('failed-2')
  await followGeneration('bob', '/aitoia/video/studio/remakes', {
    headers: { 'X-Aito-Request-Id': 'bob-job' },
  }, () => true, async () => ({ data: { data: { id: 'remote-bob', status: 'queued' } } }))
  const removed = localGenerationActivity.value.find(row => row.requestId === 'failed-1')
  assert.equal(canRemoveGeneration(removed), true)
  assert.equal(generationIdentity(removed), 'failed-1')
  forgetLocalGeneration('alice', removed)
  assert.deepEqual(localGenerationActivity.value.map(row => row.requestId).sort(), ['bob-job', 'failed-2'])
  assert.equal(localGenerationActivity.value.find(row => row.owner === 'bob').status, 'queued')
})

test('active and uncertain generations cannot be removed as a failure notification', () => {
  for (const status of ['submitting', 'queued', 'in_progress', 'running', 'uncertain']) {
    assert.equal(canRemoveGeneration({ id: 'job', status }), false, status)
  }
  assert.equal(canRemoveGeneration({ id: 'job', status: 'failed', active: true }), false)
  for (const status of ['completed', 'failed', 'nsfw', 'canceled']) {
    assert.equal(canRemoveGeneration({ id: 'job', status, active: false }), true, status)
  }
})

test('new mobile results scroll into view while desktop, hidden tabs and detached elements stay put', () => {
  const calls = []
  const element = { isConnected: true, scrollIntoView: options => calls.push(options) }
  const browser = (mobile, reduced = false) => ({ matchMedia: query => ({ matches: query.includes('max-width') ? mobile : reduced }) })
  assert.equal(revealGeneratedVideo(element, { browser: browser(true), page: { visibilityState: 'visible' } }), true)
  assert.deepEqual(calls.pop(), { block: 'start', behavior: 'smooth' })
  assert.equal(revealGeneratedVideo(element, { browser: browser(true, true), page: { visibilityState: 'visible' } }), true)
  assert.deepEqual(calls.pop(), { block: 'start', behavior: 'auto' })
  assert.equal(revealGeneratedVideo(element, { browser: browser(false), page: { visibilityState: 'visible' } }), false)
  assert.equal(revealGeneratedVideo(element, { browser: browser(true), page: { visibilityState: 'hidden' } }), false)
  assert.equal(revealGeneratedVideo({ ...element, isConnected: false }, { browser: browser(true) }), false)
  assert.equal(calls.length, 0)
})
