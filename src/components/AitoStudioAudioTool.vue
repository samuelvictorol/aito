<script setup>
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { cutStudioAudio, inspectStudioAudio, isStudioAudioSource, maxStudioAudioSeconds, studioAudioAccept, studioAudioRange, studioAudioScope } from 'src/services/aitoiaStudioAudio'
import { downloadAitoIAFile } from 'src/services/aitoiaArchive'

const props = defineProps({
  sources: { type: Array, default: () => [] },
  signedIn: Boolean,
  disabled: Boolean,
  active: Boolean,
  dark: Boolean,
  saveAudio: { type: Function, required: true },
})
const emit = defineEmits(['login', 'busy'])
const fileInput = ref(null), player = ref(null)
const source = shallowRef(null), scope = shallowRef(null), info = shallowRef(null)
const sourceUrl = ref(''), outputUrl = ref(''), output = shallowRef(null)
const name = ref(''), start = ref(0), end = ref(0), error = ref(''), notice = ref('')
const loading = ref(false), converting = ref(false), saving = ref(false), progress = ref(0)
const saved = ref(false), previewing = ref(false)
let operation

const available = computed(() => props.sources.filter(item => isStudioAudioSource(item.file)))
const busy = computed(() => loading.value || converting.value || saving.value)
const locked = computed(() => props.disabled || busy.value)
const valid = computed(() => {
  try { return Boolean(scope.value && studioAudioRange(scope.value, start.value, end.value)) }
  catch { return false }
})
const duration = computed(() => valid.value ? Number(end.value) - Number(start.value) : 0)
const formatTime = seconds => {
  const value = Math.max(0, Number(seconds) || 0)
  return Math.floor(value / 60) + ':' + (value % 60).toFixed(2).padStart(5, '0')
}
const sliderValue = computed(() => ({ min: Number(start.value), max: Number(end.value) }))
watch(busy, value => emit('busy', value), { flush: 'sync' })

