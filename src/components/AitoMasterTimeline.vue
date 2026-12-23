<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AitoMasterFilmstrip from './AitoMasterFilmstrip.vue'
import { fitMasterScale, masterClock, masterLayout, masterTicks, minScale, maxScale } from '../services/aitoiaMasterTimeline.js'
import { maxStudioScenes } from '../services/aitoiaVideo.js'

const props = defineProps({
  timeline: { type: Object, required: true },
  playhead: { type: Number, required: true },
  selectedId: String,
  playing: Boolean,
  disabled: Boolean,
  tracks: { type: Array, default: () => [] },
  unavailable: { type: Function, required: true },
})
const emit = defineEmits(['seek', 'add', 'move', 'import', 'audio', 'pause'])
const viewport = ref(null)
const scale = ref(48)
const automaticZoom = ref(true)
const layout = computed(() => masterLayout(props.timeline, scale.value))
const ticks = computed(() => masterTicks(props.timeline.duration, scale.value))
const head = computed(() => layout.value.pixelAt(props.playhead))
const dragId = ref('')
const dropTarget = ref('')
const name = (scene, index) => scene.heading || scene.fileStem || (scene.kind === 'transition' ? 'Transição' : 'Cena ' + (index + 1))
const widthOf = track => layout.value.pixelAt(track.position + track.duration) - layout.value.pixelAt(track.position)
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
const offsetX = clientX => clientX - viewport.value.getBoundingClientRect().left
const timeAt = x => layout.value.timeAt(viewport.value.scrollLeft + x - 12)
function zoom(value, x, time) {
  const el = viewport.value
  if (!el) return
  automaticZoom.value = false
  // Button zoom follows the marker. Pinch and wheel keep the time under the fingers.
  if (x == null) x = clamp(head.value + 12 - el.scrollLeft, 0, el.clientWidth)
  const anchor = time ?? timeAt(x)
  scale.value = clamp(value, minScale, maxScale)
  nextTick(() => { el.scrollLeft = layout.value.pixelAt(anchor) + 12 - x })
}
function fit() {
  zoom(fitMasterScale(props.timeline, viewport.value.clientWidth - 88), 12, 0)
}
let resizeObserver
function sizeTimeline() {
  if (!viewport.value || !automaticZoom.value || !props.timeline.duration) return
  scale.value = Math.min(64, fitMasterScale(props.timeline, viewport.value.clientWidth - 88))
  nextTick(follow)
}
onMounted(() => {
  sizeTimeline()
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(sizeTimeline)
    resizeObserver.observe(viewport.value)
  }
})
onBeforeUnmount(() => resizeObserver?.disconnect())
watch(() => props.timeline.duration, duration => {
  if (!duration) automaticZoom.value = true
  sizeTimeline()
}, { flush: 'post' })
function wheel(event) {
  if (props.disabled || !props.timeline.duration || !(event.ctrlKey || event.metaKey)) return
  event.preventDefault()
  zoom(scale.value * Math.exp(-event.deltaY * .006), offsetX(event.clientX))
}
function scrub(time) {
  if (!props.disabled && props.timeline.duration) emit('seek', clamp(time, 0, props.timeline.duration))
}
function select(event, clip) {
  const local = event.detail ? timeAt(offsetX(event.clientX)) : clip.start
  scrub(clamp(local, clip.start, clip.end - .001))
}
const pointers = new Map()
let gesture, ignoreClick = false
function pinch() {
  const [a, b] = pointers.values()
  return { span: Math.max(8, Math.hypot(a.x - b.x, a.y - b.y)), center: (a.x + b.x) / 2 }
}
function begin(event) {
  if (props.disabled || !props.timeline.duration || event.button !== 0) return
  if (event.target.closest('.track__join, .track__add')) { ignoreClick = false; return }
  const ruler = event.target.closest('.track__ruler')
  if (event.pointerType === 'mouse' && !ruler) { ignoreClick = false; return }
  if (pointers.size >= 2) return
  const x = offsetX(event.clientX)
  pointers.set(event.pointerId, { x, y: event.clientY })
  // Capture on the original button so taps still work on touch devices.
  event.target.setPointerCapture(event.pointerId)
  if (pointers.size === 2) {
    const { span, center } = pinch()
    gesture = { kind: 'pinch', span, scale: scale.value, anchor: timeAt(center) }
    ignoreClick = true
    return
  }
  ignoreClick = false
  if (props.playing) emit('pause')
  gesture = { kind: ruler ? 'scrub' : 'pan', x, scroll: viewport.value.scrollLeft }
  if (ruler && event.pointerType === 'mouse') scrub(timeAt(x))
}
function move(event) {
  if (!pointers.has(event.pointerId) || !gesture || props.disabled) return
  const x = offsetX(event.clientX)
  pointers.set(event.pointerId, { x, y: event.clientY })
  if (gesture.kind === 'pinch') {
    const { center, span } = pinch()
    zoom(gesture.scale * span / gesture.span, center, gesture.anchor)
  } else if (gesture.kind === 'scrub') {
    scrub(timeAt(x))
  } else if (Math.abs(x - gesture.x) > 5 || ignoreClick) {
    ignoreClick = true
    viewport.value.scrollLeft = gesture.scroll + gesture.x - x
  }
}
function finish(event) {
  if (!pointers.delete(event.pointerId)) return
  if (gesture?.kind === 'scrub' && event.type === 'pointerup') scrub(timeAt(offsetX(event.clientX)))
  gesture = null
}
function guardClick(event) {
  if (ignoreClick && event.detail) { event.stopPropagation(); event.preventDefault() }
  ignoreClick = false
}
function dragStart(event, id) {
  if (pointers.size) { event.preventDefault(); return }
  dragId.value = id
  event.dataTransfer.setData('text/plain', id)
  event.dataTransfer.effectAllowed = 'move'
}
function dragEnd() { dragId.value = ''; dropTarget.value = '' }
function drop(event) {
  if (!props.disabled) {
    const target = event.target.closest('.track__clip')?.dataset.sceneId
    if (dragId.value && target) emit('move', dragId.value, target)
    else if (event.dataTransfer.files.length) emit('import', event.dataTransfer.files[0])
  }
  dragEnd()
}
function follow() {
  const el = viewport.value
  if (!el || pointers.size) return
  const x = head.value + 12
  if (x < el.scrollLeft + 8 || x > el.scrollLeft + el.clientWidth - 30)
    el.scrollLeft = Math.max(0, x - el.clientWidth * .3)
}
watch([head, () => props.selectedId], follow, { flush: 'post' })
</script>

