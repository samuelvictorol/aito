export const videoGenerationActive = status => ['submitting', 'queued', 'in_progress', 'pending', 'processing', 'running', 'uncertain'].includes(status)

export const sameVideoGeneration = (left, right) => Boolean(
  left?.id && left.id === right?.id || left?.requestId && left.requestId === right?.requestId,
)

export function updateTrackedVideoJob(jobs, job) {
  const index = jobs.findIndex(item => sameVideoGeneration(item, job))
  return index < 0 ? [...jobs, job] : jobs.map((item, position) => position === index ? job : item)
}

// A generation can finish after a reload, a manual import or an edit to the
// original cut. Resolve its destination against the current project, once.
export function masterGenerationPlan(job, scenes, components) {
  if (!job?.id || job.scriptTarget || (!job.appendToMaster && !job.timelineTransition)) return null
  const cut = job.timelineTransition
  const saved = components.some(item => item.sourceClipId === job.id && item.type === 'Cenas')
  const placed = scenes.some(scene => scene.clipId === job.id)
  const index = cut ? scenes.findIndex(scene => scene.id === job.afterSceneId) : -1
  const moved = Boolean(cut && (index < 0 || scenes[index + 1]?.id !== cut.beforeSceneId))
  return { saved, placed, moved, prompt: cut?.prompt || job.componentPrompt || '' }
}

export const videoGenerationExpiry = (value, fallback) => {
  const time = typeof value === 'number' ? value : Date.parse(value)
  return Number.isFinite(time) ? time : fallback
}

export function generationFileDeadline(job) {
  // An unlinked clip can be purged before the provider's download window ends.
  const deadline = Math.min(videoGenerationExpiry(job?.expiresAt, Infinity),
    videoGenerationExpiry(job?.orphanExpiresAt, Infinity))
  return Number.isFinite(deadline) ? deadline : null
}

export function generationFileAvailable(job, now = Date.now()) {
  return Boolean(job?.id && job.status === 'completed' && job.available !== false &&
    (generationFileDeadline(job) ?? Infinity) > now)
}

export async function listVideoGenerations(get, { source, projectId, requestId, signal }) {
  const response = await get('/aitoia/video/generations', { params: { source, projectId, requestId }, signal })
  const jobs = response?.data?.data?.jobs
  if (!Array.isArray(jobs)) throw new Error('A fila de vídeo ainda não está disponível.')
  return jobs.filter(job => typeof job?.id === 'string' && job.id)
}

export function canRetryVideoSubmission(cause) {
  const status = cause.response?.status
  const code = cause.response?.data?.code
  return code !== 'AITO_MEDIA_ACTIVE' &&
    (!status || [408, 429, 500, 502, 503, 504].includes(status) || code === 'AITO_MEDIA_RECONCILIATION')
}
