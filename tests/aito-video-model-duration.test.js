import test from 'node:test'
import assert from 'node:assert/strict'
import { videoModelDurationLabel, videoSourceRange } from '../src/data/aitoiaVideoCatalog.js'

test('model duration labels reflect live output options, including gaps and duplicate resolutions', () => {
  const options = seconds => seconds.map(value => ({ seconds: value }))
  assert.equal(videoModelDurationLabel({ options: options([4, 5, 4, 3]) }), '3–5 s por cena')
  assert.equal(videoModelDurationLabel({ options: options([5, 10, 15]) }), '5 / 10 / 15 s por cena')
  assert.equal(videoModelDurationLabel({ options: options([5, 5]) }), '5 s por cena')
  assert.equal(videoModelDurationLabel({ options: [{ resolution: '720p' }] }), '')
})

test('source duration labels and suggestions can honor the studio cap without shortening remake limits', () => {
  const model = { sourceDuration: true, sourceSecondsMin: 4, sourceSecondsMax: 30, options: [{ resolution: '720p' }] }
  assert.deepEqual(videoSourceRange(model, 10), { min: 4, max: 10 })
  assert.equal(videoModelDurationLabel(model, { sourceLimit: 10 }), 'Duração do vídeo-base 4–10 s')
  assert.equal(videoModelDurationLabel({ ...model, sourceDuration: false }), 'Vídeo-base 4–30 s')
  assert.equal(videoSourceRange(model, 3), null)
})
