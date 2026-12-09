import { api } from 'boot/axios'
import { aitoTrendingVideos, applyCatalog as setTrending } from 'src/data/higgsfieldReferenceCollections'
import { factoryReferences, applyCatalog as setFactory } from 'src/services/aitoContentFactory'
import { youtubeEmbedUrl } from './landingVideoSources'

export function mediaPlayer(url) {
  const youtube = youtubeEmbedUrl(url)
  if (youtube) return { kind: 'embed', src: youtube }
  const address = new URL(url)
  const vimeo = /^(?:www\.|player\.)?vimeo\.com$/.test(address.hostname) && /^\/(?:video\/)?(\d+)\/?$/.exec(address.pathname)
  if (vimeo) return { kind: 'embed', src: 'https://player.vimeo.com/video/' + vimeo[1] }
  return { kind: /\.(wav|mp3|m4a|ogg|aac|flac)$/i.test(address.pathname) ? 'audio' : 'video', src: url }
}

export async function loadStudioCatalog(name, signal) {
  const { data } = await api.get('/public/studio-media/' + name, { signal, timeout: 10000 })
  const factory = name === 'factory'
  const defaults = factory ? factoryReferences : aitoTrendingVideos
  const items = (data.data.items ?? defaults).map(row => {
    const url = row.url || row.video
    const original = defaults.find(item => item.id === row.id && (item.url || item.video) === url)
    return { ...original, ...row, url, video: url, player: mediaPlayer(url) }
  })
  if (factory) setFactory(items)
  else setTrending(items)
  return { items, revision: data.data.revision }
}
