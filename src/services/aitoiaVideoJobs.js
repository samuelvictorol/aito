export const videoGenerationActive = status => ['submitting', 'queued', 'in_progress', 'pending', 'processing', 'running', 'uncertain'].includes(status)

export const sameVideoGeneration = (left, right) => Boolean(
  left?.id && left.id === right?.id || left?.requestId && left.requestId === right?.requestId,
)

export function updateTrackedVideoJob(jobs, job) {
  const index = jobs.findIndex(item => sameVideoGeneration(item, job))
  return index < 0 ? [...jobs, job] : jobs.map((item, position) => position === index ? job : item)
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
