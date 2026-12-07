import assert from 'node:assert/strict'
import test from 'node:test'
import { studioCropRect, scheduledMasterAudio, normalizeSceneVolume, normalizeMasterAudioTrack } from '../src/services/aitoiaMasterEdit.js'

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
