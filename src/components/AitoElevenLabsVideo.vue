<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { aitoTokenCost } from 'src/composables/useAitoIA'

const props = defineProps({ access: Function, projectId: String, walletId: String, tokensPerUsd: Number, signedIn: Boolean,
  disabled: Boolean, dark: Boolean, allowCredits: Function, save: Function })
const emit = defineEmits(['login', 'balance'])
const root = '/aitoia/video/elevenlabs/video'
const prompt = ref('')
const model = ref('')
const duration = ref(4)
const aspectRatio = ref('16:9')
const options = shallowRef(null)
const jobs = shallowRef([])
const previews = new Map()
const selected = shallowRef(null)
const quote = shallowRef(null)
const submitting = ref(false)
const loading = ref(true)
const error = ref('')
const controller = new AbortController()
const models = computed(() => options.value?.models.filter(item => item.priced) || [])
const canQuote = computed(() => props.projectId && model.value && prompt.value.trim() && !props.disabled && !submitting.value)
const states = { submitting: 'Enviando', pending: 'Na fila', completed: 'Pronto', failed: 'Não concluído', reconciliation: 'Em análise' }
let timer
let polling = false
let savePromise
watch([prompt, model, duration, aspectRatio, () => props.walletId], () => { quote.value = null })

const message = cause => cause.response?.data?.message || cause.message || 'Não foi possível concluir a operação.'
function merge(job) { jobs.value = [job, ...jobs.value.filter(item => item.id !== job.id)] }
async function refresh() {
  if (polling || !props.signedIn || !props.projectId) return
  polling = true
  try {
    const access = props.access()
    const { data } = await access.get(root, { params: { projectId: props.projectId }, signal: controller.signal })
    if (controller.signal.aborted || !access.current()) return
    jobs.value = data.data
    const pending = jobs.value.find(item => ['submitting', 'pending'].includes(item.status))
    if (pending) {
      const { data: status } = await access.get(`${root}/${pending.id}`, { signal: controller.signal })
      if (!controller.signal.aborted && access.current() && status.data.status !== pending.status) {
        merge(status.data)
        emit('balance')
      }
    }
  } catch (cause) { if (!controller.signal.aborted && !jobs.value.length) error.value = message(cause) }
  finally { polling = false }
}

async function load() {
  if (!props.signedIn) { loading.value = false; return }
  try {
    const access = props.access()
    const { data } = await access.get(root + '/options', { signal: controller.signal })
    if (controller.signal.aborted || !access.current()) return
    options.value = data.data
    model.value = models.value[0]?.id || ''
    await refresh()
  } catch (cause) { if (!controller.signal.aborted) error.value = message(cause) }
  finally { loading.value = false }
}

async function submit() {
  if (!props.signedIn) { emit('login'); return }
  if (!canQuote.value || !props.allowCredits()) return
  const access = props.access()
  const input = { walletId: props.walletId, projectId: props.projectId, model: model.value,
    duration: duration.value, aspectRatio: aspectRatio.value, prompt: prompt.value.trim() }
  const confirmed = quote.value
  submitting.value = true
  error.value = ''
  try {
    if (confirmed) {
      quote.value = null
      const { data } = await access.post(root, { ...confirmed.input, quoteToken: confirmed.quoteToken },
        { signal: controller.signal, headers: { 'X-Aito-Request-Id': confirmed.id } })
      if (access.current() && !controller.signal.aborted) merge(data.data)
    } else {
      const { data } = await access.post(root + '/quote', input, { signal: controller.signal })
      if (access.current() && !controller.signal.aborted) quote.value = { ...data.data, input, id: crypto.randomUUID() }
    }
  } catch (cause) { if (!controller.signal.aborted) error.value = message(cause) }
  finally { submitting.value = false; if (confirmed && access.current()) emit('balance') }
}

async function open(job, saveToProject = false) {
  if (savePromise || (saveToProject && props.disabled)) return
  error.value = ''
  savePromise = (async () => {
    const access = props.access()
    try {
      let result = previews.get(job.id)
      if (!result) {
        const { data } = await access.get(`${root}/${job.id}/file`, { responseType: 'blob', signal: controller.signal, timeout: 65000 })
        if (controller.signal.aborted || !access.current()) return
        if (data.type !== 'video/mp4' || !data.size) throw Error('O provedor devolveu um arquivo inválido.')
        const file = new File([data], `elevenlabs-${job.id.slice(0, 8)}.mp4`, { type: 'video/mp4' })
        for (const item of previews.values()) URL.revokeObjectURL(item.url)
        previews.clear()
        result = { file, url: URL.createObjectURL(file) }
        previews.set(job.id, result)
      }
      selected.value = result
      if (saveToProject && access.current() && !controller.signal.aborted) {
        await props.save({ id: job.id, file: result.file, title: `ElevenLabs · ${models.value.find(item => item.id === job.model)?.label || 'Veo'}`, kind: 'scene' })
      }
    } catch (cause) { if (!controller.signal.aborted) error.value = message(cause) }
  })()
  try { await savePromise } finally { savePromise = null }
}

