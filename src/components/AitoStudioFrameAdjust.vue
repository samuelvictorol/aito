<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { studioCropRect } from 'src/services/aitoiaMasterEdit.js'
import { videoFormats } from 'src/services/aitoiaVideo.js'
const props = defineProps({ source: { type: File, required: true }, initialFormat: String, busy: Boolean, error: String })
const emit = defineEmits(['close', 'save'])
const url = URL.createObjectURL(props.source)
const video = ref(null)
const canvas = ref(null)
const width = ref(0), height = ref(0)
const length = ref(0), previewTime = ref(0)
const formatId = ref(props.initialFormat || 'original')
const zoom = ref(1), centerX = ref(.5), centerY = ref(.5)
const failure = ref('')
const selectedFormat = computed(() => videoFormats.find(item => item.id === formatId.value))
const ratio = computed(() => selectedFormat.value ? selectedFormat.value.width / selectedFormat.value.height : width.value / height.value)
const crop = computed(() => studioCropRect(width.value, height.value, ratio.value, zoom.value, centerX.value, centerY.value))
const canvasSize = computed(() => ({ width: Math.round(640 * Math.min(1, ratio.value || 1)), height: Math.round(640 * Math.min(1, 1 / (ratio.value || 1))) }))
function ready() {
  width.value = video.value.videoWidth
  height.value = video.value.videoHeight
  length.value = Number.isFinite(video.value.duration) ? video.value.duration : 0
  if (!Number.isFinite(video.value.duration) || !width.value || !height.value) failure.value = 'Não foi possível abrir esse vídeo.'
}
function draw() {
  if (!canvas.value || !video.value || !crop.value || video.value.readyState < 2) return
  const { x, y, width: w, height: h } = crop.value
  canvas.value.getContext('2d')?.drawImage(video.value, x * width.value, y * height.value, w * width.value, h * height.value, 0, 0, canvas.value.width, canvas.value.height)
}
watch([crop, canvasSize], draw, { flush: 'post' })
const pointers = new Map()
function pointerDown(event) {
  if (props.busy) return
  event.currentTarget.setPointerCapture(event.pointerId)
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
}
function pointerMove(event) {
  const previous = pointers.get(event.pointerId)
  if (!previous || props.busy || !crop.value) return
  const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1]
  const rect = event.currentTarget.getBoundingClientRect()
  const oldCrop = crop.value
  if (other) {
    const from = Math.hypot(previous.x - other.x, previous.y - other.y)
    const to = Math.hypot(event.clientX - other.x, event.clientY - other.y)
    if (from > 0) zoom.value = Math.max(1, Math.min(4, zoom.value * to / from))
  } else {
    centerX.value = Math.max(oldCrop.width / 2, Math.min(1 - oldCrop.width / 2, centerX.value - (event.clientX - previous.x) / rect.width * oldCrop.width))
    centerY.value = Math.max(oldCrop.height / 2, Math.min(1 - oldCrop.height / 2, centerY.value - (event.clientY - previous.y) / rect.height * oldCrop.height))
  }
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
}
function close() { if (!props.busy) emit('close') }
function previewAt(time) { if (video.value && length.value) video.value.currentTime = Math.min(time, Math.max(0, length.value - .001)) }
onBeforeUnmount(() => URL.revokeObjectURL(url))
</script>

<template>
  <q-dialog :model-value="true" :persistent="busy" @update:model-value="value => { if (!value) close() }">
    <q-card class="aito-ai-theme frame-adjust">
      <q-card-section class="row items-center justify-between">
        <div class="text-h6">Ajustar MP4</div><q-btn icon="mdi-close" flat round :disable="busy" aria-label="Fechar" @click="close" />
      </q-card-section>
      <q-card-section class="frame-adjust__body">
        <p>Enquadre o vídeo com zoom ou pinça e arraste para ajustar a posição. A duração e o áudio originais serão mantidos.</p>
        <video ref="video" :src="url" playsinline muted preload="auto" hidden @loadeddata="ready(); draw()" @seeked="draw" @error="failure = 'Não foi possível abrir esse vídeo.'" />
        <div class="frame-adjust__viewport"><canvas ref="canvas" :width="canvasSize.width" :height="canvasSize.height" aria-label="Prévia do enquadramento"
          @pointerdown="pointerDown" @pointermove="pointerMove" @pointerup="pointers.delete($event.pointerId)" @pointercancel="pointers.delete($event.pointerId)" @lostpointercapture="pointers.delete($event.pointerId)" /></div>
        <label v-if="length">Quadro de prévia · {{ previewTime.toFixed(1) }} s / {{ length.toFixed(1) }} s <q-slider v-model="previewTime" :min="0" :max="length" :step=".1" :disable="busy" @update:model-value="previewAt" /></label>
        <q-select v-model="formatId" outlined dense emit-value map-options :disable="busy" label="Formato" :options="[{ label: 'Original', value: 'original' }, ...videoFormats.map(item => ({ label: item.title + ' ' + item.label, value: item.id }))]" />
        <label>Zoom · {{ zoom.toFixed(2) }}×<q-slider v-model="zoom" :min="1" :max="4" :step=".05" :disable="busy" /></label>
        <label>Posição horizontal<q-slider v-model="centerX" :min="0" :max="1" :step=".01" :disable="busy" /></label>
        <label>Posição vertical<q-slider v-model="centerY" :min="0" :max="1" :step=".01" :disable="busy" /></label>
        <p v-if="failure || error" role="alert" class="text-negative">{{ failure || error }}</p>
      </q-card-section>
      <q-card-actions align="right"><q-btn flat no-caps label="Cancelar" :disable="busy" @click="close" /><q-btn no-caps unelevated color="teal-8" icon="mdi-crop" label="Salvar vídeo ajustado" :loading="busy" :disable="!crop || !!failure" @click="emit('save', { crop, formatId })" /></q-card-actions>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.frame-adjust { width: min(620px, 94vw); max-width: 94vw; max-height: 94dvh; overflow-y: auto; border-radius: 18px; background: var(--aito-ai-panel, white); color: var(--aito-ai-text, #132522); }
.frame-adjust__body { display:grid; gap:.55rem; }
.frame-adjust__viewport { display:flex; justify-content:center; background:#121719; border-radius:12px; overflow:hidden; }
.frame-adjust__viewport canvas { display:block; width:auto; height:auto; max-width:100%; max-height:44dvh; touch-action:none; cursor:grab; }
.frame-adjust__viewport canvas:active { cursor:grabbing; }
.frame-adjust__body p { margin:0; }
</style>
