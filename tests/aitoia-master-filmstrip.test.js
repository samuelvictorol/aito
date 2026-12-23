import assert from 'node:assert/strict'
import test from 'node:test'
import { filmstripFractions, readFilmstrip } from '../src/services/aitoiaMasterFilmstrip.js'

test('filmstrip samples the centers of trimmed tiles and freezes at the last playable frame', () => {
  assert.deepEqual(filmstripFractions(2, 4, 10, 4), [.25, .35, .45, .55])
  assert.deepEqual(filmstripFractions(4.5, 2, 5, 4), [.95, .992, .992, .992])
  assert.deepEqual(filmstripFractions(0, 3, NaN, 4), [])
})

test('splits reuse sampled frames and a canceled job cannot block the next clip', async t => {
  const seeks = []
  const urls = t.mock.method(URL, 'revokeObjectURL')
  const previous = globalThis.document
  t.after(() => {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  })
  class LocalVideo extends EventTarget {
    videoWidth = 320
    videoHeight = 180
    duration = 10
    set src(_) { this.dispatchEvent(new Event('loadeddata')) }
    set currentTime(time) { seeks.push(time); this.dispatchEvent(new Event('seeked')) }
    removeAttribute() {}
    load() {}
  }
  globalThis.document = {
    createElement: tag => tag === 'video' ? new LocalVideo() : {
      getContext: () => ({ drawImage() {} }),
      toDataURL: () => 'frame-' + seeks.at(-1),
    },
  }
  const file = new Blob(['clip'])
  const { signal } = new AbortController()
  const first = readFilmstrip(file, [.1, .2, .2], signal)
  const canceled = new AbortController()
  const pending = readFilmstrip(file, [.7], canceled.signal)
  canceled.abort()
  const next = readFilmstrip(file, [.2, .5], signal)
  assert.deepEqual(await first, ['frame-1', 'frame-2', 'frame-2'])
  await assert.rejects(pending, { name: 'AbortError' })
  assert.deepEqual(await next, ['frame-2', 'frame-5'])
  assert.deepEqual(seeks, [1, 2, 5])
  assert.equal(urls.mock.callCount(), 2)
})
