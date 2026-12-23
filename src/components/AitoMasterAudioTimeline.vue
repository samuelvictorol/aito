<script setup>
import { computed, ref } from 'vue'
import { masterAudioSpan, maxMasterAudioTracks, placeMasterAudio } from 'src/services/aitoiaMasterEdit'
import { masterAudioRows, masterClock } from 'src/services/aitoiaMasterTimeline'

const props = defineProps({
  timeline: { type: Object, required: true },
  layout: { type: Object, required: true },
  viewport: Object,
  tracks: { type: Array, required: true },
  sources: { type: Array, default: () => [] },
  selectedId: String,
  playhead: Number,
  disabled: Boolean,
  full: Boolean,
})
const emit = defineEmits(['add', 'update', 'remove', 'pause'])
const mixer = ref(false)
const activeId = ref(null)
const lanes = computed(() => masterAudioRows(props.tracks.flatMap(track => {
  const span = masterAudioSpan(track, props.timeline)
  return span ? [{ ...track, ...span }] : []
}), props.layout))
const active = computed(() => lanes.value.clips.find(clip => clip.id === activeId.value))
const sounds = computed(() => props.sources.filter(({ file }) =>
  file.type?.startsWith('audio/') || /\.(m4a|mp3|ogg|opus|wav|aac|flac)$/i.test(file.name)))
const sceneName = id => 'Cena ' + (1 + props.timeline.segments.findIndex(entry => entry.scene.id === id))
const target = computed(() => active.value?.sourceId || props.selectedId)
const silent = clip => clip.muted || !clip.volume
function mute(clip) {
  emit('update', clip.id, { muted: !silent(clip), volume: clip.volume || 1 })
}
function link(clip) {
  emit('update', clip.id, clip.sceneId
    ? placeMasterAudio(props.timeline, clip.start)
    : { sceneId: target.value, position: 0 })
}
function open(id = null) {
  if (props.disabled) return
  emit('pause')
  activeId.value = id
  mixer.value = true
}
function insert(sceneId = null, file = null) {
  mixer.value = false
  emit('add', sceneId, file)
}
defineExpose({ open })

// Keep a local draft on the original lane until release. Committing once
// prevents dozens of undo entries and cloud saves during a single drag.
const draft = ref(null)
let pointer, moved = false
function begin(event, clip) {
  if (props.disabled || pointer || event.button !== 0) return
  emit('pause')
  moved = false
  pointer = { id: event.pointerId, x: event.clientX, scroll: props.viewport.scrollLeft, clip }
  event.currentTarget.setPointerCapture(event.pointerId)
}
function move(event) {
  if (props.disabled || pointer?.id !== event.pointerId) return
  const { x, clip, scroll } = pointer
  if (!moved && Math.abs(event.clientX - x) < 5) return
  moved = true
  const viewport = props.viewport
  const box = viewport.getBoundingClientRect()
  if (event.clientX < box.left + 18) viewport.scrollLeft -= 12
  else if (event.clientX > box.right - 18) viewport.scrollLeft += 12
  const absolute = props.layout.timeAt(clip.left + event.clientX - x + viewport.scrollLeft - scroll)
  const placement = placeMasterAudio(props.timeline, absolute)
  const span = masterAudioSpan({ ...clip, ...placement }, props.timeline)
  const left = props.layout.pixelAt(span.start)
  draft.value = { id: clip.id, placement, left, width: Math.max(16, props.layout.pixelAt(span.end) - left) }
}
function finish(event) {
  if (pointer?.id !== event.pointerId) return
  if (!props.disabled && event.type === 'pointerup' && draft.value) {
    emit('update', draft.value.id, draft.value.placement)
  }
  pointer = null
  draft.value = null
}
function position(clip) {
  const item = draft.value?.id === clip.id ? draft.value : clip
  return { left: item.left + 'px', width: item.width + 'px', top: clip.row * 37 + 'px' }
}
</script>

