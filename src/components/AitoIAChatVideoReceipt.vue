<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { aitoTokenCost } from 'src/composables/useAitoIA'
import { generationFileAvailable, generationFileDeadline, listVideoGenerations, videoGenerationActive } from 'src/services/aitoiaVideoJobs'
import { readGeneratedClipForJob } from 'src/services/aitoiaVideoRemote'
import { videoFailureReason, videoRefundNotice } from 'src/services/aitoiaVideoRelease'

const props = defineProps({
  access: { type: Function, required: true },
  generation: { type: Object, required: true },
  tokensPerUsd: Number,
})
const emit = defineEmits(['balance', 'video'])
const job = ref(null)
const error = ref('')
const checking = ref(false)
const url = ref('')
const filename = ref('')
const cost = computed(() => aitoTokenCost(job.value?.billedUsdCents, props.tokensPerUsd))
const expired = 'O vídeo já não está disponível para reprodução.'
let timer
let expiryTimer
let controller
let checks = 0

function releaseVideo() {
  if (url.value) URL.revokeObjectURL(url.value)
  url.value = ''
}

function scheduleExpiry(deadline) {
  const remaining = deadline - Date.now()
  if (remaining <= 0) { releaseVideo(); error.value = expired; return }
  expiryTimer = setTimeout(() => scheduleExpiry(deadline), Math.min(2147483647, remaining))
}

async function check() {
  if (checking.value) return
  clearTimeout(timer)
  const api = props.access()
  if (!api.current()) return
  controller = new AbortController()
  const { signal } = controller
  const id = job.value?.id || props.generation.jobId
  checking.value = true
  error.value = ''
  try {
    const result = id
      ? (await api.get(`/aitoia/video/generations/${encodeURIComponent(id)}`, { signal })).data?.data
      : (await listVideoGenerations(api.get, { source: 'chat', requestId: props.generation.requestId, signal }))
        .find(item => item.requestId === props.generation.requestId)
    if (signal.aborted || !api.current()) return
    job.value = result || null
    if (!result || videoGenerationActive(result.status) || result.billingPending || result.refundPending) {
      if (++checks <= 40) timer = setTimeout(check, 6000)
      else if (!result || videoGenerationActive(result.status)) error.value = 'A geração ainda não terminou. Você pode consultar o estado novamente.'
    }
    if (!result || videoGenerationActive(result.status)) return
    if (!result.billingPending && !result.refundPending) emit('balance')
    if (result.status !== 'completed') return
    if (!generationFileAvailable(result)) { releaseVideo(); error.value = expired; return }
    if (url.value) return
    const file = await readGeneratedClipForJob({ ...result, remoteUrl: result.url }, signal, api.get, api.post)
    if (signal.aborted || !api.current()) return
    if (!generationFileAvailable(result)) { error.value = expired; return }
    filename.value = file.name
    url.value = URL.createObjectURL(file)
    emit('video', file, result.billedUsdCents)
    const expiresAt = generationFileDeadline(result)
    if (expiresAt) scheduleExpiry(expiresAt)
  } catch (cause) {
    if (signal.aborted || !api.current()) return
    error.value = [404, 410].includes(cause.response?.status) ? expired : 'Não foi possível consultar ou carregar o vídeo agora.'
  } finally {
    if (!signal.aborted) checking.value = false
  }
}

onMounted(check)
onBeforeUnmount(() => { controller?.abort(); clearTimeout(timer); clearTimeout(expiryTimer); releaseVideo() })
</script>

<template>
  <div class="chat-clip">
    <video v-if="url" :src="url" controls playsinline preload="metadata" aria-label="Vídeo gerado nesta conversa" />
    <p v-else-if="error" role="status">{{ error }}</p>
    <p v-else-if="!job || videoGenerationActive(job.status)" role="status"><q-spinner-dots size="18px" /> Aguardando o vídeo…</p>
    <p v-else-if="job.status !== 'completed'" role="status">{{ videoFailureReason(job) }} {{ videoRefundNotice(job) }}</p>
    <p v-if="job?.billingPending" role="status">Aguardando confirmação do custo em AitoTokens.</p>
    <small v-else-if="cost && job?.status === 'completed'">{{ cost }}</small>
    <a v-if="url" :href="url" :download="filename"><q-icon name="mdi-download" /> Baixar vídeo</a>
    <q-btn v-else-if="error" dense flat no-caps label="Consultar novamente" :loading="checking" @click="checks = 0; check()" />
  </div>
</template>

<style scoped>
.chat-clip { display: grid; justify-items: start; gap: 8px; width: min(100%, 520px); margin: 6px 0; }
.chat-clip > video { width: 100%; max-height: min(58vh, 520px); background: #111; border-radius: 12px; }
.chat-clip > p { margin: 0; }
.chat-clip > a { color: var(--aito-ai-accent); font-weight: 600; }
</style>
