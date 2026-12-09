import { aitoTrendingVideo } from '../data/higgsfieldReferenceCollections.js'
import { readGeneratedClip } from './aitoiaVideoRemote.js'

// Only the curated, authorized MP4 catalog can be imported. No proxy or
// arbitrary URL downloader: the browser must have direct access (CORS).
export async function downloadTrendingVideo(id, signal) {
  const video = aitoTrendingVideo(id)
  if (!video) throw new Error('Este vídeo não está disponível no Trending Aito.')
  const file = await readGeneratedClip(video.url, signal)
  signal?.throwIfAborted()
  if (/\.mp4$/i.test(new URL(video.url).pathname) && file.type !== 'video/mp4') {
    throw new Error('O endereço MP4 não retornou um MP4 válido.')
  }
  return new File([file], `trending-aito-${id}.${file.name.split('.').pop()}`, { type: file.type })
}
