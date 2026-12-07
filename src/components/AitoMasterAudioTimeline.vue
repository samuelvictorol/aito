<script setup>
import { computed } from 'vue'
import { maxMasterAudioTracks } from 'src/services/aitoiaMasterEdit'
const props = defineProps({ timeline: { type: Object, required: true }, tracks: { type: Array, default: () => [] }, selectedId: String,
  playhead: { type: Number, default: 0 }, disabled: Boolean })
const emit = defineEmits(['add', 'update', 'remove', 'seek'])
const sceneFor = id => props.timeline.segments.find(entry => entry.scene.id === id)
const total = computed(() => Math.max(.1, props.timeline.duration))
function span(track) {
  const scene = sceneFor(track.sceneId)
  const start = Math.min(total.value, (scene?.start || 0) + track.position)
  const end = Math.max(start, Math.min(scene?.end ?? total.value, start + track.duration - track.offset))
  return { left: (100 * start / total.value) + '%', width: (100 * (end - start) / total.value) + '%' }
}
const visibleTracks = computed(() => props.tracks.filter(track => !track.sceneId || sceneFor(track.sceneId)))
const sceneLabel = id => id ? 'Cena ' + (props.timeline.segments.findIndex(segment => segment.scene.id === id) + 1) : 'Master'
const maximum = track => Math.max(0, track.sceneId ? (sceneFor(track.sceneId)?.end || 0) - (sceneFor(track.sceneId)?.start || 0) - .1 : total.value - .1)
let drag
function startDrag(event, track) {
  if (props.disabled) return
  event.stopPropagation()
  const railWidth = event.currentTarget.parentElement.clientWidth
  if (!railWidth) return
  event.currentTarget.setPointerCapture(event.pointerId)
  drag = { id: track.id, x: event.clientX, position: track.position, pointer: event.pointerId, railWidth }
}
function moveDrag(event, track) {
  if (props.disabled || drag?.id !== track.id || drag?.pointer !== event.pointerId) return
  const position = Math.min(maximum(track), Math.max(0, drag.position + (event.clientX - drag.x) / drag.railWidth * total.value))
  emit('update', track.id, { position: Math.round(position * 100) / 100 })
}
function seek(event) {
  const bounds = event.currentTarget.getBoundingClientRect()
  emit('seek', Math.max(0, Math.min(total.value, (event.clientX - bounds.left) / bounds.width * total.value)))
}
</script>
<template>
  <section class="audio-timeline" aria-label="Linha do tempo de áudio">
    <div class="audio-timeline__toolbar">
      <strong><q-icon name="mdi-waveform" size="20px" /> Faixas de áudio</strong>
      <q-btn no-caps dense flat icon="mdi-music-note-plus" label="Áudio master" :disable="disabled || tracks.length >= maxMasterAudioTracks" @click="emit('add', null)" />
      <q-btn no-caps dense flat icon="mdi-music-note-plus" label="Áudio da cena" :disable="disabled || !selectedId || tracks.length >= maxMasterAudioTracks" @click="emit('add', selectedId)" />
    </div>
    <div class="audio-timeline__track" role="slider" tabindex="0" aria-label="Posição na linha do tempo" :aria-valuemin="0" :aria-valuemax="total" :aria-valuenow="playhead"
      @click="seek" @keydown.left.prevent="emit('seek', Math.max(0, playhead - .1))" @keydown.right.prevent="emit('seek', Math.min(total, playhead + .1))">
      <div v-for="({ scene, start, end }, index) in timeline.segments" :key="scene.id" class="audio-timeline__scene" :style="{ width: ((end - start) / total * 100) + '%' }" :class="{ 'is-selected': scene.id === selectedId }" :title="scene.heading || 'Cena ' + (index + 1)">Cena {{ index + 1 }}</div>
      <span class="audio-timeline__head" :style="{ left: 100 * playhead / total + '%' }" />
    </div>
    <div v-for="track in visibleTracks" :key="track.id" class="audio-timeline__item">
      <div class="audio-timeline__rail">
        <button type="button" class="audio-timeline__clip" :style="span(track)" :class="{ 'is-muted': track.muted }" :aria-label="'Arrastar ' + track.title"
          :disabled="disabled" @pointerdown="startDrag($event, track)" @pointermove="moveDrag($event, track)" @pointerup="drag = null" @pointercancel="drag = null" @lostpointercapture="drag = null">
          <q-icon name="mdi-waveform" /> {{ track.title || 'Áudio' }}
        </button>
        <span class="audio-timeline__head" :style="{ left: 100 * playhead / total + '%' }" />
      </div>
      <div class="audio-timeline__controls">
        <small :title="track.title">{{ sceneLabel(track.sceneId) }} · {{ track.title }}</small>
        <label>Início (s)<input :value="track.position" type="number" min="0" :max="maximum(track)" step=".1" :disabled="disabled" @change="emit('update', track.id, { position: Math.max(0, Math.min(maximum(track), Number($event.target.value) || 0)) })" /></label>
        <label>Corte áudio (s)<input :value="track.offset" type="number" min="0" :max="Math.max(0, track.duration - .1)" step=".1" :disabled="disabled" @change="emit('update', track.id, { offset: Math.min(track.duration, Math.max(0, Number($event.target.value) || 0)) })" /></label>
        <label>Volume {{ Math.round(track.volume * 100) }}%<input type="range" min="0" max="1" step=".05" :value="track.volume" :disabled="disabled" @input="emit('update', track.id, { volume: Number($event.target.value) })" /></label>
        <q-btn dense flat round :icon="track.muted ? 'mdi-volume-off' : 'mdi-volume-high'" :aria-label="track.muted ? 'Ativar áudio' : 'Silenciar áudio'" :disable="disabled" @click="emit('update', track.id, { muted: !track.muted })" />
        <q-btn dense flat round icon="mdi-delete-outline" aria-label="Remover faixa" :disable="disabled" @click="emit('remove', track.id)" />
      </div>
    </div>
    <p v-if="!visibleTracks.length" class="audio-timeline__hint">Adicione uma trilha e arraste-a para sincronizar com as cenas. Faixas da cena acompanham a posição dela.</p>
  </section>
