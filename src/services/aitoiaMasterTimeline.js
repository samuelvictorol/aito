// A very short cut must remain easy to select. Use the same piecewise scale
// for frames, ruler, playhead, audio, and pointer coordinates in both directions.
const minimumWidth = 54
export const minScale = 2
export const maxScale = 240

export function masterLayout(timeline, scale) {
  let width = 0
  const clips = timeline.segments.map(({ scene, start, end }) => {
    const left = width
    width += Math.min(8192, Math.max(minimumWidth, (end - start) * scale))
    return { scene, start, end, left, width: width - left }
  })
  function pixelAt(time) {
    const clip = clips.find(c => time < c.end)
    return clip ? clip.left + Math.max(0, time - clip.start) * clip.width / (clip.end - clip.start) : width
  }
  function timeAt(x) {
    const clip = clips.find(c => x < c.left + c.width)
    return clip ? clip.start + Math.max(0, x - clip.left) * (clip.end - clip.start) / clip.width : timeline.duration
  }
  return { clips, width, pixelAt, timeAt }
}

// Consecutive sounds share a row. Polyphonic sounds occupy separate rows.
// Keep the row stable while dragging by passing the draft only to the view.
export function masterAudioRows(items, layout) {
  const ends = []
  const clips = items.slice().sort((a, b) => a.start - b.start).map(item => {
    const left = layout.pixelAt(item.start)
    const right = Math.max(left + 16, layout.pixelAt(item.end))
    const available = ends.findIndex(end => end <= left)
    const row = available < 0 ? ends.length : available
    ends[row] = right
    return { ...item, left, width: right - left, row }
  })
  return { clips, rows: ends.length }
}

export function fitMasterScale(timeline, availableWidth) {
  if (!timeline.duration) return 48
  if (masterLayout(timeline, maxScale).width <= availableWidth) return maxScale
  let low = minScale, high = maxScale
  while (high - low > .01) {
    const middle = (low + high) / 2
    if (masterLayout(timeline, middle).width <= availableWidth) low = middle
    else high = middle
  }
  return low
}

export function masterTicks(duration, scale) {
  if (!Number.isFinite(duration) || duration <= 0) return []
  const interval = [.25, .5, 1, 2, 5, 10, 15, 30, 60].find(s => s * scale >= 54) || 60
  // Bound DOM work even for long media from imported projects.
  const step = Math.max(interval, Math.ceil(duration / 512 * 4) / 4)
  return Array.from({ length: Math.floor(duration / (step / 4)) + 1 }, (_, index) =>
    ({ time: index * step / 4, major: index % 4 === 0 }))
}

export function masterClock(value, decimals = 0) {
  const total = Math.max(0, Math.floor(value * 10 ** decimals + 1e-6))
  const seconds = (total % (60 * 10 ** decimals)) / 10 ** decimals
  return String(Math.floor(total / (60 * 10 ** decimals))).padStart(2, '0') + ':' +
    seconds.toFixed(decimals).padStart(decimals ? decimals + 3 : 2, '0')
}
