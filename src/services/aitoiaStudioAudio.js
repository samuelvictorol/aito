import { ensureAac, executeConversion } from './aitoiaVideoRemakeSplit.js'

export const soundComponentType = 'Sons'
export const maxStudioAudioInputBytes = 70 * 1024 * 1024
export const maxStudioAudioBytes = 10 * 1024 * 1024
export const maxStudioAudioSeconds = 600
export const studioAudioAccept = 'audio/*,video/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac,.mp4,.mov,.m4v,.webm,.mkv,.avi,.3gp'
const sourceExtension = /\.(mp3|m4a|aac|wav|ogg|opus|flac|mp4|mov|m4v|webm|mkv|avi|3gp)$/i

export function isStudioAudioSource(file) {
  return file instanceof Blob && (/^(audio|video)\//.test(file.type) || sourceExtension.test(file.name || ''))
}

function validateSource(file) {
  if (!isStudioAudioSource(file) || !file.size || file.size > maxStudioAudioInputBytes) {
    throw Error('Escolha um áudio ou vídeo de até 70 MB.')
  }
}

// Primary track timestamps are absolute (some formats have nonzero offsets).
// A project scene may point to a specific range of the same underlying file.
export function studioAudioScope(info, source = {}) {
  let start = Number(info?.start), end = Number(info?.end)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) throw Error('O arquivo não contém áudio legível.')
  if (Number.isFinite(source.start)) start = Math.max(start, source.start)
  if (Number.isFinite(source.duration) && source.duration > 0) end = Math.min(end, (Number.isFinite(source.start) ? source.start : start) + source.duration)
  if (end - start < .05) throw Error('Não há áudio no trecho desta cena.')
  return { start, end }
}

export function studioAudioRange(scope, start, end) {
  start = Number(start); end = Number(end)
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < scope.start - 1e-6 ||
    end > scope.end + 1e-6 || end - start < .05) throw Error('Escolha um intervalo válido de pelo menos 0,05 segundo.')
  if (end - start > maxStudioAudioSeconds + 1e-6) throw Error('Recorte até 10 minutos por componente.')
  return { start: Math.max(scope.start, start), end: Math.min(scope.end, end) }
}

async function inspectInput(media, input, signal) {
  const [audio, video] = await Promise.all([input.getPrimaryAudioTrack(), input.getPrimaryVideoTrack()])
  if (!audio) throw Error('O arquivo não contém uma faixa de áudio.')
  const [start, end] = await Promise.all([audio.getFirstTimestamp(), audio.computeDuration()])
  signal?.throwIfAborted()
  const info = { start: Math.max(0, start), end, isVideo: Boolean(video) }
  studioAudioScope(info)
  return { audio, info }
}

export async function inspectStudioAudio(file, { signal } = {}) {
  validateSource(file)
  signal?.throwIfAborted()
  const media = await import('mediabunny')
  const input = new media.Input({ formats: media.ALL_FORMATS, source: new media.BlobSource(file) })
  try { return (await inspectInput(media, input, signal)).info }
  finally { input.dispose() }
}

export async function cutStudioAudio(file, range, { signal, onProgress } = {}) {
  validateSource(file)
  signal?.throwIfAborted()
  const media = await import('mediabunny')
  const input = new media.Input({ formats: media.ALL_FORMATS, source: new media.BlobSource(file) })
  try {
    const { audio, info } = await inspectInput(media, input, signal)
    const trim = studioAudioRange(info, range.start, range.end)
    await ensureAac(media)
    const buffer = await executeConversion(media, input, new media.Mp4OutputFormat({ fastStart: 'in-memory' }), {
      trim, tracks: 'primary', tags: {}, copy: false, video: { discard: true },
      audio: { codec: 'aac', numberOfChannels: 2, sampleRate: 48000, bitrate: 96000 },
    }, { signal, onProgress, requireAudio: audio })
    if (buffer.byteLength > maxStudioAudioBytes) throw Error('O áudio ficou acima de 10 MB. Escolha um trecho menor.')
    return new File([buffer], (file.name || 'áudio').replace(/\.[^.]+$/, '').slice(0, 80) + '-som.m4a', { type: 'audio/mp4' })
  } finally { input.dispose() }
}
