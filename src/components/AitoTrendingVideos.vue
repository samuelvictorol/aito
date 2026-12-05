<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { aitoTrendingVideos } from 'src/data/higgsfieldReferenceCollections'
import AitoTrendingVideoCard from './AitoTrendingVideoCard.vue'

const props = defineProps({ signedIn: Boolean, disabled: Boolean, importingId: String })
const emit = defineEmits(['recreate', 'login'])
const expanded = ref(true)
const showAll = ref(false)
const activePreview = ref('')
const rail = ref(null)
const position = ref(0)
const canAdvance = ref(true)
const unavailable = ref(new Set())
const available = computed(() => aitoTrendingVideos.filter(item => !unavailable.value.has(item.id)))

function updatePosition() {
  const element = rail.value
  if (!element) return
  position.value = element.scrollLeft
  canAdvance.value = element.scrollLeft + element.clientWidth < element.scrollWidth - 2
}
function advance(direction) {
  rail.value?.scrollBy({ left: direction * rail.value.clientWidth * .9, behavior: 'smooth' })
}
async function toggleGallery() {
  showAll.value = !showAll.value
  activePreview.value = ''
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
function unavailableVideo(id) {
  unavailable.value = new Set([...unavailable.value, id])
  if (activePreview.value === id) activePreview.value = ''
  nextTick(updatePosition)
}
function recreate(id) {
  if (!props.signedIn) { emit('login'); return }
  if (props.disabled || props.importingId) return
  activePreview.value = ''
  emit('recreate', id)
}
</script>

<template>
  <details v-if="available.length" id="aito-trending" class="aito-trending" :open="expanded"
    @toggle="expanded = $event.currentTarget.open; activePreview = ''">
    <summary>
      <span class="aito-trending__title"><q-icon name="mdi-fire" size="26px" aria-hidden="true" /> Trending Aito</span>
      <span class="aito-trending__subtitle">Inspire-se e recrie</span>
      <q-icon class="aito-trending__chevron" name="mdi-chevron-down" size="23px" aria-hidden="true" />
    </summary>
    <div v-if="expanded" class="aito-trending__body">
      <div class="aito-trending__toolbar">
        <p>Referências de vídeo selecionadas <span>· {{ available.length }} vídeos</span></p>
        <div class="aito-trending__actions">
          <button class="aito-trending__view" type="button" :aria-pressed="showAll" @click="toggleGallery">{{ showAll ? 'Ver carrossel' : 'Ver todos' }}</button>
          <template v-if="!showAll">
            <button class="aito-trending__arrow" type="button" aria-label="Vídeos anteriores" :disabled="position <= 2" @click="advance(-1)"><q-icon name="mdi-chevron-left" size="21px" /></button>
            <button class="aito-trending__arrow" type="button" aria-label="Próximos vídeos" :disabled="!canAdvance" @click="advance(1)"><q-icon name="mdi-chevron-right" size="21px" /></button>
          </template>
        </div>
      </div>
      <div ref="rail" :class="['aito-trending__rail', { 'aito-trending__rail--all': showAll }]" @scroll.passive="updatePosition">
        <AitoTrendingVideoCard v-for="item in available" :key="item.id" :item="item"
          :playing="activePreview === item.id" :disabled="signedIn && (disabled || Boolean(importingId))" :importing="importingId === item.id"
          @preview="activePreview = $event ? item.id : (activePreview === item.id ? '' : activePreview)"
          @unavailable="unavailableVideo(item.id)" @recreate="recreate(item.id)" />
      </div>
      <p class="aito-trending__credit">Referências externas · Recriar importa o vídeo para o projeto. Nenhuma geração de IA é iniciada automaticamente.</p>
    </div>
  </details>
</template>

<style scoped>
.aito-trending { grid-column: 1 / -1; margin-block-start: 1rem; min-width: 0; color: #f6f8f8; border: 1px solid #ffffff23; border-radius: 17px; overflow: hidden; background: #0d1215; }
.aito-trending summary { display: flex; align-items: center; justify-content: space-between; gap: .65rem; min-height: 58px; padding: .85rem clamp(14px,2.3vw,22px); list-style: none; cursor: pointer; background: linear-gradient(115deg,#12372f,#121c20 45%,#101417); }
.aito-trending summary::-webkit-details-marker { display: none; }
.aito-trending__title { display: inline-flex; gap: .55rem; align-items: center; font-size: 1.15rem; font-weight: 800; letter-spacing: -.02em; }
.aito-trending__title .q-icon { color: #50e7b6; }
.aito-trending__subtitle { font-size: .79rem; color: #b6c9c5; margin-left: auto; }
.aito-trending[open] .aito-trending__chevron { transform: rotate(180deg); }
.aito-trending__body { min-width: 0; padding: 12px clamp(12px,2vw,22px) 13px; }
.aito-trending__toolbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.aito-trending__toolbar p { margin: 0; font-size: .82rem; line-height: 1.4; font-weight: 660; }
.aito-trending__toolbar p span { color: #9eb1ad; font-weight: 400; font-size: .75rem; }
.aito-trending__actions { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }
.aito-trending__actions button { border: 1px solid #ffffff25; color: #f5f8f7; border-radius: 999px; background: #ffffff0b; cursor: pointer; padding: 0; min-height: 31px; }
.aito-trending__actions button:hover:not(:disabled) { background: #ffffff25; border-color: #7fe0c4; }
.aito-trending__actions button:disabled { opacity: .3; cursor: default; }
.aito-trending__actions .aito-trending__view { padding: 5px 10px; font-size: .75rem; font-weight: 650; white-space: nowrap; }
.aito-trending__arrow { display: grid; place-items: center; width: 33px; }
.aito-trending__rail { display: grid; grid-auto-flow: column; grid-auto-columns: clamp(135px, 15vw, 215px); gap: 10px; overflow-x: auto; scroll-snap-type: x proximity; scrollbar-width: thin; scrollbar-color: #41685e transparent; padding-bottom: 7px; min-width: 0; }
.aito-trending__rail--all { grid-auto-flow: row; grid-auto-columns: auto; grid-template-columns: repeat(auto-fill,minmax(min(150px, 100%),1fr)); overflow: visible; }
.aito-trending__credit { color: #93aaa4; font-size: .71rem; line-height: 1.45; margin: 8px 0 0; }
.aito-trending :is(button,summary):focus-visible { outline: 2px solid #7ce5c5; outline-offset: -2px; }
@media (max-width: 600px) {
  .aito-trending__subtitle { display: none; }
  .aito-trending__rail { grid-auto-columns: clamp(135px,42vw,178px); gap: 7px; }
  .aito-trending__rail--all { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .aito-trending__toolbar p span { display: block; }
}
</style>