<template>
  <section class="track" aria-label="Linha do tempo">
    <div class="track__tools">
      <slot name="transport" />
      <div v-if="timeline.duration" class="track__zoom">
        <button type="button" aria-label="Diminuir zoom da linha do tempo" :disabled="scale <= minScale" @click="zoom(scale / 1.5)"><q-icon name="mdi-minus" /></button>
        <input type="range" aria-label="Zoom da linha do tempo" :min="minScale" :max="maxScale" step="any" :value="scale" @input="zoom(Number($event.target.value))" />
        <button type="button" aria-label="Aumentar zoom da linha do tempo" :disabled="scale >= maxScale" @click="zoom(scale * 1.5)"><q-icon name="mdi-plus" /></button>
        <button type="button" aria-label="Ajustar à largura" @click="fit"><q-icon name="mdi-fit-to-screen-outline" /><q-tooltip>Ajustar à largura</q-tooltip></button>
      </div>
    </div>
    <div ref="viewport" class="track__viewport" @wheel="wheel" @pointerdown="begin" @pointermove="move" @pointerup="finish"
      @pointercancel="finish" @lostpointercapture="finish" @click.capture="guardClick" @dragover.prevent @drop.prevent="drop">
      <div v-if="timeline.duration" class="track__sheet" :style="{ width: (layout.width + 64) + 'px' }">
        <div class="track__ruler" role="slider" tabindex="0" aria-label="Posição na linha do tempo" :aria-valuemin="0"
          :aria-valuemax="timeline.duration" :aria-valuenow="playhead" :aria-valuetext="masterClock(playhead, 2)"
          @keydown.left.prevent="scrub(playhead - .1)" @keydown.right.prevent="scrub(playhead + .1)"
          @keydown.home.prevent="scrub(0)" @keydown.end.prevent="scrub(timeline.duration)">
          <span v-for="tick in ticks" :key="tick.time" :class="{ major: tick.major }" :style="{ left: layout.pixelAt(tick.time) + 'px' }">
            {{ tick.major ? masterClock(tick.time, tick.time % 1 ? 2 : 0) : '' }}
          </span>
        </div>
        <div class="track__clips">
          <template v-for="(clip, index) in layout.clips" :key="clip.scene.id">
            <button class="track__clip" type="button" :data-scene-id="clip.scene.id" :style="{ width: clip.width + 'px' }" :aria-pressed="selectedId === clip.scene.id"
              :aria-label="name(clip.scene, index) + ', ' + masterClock(clip.start, 2) + ' a ' + masterClock(clip.end, 2)"
              :disabled="disabled" :draggable="!disabled" :class="{ 'is-target': dropTarget === clip.scene.id && dragId && dragId !== dropTarget }"
              @dragstart="dragStart($event, clip.scene.id)" @dragenter.prevent="dropTarget = clip.scene.id" @dragover.prevent @dragend="dragEnd"
              @click="select($event, clip)">
              <AitoMasterFilmstrip v-if="!unavailable(clip.scene)" :scene="clip.scene" :width="clip.width" />
              <span class="track__label">{{ unavailable(clip.scene) ? 'Mídia indisponível' : name(clip.scene, index) }}</span>
              <small><q-icon v-if="clip.scene.muted || clip.scene.volume === 0" name="mdi-volume-off" />{{ +(clip.end - clip.start).toFixed(2) }} s</small>
              <span v-if="clip.scene.attribution" class="track__source">GIPHY · {{ clip.scene.attribution.creator }}</span>
            </button>
            <div v-if="index < layout.clips.length - 1" class="track__join" :style="{ left: (clip.left + clip.width) + 'px' }">
              <slot name="transition" :index="index" :scene="clip.scene" />
            </div>
          </template>
          <button type="button" class="track__add" aria-label="Adicionar à linha do tempo" :disabled="disabled || layout.clips.length >= maxStudioScenes" @click="emit('add')">
            <q-icon name="mdi-plus" size="24px" />
          </button>
        </div>
        <div v-for="track in tracks" :key="track.id" class="track__lane">
          <button type="button" :style="{ left: layout.pixelAt(track.position) + 'px', width: widthOf(track) + 'px' }"
            :disabled="disabled" :title="track.title" @click="emit('audio')"><q-icon name="mdi-waveform" /> {{ track.title }}</button>
        </div>
        <div class="track__head" :style="{ transform: 'translateX(' + head + 'px)' }" />
      </div>
      <button v-else type="button" :disabled="disabled" class="track__empty" @click="emit('add')">
        <q-icon name="mdi-plus" size="23px" /> Adicionar à linha do tempo
      </button>
    </div>
    <slot />
  </section>
