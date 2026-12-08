export function normalizeSceneVolume(value) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 1
}

export const maxMasterAudioTracks = 12

export function sceneFileStem(value) {
  return typeof value === 'string'
    ? value.replace(/\.(?:mp4|m4v|mov|webm|avi|mkv|3gp|png|jpe?g|gif|webp|avif)$/i, '')
      .replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, '_').trim().slice(0, 110).replace(/^[. ]+|[. ]+$/g, '')
    : ''
}

const finite = (value, fallback = 0) => Number.isFinite(value) ? value : fallback
const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

// The crop rectangle is measured in source pixels, then normalized for server processing.
export function studioCropRect(width, height, ratio, zoom = 1, centerX = .5, centerY = .5) {
  if (![width, height, ratio].every(value => Number.isFinite(value) && value > 0)) return null
  const scale = clamp(finite(zoom, 1), 1, 4)
  const w = Math.min(width, height * ratio) / width / scale
  const h = Math.min(height, width / ratio) / height / scale
  return { x: clamp(finite(centerX, .5) - w / 2, 0, 1 - w), y: clamp(finite(centerY, .5) - h / 2, 0, 1 - h), width: w, height: h }
}

export function normalizeMasterAudioTrack(track) {
  const duration = Math.max(0, finite(track.duration))
  return { id: track.id, file: track.file, title: String(track.title || track.file?.name || 'Áudio').slice(0, 180),
    sceneId: typeof track.sceneId === 'string' && track.sceneId ? track.sceneId : null,
    duration, position: Math.max(0, finite(track.position)), offset: clamp(finite(track.offset), 0, duration),
    volume: normalizeSceneVolume(track.volume), muted: track.muted === true }
}

// Scene-relative tracks move with their owning scene and stop at its end. Master tracks
// retain their absolute offset; all tracks are intersected with the selected export window.
export function scheduledMasterAudio(tracks, timeline, start = 0, end = timeline.duration) {
  return tracks.flatMap(raw => {
    const track = normalizeMasterAudioTrack(raw)
    if (!track.file || track.muted || !track.volume || !track.duration) return []
    const scene = track.sceneId && timeline.segments.find(entry => entry.scene.id === track.sceneId)
    if (track.sceneId && !scene) return []
    const position = (scene?.start || 0) + track.position
    const stop = Math.min(position + track.duration - track.offset, scene?.end ?? timeline.duration, end)
    const begins = Math.max(position, start)
    if (stop <= begins) return []
    return [{ ...track, position: begins - start, offset: track.offset + begins - position, duration: stop - begins }]
  })
}
