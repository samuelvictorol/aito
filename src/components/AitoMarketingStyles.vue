<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { copyToClipboard, useQuasar } from 'quasar'
import { studioStyles } from 'src/data/studioStyleReferences'
import { vGrabScroll } from 'src/directives/grabScroll'
import RevealImage from './RevealImage.vue'

const props = defineProps({
  medium: { type: String, default: 'image' },
  disabled: Boolean,
})
const description = defineModel({ type: String, required: true })
const emit = defineEmits(['applied'])
const field = computed(() => props.medium === 'scene' ? 'scenePrompt' : 'imagePrompt')
const $q = useQuasar()
const expanded = ref(true)
const copied = ref('')
const manualPrompt = ref('')
const manualInput = ref(null)
const showAll = ref(false)
const rail = ref(null)
const position = ref(0)
const canAdvance = ref(false)
const autoplay = ref(true)
const hovering = ref(false)
let timer

function updatePosition() {
  const element = rail.value
  if (!element) return
  position.value = element.scrollLeft
  canAdvance.value = element.scrollLeft + element.clientWidth < element.scrollWidth - 2
}
function advance(direction) {
  if (!rail.value) return
  rail.value.scrollBy({ left: direction * rail.value.clientWidth * .9, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}
async function toggleGallery() {
  showAll.value = !showAll.value
  await nextTick()
  if (rail.value) rail.value.scrollLeft = 0
  updatePosition()
}
watch(rail, (element, _, cleanup) => {
  if (!element) return
  updatePosition()
  if ('ResizeObserver' in globalThis) {
    const observer = new ResizeObserver(updatePosition)
    observer.observe(element)
    cleanup(() => observer.disconnect())
  }
}, { flush: 'post' })
onMounted(() => {
  timer = setInterval(() => {
    const element = rail.value
    if (!autoplay.value || !expanded.value || showAll.value || hovering.value || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !element?.getClientRects().length || element.matches(':focus-within') || element.classList.contains('is-grabbing')) return
    const bounds = element.getBoundingClientRect()
    if (bounds.bottom < 0 || bounds.top > innerHeight || element.scrollWidth <= element.clientWidth) return
    if (canAdvance.value) advance(1)
    else element.scrollTo({ left: 0, behavior: 'auto' })
  }, 3500)
})
onBeforeUnmount(() => clearInterval(timer))

async function copyStyle(style) {
  if (props.disabled) return
  const instruction = style[field.value]
  const current = description.value.trimEnd()
  // A different card replaces only a complete style at the end of the brief.
  const previous = studioStyles.find(item => current === item[field.value] || current.endsWith('\n\n' + item[field.value]))
  const brief = previous ? current.slice(0, -previous[field.value].length).trimEnd() : current
  const next = brief ? brief + '\n\n' + instruction : instruction
  const fits = next.length <= 20000
  if (fits) {
    description.value = next
    emit('applied')
  }
  manualPrompt.value = ''
  try {
    await copyToClipboard(instruction)
    copied.value = style.id
    $q.notify({ message: fits ? 'Estilo aplicado à descrição e prompt copiado.' : 'Prompt copiado. Encurte a descrição para aplicar o estilo.', type: fits ? 'positive' : 'warning', position: 'top' })
  } catch {
    copied.value = ''
    manualPrompt.value = instruction
    if (!fits) $q.notify({ message: 'Encurte a descrição para aplicar o estilo.', type: 'warning', position: 'top' })
    await nextTick()
    manualInput.value?.focus()
    manualInput.value?.select()
  }
}
</script>

<template>
  <details class="style-guide" :open="expanded" @toggle="expanded = $event.currentTarget.open">
    <summary>
      <q-icon name="mdi-image-multiple-outline" size="24px" aria-hidden="true" />
      <span>Referências de estilo</span>
      <q-icon class="style-guide__chevron" name="mdi-chevron-down" size="22px" aria-hidden="true" />
    </summary>
    <div v-if="expanded" class="style-guide__body">
      <div class="style-guide__toolbar">
        <p>{{ studioStyles.length }} estilos</p>
        <div class="style-guide__actions">
          <button type="button" class="style-guide__view" :aria-pressed="showAll" @click="toggleGallery">{{ showAll ? 'Ver carrossel' : 'Ver todos' }}</button>
          <template v-if="!showAll">
            <button type="button" class="style-guide__arrow" :aria-label="autoplay ? 'Pausar carrossel de estilos' : 'Reproduzir carrossel de estilos'" @click="autoplay = !autoplay"><q-icon :name="autoplay ? 'mdi-pause' : 'mdi-play'" size="19px" /></button>
            <button type="button" class="style-guide__arrow" aria-label="Estilos anteriores" :disabled="position <= 2" @click="advance(-1)"><q-icon name="mdi-chevron-left" size="21px" /></button>
            <button type="button" class="style-guide__arrow" aria-label="Próximos estilos" :disabled="!canAdvance" @click="advance(1)"><q-icon name="mdi-chevron-right" size="21px" /></button>
          </template>
        </div>
      </div>
      <ul ref="rail" v-grab-scroll class="style-guide__grid" :class="{ 'style-guide__grid--all': showAll }" @scroll.passive="updatePosition" @pointerenter="hovering = true" @pointerleave="hovering = false">
        <li>
          <figure class="style-guide__original">
            <RevealImage src="/marketing-estilos/original.webp" alt="Foto original de um gato laranja com óculos escuros sobre fundo claro" width="512" height="512" />
            <figcaption>Imagem original</figcaption>
          </figure>
        </li>
        <li v-for="style in studioStyles" :key="style.id">
          <button type="button" class="style-guide__card" :disabled="disabled" :aria-label="`Aplicar estilo ${style.label} e copiar prompt`" @click="copyStyle(style)">
            <RevealImage :src="`/marketing-estilos/${style.id}.webp`" :alt="`Gato com óculos no estilo ${style.label}`" width="512" height="512" />
            <span>{{ style.label }} <q-icon :name="copied === style.id ? 'mdi-check' : 'mdi-content-copy'" size="17px" aria-hidden="true" /></span>
          </button>
        </li>
      </ul>
      <label v-if="manualPrompt" class="style-guide__manual">
        Copie o prompt selecionado para a área de transferência.
        <textarea ref="manualInput" :value="manualPrompt" readonly rows="4" @focus="$event.target.select()" />
      </label>
    </div>
  </details>
</template>

<style scoped>
.style-guide { margin-block-start: 1rem; overflow: hidden; color: var(--aito-ai-text); background: var(--aito-ai-surface); border: 1px solid var(--aito-ai-line); border-radius: 14px; }
.style-guide summary { display: flex; align-items: center; gap: .65rem; min-height: 56px; padding: .9rem clamp(14px, 2.3vw, 22px); list-style: none; font-size: 1rem; font-weight: 730; cursor: pointer; }
.style-guide summary::-webkit-details-marker { display: none; }
.style-guide summary .q-icon { color: var(--aito-ai-accent); }
.style-guide__chevron { margin-inline-start: auto; }
.style-guide[open] .style-guide__chevron { transform: rotate(180deg); }
.style-guide summary:focus-visible { outline: 2px solid var(--aito-ai-accent); outline-offset: -4px; border-radius: 14px; }
.style-guide__body { padding: 0 clamp(14px, 2.3vw, 22px) clamp(14px, 2.3vw, 22px); }
.style-guide__toolbar { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px; }
.style-guide__toolbar p { margin:0; color:var(--aito-ai-muted); font-size:.82rem; font-weight:650; }
.style-guide__actions { display:flex; align-items:center; gap:5px; flex-shrink:0; }
.style-guide__actions button { min-height:33px; display:inline-flex; align-items:center; justify-content:center; border:1px solid var(--aito-ai-line); border-radius:999px; background:var(--aito-ai-panel); color:var(--aito-ai-text); cursor:pointer; }
.style-guide__actions button:hover:not(:disabled) { border-color:var(--aito-ai-accent); background:var(--aito-ai-accent-soft); }
.style-guide__actions button:disabled { opacity:.4; cursor:default; }
.style-guide__view { padding:5px 12px; font-size:.78rem; font-weight:650; white-space:nowrap; }
.style-guide__arrow { width:34px; padding:0; }
.style-guide__grid { display:grid; grid-auto-flow:column; grid-auto-columns:clamp(158px, 17vw, 248px); gap:clamp(8px, 1.4vw, 16px); min-width:0; margin:0; padding:0 0 7px; list-style:none; overflow-x:auto; scroll-snap-type:x proximity; scrollbar-width:thin; scrollbar-color:var(--aito-scrollbar-thumb, var(--aito-ai-line)) transparent; }
.style-guide__grid > li { min-width:0; scroll-snap-align:start; }
.style-guide__grid--all { grid-auto-flow:row; grid-auto-columns:auto; grid-template-columns:repeat(auto-fill,minmax(min(172px,100%),1fr)); overflow:visible; }
.style-guide__grid:not(.style-guide__grid--all) { cursor:grab; }
.style-guide__grid.is-grabbing { scroll-snap-type:none; }
.style-guide__grid.is-grabbing, .style-guide__grid.is-grabbing button { cursor:grabbing; user-select:none; }
.style-guide__original, .style-guide__card { width: 100%; height: 100%; display: flex; flex-direction: column; overflow: hidden; margin: 0; padding: 0; border: 1px solid var(--aito-ai-line); border-radius: 10px; color: var(--aito-ai-text); background: var(--aito-ai-panel); text-align: left; font: inherit; }
.style-guide__card { cursor: pointer; }
.style-guide__card:disabled { cursor: default; opacity: .65; }
.style-guide__card:hover:not(:disabled), .style-guide__card:focus-visible { border-color: var(--aito-ai-accent); }
.style-guide__card:focus-visible { outline: 2px solid var(--aito-ai-accent); outline-offset: 2px; }
.style-guide__grid img { display: block; width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; }
.style-guide__card > span, .style-guide__original figcaption { display: flex; flex: 1; min-height: 44px; align-items: center; justify-content: space-between; gap: 4px; padding: .5rem .65rem; font-size: .82rem; line-height: 1.3; font-weight: 650; }
.style-guide__card .q-icon { flex-shrink: 0; color: var(--aito-ai-accent); }
.style-guide__original figcaption { color: var(--aito-ai-muted); background: var(--aito-ai-bg); }
.style-guide__manual { display: grid; gap: .4rem; margin-top: .8rem; }
.style-guide__manual textarea { padding: .65rem; color: var(--aito-ai-text); background: var(--aito-ai-panel); border: 1px solid var(--aito-ai-line); border-radius: 8px; font: inherit; }
@media (max-width: 600px) { .style-guide__grid { grid-auto-columns:clamp(135px, 42vw, 185px); gap:8px; } .style-guide__grid--all { grid-auto-columns:auto; grid-template-columns:repeat(2,minmax(0,1fr)); } }
</style>
