import { metaEligiblePage } from './metaPixel.js'

export function privateRegistrationAttribution(metaPixel, audience, target) {
  try {
    const privateTarget = target === '' || /^\/apps?(?:\?tab=(?:products|profile|tickets))?$/.test(target)
    if (audience === 'user' && privateTarget && metaPixel.enabled()) {
      return metaPixel.attribution('/links')
    }
  } catch { /* Optional measurement must never interrupt the Google exchange. */ }
  return {}
}

export async function trackRegistration(metaPixel, role, registrationCompleted, address) {
  try {
    if (role === 'user' && registrationCompleted === true && metaPixel.enabled() && metaEligiblePage(address)) {
      await metaPixel.track('CompleteRegistration')
    }
  } catch { /* Login has already succeeded. */ }
}

const sessions = new WeakMap()
const images = /^\/aitoia\/(?:images\/generations|marketing\/(?:generations|jobs\/[^/]+))$/
const videos = /^\/aitoia\/video\/(?:generations(?:\/(?!quote$)[^/]+)?|studio\/(?:generations|remakes|gpt-video\/generations(?:\/[^/]+)?))$/
const audio = /^\/aitoia\/video\/(?:voice|elevenlabs\/(?:generate|generations\/([^/]+))|voice-clone\/speech(?:\/([^/]+))?)$/

function completedRequests(state, path, options, response) {
  const job = response.data?.data
  const requestId = options?.headers?.['X-Aito-Request-Id']
  const sound = audio.exec(path)
  if (sound && response.data?.size > 0 && response.headers?.['x-aito-audio-incomplete'] !== 'true') {
    return [requestId || sound[1] || sound[2]]
  }
  if (images.test(path)) {
    if (job?.image?.data) return [requestId]
    return job?.status === 'completed' && job.imageCount > 0 ? [job.requestId] : []
  }
  if (!videos.test(path)) return []
  const list = Array.isArray(job?.jobs)
  const completed = []
  for (const row of list ? job.jobs : [job]) {
    if (!row?.requestId) continue
    if (row.active || ['queued', 'in_progress', 'processing'].includes(row.status)) {
      state.active.add(row.requestId)
      continue
    }
    // The indicator also lists old videos. Only observe active -> completed
    // transitions or polls for a specific request, never a history page load.
    const observed = state.active.delete(row.requestId)
    if (list && !observed && options?.params?.requestId !== row.requestId) continue
    if (row.status === 'completed' && row.available !== false) completed.push(row.requestId)
  }
  return completed
}

export async function observeGeneration(metaPixel, { owner, current, path, options, response, claim, browser = globalThis.window }) {
  try {
    if (!videos.test(path) && !images.test(path) && !audio.test(path)) return
    if (owner?.kind !== 'client' || options?.signal?.aborted || !current() || !metaPixel.enabled() ||
        !metaEligiblePage(browser?.location.href)) return
    if (!sessions.has(owner)) sessions.set(owner, { active: new Set(), checked: new Set(), done: false })
    const state = sessions.get(owner)
    if (state.done) return
    for (const requestId of completedRequests(state, path, options, response)) {
      if (!requestId || state.checked.has(requestId)) continue
      state.checked.add(requestId)
      // Only the authenticated Aito API sees the request ID. The account-wide
      // decision lives there, independent of tabs, devices and wallet changes.
      let result
      try { result = await claim(requestId) }
      catch { state.checked.delete(requestId); continue }
      const decision = result?.data?.data
      if (decision?.done === true) { state.done = true; break }
      if (decision?.firstGeneration !== true) continue
      state.done = true
      if (current() && metaPixel.enabled()) await metaPixel.track('FirstGeneration')
      break
    }
  } catch { /* Measurement must not delay or fail media delivery. */ }
}
