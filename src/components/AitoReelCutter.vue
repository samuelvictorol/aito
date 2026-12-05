<script setup>
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import { cutReelExcerpt } from 'src/services/aitoiaVideoRemakeSplit'
import { sampleLocalVideoFrames } from 'src/services/aitoiaVideoRemote'

const props = defineProps({
  reel: { type: Object, required: true }, projectTitle: { type: String, required: true },
  saveClip: { type: Function, required: true },
  analyze: { type: Function, required: true },
})
const emit = defineEmits(['close'])
const sourceUrl = URL.createObjectURL(props.reel.file)
const video = ref(null), duration = ref(0), selection = ref({ min: 0, max: 0 })
const sourceOffset = Math.max(0, Number(props.reel.start) || 0)
const ticks = computed(() => Math.ceil(duration.value * 10))
const start = computed(() => selection.value.min / 10)
const end = computed(() => Math.min(duration.value, selection.value.max / 10))
const name = ref(''), progress = ref(null), error = ref(''), playing = ref(false)
const analyzing = ref(false), analysis = ref(''), savedOriginal = ref(false)
const frames = shallowRef([]), cuts = shallowRef([]), expanded = ref('')
const lifetime = new AbortController()
let frame = 0
const label = t => {
  const tenths = Math.round(t * 10)
  return Math.floor(tenths / 600) + ':' + String(Math.floor(tenths / 10) % 60).padStart(2, '0') + ',' + tenths % 10
}
const proposedName = computed(() => (props.reel.title || 'Reel').slice(0, 85) + ' · ' + label(start.value) + '–' + label(end.value))
const valid = computed(() => duration.value > 0 && end.value > start.value && progress.value === null && !analyzing.value)

onBeforeUnmount(() => {
  lifetime.abort()
  cancelAnimationFrame(frame)
  URL.revokeObjectURL(sourceUrl)
  cuts.value.forEach(cut => URL.revokeObjectURL(cut.url))
})
function metadata() {
  const seconds = video.value?.duration
  if (!Number.isFinite(seconds) || seconds <= sourceOffset) { error.value = 'Não foi possível ler o intervalo do vídeo.'; return }
  const sceneDuration = Number(props.reel.duration)
  duration.value = Math.min(seconds - sourceOffset, sceneDuration > 0 ? sceneDuration : Infinity)
  selection.value = { min: 0, max: Math.min(50, ticks.value) }
  video.value.currentTime = sourceOffset
  const fractions = [.04, .18, .32, .46, .60, .74, .88, .96].map(part => (sourceOffset + part * duration.value) / seconds)
  sampleLocalVideoFrames(props.reel.file, lifetime.signal, { maxSide: 120, fractions, jpegQuality: .65 })
    .then(items => { if (!lifetime.signal.aborted) frames.value = items }).catch(() => {})
}
function stop() {
  video.value?.pause()
  playing.value = false
  cancelAnimationFrame(frame)
}
function choose(next) {
  stop()
  expanded.value = ''
  const changedStart = selection.value.min !== next.min
  selection.value = next
  if (video.value) video.value.currentTime = sourceOffset + (changedStart ? start.value : Math.max(start.value, end.value - .04))
}
function setSeconds(which, input) {
  if (input.value === '' || !Number.isFinite(input.valueAsNumber)) {
    input.value = which === 'min' ? start.value : end.value
    return
  }
  const value = Math.round(input.valueAsNumber * 10)
  const { min, max } = selection.value
  choose(which === 'min' ? { min: Math.max(0, Math.min(max - 1, value)), max }
    : { min, max: Math.min(ticks.value, Math.max(min + 1, value)) })
  input.value = which === 'min' ? start.value : end.value
}
function checkPlayback() {
  if (!playing.value || !video.value) return
  if (video.value.ended || video.value.currentTime >= sourceOffset + end.value) {
    stop()
    video.value.currentTime = sourceOffset + end.value
    return
  }
  frame = requestAnimationFrame(checkPlayback)
}
async function playSelection() {
  if (playing.value) { stop(); return }
  expanded.value = ''
  video.value.currentTime = sourceOffset + start.value
  playing.value = true
  try { await video.value.play(); checkPlayback() }
  catch { stop(); if (!lifetime.signal.aborted) error.value = 'Não foi possível reproduzir este trecho.' }
}
async function addCut() {
  if (!valid.value) return
  stop()
  const from = start.value, to = end.value, title = name.value.trim() || proposedName.value
  progress.value = 0
  error.value = ''
  let asset
  try {
    const file = await cutReelExcerpt(props.reel.file, { start: sourceOffset + from, end: sourceOffset + to, signal: lifetime.signal,
      onProgress: value => { progress.value = Math.round(100 * value) } })
    lifetime.signal.throwIfAborted()
    asset = { id: crypto.randomUUID(), file, title, duration: to - from, kind: 'reel', analysis: analysis.value }
    const warning = await props.saveClip(asset)
    lifetime.signal.throwIfAborted()
    cuts.value = [...cuts.value, { id: asset.id, title, url: URL.createObjectURL(file), from, to }]
    name.value = ''
    if (selection.value.max < ticks.value) {
      const min = selection.value.max
      choose({ min, max: Math.min(ticks.value, min + Math.max(1, min - selection.value.min)) })
    }
    expanded.value = asset.id
    if (warning) error.value = warning
  } catch (cause) {
    if (!lifetime.signal.aborted) error.value = cause?.message || 'Não foi possível recortar o vídeo.'
  } finally { progress.value = null }
}
async function analyzeVideo() {
  if (!valid.value || analyzing.value) return
  stop(); error.value = ''; analyzing.value = true
  try { analysis.value = await props.analyze(props.reel.file, lifetime.signal) }
  catch (cause) { if (!lifetime.signal.aborted) error.value = cause.response?.data?.message || cause.message || 'Não foi possível analisar o vídeo.' }
  finally { analyzing.value = false }
}
async function saveOriginal() {
  if (!valid.value || savedOriginal.value || sourceOffset || duration.value < video.value.duration - .1) return
  stop(); error.value = ''; progress.value = 0
  try {
    const warning = await props.saveClip({ id: crypto.randomUUID(), file: props.reel.file, title: props.reel.title || 'Reel', duration: duration.value, kind: 'reel', analysis: analysis.value })
    if (!lifetime.signal.aborted) { savedOriginal.value = true; if (warning) error.value = warning }
  } catch (cause) { if (!lifetime.signal.aborted) error.value = cause.message || 'Não foi possível salvar o vídeo.' }
  finally { progress.value = null }
}
</script>