</template>

<style scoped>
.track { min-width:0; color:#f7f9fb; background:#181b21; --mint:#85efd2; color-scheme:dark; container-type:inline-size; }
.track button { border:0; font:inherit; padding:0; cursor:pointer; color:inherit; background:none; }
.track button:disabled { cursor:default; opacity:.45; }
.track :focus-visible { outline:2px solid var(--mint); outline-offset:-2px; }
.track__tools, .track__zoom { display:flex; align-items:center; gap:6px; }
.track__tools { padding:4px 12px; background:#111317; }
.track__zoom { gap:1px; margin-left:auto; }
.track__zoom button { display:grid; place-items:center; width:34px; height:36px; font-size:19px; border-radius:8px; }
.track__zoom button:hover { background:#ffffff14; }
.track__zoom input { width:clamp(56px,8vw,120px); accent-color:var(--mint); cursor:pointer; }
.track__viewport { min-width:0; overflow:auto hidden; padding:0 12px 8px; overscroll-behavior-x:contain; touch-action:pan-y; scrollbar-width:thin; scrollbar-color:#626977 transparent; user-select:none; -webkit-user-select:none; }
.track__sheet { position:relative; min-width:100%; }
.track__ruler { height:32px; position:relative; cursor:ew-resize; touch-action:none; }
.track__ruler span { pointer-events:none; position:absolute; bottom:0; height:4px; line-height:1; font-size:10px; font-variant-numeric:tabular-nums; color:#bdc5d2; border-left:1px solid #656c79; }
.track__ruler .major { height:8px; padding-left:4px; line-height:0; border-color:#adb2bb; }
.track__clips { display:flex; align-items:center; position:relative; height:clamp(60px,8dvh,82px); touch-action:none; }
.track__clip { height:100%; flex:none; position:relative; isolation:isolate; text-align:left; overflow:hidden; border-radius:8px; background:#343941 !important; cursor:grab !important; }
.track__clip > * { pointer-events:none; }
.track__clip::after { content:''; position:absolute; inset:0; box-shadow:inset 0 0 0 2px #181b21; border-radius:inherit; background:linear-gradient(155deg,#0007,transparent 65%); }
.track__clip[aria-pressed=true]::after { box-shadow:inset 0 0 0 3px var(--mint); }
.track__clip.is-target::after { box-shadow:inset 0 0 0 3px #ffcd78; }
.track__clip :is(.track__label,small,.track__source) { position:absolute; z-index:1; left:6px; max-width:calc(100% - 12px); border-radius:4px; background:#080a10ad; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; padding:2px 5px; font-size:11px; line-height:1.25; font-weight:600; }
.track__label { top:6px; }
.track__clip small { bottom:6px; }
.track__clip .track__source { bottom:6px; left:65px; max-width:calc(100% - 72px); }
.track__join { position:absolute; z-index:2; transform:translateX(-50%); }
.track__head { position:absolute; width:2px; left:-1px; top:4px; bottom:-4px; border-radius:2px; z-index:3; background:white; box-shadow:0 1px 4px #000a; pointer-events:none; }
.track__head::before { content:''; position:absolute; width:12px; height:12px; left:-5px; background:white; clip-path:polygon(0 0,100% 0,100% 60%,50% 100%,0 60%); }
.track__lane { position:relative; height:28px; margin-top:4px; }
.track__lane button { position:absolute; border-radius:6px; padding:4px 8px; text-align:left; text-overflow:ellipsis; white-space:nowrap; overflow:hidden; background:#55458d; font-size:12px; }
.track__clips .track__add { margin-left:10px; border-radius:12px; width:42px; height:42px; color:#0d2332; background:var(--mint); }
.track__empty { width:100%; display:flex; align-items:center; justify-content:center; gap:8px; min-height:58px; margin-top:8px; border-radius:10px; border:1px dashed #636b74 !important; color:var(--mint) !important; font-weight:600 !important; font-size:13px !important; }
@container (max-width:640px) {
  .track__tools { padding:3px 6px; gap:3px; }
  .track__zoom input { display:none; }
  .track__zoom button { width:32px; height:38px; }
  .track__ruler { height:34px; }
}
@media (max-width:760px) and (max-height:680px) {
  .track__clips { height:52px; }
  .track__ruler { height:28px; }
}
</style>
