// Keep source attribution with imported project media (including ZIP/cloud saves).
// Only links to the public GIPHY site may be restored from imported project data.
export function giphyAttribution(source, title) {
  if (source?.provider !== 'GIPHY') return null
  let href = 'https://giphy.com/'
  try {
    const url = new URL(source.href || source.url)
    if (url.protocol === 'https:' && ['giphy.com', 'www.giphy.com'].includes(url.hostname) &&
      !url.username && !url.password && !url.port && url.href.length <= 2048) href = url.href
  } catch { /* Invalid imported links fall back to the official site. */ }
  const label = (value, fallback, max) => typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : fallback
  const id = typeof source.id === 'string' && /^[A-Za-z0-9_-]{1,120}$/.test(source.id) ? source.id : ''
  const type = ['gif', 'sticker', 'video', 'clip'].includes(source.type) ? source.type : 'gif'
  return { provider: 'GIPHY', creator: label(source.creator, 'GIPHY', 120), title: label(title || source.title, 'Animação', 160), href,
    ...(id && { id, type }) }
}

export const linkedGiphyScene = scene => Boolean(giphyAttribution(scene?.attribution)?.id)
