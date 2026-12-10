<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { aitoTrendingVideos } from 'src/data/higgsfieldReferenceCollections'
import { ugcCreators } from 'src/data/ugcCreators'
import { loadStudioCatalog } from 'src/services/studioMediaCatalog'
import { vGrabScroll } from 'src/directives/grabScroll'
import AitoTrendingVideoCard from './AitoTrendingVideoCard.vue'
import AitoDeviceMediaDownload from './AitoDeviceMediaDownload.vue'
import { downloadTrendingVideo, downloadUgcVideo } from 'src/services/aitoTrendingVideos'

const props = defineProps({ signedIn: Boolean, disabled: Boolean, importingId: String, remake: Boolean, ugc: Boolean, selectOnly: Boolean })
const emit = defineEmits(['recreate', 'login', 'select-reference'])
const expanded = ref(!props.selectOnly)
const actionLabel = computed(() => props.selectOnly ? 'Usar referência' : props.ugc ? 'Importar' : 'Recriar')
const actionDisabled = computed(() => props.selectOnly ? props.disabled : props.signedIn && (props.disabled || Boolean(props.importingId)))
const showAll = ref(false)
const activePreview = ref('')
const rail = ref(null)
const position = ref(0)
const canAdvance = ref(true)
const unavailable = ref(new Set())
const catalog = ref(props.ugc ? ugcCreators : aitoTrendingVideos)
onMounted(async () => {
  if (props.ugc) return
  try {
    catalog.value = (await loadStudioCatalog('trending')).items
    ordered.value = shuffle()
  } catch { /* Keep the bundled catalog when offline. */ }
})
function shuffle() {
  const items = [...catalog.value]
  if (props.ugc) return items
  for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]] }
  return items
}
const ordered = ref(shuffle())
const available = computed(() => ordered.value.filter(item => !unavailable.value.has(item.id)))
const pageSize = 12
const limit = ref(pageSize)
const displayed = computed(() => showAll.value ? available.value.slice(0, limit.value) : available.value)
const sentinel = ref(null)
const confirmItem = ref(null)
const fullscreenItem = ref(null)
const deviceDownload = ref(null)
const hovering = ref(false)
const autoplay = ref(!props.ugc)
let timer
function more() { limit.value = Math.min(available.value.length, limit.value + pageSize) }
watch(sentinel, (element, _, cleanup) => {
  if (!element || !('IntersectionObserver' in globalThis)) return
  const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) more() }, { rootMargin: '180px' })
  observer.observe(element)
  cleanup(() => observer.disconnect())
}, { flush: 'post' })
onMounted(() => {
  timer = setInterval(() => {
    if (!autoplay.value || !expanded.value || showAll.value || hovering.value || activePreview.value || confirmItem.value || fullscreenItem.value || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches || rail.value?.matches(':focus-within')) return
    const element = rail.value
    if (!element || !element.getClientRects().length || element.scrollWidth <= element.clientWidth) return
    const box = element.getBoundingClientRect()
    if (box.bottom < 0 || box.top > innerHeight || element.classList.contains('is-grabbing')) return
    if (!canAdvance.value) element.scrollTo({ left: 0, behavior: 'auto' })
    else advance(1)
  }, 3500)
})
onBeforeUnmount(() => clearInterval(timer))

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
  limit.value = pageSize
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
function recreate(item) {
  activePreview.value = ''
  if (actionDisabled.value) return
  if (props.selectOnly) { selectReference(item); return }
  confirmItem.value = item
}
function confirmRecreate() {
  const id = confirmItem.value?.id
  confirmItem.value = null
  fullscreenItem.value = null
  if (!id) return
  if (!props.signedIn) { emit('login'); return }
  if (props.disabled || props.importingId) return
  activePreview.value = ''
  emit('recreate', id)
}
function toggleExpanded(event) {
  expanded.value = event.currentTarget.open
  activePreview.value = ''
  if (expanded.value) { ordered.value = shuffle(); limit.value = pageSize }
}
function openFullscreen(item) { activePreview.value = ''; fullscreenItem.value = item }
function selectReference(item) {
  fullscreenItem.value = null
  activePreview.value = ''
  emit('select-reference', item)
}
function downloadVideo(item) {
  if (!item) return
  activePreview.value = ''
  const download = props.ugc ? downloadUgcVideo : downloadTrendingVideo
  void deviceDownload.value?.start(signal => download(item.id, AbortSignal.any([signal, AbortSignal.timeout(90000)])),
    { title: item.title, filename: item.title })
}
</script>

