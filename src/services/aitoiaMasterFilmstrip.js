import { sampleLocalVideoFrames } from './aitoiaVideoRemote.js'

// Sample the middle of each tile, holding the last image past the source end
// just as the master preview does. The sampler expects fractions of the file.
export function filmstripFractions(offset, seconds, duration, count) {
  if (!Number.isFinite(duration) || duration <= 0) return []
  const last = Math.max(0, duration - .04)
  return Array.from({ length: count }, (_, index) => {
    const time = Math.max(0, offset) + seconds * (index + .5) / count
    return Math.min(last, time) / duration
  })
}

// Splits share a file. Keep a bounded set of small thumbnails for zoom and
// undo, and use only one additional video decoder across the whole timeline.
const thumbnails = new WeakMap()
let decoding = Promise.resolve()

export function readFilmstrip(file, fractions, signal) {
  const job = decoding.then(async () => {
    signal.throwIfAborted()
    const cache = thumbnails.get(file) || new Map()
    const missing = [...new Set(fractions.filter(fraction => !cache.has(fraction)))]
    if (missing.length) {
      const frames = await sampleLocalVideoFrames(file, signal, { fractions: missing, maxSide: 160 })
      signal.throwIfAborted()
      frames.forEach(({ url }, index) => cache.set(missing[index], url))
      thumbnails.set(file, cache)
    }
    const urls = fractions.map(fraction => cache.get(fraction))
    while (cache.size > 96) cache.delete(cache.keys().next().value)
    return urls
  })
  decoding = job.catch(() => {}) // A canceled or unreadable clip must not block the next one.
  return job
}