<template>
  <q-dialog :model-value="true" :maximized="$q.screen.lt.sm" @update:model-value="open => { if (!open) emit('close') }">
    <q-card class="aito-ai-theme reel-cutter">
      <header><div><h2>Recortar vídeo</h2><p>{{ reel.title }} · {{ projectTitle }}</p></div>
        <q-btn flat round dense icon="mdi-close" aria-label="Fechar editor de recorte" @click="emit('close')" />
      </header>
      <video ref="video" class="reel-cutter__player" :src="sourceUrl" playsinline preload="auto" aria-label="Prévia do trecho selecionado"
        @loadedmetadata="metadata" @ended="stop" @error="error = 'Não foi possível abrir este vídeo no navegador.'" />
      <div v-if="duration" class="reel-cutter__timeline">
        <div class="reel-cutter__film" aria-hidden="true"><img v-for="(item, i) in frames" :key="i" :src="item.url" alt=""></div>
        <q-range :model-value="selection" :min="0" :max="ticks" :step="1" drag-range color="teal-7"
          :disable="progress !== null" left-label-value="Início" right-label-value="Fim" aria-label="Intervalo do vídeo" @update:model-value="choose" />
      </div>
      <div class="reel-cutter__controls">
        <label>Início (s)<input type="number" min="0" :max="end" step="0.1" :value="start" :disabled="!duration || progress !== null" @change="setSeconds('min', $event.target)"></label>
        <label>Fim (s)<input type="number" :min="start" :max="duration" step="0.1" :value="Number(end.toFixed(2))" :disabled="!duration || progress !== null" @change="setSeconds('max', $event.target)"></label>
        <q-btn outline dense no-caps :disable="!valid" :icon="playing ? 'mdi-pause' : 'mdi-play'" :label="playing ? 'Pausar' : 'Ver trecho'" @click="playSelection" />
      </div>
      <label>Nome da cena<input v-model="name" type="text" maxlength="120" :placeholder="proposedName" :disabled="progress !== null"></label>
      <q-btn outline no-caps icon="mdi-creation-outline" label="Analisar vídeo com GPT-6.2 · AitoTokens" :loading="analyzing" :disable="!valid" @click="analyzeVideo" />
      <div v-if="analysis" class="reel-cutter__analysis"><strong>Análise do vídeo</strong><p>{{ analysis }}</p><small>A análise será incluída na descrição do componente salvo.</small></div>
      <q-btn v-if="!sourceOffset && duration >= (video?.duration || Infinity) - .1" outline no-caps icon="mdi-content-save-outline" :label="savedOriginal ? 'Vídeo completo salvo' : 'Salvar vídeo completo como cena'" :disable="!valid || savedOriginal" @click="saveOriginal" />
      <q-btn unelevated no-caps color="teal-8" icon="mdi-playlist-plus" :disable="!valid"
        :label="progress !== null ? 'Recortando… ' + progress + '%' : 'Adicionar cena ao projeto'" @click="addCut" />
      <p v-if="error" class="reel-cutter__error" role="alert">{{ error }}</p>
      <section v-if="cuts.length" class="reel-cutter__cuts" aria-live="polite">
        <h3>Cenas adicionadas ({{ cuts.length }})</h3>
        <div v-for="cut in cuts" :key="cut.id">
          <button type="button" :aria-expanded="expanded === cut.id" @click="stop(); expanded = expanded === cut.id ? '' : cut.id">
            <q-icon name="mdi-filmstrip" /><strong>{{ cut.title }}</strong><span>{{ label(cut.from) }}–{{ label(cut.to) }}</span>
            <q-icon :name="expanded === cut.id ? 'mdi-chevron-up' : 'mdi-chevron-down'" />
          </button>
          <video v-if="expanded === cut.id" :src="cut.url" :aria-label="'Cena cortada ' + cut.title" controls playsinline preload="metadata" />
        </div>
      </section>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.reel-cutter { display:flex; flex-direction:column; gap:14px; width:min(600px,100%); padding:clamp(16px,3vw,28px); color:var(--aito-ai-text); background:var(--aito-ai-panel,#fff); }
.reel-cutter header { display:flex; justify-content:space-between; align-items:center; gap:12px; }
.reel-cutter h2,.reel-cutter h3,.reel-cutter p { margin:0; line-height:1.3; }
.reel-cutter h2 { font-size:1.35rem; font-weight:750; }.reel-cutter h3 { font-size:1rem; font-weight:700; }
.reel-cutter header p,.reel-cutter__cuts span { color:var(--aito-ai-muted); font-size:.85rem; }
.reel-cutter__player { width:100%; height:clamp(165px,27vh,320px); flex:none; background:#101217; border-radius:10px; }
.reel-cutter__analysis { display:grid; gap:5px; padding:12px; border:1px solid var(--aito-ai-line); border-radius:10px; }
.reel-cutter__analysis p { white-space:pre-wrap; overflow-wrap:anywhere; max-height:180px; overflow:auto; }
.reel-cutter__timeline { position:relative; border-radius:7px; background:#233842; height:46px; padding:0 12px; flex:none; }
.reel-cutter__film { position:absolute; inset:0; display:flex; overflow:hidden; border-radius:inherit; opacity:.75; }
.reel-cutter__film img { width:12.5%; object-fit:cover; }.reel-cutter__timeline .q-slider { height:46px; width:100%; }
.reel-cutter label { display:grid; gap:4px; font-size:.86rem; font-weight:650; }
.reel-cutter input { min-width:0; width:100%; border:1px solid var(--aito-ai-line,#839a97); background:var(--aito-ai-bg,#fff); color:inherit; padding:8px 10px; border-radius:7px; }
.reel-cutter__controls { display:grid; grid-template-columns:1fr 1fr auto; align-items:end; gap:10px; }
.reel-cutter__controls button { min-height:36px; }.reel-cutter__cuts { display:grid; gap:6px; }
.reel-cutter__cuts button { width:100%; display:flex; align-items:center; gap:8px; padding:10px; border:1px solid var(--aito-ai-line,#839a97); border-radius:8px; background:transparent; color:inherit; cursor:pointer; text-align:left; }
.reel-cutter__cuts strong { flex:1; overflow-wrap:anywhere; }.reel-cutter__cuts video { display:block; max-height:180px; width:100%; background:#101217; border-radius:8px; }.reel-cutter__error { padding:8px 12px; border-left:3px solid #bc623f; }
</style>
