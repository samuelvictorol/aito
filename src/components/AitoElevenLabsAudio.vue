<script setup>
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useQuasar } from 'quasar'
import { aitoTokenCost, aitoTokens, usd } from 'src/composables/useAitoIA'

const props = defineProps({
  access: { type: Function, required: true }, allowCredits: { type: Function, required: true },
  saveAudio: { type: Function, required: true }, accountId: String, projectId: String, walletId: String,
  tokensPerUsd: Number, dark: Boolean, disabled: Boolean,
})
const emit = defineEmits(['busy', 'balance', 'wallet', 'use-audio'])
const $q = useQuasar()
const endpoint = '/aitoia/video/elevenlabs'
const mimeByExtension = { mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg', flac: 'audio/flac', webm: 'audio/webm', aac: 'audio/aac' }
const tools = [
  { id: 'speech', label: 'Locução', icon: 'mdi-text-to-speech', description: 'Transforme seu texto em fala com uma voz do catálogo ou uma voz clonada.' },
  { id: 'clone', label: 'Clonar voz', icon: 'mdi-account-voice', description: 'Cadastre uma voz para usar em novas locuções.' },
  { id: 'effect', label: 'Efeitos sonoros', icon: 'mdi-waveform', description: 'Descreva um efeito, uma ambiência ou um som para uma ação da cena.' },
  { id: 'music', label: 'Música', icon: 'mdi-music-note', description: 'Crie uma trilha a partir de um estilo, ritmo e clima.' },
]
const tool = ref('speech')
const options = shallowRef(null)
const drafts = ref({ speech: '', effect: '', music: '' })
const modelId = ref(''), voiceId = ref('')
const effectDuration = ref(5), musicDuration = ref(30)
const loop = ref(false), instrumental = ref(true)
const cloneName = ref(''), consent = ref(false)
const sample = shallowRef(null), sampleUrl = ref('')
const quote = shallowRef(null), pending = shallowRef(null)
const output = shallowRef(null), outputUrl = ref('')
const busy = ref(''), error = ref(''), notice = ref('')
const savedTypes = ref([])
let operation
let identity = 0
const limits = computed(() => options.value?.limits || {})
const activeTool = computed(() => tools.find(item => item.id === tool.value))
const models = computed(() => options.value?.models || [])
const voices = computed(() => options.value?.voices || [])
const selectedVoice = computed(() => voices.value.find(item => item.id === voiceId.value))
const modelChoices = computed(() => models.value.map(item => ({ value: item.id, label: item.label || item.name || item.id })))
const voiceChoices = computed(() => voices.value.map(item => ({ value: item.id, label: item.custom ? `${item.name} · Minha voz` : item.name })))
const maxSampleBytes = computed(() => options.value?.maxSampleBytes || 10 * 1024 * 1024)
const maxCharacters = computed(() => ({ speech: limits.value.speechCharacters || 2500,
  effect: limits.value.effectPromptCharacters || 450, music: limits.value.musicPromptCharacters || 1500 })[tool.value])
const durationLimits = computed(() => tool.value === 'music'
  ? { min: limits.value.musicMinSeconds ?? 10, max: limits.value.musicMaxSeconds ?? 120 }
  : { min: limits.value.effectMinSeconds ?? 1, max: limits.value.effectMaxSeconds ?? 30 })
const duration = computed({ get: () => tool.value === 'music' ? musicDuration.value : effectDuration.value,
  set: value => { if (tool.value === 'music') musicDuration.value = value; else effectDuration.value = value } })
const available = computed(() => options.value?.available === true && (tool.value !== 'clone' || options.value.cloneAvailable === true) &&
  (tool.value !== 'music' || options.value.musicAvailable === true))
const unavailableReason = computed(() => {
  if (!options.value?.available) return options.value?.unavailableReason || 'ElevenLabs indisponível. Confira o painel administrativo ou use a OpenAI.'
  const reason = tool.value === 'clone' ? options.value.cloneUnavailableReason : options.value.musicUnavailableReason
  return reason || 'Esta função está desativada. Confira a configuração no painel administrativo.'
})
const textValue = computed(() => drafts.value[tool.value]?.trim() || '')
const valid = computed(() => {
  if (!available.value || props.disabled || busy.value) return false
  if (tool.value === 'clone') return Boolean(cloneName.value.trim() && consent.value && sample.value && sample.value.size <= maxSampleBytes.value)
  if (!textValue.value || textValue.value.length > maxCharacters.value) return false
  if (tool.value === 'speech') return Boolean(modelId.value && voiceId.value)
  const seconds = Number(duration.value)
  return Number.isInteger(seconds) && seconds >= durationLimits.value.min && seconds <= durationLimits.value.max
})
const estimatedCost = computed(() => quote.value && (Number.isFinite(quote.value.estimatedAitoTokens)
  ? `≈ ${aitoTokens(quote.value.estimatedAitoTokens)} AitoTokens` : aitoTokenCost(quote.value.maxBilledUsdCents, props.tokensPerUsd) || usd(quote.value.maxBilledUsdCents)))

function clearQuote() { quote.value = null }
watch([tool, modelId, voiceId, effectDuration, musicDuration, loop, instrumental, cloneName, sample, consent, () => props.walletId], clearQuote)
watch(drafts, clearQuote, { deep: true })
watch(sample, file => {
  if (sampleUrl.value) URL.revokeObjectURL(sampleUrl.value)
  sampleUrl.value = file ? URL.createObjectURL(file) : ''
})
function clearOutput() {
  if (outputUrl.value) URL.revokeObjectURL(outputUrl.value)
  outputUrl.value = ''; output.value = null; savedTypes.value = []
}
function setOutput(file, kind) {
  clearOutput()
  output.value = { file, kind }
  outputUrl.value = URL.createObjectURL(file)
}
async function withRequest(kind, task, { guard = true } = {}) {
  if (busy.value || guard && props.disabled) return
  const controller = new AbortController(), epoch = identity
  const session = props.access()
  operation = controller; busy.value = kind; error.value = ''; notice.value = ''
  if (guard) emit('busy', true)
  const current = () => epoch === identity && !controller.signal.aborted && session.current()
  try { await task(session, controller.signal, current) }
  catch (cause) {
    if (!current()) return
    if (cause.response?.status === 402) emit('wallet')
    let detail = cause.response?.data
    if (detail instanceof Blob && detail.size < 20000) { try { detail = JSON.parse(await detail.text()) } catch { detail = null } }
    if (!current()) return
    error.value = detail?.message || cause.message || 'Não foi possível concluir a operação.'
    if (detail?.code === 'AITO_MEDIA_PRICE_CHANGED' || [410, 422].includes(cause.response?.status)) clearQuote()
  } finally {
    if (controller === operation) { operation = null; busy.value = ''; if (guard) emit('busy', false) }
  }
}
function refreshCatalog() {
  if (!props.accountId) return
  return withRequest('options', async (session, signal, current) => {
    const { data } = await session.get(`${endpoint}/options`, { signal, timeout: 25000 })
    if (!current()) return
    options.value = data.data
    if (!models.value.some(item => item.id === modelId.value)) modelId.value = models.value[0]?.id || ''
    if (!voices.value.some(item => item.id === voiceId.value)) voiceId.value = voices.value[0]?.id || ''
    effectDuration.value = Math.min(limits.value.effectMaxSeconds ?? 30, Math.max(limits.value.effectMinSeconds ?? 1, effectDuration.value))
    musicDuration.value = Math.min(limits.value.musicMaxSeconds ?? 120, Math.max(limits.value.musicMinSeconds ?? 10, musicDuration.value))
  }, { guard: false })
}
watch([() => props.accountId, () => props.projectId], ([account], previous) => {
  identity++; operation?.abort(); operation = null
  if (busy.value && busy.value !== 'options') emit('busy', false)
  busy.value = ''; error.value = ''; notice.value = ''; pending.value = null; clearOutput(); clearQuote()
  drafts.value = { speech: '', effect: '', music: '' }; cloneName.value = ''; sample.value = null; consent.value = false
  if (account !== previous?.[0]) { options.value = null; modelId.value = ''; voiceId.value = '' }
  if (!options.value) void refreshCatalog()
}, { immediate: true })
onBeforeUnmount(() => {
  identity++; operation?.abort(); clearOutput()
  if (sampleUrl.value) URL.revokeObjectURL(sampleUrl.value)
  if (busy.value && busy.value !== 'options') emit('busy', false)
})

function chooseSample(file) {
  sample.value = null; error.value = ''; consent.value = false
  if (!file) return
  const provided = file.type.split(';')[0].toLowerCase()
  const extension = file.name.split('.').at(-1).toLowerCase()
  const type = Object.values(mimeByExtension).includes(provided) ? provided : Object.hasOwn(mimeByExtension, extension) ? mimeByExtension[extension] : ''
  if (!type || !file.size || file.size > maxSampleBytes.value) {
    error.value = `Escolha um arquivo de áudio de até ${Math.floor(maxSampleBytes.value / 1024 ** 2)} MB.`; return
  }
  sample.value = type === file.type ? file : new File([file], file.name, { type, lastModified: file.lastModified })
  if (!cloneName.value.trim()) cloneName.value = file.name.replace(/\.[^.]+$/, '').slice(0, 80)
}
async function requestBody() {
  const kind = tool.value
  const base = { kind, walletId: props.walletId }
  if (kind === 'clone') {
    const hash = await crypto.subtle.digest('SHA-256', await sample.value.arrayBuffer())
    return { ...base, name: cloneName.value.trim(), consent: true, sampleSha256: Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('') }
  }
  if (kind === 'speech') return { ...base, text: textValue.value, modelId: modelId.value, voiceId: voiceId.value }
  return { ...base, text: textValue.value, durationSeconds: Number(duration.value), ...(kind === 'effect' ? { loop: loop.value } : { instrumental: instrumental.value }) }
}
function audioFile(blob, kind, name = '') {
  if (!(blob instanceof Blob) || !blob.size || blob.type.split(';')[0] !== 'audio/mpeg') throw Error('O provedor não retornou um MP3 válido.')
  const stem = kind === 'speech' ? 'Locução' : kind === 'effect' ? 'Efeito sonoro' : 'Trilha musical'
  const label = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').trim().slice(0, 50)
  return new File([blob], `${stem}${label ? ` · ${label}` : ' ElevenLabs'}.mp3`, { type: 'audio/mpeg' })
}
async function process() {
  if (!valid.value || !props.allowCredits()) return
  const confirmed = quote.value
  await withRequest(confirmed ? 'generate' : 'quote', async (session, signal, current) => {
    if (!confirmed) {
      const body = await requestBody()
      if (!current()) return
      const { data } = await session.post(`${endpoint}/quote`, body, { signal, timeout: 25000 })
      if (!current()) return
      const price = data.data
      if (!price?.quoteToken || !Number.isFinite(price.maxBilledUsdCents) || price.maxBilledUsdCents < 0) throw Error('O preço não pôde ser confirmado.')
      quote.value = { ...price, body, requestId: crypto.randomUUID() }
      return
    }
    const { body, quoteToken, requestId } = confirmed
    const headers = { 'X-Aito-Request-Id': requestId }
    if (body.kind === 'clone') {
      const form = new FormData()
      for (const key of ['name', 'consent', 'sampleSha256', 'walletId']) if (body[key] != null) form.append(key, String(body[key]))
      form.append('quoteToken', quoteToken); form.append('sample', sample.value)
      const { data } = await session.post(`${endpoint}/voices`, form, { signal, timeout: 180000, headers })
      if (!current()) return
      const created = data.data?.voice
      if (!created?.id) throw Error('A ElevenLabs não confirmou a nova voz.')
      options.value = { ...options.value, voices: [created, ...voices.value.filter(item => item.id !== created.id)] }
      voiceId.value = created.id; tool.value = 'speech'; sample.value = null; cloneName.value = ''; consent.value = false
      notice.value = 'Voz cadastrada. Escreva o texto para gerar a primeira locução.'
    } else {
      const name = body.kind === 'speech' ? selectedVoice.value?.name || '' : body.text
      pending.value = { requestId, kind: body.kind, name }
      const { data } = await session.post(`${endpoint}/generate`, { ...body, quoteToken }, { signal, headers, timeout: 180000, responseType: 'blob' })
      if (!current()) return
      setOutput(audioFile(data, body.kind, name), body.kind)
      pending.value = null
    }
    clearQuote(); emit('balance')
  })
}
async function recover() {
  const job = pending.value
  if (!job) return
  await withRequest('recover', async (session, signal, current) => {
    const { data } = await session.get(`${endpoint}/generations/${encodeURIComponent(job.requestId)}`, { signal, timeout: 45000, responseType: 'blob' })
    if (!current()) return
    setOutput(audioFile(data, job.kind, job.name), job.kind); pending.value = null; clearQuote(); emit('balance')
  })
}
function removeVoice() {
  const selected = selectedVoice.value, epoch = identity
  if (!selected?.custom || props.disabled || busy.value) return
  $q.dialog({ title: 'Remover voz clonada?', message: 'A voz deixará de estar disponível para novas locuções. Os áudios já salvos ficam no projeto.',
    cancel: { label: 'Cancelar', flat: true, noCaps: true }, ok: { label: 'Remover voz', color: 'negative', noCaps: true }, dark: props.dark,
  }).onOk(() => {
    if (epoch !== identity) return
    void withRequest('delete', async (session, signal, current) => {
      await session.delete(`${endpoint}/voices/${encodeURIComponent(selected.id)}`, { signal, timeout: 25000 })
      if (!current()) return
      options.value = { ...options.value, voices: voices.value.filter(item => item.id !== selected.id) }
      if (voiceId.value === selected.id) voiceId.value = voices.value[0]?.id || ''
      notice.value = 'Voz removida.'
    })
  })
}
async function save(kind) {
  const result = output.value
  if (!result || (kind === 'voice' && result.kind !== 'speech')) return
  await withRequest('save', async (_session, _signal, current) => {
    await props.saveAudio({ file: result.file, title: result.file.name.replace(/\.[^.]+$/, ''), kind })
    if (!current()) return
    savedTypes.value = [...savedTypes.value, kind]
    notice.value = kind === 'voice' ? 'Amostra salva em Vozes. Você pode vinculá-la a um personagem.' : 'Áudio salvo em Sons.'
  })
}
</script>

<template>
  <section class="eleven-audio" aria-label="Áudio com ElevenLabs">
    <div class="eleven-audio__tools" role="group" aria-label="Ferramentas ElevenLabs">
      <button v-for="item in tools" :key="item.id" type="button" :aria-pressed="tool === item.id" :disabled="Boolean(busy)"
        @click="tool = item.id; error = ''; notice = ''"><q-icon :name="item.icon" size="21px" />{{ item.label }}</button>
    </div>
    <div class="eleven-audio__editor">
      <header><div><h3>{{ activeTool.label }}</h3><p>{{ activeTool.description }}</p></div>
        <q-btn flat round dense icon="mdi-refresh" aria-label="Atualizar catálogo ElevenLabs" :disable="Boolean(busy)" @click="refreshCatalog" />
      </header>
      <p v-if="busy === 'options'" role="status"><q-spinner size="18px" /> Consultando a ElevenLabs…</p>
      <p v-else-if="!available" class="eleven-audio__hint">{{ unavailableReason }}</p>
      <template v-if="available && tool === 'clone'">
        <q-input v-model="cloneName" outlined dense :dark="dark" label="Nome da voz" maxlength="80" :disable="disabled || Boolean(busy)" />
        <label class="eleven-audio__upload"><q-icon name="mdi-upload-outline" size="23px" />
          <span><strong>{{ sample?.name || 'Enviar amostra da voz' }}</strong><small>Gravação limpa com 10 a {{ options.maxSampleSeconds || 120 }} segundos de fala, sem música ao fundo.</small></span>
          <input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.webm,.aac" :disabled="disabled || Boolean(busy)" @change="chooseSample($event.target.files[0]); $event.target.value = ''" />
        </label>
        <audio v-if="sampleUrl" :src="sampleUrl" controls preload="metadata" aria-label="Amostra para clonagem" />
        <q-checkbox v-model="consent" :dark="dark" :disable="disabled || Boolean(busy)" label="É minha voz ou tenho autorização do titular para cloná-la e usá-la." />
      </template>
      <template v-else-if="available">
        <div v-if="tool === 'speech'" class="eleven-audio__fields">
          <q-select v-model="modelId" :options="modelChoices" outlined dense emit-value map-options :dark="dark" label="Modelo de voz" :disable="disabled || Boolean(busy)" />
          <q-select v-model="voiceId" :options="voiceChoices" outlined dense emit-value map-options :dark="dark" label="Voz" :disable="disabled || Boolean(busy)">
            <template v-if="selectedVoice?.custom" #after><q-btn flat round dense icon="mdi-delete-outline" aria-label="Remover voz clonada" :disable="disabled || Boolean(busy)" @click="removeVoice" /></template>
          </q-select>
        </div>
        <div v-else class="eleven-audio__fields">
          <q-input v-model.number="duration" type="number" outlined dense :dark="dark" label="Duração em segundos" :min="durationLimits.min" :max="durationLimits.max" step="1" :disable="disabled || Boolean(busy)" />
          <q-toggle v-if="tool === 'effect'" v-model="loop" :dark="dark" label="Efeito em loop" :disable="disabled || Boolean(busy)" />
          <q-toggle v-else v-model="instrumental" :dark="dark" label="Somente instrumental" :disable="disabled || Boolean(busy)" />
        </div>
        <q-input v-model="drafts[tool]" outlined autogrow counter type="textarea" :dark="dark" :maxlength="maxCharacters" :label="tool === 'speech' ? 'Texto da locução' : 'Descrição do áudio'"
          :placeholder="tool === 'speech' ? 'Escreva o que a voz vai dizer' : tool === 'effect' ? 'Ex. Chuva suave batendo numa janela' : 'Ex. Trilha instrumental suave, piano e baixo, ritmo crescente'" :disable="disabled || Boolean(busy)" />
      </template>
      <div v-if="available" class="eleven-audio__actions">
        <q-btn unelevated no-caps class="eleven-audio__primary" :icon="quote ? 'mdi-check' : 'mdi-calculator-variant-outline'"
          :label="quote ? (tool === 'clone' ? 'Confirmar e clonar' : 'Confirmar e gerar') : 'Consultar preço'" :loading="['quote', 'generate'].includes(busy)" :disable="!valid" @click="process" />
        <strong v-if="estimatedCost" role="status">{{ estimatedCost }}</strong>
        <q-btn v-if="pending" flat no-caps icon="mdi-backup-restore" label="Recuperar resultado" :disable="disabled || Boolean(busy)" @click="recover" />
      </div>
      <p v-if="error" role="alert" class="eleven-audio__error">{{ error }}</p>
      <p v-if="notice" role="status" class="eleven-audio__hint">{{ notice }}</p>
    </div>
    <div v-if="output" class="eleven-audio__output">
      <strong>{{ output.file.name }}</strong>
      <audio :src="outputUrl" controls preload="metadata" aria-label="Ouvir áudio gerado" />
      <div class="eleven-audio__actions">
        <q-btn flat dense no-caps icon="mdi-download-outline" label="Baixar" :href="outputUrl" :download="output.file.name" />
        <q-btn v-if="output.kind === 'speech'" outline dense no-caps icon="mdi-waveform" label="Usar na locução" :disable="disabled || Boolean(busy)" @click="emit('use-audio', output.file)" />
        <q-btn v-if="output.kind === 'speech'" outline dense no-caps icon="mdi-content-save-outline" :label="savedTypes.includes('voice') ? 'Salvo em Vozes' : 'Salvar amostra em Vozes'" :disable="disabled || Boolean(busy) || savedTypes.includes('voice')" @click="save('voice')" />
        <q-btn outline dense no-caps icon="mdi-content-save-outline" :label="savedTypes.includes('sound') ? 'Salvo em Sons' : 'Salvar em Sons'" :disable="disabled || Boolean(busy) || savedTypes.includes('sound')" @click="save('sound')" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.eleven-audio,.eleven-audio__editor,.eleven-audio__output { display:grid; gap:12px; min-width:0; }
.eleven-audio__tools { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:6px; }
.eleven-audio__tools button { display:flex; align-items:center; gap:.45rem; min-width:0; padding:9px; border:1px solid var(--aito-ai-line); border-radius:10px; background:var(--aito-ai-surface); color:var(--aito-ai-text); font:inherit; font-size:.78rem; font-weight:700; cursor:pointer; }
.eleven-audio__tools button[aria-pressed=true] { background:var(--aito-ai-accent-soft); color:var(--aito-ai-accent-strong); border-color:var(--aito-ai-accent); }
.eleven-audio__tools button:disabled { cursor:default; opacity:.7; }
.eleven-audio__editor,.eleven-audio__output { padding:clamp(.7rem,2vw,1.1rem); background:var(--aito-ai-surface); border:1px solid var(--aito-ai-line); border-radius:14px; }
.eleven-audio__editor header { display:flex; justify-content:space-between; align-items:flex-start; gap:8px; }
.eleven-audio__editor h3 { margin:0; font-size:1.15rem; line-height:1.2; font-weight:760; }
.eleven-audio__editor p { margin:.2rem 0 0; font-size:.84rem; color:var(--aito-ai-muted); }
.eleven-audio__fields { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
.eleven-audio__upload { display:flex; gap:.6rem; align-items:center; position:relative; min-width:0; padding:12px; border:1px dashed var(--aito-ai-accent); border-radius:10px; cursor:pointer; }
.eleven-audio__upload span { display:grid; gap:2px; min-width:0; overflow-wrap:anywhere; }
.eleven-audio__upload small { color:var(--aito-ai-muted); }
.eleven-audio__upload input { opacity:0; position:absolute; inset:0; width:100%; cursor:pointer; }
.eleven-audio__upload:focus-within { outline:2px solid var(--aito-ai-accent); outline-offset:2px; }
.eleven-audio__actions { display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; }
.eleven-audio__primary { background:var(--aito-ai-accent-strong); color:var(--aito-ai-on-accent,#fff); }
.eleven-audio audio { display:block; width:100%; }
.eleven-audio__editor .eleven-audio__error { padding:8px; border-radius:8px; background:var(--aito-ai-error-bg,#fbe8ed); color:var(--aito-ai-error-text,#a7203e); }
.eleven-audio__hint { padding:8px; border-radius:8px; background:var(--aito-ai-accent-soft); }
@media (max-width:650px) { .eleven-audio__tools { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media (max-width:430px) { .eleven-audio__fields { grid-template-columns:minmax(0,1fr); } }
</style>
