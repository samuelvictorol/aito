<script setup>
import PagedResults from 'src/components/PagedResults.vue'
import { computed, ref, watch } from 'vue'
import AitoVideoModelPreview from './AitoVideoModelPreview.vue'
import { videoModelTagOptions } from 'src/data/aitoiaVideoCatalog'

const opened = defineModel({ type: Boolean, default: false })
const generation = defineModel('generation', { type: String, default: '' })
const props = defineProps({ cards: { type: Array, required: true }, generationTypes: { type: Array, default: () => [] },
  loading: Boolean, disabled: Boolean, error: String })
const emit = defineEmits(['choose', 'retry'])
const search = ref('')
const maxPrice = ref('')
const priceOrder = ref('asc')
const selectedTags = ref([])
const filtersOpen = ref(false)
const activeFilters = computed(() => selectedTags.value.length + Number(maxPrice.value !== '') + Number(priceOrder.value !== 'asc') + Number(Boolean(generation.value)))
const generationLabel = computed(() => props.generationTypes.find(item => item.id === generation.value)?.label)

function resetFilters() {
  search.value = ''
  maxPrice.value = ''
  priceOrder.value = 'asc'
  selectedTags.value = []
  generation.value = ''
}

function toggleTag(id) {
  selectedTags.value = selectedTags.value.includes(id) ? selectedTags.value.filter(tag => tag !== id) : [...selectedTags.value, id]
}
const expanded = ref(new Set())
function toggleModes(id, event) {
  if (event.target.open) expanded.value.add(id)
  else expanded.value.delete(id)
}
const results = ref(null)
const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const byName = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' })
const visibleCards = computed(() => {
  const query = normalize(search.value.trim())
  const matches = props.cards.filter(card => {
    if (maxPrice.value !== '' && (!Number.isFinite(card.minimum) || card.minimum > maxPrice.value)) return false
    if (selectedTags.value.length && !selectedTags.value.every(id => card.tags?.some(tag => tag.id === id))) return false
    return !query || normalize([card.label, card.maker, card.summary, ...card.modes.map(mode => mode.label)].join(' ')).includes(query)
  })
  return matches.sort((a, b) => {
    const aPriced = Number.isFinite(a.minimum)
    const bPriced = Number.isFinite(b.minimum)
    if (aPriced !== bPriced) return aPriced ? -1 : 1
    if (aPriced && a.minimum !== b.minimum) return priceOrder.value === 'asc' ? a.minimum - b.minimum : b.minimum - a.minimum
    return byName.compare(a.label, b.label)
  })
})
const tokens = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const priceUnits = { second: 'AitoTokens/s', image: 'AitoTokens/imagem', generation: 'AitoTokens por geração', millionTokens: 'AitoTokens por milhão de tokens' }
function modePrice(mode) {
  const unit = priceUnits[mode.unit || 'second']
  return Number.isFinite(mode.estimatedAitoTokens) && unit ? `≈ ${tokens.format(mode.estimatedAitoTokens)} ${unit}` : 'Preço sob consulta'
}
watch([search, maxPrice, priceOrder, selectedTags, generation], () => results.value?.scrollTo({ top: 0 }))
watch(opened, value => {
  if (value) return
  filtersOpen.value = false
})
</script>

