const linkInText = /(?:^|[\s(<"'“«])((?:https:\/\/)?(?:www\.)?instagram\.com\/[^\s<>"'“”«»]+)/iu
const postPath = /^\/(?:(?!share\/)[a-z\d._]{1,30}\/)?(reels?|p|tv)\/([\w-]{1,100})\/?$/i

export function instagramLink(text) {
  if (typeof text !== 'string') return ''
  const match = text.trim().match(linkInText)
  if (!match) return ''
  const shared = match[1].replace(/[)\]}.,;!]+$/u, '')
  try {
    const url = new URL(/^https:\/\//i.test(shared) ? shared : 'https://' + shared)
    const post = postPath.exec(url.pathname)
    const share = /^\/share\/([A-Za-z0-9_-]{1,100})\/?$/.exec(url.pathname)
    if ((!post && !share) || url.protocol !== 'https:' || !['instagram.com', 'www.instagram.com'].includes(url.hostname) ||
        url.port || url.username || url.password) return ''
    if (share) return 'https://www.instagram.com/share/' + share[1] + '/'
    return 'https://www.instagram.com/' + post[1].toLowerCase() + '/' + post[2] + '/'
  } catch { return '' }
}

const statuses = { queued: 'Na fila', processing: 'Convertendo', ready: 'Pronto para baixar', failed: 'Falhou', expired: 'Download expirado' }
const origins = { chat: 'Chat', studio: 'Estúdio' }
export const reelStatus = value => statuses[value] || 'Consultando'
export const reelOrigin = value => origins[value] || 'Admin'
export const reelIsPending = job => ['queued', 'processing'].includes(job?.status)
export const reelTokens = value => new Intl.NumberFormat('pt-BR').format(Number(value) || 0)
export const reelDate = value => value ? new Date(value).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—'

// Let the studio reuse bytes already received in this tab. A refreshed route can
// fetch its own job again while the original download is still available.
let transfer, expiryTimer
export function stageReel(accountId, jobId, reel) {
  clearTimeout(expiryTimer)
  transfer = { accountId, jobId, reel }
  expiryTimer = setTimeout(() => { transfer = undefined }, 60000)
}
export function takeStagedReel(accountId, jobId) {
  if (!transfer || transfer.accountId !== accountId || transfer.jobId !== jobId) return null
  const { reel } = transfer
  clearTimeout(expiryTimer)
  transfer = undefined
  return reel
}

export async function fetchReelFile(session, id, signal) {
  const { data } = await session.get('/aitoia/reels/jobs/' + encodeURIComponent(id) + '/video', {
    signal, responseType: 'blob', timeout: 120000,
  })
  if (!data?.size || data.type?.split(';')[0] !== 'video/mp4') throw Error('O arquivo do Reel está incompleto.')
  return new File([data], 'reel-' + id + '.mp4', { type: 'video/mp4' })
}