function discardOutput() {
  if (outputUrl.value) URL.revokeObjectURL(outputUrl.value)
  outputUrl.value = ''; output.value = null; saved.value = false; notice.value = ''
}
function stopPreview() {
  player.value?.pause()
  previewing.value = false
}
function clearSource() {
  stopPreview()
  operation?.abort()
  operation = null
  if (sourceUrl.value) URL.revokeObjectURL(sourceUrl.value)
  sourceUrl.value = ''
  source.value = null; scope.value = null; info.value = null
  name.value = ''; loading.value = false; converting.value = false
  discardOutput()
}
async function load(item) {
  if (!props.signedIn) { emit('login'); return }
  if (locked.value || !item?.file) return
  clearSource()
  error.value = ''
  const controller = new AbortController()
  operation = controller; loading.value = true
  try {
    const metadata = await inspectStudioAudio(item.file, { signal: controller.signal })
    const limits = studioAudioScope(metadata, item)
    controller.signal.throwIfAborted()
    info.value = metadata; scope.value = limits; source.value = item
    name.value = (item.title || item.file.name || 'Áudio').replace(/\.[^.]+$/, '').slice(0, 60)
    start.value = limits.start; end.value = Math.min(limits.end, limits.start + maxStudioAudioSeconds)
    sourceUrl.value = URL.createObjectURL(item.file)
  } catch (cause) { if (!controller.signal.aborted) error.value = cause.message || 'O navegador não reconheceu este áudio.' }
  finally { if (operation === controller) { loading.value = false; operation = null } }
}
function choose(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (file) void load({ file })
}
function chooseLocal() {
  if (!props.signedIn) { emit('login'); return }
  fileInput.value?.click()
}
function selectSource(id) {
  const item = available.value.find(item => item.id === id)
  if (item) void load(item)
}
function editRange(field, value) {
  if (!scope.value || value === '' || !Number.isFinite(Number(value))) return
  const lower = scope.value.start, upper = scope.value.end
  const min = Math.max(lower, Math.min(Number(value), upper - .05))
  const max = Math.min(upper, Math.max(Number(value), lower + .05))
  if (field === 'start') {
    start.value = min
    end.value = Math.min(upper, Math.max(min + .05, Math.min(Number(end.value), min + maxStudioAudioSeconds)))
  } else {
    end.value = max
    start.value = Math.max(lower, Math.min(max - .05, Math.max(Number(start.value), max - maxStudioAudioSeconds)))
  }
}
function setSlider(value) {
  if (!scope.value || value.max - value.min < .05) return
  start.value = value.min
  end.value = Math.min(value.max, value.min + maxStudioAudioSeconds)
}
function resetRange() {
  if (!scope.value) return
  start.value = scope.value.start; end.value = Math.min(scope.value.end, start.value + maxStudioAudioSeconds)
}
async function hearRange() {
  if (!player.value || !valid.value) return
  if (previewing.value) { stopPreview(); return }
  try {
    player.value.currentTime = Number(start.value)
    previewing.value = true
    await player.value.play()
  } catch { previewing.value = false; notice.value = 'Não foi possível reproduzir a mídia original. Você pode ouvir o áudio depois da extração.' }
}
function stopAtEnd() { if (previewing.value && player.value?.currentTime >= Number(end.value)) stopPreview() }
async function extract() {
  if (!props.signedIn) { emit('login'); return }
  if (!valid.value || locked.value || !source.value) return
  stopPreview(); discardOutput(); error.value = ''; progress.value = 0
  const controller = new AbortController()
  operation = controller; converting.value = true
  try {
    const range = studioAudioRange(scope.value, start.value, end.value)
    const file = await cutStudioAudio(source.value.file, range, { signal: controller.signal, onProgress: value => progress.value = value })
    controller.signal.throwIfAborted()
    output.value = file; outputUrl.value = URL.createObjectURL(file)
  } catch (cause) { if (!controller.signal.aborted) error.value = cause.message || 'Não foi possível extrair o áudio.' }
  finally { if (operation === controller) { converting.value = false; operation = null } }
}
async function save() {
  if (!props.signedIn) { emit('login'); return }
  if (!output.value || locked.value || saved.value || !name.value.trim()) return
  saving.value = true; error.value = ''; notice.value = ''
  try {
    await props.saveAudio({ file: output.value, title: name.value.trim(), duration: duration.value })
    saved.value = true; notice.value = 'Áudio salvo em Projeto → Sons.'
  } catch (cause) { error.value = cause.message || 'Não foi possível salvar o áudio.' }
  finally { saving.value = false }
}
function download() {
  if (!output.value) return
  const title = (name.value || 'áudio').replace(/[<>:"/\\|?*]/g, '').trim() || 'áudio'
  downloadAitoIAFile(output.value, title + '.m4a')
}
watch([start, end], () => { stopPreview(); discardOutput() }, { flush: 'sync' })
watch(() => props.active, active => { if (!active) stopPreview() })
watch(() => props.signedIn, signedIn => { if (!signedIn) clearSource() })
onBeforeUnmount(() => { clearSource(); emit('busy', false) })
</script>

<template>
  <section class="studio-audio-tool" aria-label="Extrair e recortar áudio">
    <p>Extraia a faixa sonora de um vídeo ou selecione um trecho de áudio. Salve-o em Sons e reutilize no projeto.</p>
    <div class="studio-audio-tool__sources">
      <q-btn outline no-caps icon="mdi-file-music-outline" label="Escolher vídeo ou áudio" :disable="locked" :loading="loading" @click="chooseLocal" />
      <input ref="fileInput" type="file" :accept="studioAudioAccept" hidden @change="choose" />
      <q-select v-if="signedIn" :model-value="source?.id || ''" :options="available" option-value="id" option-label="title"
        emit-value map-options outlined dense :dark="dark" label="Escolher mídia do projeto" :disable="locked"
        class="studio-audio-tool__picker" @update:model-value="selectSource">
        <template #no-option><q-item><q-item-section>Nenhum vídeo ou som neste projeto.</q-item-section></q-item></template>
      </q-select>
      <q-btn v-else outline no-caps icon="mdi-folder-music-outline" label="Escolher mídia do projeto" @click="emit('login')" />
    </div>
    <p v-if="error" class="studio-audio-tool__error" role="alert">{{ error }}</p>
    <div v-if="scope" class="studio-audio-tool__editor">
      <div class="studio-audio-tool__source">
        <span><q-icon :name="info.isVideo ? 'mdi-movie-open-outline' : 'mdi-waveform'" size="20px" /> {{ source.title || source.file.name }}</span>
        <video v-if="info.isVideo" ref="player" :src="sourceUrl" controls playsinline preload="metadata" @timeupdate="stopAtEnd" @pause="previewing = false" />
        <audio v-else ref="player" :src="sourceUrl" controls preload="metadata" @timeupdate="stopAtEnd" @pause="previewing = false" />
      </div>
      <div class="studio-audio-tool__range">
        <div class="studio-audio-tool__range-title"><strong>Intervalo do áudio</strong><span>{{ formatTime(duration) }}</span></div>
        <q-range v-if="scope.end - scope.start >= .1" :model-value="sliderValue" :min="scope.start" :max="scope.end" :step="0" :disable="locked" color="teal-7" @update:model-value="setSlider" />
        <div class="studio-audio-tool__times">
          <q-input :model-value="Number(start).toFixed(3)" label="Início (s)" type="number" step=".05" :min="scope.start" :max="scope.end" outlined dense :dark="dark" :disable="locked" @change="value => editRange('start', value)" />
          <q-input :model-value="Number(end).toFixed(3)" label="Fim (s)" type="number" step=".05" :min="scope.start" :max="scope.end" outlined dense :dark="dark" :disable="locked" @change="value => editRange('end', value)" />
        </div>
        <div class="studio-audio-tool__actions">
          <q-btn flat dense no-caps :icon="previewing ? 'mdi-pause' : 'mdi-play'" :label="previewing ? 'Pausar' : 'Ouvir trecho'" :disable="!valid || locked" @click="hearRange" />
          <q-btn flat dense no-caps icon="mdi-restore" label="Selecionar tudo" :disable="locked" @click="resetRange" />
        </div>
        <small v-if="scope.end - scope.start > maxStudioAudioSeconds">Até 10 minutos por áudio exportado. Escolha outro intervalo para continuar.</small>
        <q-btn unelevated no-caps color="teal-8" icon="mdi-waveform" label="Extrair áudio" :disable="!valid || locked" :loading="converting" @click="extract" />
        <q-linear-progress v-if="converting" rounded :value="progress" color="teal-7" aria-label="Progresso de extração" />
      </div>
    </div>
    <div v-if="output" class="studio-audio-tool__result">
      <div><q-icon name="mdi-music-note" size="22px" /><strong>Áudio extraído · M4A</strong><small>{{ (output.size / 1048576).toFixed(2) }} MB</small></div>
      <audio :src="outputUrl" controls preload="metadata" aria-label="Prévia do áudio extraído" />
      <q-input v-model="name" maxlength="60" outlined dense :dark="dark" label="Nome do componente" :disable="saving" />
      <div class="studio-audio-tool__actions">
        <q-btn outline no-caps icon="mdi-download-outline" label="Baixar áudio" :disable="saving" @click="download" />
        <q-btn unelevated no-caps color="teal-8" :icon="saved ? 'mdi-check' : 'mdi-folder-music-outline'" :label="saved ? 'Salvo em Sons' : 'Salvar em Sons'" :disable="locked || saved || !name.trim()" :loading="saving" @click="save" />
      </div>
    </div>
    <p v-if="notice" class="studio-audio-tool__notice" role="status">{{ notice }}</p>
    <small><q-icon name="mdi-lock-outline" /> Processamento local no navegador, sem consumo de AitoTokens. Arquivos de até 70 MB.</small>
  </section>
</template>

<style scoped>
.studio-audio-tool { display: grid; min-width: 0; gap: .85rem; color: var(--aito-ai-text); }
.studio-audio-tool p { margin: 0; line-height: 1.45; color: var(--aito-ai-muted); }
.studio-audio-tool__sources,.studio-audio-tool__actions { display: flex; align-items: center; flex-wrap: wrap; gap: .65rem; }
.studio-audio-tool__picker { flex: 1; min-width: min(100%, 245px); }
.studio-audio-tool__editor { display: grid; align-items: start; gap: .8rem; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.studio-audio-tool__source,.studio-audio-tool__range,.studio-audio-tool__result { min-width: 0; display: grid; gap: .75rem; padding: .85rem; border: 1px solid var(--aito-ai-line); border-radius: .7rem; background: var(--aito-ai-surface); }
.studio-audio-tool__source span,.studio-audio-tool__range-title,.studio-audio-tool__result > div:first-child { display: flex; align-items: center; gap: .5rem; min-width: 0; overflow-wrap: anywhere; }
.studio-audio-tool__range-title { justify-content: space-between; }
.studio-audio-tool audio, .studio-audio-tool video { width: 100%; max-height: 220px; border-radius: .55rem; }
.studio-audio-tool__times { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: .6rem; }
.studio-audio-tool__range-title span { color: var(--aito-ai-accent-strong); font-weight: 700; }
.studio-audio-tool small { color: var(--aito-ai-muted); }
.studio-audio-tool__result { background: var(--aito-ai-panel); }
.studio-audio-tool .studio-audio-tool__error { color: var(--q-negative); }
.studio-audio-tool .studio-audio-tool__notice { color: var(--aito-ai-accent-strong); font-weight: 650; }
@media (max-width: 650px) { .studio-audio-tool__editor { grid-template-columns: minmax(0,1fr); }.studio-audio-tool__sources > .q-btn { width: 100%; } }
</style>