<template>
  <q-dialog v-model="opened" :maximized="$q.screen.lt.sm" aria-labelledby="model-gallery-title">
    <q-card class="model-gallery aito-ai-theme">
      <header class="model-gallery__header">
        <div>
          <h2 id="model-gallery-title">Catálogo de modelos de vídeo</h2>
          <span aria-live="polite">{{ visibleCards.length }}<template v-if="visibleCards.length !== cards.length"> de {{ cards.length }}</template> {{ cards.length === 1 ? 'modelo' : 'modelos' }}<template v-if="generationLabel"> · {{ generationLabel }}</template></span>
        </div>
        <q-btn v-close-popup flat round icon="mdi-close" aria-label="Fechar catálogo" />
      </header>
      <div class="model-gallery__toolbar">
        <label class="model-gallery__search">
          <q-icon name="mdi-magnify" size="21px" />
          <input v-model="search" type="search" placeholder="Buscar modelos" aria-label="Buscar modelo, fabricante ou recurso" />
        </label>
        <q-btn no-caps unelevated class="model-gallery__toggle" icon="mdi-filter-variant"
          :label="activeFilters ? 'Filtros (' + activeFilters + ')' : 'Filtros'"
          :icon-right="filtersOpen ? 'mdi-chevron-up' : 'mdi-chevron-down'"
          :aria-expanded="filtersOpen" aria-controls="model-gallery-filters" @click="filtersOpen = !filtersOpen" />
      </div>
      <q-slide-transition>
        <div v-show="filtersOpen" id="model-gallery-filters" class="model-gallery__filter-panel">
          <div class="model-gallery__filter-fields">
            <div class="model-gallery__filters">
              <label v-if="generationTypes.length" class="model-gallery__price-filter model-gallery__generation">Tipo de geração
                <select v-model="generation">
                  <option value="">Todos os tipos</option>
                  <option v-for="type in generationTypes" :key="type.id" :value="type.id">{{ type.label }}</option>
                </select>
              </label>
              <label class="model-gallery__price-filter">Máximo (AitoTokens/s)
                <input v-model="maxPrice" type="number" min="0" step="1" inputmode="numeric" placeholder="Sem limite" />
              </label>
              <label class="model-gallery__price-filter">Ordenar por
                <select v-model="priceOrder">
                  <option value="asc">Menor preço</option><option value="desc">Maior preço</option>
                </select>
              </label>
            </div>
            <div class="model-gallery__tags" role="group" aria-label="Filtrar por especialidade">
              <q-chip v-for="tag in videoModelTagOptions" :key="tag.id" clickable :selected="selectedTags.includes(tag.id)"
                :color="selectedTags.includes(tag.id) ? tag.color : undefined" :text-color="selectedTags.includes(tag.id) ? 'white' : undefined"
                :outline="!selectedTags.includes(tag.id)" :aria-pressed="selectedTags.includes(tag.id)" @click="toggleTag(tag.id)">
                {{ tag.label }}
              </q-chip>
            </div>
          </div>
          <div class="model-gallery__filter-actions">
            <q-btn flat no-caps label="Limpar filtros" :disable="!activeFilters && !search" @click="resetFilters" />
            <q-btn no-caps unelevated class="model-gallery__toggle" label="Ver resultados" @click="filtersOpen = false" />
          </div>
        </div>
      </q-slide-transition>
      <PagedResults :items="visibleCards" :filter-key="JSON.stringify([search, maxPrice, priceOrder, selectedTags, generation])" :size="6" v-slot="{ items: pageItems }">
        <div ref="results" class="model-gallery__scroll">
          <p v-if="loading && !cards.length" role="status">Carregando modelos…</p>
          <div v-else-if="error && !cards.length" role="status">{{ error }} <q-btn flat no-caps label="Tentar novamente" @click="emit('retry')" /></div>
          <div v-else-if="!visibleCards.length" role="status">Nenhum modelo encontrado. <q-btn no-caps flat label="Limpar filtros" @click="resetFilters" /></div>
          <div v-else class="model-gallery__grid">
            <article v-for="card in pageItems" :key="card.id" class="model-gallery__card">
              <AitoVideoModelPreview :files="card.preview" :type="card.type" :fallback-position="card.poster" />
              <div class="model-gallery__info">
                <small>{{ card.maker }}</small><h3>{{ card.label }}</h3><p>{{ card.summary }}</p>
                <div v-if="card.tags?.length" class="model-gallery__card-tags"><q-badge v-for="tag in card.tags" :key="tag.id" :color="tag.color" :label="tag.label" /></div>
                <details v-if="card.modes.length" :open="expanded.has(card.id)" @toggle="toggleModes(card.id, $event)">
                  <summary>{{ card.modes.length }} {{ card.modes.length === 1 ? 'modalidade' : 'modalidades' }}</summary>
                  <dl v-if="expanded.has(card.id)">
                    <div v-for="mode in card.modes" :key="mode.id">
                      <dt>{{ mode.label }}</dt>
                      <dd v-if="mode.resolutions?.length || mode.durationLabel">{{ [...(mode.resolutions || []), mode.durationLabel].filter(Boolean).join(' · ') }}</dd>
                      <dd>{{ modePrice(mode) }}</dd>
                    </div>
                  </dl>
                </details>
              </div>
              <div class="model-gallery__actions">
                <strong v-if="card.availability === 'coming_soon'">Em breve</strong>
                <strong v-else-if="Number.isFinite(card.minimum)">A partir de ≈ {{ tokens.format(card.minimum) }} AitoTokens/s</strong>
                <strong v-else-if="card.modes.some(mode => mode.unit === 'generation')">Preço por geração sob consulta</strong>
                <strong v-else>Preço por segundo sob consulta</strong>
                <button v-if="card.choice" type="button" :disabled="disabled" @click="emit('choose', card.choice); opened = false">
                  Usar modelo <q-icon name="mdi-arrow-top-right" size="17px" />
                </button>
                <span v-if="card.availability === 'contact_sales'">Disponibilidade sob consulta</span>
                <span v-else-if="!card.choice && card.availability !== 'coming_soon'">Indisponível para a seleção atual</span>
              </div>
            </article>
          </div>
        </div>
      </PagedResults>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.model-gallery { width: min(1160px, 96vw); max-width: 96vw; height: 90dvh; max-height: 90dvh; overflow: hidden; display: flex; flex-direction: column; gap: 15px; padding: clamp(15px, 3vw, 30px); border: 1px solid var(--aito-ai-line); background: var(--aito-ai-bg); color: var(--aito-ai-text); border-radius: 19px; font-family: var(--aito-ai-font); }