<template>
  <section class="lanes" aria-label="Faixas de áudio" :style="{ height: Math.max(lanes.rows, 1) * 37 + 'px' }">
    <div v-for="clip in lanes.clips" :key="clip.id" class="lane" :style="position(clip)" data-audio-control
      :class="{ original: clip.sourceId, muted: silent(clip), moving: draft?.id === clip.id }">
      <button type="button" class="lane__clip" :title="clip.title + ' · Arraste para mover ou toque para editar'"
        :disabled="disabled" :aria-label="'Editar áudio ' + clip.title" @pointerdown="begin($event, clip)" @pointermove="move"
        @pointerup="finish" @pointercancel="finish" @lostpointercapture="finish" @click="!($event.detail && moved) && open(clip.id)">
        <q-icon :name="clip.sceneId ? 'mdi-link-variant' : 'mdi-waveform'" size="16px" />
        <span>{{ draft?.id === clip.id ? masterClock(draft.placement.position, 2) : clip.title }}</span>
      </button>
      <button v-if="clip.width >= 76" type="button" class="lane__mute" :disabled="disabled"
        :aria-label="(silent(clip) ? 'Ativar ' : 'Silenciar ') + clip.title" @click="mute(clip)">
        <q-icon :name="silent(clip) ? 'mdi-volume-off' : 'mdi-volume-high'" size="17px" />
      </button>
    </div>
    <button type="button" class="lanes__add" :style="{ left: lanes.rows ? (layout.width + 10) + 'px' : '0px' }"
      data-audio-control :disabled="disabled" aria-label="Adicionar áudio" @click="open()">
      <q-icon name="mdi-music-note-plus" size="19px" /> <span v-if="!lanes.rows">Adicionar áudio</span>
    </button>
  </section>

  <q-dialog v-model="mixer">
    <q-card class="mix" dark>
      <header>
        <q-btn v-if="active" flat round dense icon="mdi-arrow-left" aria-label="Todas as faixas" @click="activeId = null" />
        <q-icon v-else name="mdi-waveform" size="22px" />
        <strong>{{ active?.title || 'Faixas de áudio' }}</strong>
        <q-btn v-close-popup flat dense round icon="mdi-close" aria-label="Fechar" />
      </header>
      <div v-if="active" class="mix__body">
        <p>{{ active.sceneId ? 'Vinculado à ' + sceneName(active.sceneId) : 'Independente das cenas' }} · {{ masterClock(active.start, 2) }}</p>
        <div class="mix__actions">
          <q-btn no-caps outline :icon="active.sceneId ? 'mdi-link-variant-off' : 'mdi-link-variant'"
            :label="active.sceneId ? 'Desvincular' : 'Sincronizar com ' + sceneName(target)"
            :disable="disabled || (!active.sceneId && !target)" @click="link(active)" />
          <q-btn no-caps flat :icon="silent(active) ? 'mdi-volume-high' : 'mdi-volume-off'"
            :label="silent(active) ? 'Ativar som' : 'Silenciar'" :disable="disabled" @click="mute(active)" />
        </div>
        <label>Volume · {{ Math.round(active.volume * 100) }}%
          <input type="range" min="0" max="1" step=".01" :value="active.volume" :disabled="disabled"
            @change="emit('update', active.id, { volume: Number($event.target.value), muted: false })" />
        </label>
        <div class="mix__timing">
          <label>Início no vídeo (s)
            <input type="number" min="0" :max="timeline.duration" step=".01" :disabled="disabled" :value="Number(active.start.toFixed(2))"
              @change="emit('update', active.id, placeMasterAudio(timeline, Number($event.target.value)))" />
          </label>
          <label v-if="!active.sourceId">Corte do áudio (s)
            <input type="number" min="0" :max="Math.max(0, active.duration - .01)" step=".01" :value="active.offset" :disabled="disabled"
              @change="emit('update', active.id, { offset: Math.min(Number($event.target.value), active.duration - .01) })" />
          </label>
        </div>
        <p>Arraste a faixa ou ajuste o início para desvincular o áudio. Ao sincronizar, ele volta ao início da cena e acompanha os movimentos dela.</p>
        <q-btn v-if="!active.sourceId" no-caps flat color="red-3" icon="mdi-delete-outline" label="Remover faixa" :disable="disabled"
          @click="emit('remove', active.id); activeId = null" />
      </div>
      <div v-else class="mix__body">
        <p v-if="full">Você já adicionou {{ maxMasterAudioTracks }} faixas. Remova uma para importar outro áudio.</p>
        <template v-else>
          <p>Adicione uma narração, música ou efeito na posição atual do vídeo ({{ masterClock(playhead, 2) }}).</p>
          <div class="mix__actions">
            <q-btn no-caps unelevated color="teal-3" text-color="dark" icon="mdi-music-note-plus"
              label="Áudio master" :disable="disabled" @click="insert()" />
            <q-btn no-caps outline icon="mdi-link-variant" label="Áudio da cena" :disable="disabled || !selectedId" @click="insert(selectedId)" />
          </div>
          <details v-if="sounds.length">
            <summary>Usar som do projeto</summary>
            <button v-for="item in sounds" :key="item.id" type="button" :disabled="disabled" @click="insert(null, item.file)">
              <q-icon name="mdi-plus" /> {{ item.title }}
            </button>
          </details>
        </template>
        <div v-if="lanes.rows" class="mix__list">
          <button v-for="clip in lanes.clips" :key="clip.id" type="button" @click="activeId = clip.id">
            <q-icon :name="silent(clip) ? 'mdi-volume-off' : clip.sceneId ? 'mdi-link-variant' : 'mdi-waveform'" size="19px" />
            <span>{{ clip.title }}</span><small>{{ masterClock(clip.start, 2) }}</small>
            <q-icon name="mdi-chevron-right" />
          </button>
        </div>
      </div>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.lanes { margin-top:4px; position:relative; max-height:148px; overflow:auto; scrollbar-width:thin; scrollbar-color:#626977 transparent; }
.lane,.lanes__add { position:absolute; display:flex; align-items:center; height:34px; color:#f8faff; font-size:12px; line-height:1.1; border-radius:7px; }
.lane { background:#6248a6; box-shadow:inset 0 0 0 1px #11151e; overflow:hidden; }
.lane.original { background:#175d59; }
.lane.muted { background:#414750; color:#d6dbe1; }
.lane.moving { z-index:2; box-shadow:inset 0 0 0 2px #94f6d9; cursor:grabbing; }
.lane button,.lanes__add { padding:0; color:inherit; font:inherit; border:0; cursor:pointer; background:transparent; }
.lane button { display:flex; justify-content:center; align-items:center; height:100%; }
.lane .lane__clip { cursor:grab; gap:5px; min-width:0; flex:1; touch-action:pan-y; }
.lane__clip:active { cursor:grabbing; }
.lane__clip span,.mix header strong,.mix__list span { flex:1; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; text-align:left; }
.lane__clip .q-icon { margin-left:6px; }
.lane .lane__mute { width:34px; background:#0a172022; }
.lanes__add { padding:0 11px; background:#2b373d; color:#85efd2; gap:5px; font-size:12px; }
.mix { width:430px; max-width:94vw; background:#191d23; color:#eff5fa; border-radius:18px; color-scheme:dark; }
.mix header,.mix__actions,.mix__timing,.mix__list button,.mix details button { display:flex; align-items:center; gap:10px; }
.mix header { position:sticky; top:0; padding:12px 16px; background:#222831; font-size:16px; z-index:1; }
.mix__body { padding:18px; display:grid; gap:16px; grid-template-columns:minmax(0,1fr); }
.mix__body p { margin:0; color:#c4cedb; font-size:13px; }
.mix__actions { flex-wrap:wrap; }
.mix__actions > * { flex:auto; }
.mix__body label { min-width:0; flex:1; display:grid; gap:7px; font-size:13px; }
.mix__body input { accent-color:#85efd2; width:100%; min-width:0; }
.mix__body input[type=number] { border:1px solid #59616c; background:#222831; border-radius:9px; color:white; font-size:16px; padding:8px; }
.mix summary { color:#85efd2; cursor:pointer; }
.mix__list button,.mix details button { color:inherit; text-align:left; width:100%; padding:12px 4px; border:0; border-bottom:1px solid #ffffff1a; background:none; cursor:pointer; overflow-wrap:anywhere; }
.mix__list button:hover,.mix details button:hover { color:#85efd2; }
@media (max-height:700px) { .lanes { max-height:74px; } }
</style>
