<script setup>
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'

const props = defineProps({ sources: { type: Array, default: () => [] }, signedIn: Boolean, disabled: Boolean })
const emit = defineEmits(['crop', 'login'])
const input = ref(null), stage = ref(null), original = ref(null), preview = ref(null)
const bitmap = shallowRef(null), sourceId = ref(''), name = ref('')
const busy = ref(false), loading = ref(false), error = ref('')
const selection = ref({ x: 0, y: 0, w: 1, h: 1 })
const ratios = { free: 0, '1:1': 1, '4:5': 4 / 5, '9:16': 9 / 16, '16:9': 16 / 9 }
const ratio = ref('free')
const formats = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
const available = computed(() => props.sources.filter(item => formats.includes(item.file?.type)))
const locked = computed(() => props.disabled || busy.value || loading.value)
const stageStyle = computed(() => {
  if (!bitmap.value) return {}
  const { width, height } = bitmap.value
  return { width: `min(100%, ${width}px, ${50 * width / height}vh)`, aspectRatio: width + ' / ' + height }
})
const overlay = computed(() => {
  if (!bitmap.value) return {}
  const { x, y, w, h } = selection.value
  return { left: x / bitmap.value.width * 100 + '%', top: y / bitmap.value.height * 100 + '%',
    width: w / bitmap.value.width * 100 + '%', height: h / bitmap.value.height * 100 + '%' }
})
let revision = 0, drag
const limit = (num, min, max) => Math.max(min, Math.min(max, Math.round(num)))
const fileName = computed(() => (name.value.replace(/\.[^.]+$/, '').replace(/[<>:"/\\|?*]/g, '').trim() || 'imagem') + '-recorte.png')
function fitCanvas(canvas, x, y, w, h, maxSide) {
  if (!canvas || !bitmap.value) return
  const scale = Math.min(1, maxSide / Math.max(w, h))
  canvas.width = Math.max(1, Math.round(w * scale))
  canvas.height = Math.max(1, Math.round(h * scale))
  const context = canvas.getContext('2d')
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap.value, x, y, w, h, 0, 0, canvas.width, canvas.height)
}
function center() {
  if (!bitmap.value) return
  const { width, height } = bitmap.value
  const aspect = ratios[ratio.value] || width / height
  const w = Math.max(1, Math.round(Math.min(width, height * aspect)))
  const h = limit(w / aspect, 1, height)
  selection.value = { x: Math.floor((width - w) / 2), y: Math.floor((height - h) / 2), w, h }
}
function edit(field, value) {
  if (locked.value || !bitmap.value || value === '' || !Number.isFinite(Number(value))) return
  const next = { ...selection.value }, { width, height } = bitmap.value
  const aspect = ratios[ratio.value]
  if (field === 'x') next.x = limit(+value, 0, width - next.w)
  if (field === 'y') next.y = limit(+value, 0, height - next.h)
  if (field === 'w') {
    next.w = limit(+value, 1, Math.min(width - next.x, aspect ? (height - next.y) * aspect : width))
    if (aspect) next.h = limit(next.w / aspect, 1, height - next.y)
  }
  if (field === 'h') {
    next.h = limit(+value, 1, Math.min(height - next.y, aspect ? (width - next.x) / aspect : height))
    if (aspect) next.w = limit(next.h * aspect, 1, width - next.x)
  }
  selection.value = next
}
function numberChanged(event, field) {
  edit(field, event.target.value)
  event.target.value = selection.value[field]
}
function point(event) {
  const bounds = stage.value.getBoundingClientRect()
  return { x: (event.clientX - bounds.left) / bounds.width * bitmap.value.width,
    y: (event.clientY - bounds.top) / bounds.height * bitmap.value.height }
}
function begin(event) {
  if (event.button !== 0 || !bitmap.value || locked.value || drag) return
  const handle = event.target.closest('[data-resize]')
  const move = event.target.closest('.crop-box')
  const pos = point(event)
  drag = { id: event.pointerId, kind: handle ? 'resize' : move ? 'move' : 'draw', pos, start: { ...selection.value } }
  stage.value.setPointerCapture(event.pointerId)
  if (drag.kind === 'draw') resizeAt(pos, pos)
}
function resizeAt(anchor, end) {
  const { width, height } = bitmap.value
  const x = limit(anchor.x, 0, width - 1), y = limit(anchor.y, 0, height - 1)
  const dx = end.x < x ? -1 : 1, dy = end.y < y ? -1 : 1
  const maxW = Math.max(1, dx < 0 ? x : width - x), maxH = Math.max(1, dy < 0 ? y : height - y)
  let w = limit(Math.abs(end.x - x), 1, maxW), h = limit(Math.abs(end.y - y), 1, maxH)
  if (ratios[ratio.value]) {
    const aspect = ratios[ratio.value]
    w = limit(Math.max(w, h * aspect), 1, Math.min(maxW, maxH * aspect))
    h = limit(w / aspect, 1, maxH)
  }
  selection.value = { x: dx < 0 ? Math.max(0, x - w) : x, y: dy < 0 ? Math.max(0, y - h) : y, w, h }
}
function movePointer(event) {
  if (drag?.id !== event.pointerId || locked.value) return
  const pos = point(event), s = drag.start
  if (drag.kind === 'move') {
    selection.value = { ...s, x: limit(s.x + pos.x - drag.pos.x, 0, bitmap.value.width - s.w),
      y: limit(s.y + pos.y - drag.pos.y, 0, bitmap.value.height - s.h) }
  } else if (drag.kind === 'resize') {
    resizeAt({ x: s.x, y: s.y }, { x: s.x + s.w + pos.x - drag.pos.x, y: s.y + s.h + pos.y - drag.pos.y })
  } else resizeAt(drag.pos, pos)
}
function stop(event) { if (drag?.id === event.pointerId) drag = null }
async function load(item) {
  if (!props.signedIn) { emit('login'); return }
  if (props.disabled || busy.value || !item?.file) return
  const ticket = ++revision
  error.value = ''; loading.value = true; drag = null
  let decoded
  try {
    if (!formats.includes(item.file.type) || item.file.size > 35 * 1024 * 1024) throw Error('Escolha uma imagem PNG, JPEG, WebP ou GIF de até 35 MB.')
    decoded = await createImageBitmap(item.file)
    if (ticket !== revision) return
    if (decoded.width * decoded.height > 32_000_000 || Math.max(decoded.width, decoded.height) > 16384) throw Error('Escolha uma imagem de até 32 megapixels e 16.384 px por lado.')
    bitmap.value?.close()
    bitmap.value = decoded; decoded = null
    sourceId.value = item.id || ''; name.value = item.title || item.file.name || 'imagem'
    center()
    await nextTick()
    if (ticket === revision) fitCanvas(original.value, 0, 0, bitmap.value.width, bitmap.value.height, 1200)
  } catch (cause) {
    if (ticket === revision) error.value = cause.name === 'InvalidStateError' ? 'Não foi possível abrir essa imagem.' : cause.message
  } finally { decoded?.close(); if (ticket === revision) loading.value = false }
}
function choose(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (file) void load({ file })
}
async function exportCrop(add) {
  if (!props.signedIn) { emit('login'); return }
  if (!bitmap.value || locked.value) return
  error.value = ''; busy.value = true
  const ticket = revision
  try {
    const { x, y, w, h } = selection.value
    const canvas = document.createElement('canvas')
    canvas.width = w; canvas.height = h
    canvas.getContext('2d').drawImage(bitmap.value, x, y, w, h, 0, 0, w, h)
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
    if (ticket !== revision) return
    if (!blob) throw Error('Não foi possível gerar o recorte.')
    const file = new File([blob], fileName.value, { type: 'image/png' })
    if (add) emit('crop', file, { width: w, height: h })
    else {
      const url = URL.createObjectURL(file), link = document.createElement('a')
      link.href = url; link.download = file.name; link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
  } catch (cause) { if (ticket === revision) error.value = cause.message }
  finally { if (ticket === revision) busy.value = false }
}
watch(ratio, center)
watch([bitmap, selection, preview], () => {
  if (bitmap.value) { const { x, y, w, h } = selection.value; fitCanvas(preview.value, x, y, w, h, 300) }
}, { flush: 'post' })
onBeforeUnmount(() => { ++revision; bitmap.value?.close() })
</script>

<template>
  <section class="crop-tool" aria-label="Editor de recorte de imagem">
    <div class="crop-sources">
      <q-btn outline no-caps icon="mdi-image-plus-outline" label="Escolher imagem" :disable="locked" :loading="loading" @click="signedIn ? input.click() : emit('login')" />
      <input ref="input" type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden @change="choose" />
      <label v-if="available.length">Imagens do projeto
        <select :value="sourceId" :disabled="locked" @change="load(available.find(item => item.id === $event.target.value))">
          <option value="">Escolher imagem do projeto…</option><option v-for="item in available" :key="item.id" :value="item.id">{{ item.title }}</option>
        </select>
      </label>
    </div>
    <template v-if="bitmap">
      <div class="crop-layout">
        <div class="crop-workarea"><div ref="stage" class="crop-stage" :style="stageStyle" @pointerdown="begin" @pointermove="movePointer" @pointerup="stop" @pointercancel="stop" @lostpointercapture="stop">
          <canvas ref="original" aria-label="Imagem original com área de recorte"></canvas>
          <div class="crop-box" :style="overlay"><span class="crop-guides"></span><span data-resize class="crop-handle"><q-icon name="mdi-resize-bottom-right" size="18px" /></span></div>
        </div></div>
        <div class="crop-details">
          <div class="crop-preview"><canvas ref="preview" aria-label="Prévia do recorte"></canvas></div>
          <strong>{{ selection.w }} × {{ selection.h }} px</strong>
          <label>Proporção<select v-model="ratio" :disabled="locked"><option v-for="(_, key) in ratios" :key="key" :value="key">{{ key === 'free' ? 'Livre' : key }}</option></select></label>
          <div class="crop-numbers">
            <label v-for="(caption, field) in { x: 'Esquerda', y: 'Topo', w: 'Largura', h: 'Altura' }" :key="field">{{ caption }} (px)
              <input type="number" :min="field === 'w' || field === 'h' ? 1 : 0" :max="field === 'w' || field === 'x' ? bitmap.width : bitmap.height"
                :value="selection[field]" :disabled="locked" @change="numberChanged($event, field)" />
            </label>
          </div>
        </div>
      </div>
      <p class="crop-hint">Arraste a seleção para mover o recorte. Use o canto inferior direito para ajustar o tamanho.</p>
      <div class="crop-actions"><q-btn unelevated no-caps class="crop-primary" icon="mdi-image-check-outline" label="Usar no projeto" :disable="locked" @click="exportCrop(true)" />
        <q-btn outline no-caps icon="mdi-download" label="Salvar PNG" :disable="locked" @click="exportCrop(false)" /></div>
    </template>
    <p v-if="error" role="status">{{ error }}</p>
  </section>
</template>
<style scoped>
.crop-tool,.crop-details,.crop-tool label{display:grid;gap:.55rem;min-width:0}.crop-tool{gap:1rem;color:var(--aito-ai-text)}
.crop-sources,.crop-actions{display:flex;align-items:flex-end;flex-wrap:wrap;gap:.8rem}.crop-tool label{font-weight:600;font-size:.88rem}
.crop-sources .q-btn,.crop-actions .q-btn{min-height:44px;max-width:100%}
.crop-tool input,.crop-tool select{padding:.57rem .7rem;border-radius:.5rem;border:1px solid var(--aito-ai-line);background:var(--aito-ai-panel);color:inherit;min-width:0;max-width:100%;font:inherit}
.crop-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(12rem,16rem);gap:1rem;align-items:start}
.crop-workarea,.crop-preview{background:repeating-conic-gradient(#e7ebea 0% 25%,#f3f5f4 0% 50%) 50%/20px 20px;border-radius:.7rem;display:flex;align-items:center;justify-content:center;overflow:hidden}
.crop-workarea{min-height:15rem;padding:.65rem}.crop-stage{position:relative;overflow:hidden;line-height:0;touch-action:none;user-select:none;cursor:crosshair;max-width:100%}
.crop-stage canvas{display:block;width:100%;height:100%}.crop-box{position:absolute;border:2px solid white;outline:1px solid #262633;box-shadow:0 0 0 100vmax #10131980;cursor:move}
.crop-guides{position:absolute;inset:33.333% 0;border-block:1px solid #ffffff80;pointer-events:none}.crop-box:before{content:'';position:absolute;inset:0 33.333%;border-inline:1px solid #ffffff80;pointer-events:none}
.crop-handle{position:absolute;right:-2px;bottom:-2px;display:grid;place-content:center;width:25px;height:25px;max-width:100%;max-height:100%;background:#136b60;color:white;cursor:nwse-resize;border-radius:.2rem}
.crop-preview{padding:.5rem;height:7rem}.crop-preview canvas{display:block;max-height:100%;max-width:100%}.crop-numbers{display:grid;grid-template-columns:1fr 1fr;gap:.45rem}
.crop-primary{background:var(--aito-ai-accent);color:var(--aito-ai-on-accent)}.crop-tool p{margin:0}.crop-hint{color:var(--aito-ai-muted);font-size:.88rem}
@media(max-width:750px){.crop-layout{grid-template-columns:1fr}.crop-details{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center}.crop-numbers{grid-column:1/-1;grid-template-columns:repeat(2,minmax(0,1fr))}.crop-details>label{grid-column:1/-1}.crop-workarea{min-height:10rem}.crop-preview{height:5rem}}
</style>
