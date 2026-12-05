const maxMediaBytes = 35 * 1024 * 1024
const formats = { 'video/mp4': 'mp4', 'image/webp': 'webp', 'image/gif': 'gif' }

export function giphyMediaUrl(value) {
  if (typeof value !== 'string' || !value) return ''
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && !url.username && !url.password && !url.port &&
        (url.hostname === 'giphy.com' || url.hostname.endsWith('.giphy.com'))) return value
  } catch { /* Omit missing or malformed renditions. */ }
  return ''
}

const firstMediaUrl = (...values) => values.map(giphyMediaUrl).find(Boolean) || ''
export const giphyClipUrl = item => firstMediaUrl(item.video?.assets?.source?.url, item.video?.assets?.['1080p']?.url,
  item.video?.assets?.['720p']?.url, item.video?.assets?.['480p']?.url, item.video?.assets?.['360p']?.url)
export const giphyVideoUrl = item => firstMediaUrl(giphyClipUrl(item), item.images?.original?.mp4, item.images?.fixed_width?.mp4, item.images?.fixed_height?.mp4)
export const giphyImageUrl = item => firstMediaUrl(item.images?.original?.url, item.images?.original?.webp, item.images?.fixed_width?.url, item.images?.fixed_width?.webp)
export const giphyPosterUrl = item => firstMediaUrl(item.images?.fixed_width?.url, item.images?.fixed_width?.webp, giphyImageUrl(item))

export async function downloadGiphyMedia(item, { imageOnly = false, clipOnly = false, signal, fetchMedia = fetch } = {}) {
  const url = clipOnly ? giphyClipUrl(item) : (!imageOnly && giphyVideoUrl(item)) || giphyImageUrl(item)
  if (!url) throw Error('Esta mídia não está disponível.')
  const res = await fetchMedia(url, { credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', redirect: 'error', signal })
  if (!res.ok) throw Error('O GIPHY não liberou este arquivo para importação.')
  if (Number(res.headers.get('Content-Length')) > maxMediaBytes) throw Error('Escolha uma mídia de até 35 MB.')
  const blob = await res.blob()
  if (!blob.size || blob.size > maxMediaBytes) throw Error('Escolha uma mídia de até 35 MB.')
  const contentType = blob.type.split(';')[0]
  const ext = formats[contentType]
  if (!ext) throw Error('Este formato não está disponível para edição.')
  if (clipOnly && ext !== 'mp4') throw Error('Este clipe não possui um vídeo disponível com seu áudio original.')
  const id = String(item.id || 'media').replace(/[^a-z0-9_-]/gi, '').slice(0, 80) || 'media'
  return new File([blob], `giphy-${id}.${ext}`, { type: contentType })
}

// A GIF/WebP rendered as an Image is only sampled as a still by the studio's
// video composer. Use the existing unbilled MP4 exporter when GIPHY doesn't
// provide an MP4. It preserves the animation (up to 30s), including WebP frames.
export async function prepareGiphyScene(file, { post, signal }) {
  signal?.throwIfAborted()
  if (file.type === 'video/mp4') return file
  const form = new FormData()
  form.set('file', file, file.name)
  form.set('format', 'mp4')
  form.set('start', '0')
  let duration = '30'
  if (file.type === 'image/webp') {
    const header = new Uint8Array(await file.slice(0, 21).arrayBuffer())
    if (String.fromCharCode(...header.slice(12, 16)) !== 'VP8X' || !(header[20] & 2)) duration = '5'
  }
  form.set('duration', duration)
  signal?.throwIfAborted()
  try {
    const { data } = await post('/giphy/export', form, { responseType: 'blob', signal, timeout: 120000 })
    signal?.throwIfAborted()
    if (!(data instanceof Blob) || data.type !== 'video/mp4' || !data.size || data.size > maxMediaBytes) throw Error('A conversão não retornou um vídeo válido.')
    return new File([data], file.name.replace(/\.[^.]+$/, '.mp4'), { type: data.type })
  } catch (error) {
    if (signal?.aborted) throw error
    const data = error.response?.data
    let message = data?.message
    if (data instanceof Blob) {
      try { message = JSON.parse(await data.text()).message } catch { /* Non-JSON response. */ }
    }
    throw Error(message || 'Não foi possível preservar a animação desta mídia. Escolha outra com vídeo MP4.')
  }
}

export function giphySceneSource(item, filter) {
  const type = filter === 'videos' || item.type === 'video' || item.video ? 'clip'
    : filter === 'stickers' || item.type === 'sticker' || item.is_sticker ? 'sticker' : 'gif'
  return { provider: 'GIPHY', id: String(item.id || ''), type,
    creator: String(item.user?.display_name || item.username || 'GIPHY'), url: giphyMediaUrl(item.url) }
}

async function loadDiscoveryKey(signal) {
  const { api } = await import('boot/axios')
  const { data } = await api.get('/giphy/discovery-config', { withCredentials: false, signal })
  return data?.data?.apiKey
}

// Resolve the selected item again instead of persisting a local copy of the
// provider's assets or response. Clips use GIPHY's documented Content By ID
// endpoint; GIFs and stickers use Get GIF by ID. Always honor the discovery rating.
// https://developers.giphy.com/docs/api/endpoint/get-gif-by-id/
// https://developers.giphy.com/docs/clips/endpoint/content-by-id/
export async function resolveGiphyScene(id, { post, signal, type = 'gif', fetchMedia = fetch, loadApiKey = loadDiscoveryKey } = {}) {
  if (typeof id !== 'string' || !/^[a-z0-9_-]{1,120}$/i.test(id)) throw Error('A referência GIPHY deste projeto é inválida.')
  signal?.throwIfAborted()
  try {
    const key = await loadApiKey(signal)
    signal?.throwIfAborted()
    if (!key || typeof key !== 'string') throw Error('GIPHY indisponível')
    const endpoint = type === 'clip' ? 'content' : 'gifs'
    const url = new URL(`https://api.giphy.com/v1/${endpoint}/${encodeURIComponent(id)}`)
    url.searchParams.set('api_key', key)
    if (endpoint === 'gifs') url.searchParams.set('rating', 'pg-13')
    const res = await fetchMedia(url.href, { credentials: 'omit', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer', signal })
    if (!res.ok) throw Error('Mídia indisponível')
    const data = (await res.json())?.data
    signal?.throwIfAborted()
    if (!data || typeof data !== 'object' || Array.isArray(data) || String(data.id) !== id ||
      data.rating && !['g', 'pg', 'pg-13'].includes(String(data.rating).toLowerCase())) throw Error('Mídia indisponível')
    if (type === 'clip' && !giphyClipUrl(data)) throw Error('Clipe indisponível')
    const file = await downloadGiphyMedia(data, { fetchMedia, signal, clipOnly: type === 'clip' })
    return await prepareGiphyScene(file, { post, signal })
  } catch (error) {
    if (signal?.aborted) throw error
    throw Error('Esta mídia do GIPHY não está mais disponível. Escolha outra para substituir a cena.')
  }
}