.model-gallery__toolbar, .model-gallery__filter-actions { display: flex; align-items: center; gap: 8px; flex: none; }
.model-gallery__toggle { flex: none; min-height: 44px; border-radius: 12px; background: var(--aito-ai-accent-soft); color: var(--aito-ai-accent); }
.model-gallery__filter-panel { display: flex; flex-direction: column; min-height: 0; max-height: 46dvh; gap: 6px; }
.model-gallery__filter-fields { overflow-y: auto; padding: 3px; overscroll-behavior: contain; }
.model-gallery__filter-actions { justify-content: flex-end; }
.model-gallery__tags { margin-top: 12px; }
.model-gallery__header { display: flex; flex: none; align-items: flex-start; justify-content: space-between; }
.model-gallery h2, .model-gallery h3, .model-gallery p { margin: 0; line-height: 1.3; }
.model-gallery h2, .model-gallery h3 { font-weight: 650; }
.model-gallery h2 { font-size: clamp(1.35rem, 3vw, 2.15rem); }
.model-gallery__tags, .model-gallery__card-tags { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; }
.model-gallery__tags .q-chip { margin: 0; min-height: 32px; font-size: .75rem; }
.model-gallery__tags .q-chip[aria-pressed='false'] { color: var(--aito-ai-text); border-color: var(--aito-ai-line); }
.model-gallery__card-tags .q-badge { white-space: normal; font-size: .7rem; }
.model-gallery__header span, .model-gallery__info small, .model-gallery__actions > span, .model-gallery dd { color: var(--aito-ai-muted); font-size: .8rem; }
.model-gallery__filters { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: end; gap: .7rem; }
.model-gallery__search, .model-gallery__price-filter input, .model-gallery__price-filter select { box-sizing: border-box; min-width: 0; height: 44px; padding: 8px 12px; border: 1px solid var(--aito-ai-line); border-radius: 10px; background: var(--aito-ai-panel); color: var(--aito-ai-text); font: inherit; }
.model-gallery__search { flex: 1; display: flex; align-items: center; gap: 9px; }
.model-gallery__search input { min-width: 0; width: 100%; height: 30px; background: transparent; color: inherit; border: none; font: inherit; }
.model-gallery input::placeholder { color: var(--aito-ai-muted); opacity: 1; }
.model-gallery__price-filter { min-width: 0; display: grid; gap: 4px; font-size: .8rem; color: var(--aito-ai-muted); }
.model-gallery__price-filter input, .model-gallery__price-filter select { width: 100%; font-size: .9rem; }
.model-gallery__generation { grid-column: 1 / -1; }
.model-gallery__price-filter :is(input, select):focus-visible,
.model-gallery__search:focus-within { outline: 2px solid var(--aito-ai-purple); }
.model-gallery__scroll { flex: 1; overflow: auto; min-height: 0; overscroll-behavior: contain; }
.model-gallery__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; padding: 2px 4px 6px 1px; align-items: stretch; grid-auto-rows: 27rem; }
.model-gallery__card { min-width: 0; display:flex; flex-direction:column; background: var(--aito-ai-panel); border: 1px solid var(--aito-ai-line); border-radius: 12px; overflow: hidden; }
.model-gallery__card :deep(.aito-model-preview) { border-radius: 0; width: 100%; flex: none; max-height: 150px; }
.model-gallery__info, .model-gallery__actions { display: grid; gap: 7px; padding: 12px; overflow-wrap: anywhere; }
.model-gallery__info { flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: thin; align-content: start; }
.model-gallery__actions { flex: none; font-size: .8rem; background: var(--aito-ai-surface); }
.model-gallery__info h3 { font-size: 1.12rem; letter-spacing: -.02em; }
.model-gallery__info p { font-size: .88rem; }
.model-gallery__actions strong { color: var(--aito-ai-gold); font-size: .82rem; }
.model-gallery__info summary { cursor: pointer; color: var(--aito-ai-purple); font-size: .84rem; padding-block: 4px; }
.model-gallery dl { margin: 6px 0; }
.model-gallery dl > div { padding-block: 6px; border-top: 1px solid var(--aito-ai-line); }
.model-gallery dt { font-size: .84rem; font-weight: 650; }
.model-gallery dd { margin: 0; }
.model-gallery__actions button { min-height: 42px; display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: var(--aito-ai-accent-soft); color: var(--aito-ai-accent); border: 1px solid var(--aito-ai-line); border-radius: 8px; cursor: pointer; font: inherit; font-size: .85rem; font-weight: 650; }
.model-gallery__actions button:disabled { opacity: .55; }
@media (max-width: 899px) {
  .model-gallery__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 599.98px) {
  .model-gallery { width: 100%; height: 100dvh; max-width: 100%; max-height: 100dvh; padding: max(12px, env(safe-area-inset-top)) 12px max(12px, env(safe-area-inset-bottom)); gap: 10px; border-radius: 0 !important; }
  .model-gallery h2 { font-size: 1.15rem; }
  .model-gallery__toggle { padding-inline: 8px; }
  .model-gallery__toggle :deep(.q-icon) { font-size: 18px; }
  .model-gallery__toolbar :deep(.q-icon) { margin-inline: 2px; }
  .model-gallery__filters :is(input, select), .model-gallery__search input { font-size: 16px; }
  .model-gallery__grid { gap: 8px; grid-auto-rows: 25rem; }
  .model-gallery__info, .model-gallery__actions { padding: 8px; }
  .model-gallery__info h3 { font-size: 1rem; }
  .model-gallery__info p, .model-gallery__actions button { font-size: .8rem; }
  .model-gallery__actions button { padding-inline: 6px; }
}
</style>
