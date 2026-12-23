import assert from 'node:assert/strict'
import test from 'node:test'
import { studioCropRect, scheduledMasterAudio, normalizeSceneVolume, normalizeMasterAudioTrack, sceneAudioTracks, masterAudioSpan, placeMasterAudio, narrationMix } from '../src/services/aitoiaMasterEdit.js'

test('visual crop is centered, zoomed and clamped while maintaining aspect ratio', () => {
  const normal = studioCropRect(1920, 1080, 9 / 16)
  assert.ok(Math.abs(normal.width * 1920 / (normal.height * 1080) - 9 / 16) < 1e-8)
  assert.equal(normal.height, 1)
  const zoomed = studioCropRect(1920, 1080, 9 / 16, 2, -5, 9)
  assert.equal(zoomed.x, 0)
  assert.equal(zoomed.y + zoomed.height, 1)
  assert.equal(zoomed.width, normal.width / 2)
  assert.equal(studioCropRect(0, 1080, 1), null)
})

test('master tracks sync by absolute time and scene-relative tracks follow edited timeline, clipped to export window', () => {
  const file = new Blob(['audio'])
  const timeline = { duration: 18, segments: [{ start: 0, end: 8, scene: { id: 'b' } }, { start: 8, end: 18, scene: { id: 'a' } }] }
  const tracks = [
    { id: 'master', file, duration: 20, position: 3, offset: 2, volume: .4 },
    { id: 'scene', file, sceneId: 'a', duration: 20, position: 2, offset: 1 },
    { id: 'missing', file, sceneId: 'gone', duration: 10 },
    { id: 'mute', file, duration: 10, muted: true },
  ]
  const scheduled = scheduledMasterAudio(tracks, timeline, 8, 18)
  assert.deepEqual(scheduled.map(({ id, position, offset, duration, volume }) => ({ id, position, offset, duration, volume })), [
    { id: 'master', position: 0, offset: 7, duration: 10, volume: .4 },
    { id: 'scene', position: 2, offset: 1, duration: 8, volume: 1 },
  ])
})

test('volumes and invalid offsets are normalized', () => {
  assert.equal(normalizeSceneVolume(undefined), 1)
  assert.equal(normalizeSceneVolume(5), 1)
  assert.equal(normalizeSceneVolume(-1), 0)
  assert.equal(normalizeMasterAudioTrack({ duration: 4, offset: 6, position: -3 }).offset, 4)
  assert.equal(normalizeMasterAudioTrack({ duration: 4, offset: 6, position: -3 }).position, 0)
})

test('original audio follows its source cut, can move across scenes, mute and snap back without copying the file', () => {
  const file = new Blob(['source'])
  const scene = { id: 'b', media: { isVideo: true, file }, offset: 20, volume: .8 }
  const timeline = { duration: 10, segments: [
    { scene: { id: 'a' }, start: 0, end: 4 },
    { scene, start: 4, end: 10 },
  ] }
  const read = () => sceneAudioTracks(timeline)[0]
  assert.equal(read().file, file)
  assert.equal(read().sceneId, 'b')
  assert.deepEqual(masterAudioSpan(read(), timeline), { start: 4, end: 10 })
  scene.audioPosition = 1
  assert.equal(read().sceneId, null)
  assert.deepEqual(masterAudioSpan(read(), timeline), { start: 1, end: 7 })
  const [part] = scheduledMasterAudio([read()], timeline, 4)
  assert.equal(part.duration, 3)
  assert.equal(part.offset, 23)
  assert.equal(part.position, 0)
  assert.equal(part.volume, .8)
  scene.muted = true
  assert.deepEqual(scheduledMasterAudio([read()], timeline), [])
  assert.equal(read().muted, true)
  scene.audioPosition = null
  assert.equal(read().sceneId, scene.id)
  assert.equal(read().position, 0)
})

test('audio placement and narration keep one time base with clipped export and valid bounds', () => {
  const timeline = { duration: 9, segments: [{ start: 5, end: 9, scene: { id: 's' } }] }
  assert.deepEqual(placeMasterAudio(timeline, -5), { sceneId: null, position: 0 })
  assert.deepEqual(placeMasterAudio(timeline, 7.25, 's'), { sceneId: 's', position: 2.25 })
  assert.deepEqual(placeMasterAudio(timeline, 12), { sceneId: null, position: 8.99 })
  const mix = narrationMix({ position: 1.5, sceneId: 's', offset: .25, volume: 2 })
  const [narration] = scheduledMasterAudio([{ ...mix, file: new Blob(['voice']), duration: 9 }], timeline, 7)
  assert.equal(narration.position, 0)
  assert.equal(narration.offset, .75)
  assert.equal(narration.duration, 2)
  assert.equal(narration.volume, 1)
})
