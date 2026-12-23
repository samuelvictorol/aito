import assert from 'node:assert/strict'
import test from 'node:test'
import { fitMasterScale, masterClock, masterLayout, masterTicks, maxScale, minScale, masterAudioRows } from '../src/services/aitoiaMasterTimeline.js'

const timeline = {
  duration: 6.125,
  segments: [
    { scene: { id: 'first' }, start: 0, end: 3 },
    { scene: { id: 'cut', offset: 15 }, start: 3, end: 3.125 },
    { scene: { id: 'last' }, start: 3.125, end: 6.125 },
  ],
}

test('short cuts stay selectable and each boundary maps to the start of the next clip', () => {
  const { clips, width, pixelAt, timeAt } = masterLayout(timeline, 40)
  assert.deepEqual(clips.map(clip => [clip.scene.id, clip.left, clip.width]), [
    ['first', 0, 120], ['cut', 120, 54], ['last', 174, 120],
  ])
  assert.equal(width, 294)
  for (const [time, pixel] of [[0, 0], [3, 120], [3.0625, 147], [3.125, 174], [6.125, 294]]) {
    assert.equal(pixelAt(time), pixel)
    assert.equal(timeAt(pixel), time)
  }
  assert.equal(pixelAt(-1), 0)
  assert.equal(timeAt(-1), 0)
  assert.equal(pixelAt(10), width)
  assert.equal(timeAt(width + 64), timeline.duration)
})

test('audio rows share the video ruler at every zoom, stacking overlaps and reusing gaps', () => {
  for (const scale of [minScale, 48, maxScale]) {
    const layout = masterLayout(timeline, scale)
    const { rows, clips } = masterAudioRows([
      { start: 3.125, end: 5 }, { start: 0, end: 3 }, { start: 1, end: 4 }, { start: 3, end: 3.125 },
    ], layout)
    assert.equal(rows, 2)
    assert.deepEqual(clips.map(clip => clip.row), [0, 1, 0, 0])
    assert.equal(clips[2].width, layout.clips[1].width)
    assert.equal(layout.timeAt(clips[3].left), 3.125)
  }
})

test('scrubbing preserves the time under the pointer across zoom levels', () => {
  for (const scale of [minScale, 47.6, maxScale]) {
    const { pixelAt, timeAt } = masterLayout(timeline, scale)
    for (const time of [1.4, 2.999, 3.001, 3.11, 3.125, 4.29]) {
      assert.ok(Math.abs(timeAt(pixelAt(time)) - time) < 1e-9)
    }
  }
})

test('fit accounts for minimum clip widths and respects both zoom limits', () => {
  // The two 3-second clips share 300 px after reserving 54 px for the cut.
  const scale = fitMasterScale(timeline, 354)
  assert.ok(Math.abs(scale - 50) < .01)
  assert.ok(masterLayout(timeline, scale).width <= 354)
  assert.equal(fitMasterScale(timeline, 100), minScale)
  const wide = fitMasterScale(timeline, 3000)
  assert.ok(wide <= maxScale && maxScale - wide < .01)
})

test('an empty project has no clips and maps every pointer position to zero', () => {
  const empty = { duration: 0, segments: [] }
  const layout = masterLayout(empty, fitMasterScale(empty, 640))
  assert.deepEqual(layout.clips, [])
  assert.equal(layout.width, 0)
  assert.equal(layout.pixelAt(1), 0)
  assert.equal(layout.timeAt(100), 0)
})

test('ruler marks adapt to zoom and stop within the final fractional second', () => {
  const sparse = masterTicks(61, minScale)
  assert.deepEqual(sparse.filter(tick => tick.major).map(tick => tick.time), [0, 30, 60])
  const dense = masterTicks(.33, maxScale)
  assert.deepEqual(dense.map(tick => tick.time), [0, .0625, .125, .1875, .25, .3125])
  assert.deepEqual(dense.filter(tick => tick.major).map(tick => tick.time), [0, .25])
})

test('clock truncates partial seconds, handles floating point noise and rolls over minutes', () => {
  assert.equal(masterClock(-1), '00:00')
  assert.equal(masterClock(5.9), '00:05')
  assert.equal(masterClock(.29, 2), '00:00.29')
  assert.equal(masterClock(59.999, 2), '00:59.99')
  assert.equal(masterClock(60, 2), '01:00.00')
  assert.equal(masterClock(120.1, 2), '02:00.10')
})