onMounted(() => { void load(); timer = setInterval(refresh, 12000) })
onBeforeUnmount(() => {
  controller.abort(); clearInterval(timer)
  for (const result of previews.values()) URL.revokeObjectURL(result.url)
})
</script>

<template>
  <section class="eleven-video" aria-label="Vídeos ElevenLabs">
    <h2>Vídeos ElevenLabs</h2>
    <q-spinner v-if="loading" aria-label="Carregando modelos" />
    <q-btn v-else-if="!signedIn" outline no-caps label="Entrar para gerar" @click="emit('login')" />
    <p v-else-if="!options?.available">Configure a chave da ElevenLabs para gerar vídeos.</p>
    <p v-else-if="!options.commercialEnabled">A geração de vídeo precisa de um plano compatível da ElevenLabs.</p>
    <p v-else-if="!models.length">A tarifa do Veo ainda precisa ser configurada no painel AitoTokens.</p>
    <template v-else>
      <q-input v-model="prompt" type="textarea" label="Descreva a cena" :maxlength="5000" rows="3" outlined :dark="dark" :disable="disabled || submitting" />
      <div class="eleven-video__fields">
        <q-select v-model="model" :options="models" option-value="id" emit-value map-options outlined dense label="Modelo" :dark="dark" :disable="disabled || submitting" />
        <q-select v-model="duration" :options="options.durations" outlined dense label="Duração em segundos" :dark="dark" :disable="disabled || submitting" />
        <q-select v-model="aspectRatio" :options="options.formats" outlined dense label="Proporção" :dark="dark" :disable="disabled || submitting" />
      </div>
      <div class="eleven-video__actions">
        <small>720p · áudio incluído</small>
        <q-btn unelevated no-caps icon="mdi-calculator-variant-outline" :disable="!canQuote" :loading="submitting"
          :label="quote ? 'Confirmar e gerar' : 'Consultar preço'" @click="submit" />
        <strong v-if="quote">{{ aitoTokenCost(quote.billedUsdCents, tokensPerUsd) || 'US$ ' + (quote.billedUsdCents / 100).toFixed(2) }}</strong>
      </div>
    </template>
    <p v-if="error" role="alert" class="eleven-video__error">{{ error }}</p>
    <video v-if="selected" :src="selected.url" controls playsinline preload="metadata" aria-label="Prévia do vídeo gerado" />
    <ul v-if="jobs.length" aria-label="Gerações de vídeo deste projeto">
      <li v-for="job in jobs" :key="job.id">
        <div><strong>{{ models.find(item => item.id === job.model)?.label || 'Veo 3.1' }}</strong><small>{{ job.duration }} s · {{ job.aspectRatio }} · {{ states[job.status] }}</small></div>
        <div v-if="job.status === 'completed'" class="eleven-video__actions">
          <q-btn dense outline no-caps icon="mdi-play" label="Prévia" @click="open(job)" />
          <q-btn dense outline no-caps icon="mdi-content-save-outline" label="Salvar em Cenas" :disable="disabled" @click="open(job, true)" />
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.eleven-video { display:grid; gap:12px; min-width:0; padding:16px; border:1px solid var(--aito-ai-line); border-radius:14px; background:var(--aito-ai-surface); color:var(--aito-ai-text); }
.eleven-video h2 { margin:0; font-size:1.1rem; line-height:1.35; font-weight:750; }
.eleven-video p { margin:0; }
.eleven-video__fields { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(155px,100%),1fr)); gap:8px; }
.eleven-video__actions { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
.eleven-video__actions .q-btn { background:var(--aito-ai-accent-soft); color:var(--aito-ai-accent); }
.eleven-video__error { color:var(--aito-ai-text); padding:8px 10px; border:1px solid #d65373; border-radius:8px; }
.eleven-video small { color:var(--aito-ai-muted); }
.eleven-video ul { list-style:none; padding:0; margin:0; display:grid; gap:8px; }
.eleven-video li { display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; padding:8px; border:1px solid var(--aito-ai-line); border-radius:8px; }
.eleven-video li small { display:block; }
.eleven-video video { width:100%; max-height:45dvh; object-fit:contain; background:#111; border-radius:8px; }
</style>