</template>
<style scoped>
.audio-timeline { display:grid; gap:.5rem; min-width:0; padding:.65rem; border:1px solid var(--aito-ai-line); border-radius:12px; background:var(--aito-ai-panel); }
.audio-timeline__toolbar { display:flex; align-items:center; gap:.35rem; flex-wrap:wrap; }
.audio-timeline__toolbar strong { margin-right:auto; }
.audio-timeline__track,.audio-timeline__rail { position:relative; display:flex; height:30px; min-width:0; border-radius:6px; background:var(--aito-ai-line); overflow:hidden; }
.audio-timeline__scene { min-width:0; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; padding:.25rem; background:var(--aito-ai-panel); border-right:1px solid var(--aito-ai-line); }
.audio-timeline__scene.is-selected { background:var(--aito-ai-accent-soft); color:var(--aito-ai-accent); }
.audio-timeline__head { position:absolute; inset-block:0; width:2px; background:var(--aito-ai-accent-strong); z-index:2; pointer-events:none; }
.audio-timeline__clip { position:absolute; height:100%; min-width:8px; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; border:1px solid var(--aito-ai-purple); background:color-mix(in srgb, var(--aito-ai-panel) 69%, var(--aito-ai-purple) 31%); color:var(--aito-ai-text); border-radius:6px; cursor:grab; touch-action:none; text-align:left; }
.audio-timeline__clip:active { cursor:grabbing; }
.audio-timeline__clip.is-muted { opacity:.5; }
.audio-timeline__controls { display:flex; flex-wrap:wrap; align-items:center; gap:.4rem; font-size:.75rem; }
.audio-timeline__controls small { flex:1 1 120px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.audio-timeline__controls label { display:grid; min-width:70px; flex:0 1 85px; }
.audio-timeline__controls input { width:100%; min-width:0; padding:.25rem; }
.audio-timeline__hint { font-size:.78rem; margin:0; opacity:.8; }
</style>