<template>
  <details v-if="available.length" :id="ugc ? (selectOnly ? 'aito-ugc-composer-references' : 'aito-ugc-references') : 'aito-trending'" class="aito-trending" :open="expanded"
    @toggle="toggleExpanded">
    <summary>
      <span class="aito-trending__title"><q-icon :name="ugc ? 'mdi-account-voice' : 'mdi-fire'" size="26px" aria-hidden="true" /> {{ ugc ? 'UGC Creator' : 'Trending Aito' }}</span>
      <span class="aito-trending__subtitle">{{ ugc ? 'Seu criador de conteúdo com IA' : 'Inspire-se e recrie' }}</span>
      <q-icon class="aito-trending__chevron" name="mdi-chevron-down" size="23px" aria-hidden="true" />
    </summary>
    <div v-if="expanded" class="aito-trending__body">
      <div class="aito-trending__toolbar">
        <p>{{ available.length }} vídeos</p>
        <div class="aito-trending__actions">
          <button class="aito-trending__view" type="button" :aria-pressed="showAll" @click="toggleGallery">{{ showAll ? 'Ver carrossel' : 'Ver todos' }}</button>
          <template v-if="!showAll">
            <button class="aito-trending__arrow" type="button" :aria-label="autoplay ? 'Pausar carrossel' : 'Reproduzir carrossel'" @click="autoplay = !autoplay"><q-icon :name="autoplay ? 'mdi-pause' : 'mdi-play'" size="19px" /></button>
            <button class="aito-trending__arrow" type="button" aria-label="Vídeos anteriores" :disabled="position <= 2" @click="advance(-1)"><q-icon name="mdi-chevron-left" size="21px" /></button>
            <button class="aito-trending__arrow" type="button" aria-label="Próximos vídeos" :disabled="!canAdvance" @click="advance(1)"><q-icon name="mdi-chevron-right" size="21px" /></button>
          </template>
        </div>
      </div>
      <div ref="rail" v-grab-scroll :class="['aito-trending__rail', { 'aito-trending__rail--all': showAll }]" @scroll.passive="updatePosition" @pointerenter="hovering = true" @pointerleave="hovering = false">
        <AitoTrendingVideoCard v-for="item in displayed" :key="item.id" :item="item"
          :playing="activePreview === item.id" :disabled="actionDisabled" :importing="importingId === item.id"
          :action-label="actionLabel" :offer-selection="ugc && !selectOnly" @select-reference="selectReference(item)"
          @preview="activePreview = $event ? item.id : (activePreview === item.id ? '' : activePreview)"
          @unavailable="unavailableVideo(item.id)" @recreate="recreate(item)" @fullscreen="openFullscreen(item)" @download="downloadVideo(item)" />
      </div>
      <div v-if="showAll && limit < available.length" ref="sentinel" :key="limit" class="aito-trending__pagination"><button type="button" @click="more">Carregar mais vídeos</button></div>
    </div>
    <q-dialog :model-value="Boolean(fullscreenItem)" maximized @update:model-value="value => { if (!value) fullscreenItem = null }">
      <q-card v-if="fullscreenItem" class="aito-trending__full">
        <header><strong>{{ fullscreenItem.title }}</strong><q-btn flat round icon="mdi-close" aria-label="Fechar vídeo" @click="fullscreenItem = null" /></header>
        <iframe v-if="fullscreenItem.player?.kind === 'embed'" :src="fullscreenItem.player.src" :title="fullscreenItem.title" allowfullscreen style="width:100%;height:100%;border:0" />
        <audio v-else-if="fullscreenItem.player?.kind === 'audio'" :src="fullscreenItem.url" autoplay controls />
        <video v-else :src="fullscreenItem.url" autoplay controls playsinline />
        <footer v-if="!fullscreenItem.player || fullscreenItem.player.kind === 'video'">
          <q-btn color="teal-7" no-caps :label="actionLabel" :disable="actionDisabled" @click="recreate(fullscreenItem)" />
          <q-btn v-if="ugc && !selectOnly" flat no-caps icon="mdi-creation" label="Usar no UGC" @click="selectReference(fullscreenItem)" />
          <q-btn outline no-caps icon="mdi-download-outline" label="Baixar" @click="downloadVideo(fullscreenItem)" />
        </footer>
      </q-card>
    </q-dialog>
    <q-dialog :model-value="Boolean(confirmItem)" @update:model-value="value => { if (!value) confirmItem = null }">
      <q-card class="aito-trending__confirm aito-ai-theme"><q-card-section><div class="text-h6">{{ ugc ? 'Importar vídeo?' : 'Recriar vídeo?' }}</div><p v-if="remake">Salvar {{ confirmItem?.title }} nas cenas do projeto e selecionar como vídeo-base para refazer? Você poderá confirmar a divisão antes de gerar.</p><p v-else>Adicionar {{ confirmItem?.title }} como mídia ao projeto atual?</p></q-card-section><q-card-actions align="right"><q-btn flat no-caps label="Cancelar" @click="confirmItem = null" /><q-btn color="teal-7" no-caps label="Confirmar" :disable="actionDisabled" @click="confirmRecreate" /></q-card-actions></q-card>
    </q-dialog>
    <AitoDeviceMediaDownload ref="deviceDownload" />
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
.aito-trending__rail:not(.aito-trending__rail--all) { cursor: grab; }
.aito-trending__rail.is-grabbing { scroll-snap-type: none; }
.aito-trending__rail.is-grabbing, .aito-trending__rail.is-grabbing :deep(button) { cursor: grabbing; user-select: none; }
.aito-trending__pagination { display: flex; justify-content: center; padding: 12px; }
.aito-trending__pagination button { background: #203832; color: #fff; border: 1px solid #ffffff30; border-radius: 20px; padding: 8px 16px; cursor: pointer; }
.aito-trending__full { background: #080d0e; color: white; display: flex; flex-direction: column; height: 100%; }
.aito-trending__full header, .aito-trending__full footer { display: flex; align-items: center; justify-content: space-between; padding: 10px 18px; }
.aito-trending__full footer { flex-wrap: wrap; gap: 8px; }
.aito-trending__full video { flex: 1; min-height: 0; width: 100%; object-fit: contain; }
.aito-trending__confirm { min-width: min(340px, 90vw); background: var(--aito-ai-surface); color: var(--aito-ai-text); }
.aito-trending :is(button,summary):focus-visible { outline: 2px solid #7ce5c5; outline-offset: -2px; }
@media (max-width: 600px) {
  .aito-trending__subtitle { display: none; }
  .aito-trending__rail { grid-auto-columns: clamp(135px,42vw,178px); gap: 7px; }
  .aito-trending__rail--all { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .aito-trending__toolbar p span { display: block; }
}
</style>
