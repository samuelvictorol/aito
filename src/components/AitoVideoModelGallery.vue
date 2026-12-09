<script setup>
import { computed, ref, watch } from 'vue'
import AitoVideoModelPreview from './AitoVideoModelPreview.vue'
import { videoModelTagOptions } from 'src/data/aitoiaVideoCatalog'

const opened = defineModel({ type: Boolean, default: false })
const props = defineProps({ cards: { type: Array, required: true }, loading: Boolean, disabled: Boolean, error: String })
const emit = defineEmits(['choose', 'retry'])
const search = ref('')
const maxPrice = ref('')
const priceOrder = ref('asc')
const selectedTags = ref([])
function toggleTag(id) {
  selectedTags.value = selectedTags.value.includes(id) ? selectedTags.value.filter(tag => tag !== id) : [...selectedTags.value, id]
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
const priceUnits = { second: 'AitoTokens/s', image: 'AitoTokens/imagem', millionTokens: 'AitoTokens por milhão de tokens' }
function modePrice(mode) {
  const unit = priceUnits[mode.unit || 'second']
  return Number.isFinite(mode.estimatedAitoTokens) && unit ? `≈ ${tokens.format(mode.estimatedAitoTokens)} ${unit}` : 'Preço sob consulta'
}
watch([search, maxPrice, priceOrder, selectedTags], () => results.value?.scrollTo({ top: 0 }))
watch(opened, value => {
  if (value) return
  search.value = ''
  maxPrice.value = ''
  priceOrder.value = 'asc'
  selectedTags.value = []
})
</script>

<template>
  <q-dialog v-model="opened" :maximized="$q.screen.lt.sm" aria-labelledby="model-gallery-title">
    <q-card class="model-gallery aito-ai-theme">
      <header class="model-gallery__header">
        <div>
          <h2 id="model-gallery-title">Catálogo de modelos de vídeo</h2>
          <span aria-live="polite">{{ visibleCards.length }}<template v-if="visibleCards.length !== cards.length"> de {{ cards.length }}</template> {{ cards.length === 1 ? 'modelo' : 'modelos' }}</span>
        </div>
        <q-btn v-close-popup flat round icon="mdi-close" aria-label="Fechar catálogo" />
      </header>
      <div class="model-gallery__body">
        <q-expansion-item label="Filtros" icon="mdi-filter-variant" class="model-gallery__filter-panel">
          <div class="model-gallery__filters">
            <label class="model-gallery__search"><q-icon name="mdi-magnify" size="21px" />
              <input v-model="search" type="search" placeholder="Buscar modelo, fabricante ou recurso" aria-label="Buscar no catálogo de modelos" />
            </label>
            <label class="model-gallery__price-filter">Preço inicial máximo (AitoTokens/s)
              <input v-model="maxPrice" type="number" min="0" step="1" inputmode="numeric" placeholder="Sem limite" />
            </label>
            <label class="model-gallery__price-filter">Ordenar por
              <select v-model="priceOrder">
                <option value="asc">Menor preço</option><option value="desc">Maior preço</option>
              </select>
            </label>
          </div>
          <div class="model-gallery__tags" role="group" aria-label="Filtrar por especialidade">
            <q-chip v-for="tag in videoModelTagOptions" :key="tag.id" clickable :selected="selectedTags.includes(tag.id)" :color="selectedTags.includes(tag.id) ? tag.color : undefined" :text-color="selectedTags.includes(tag.id) ? 'white' : undefined" :outline="!selectedTags.includes(tag.id)" :aria-pressed="selectedTags.includes(tag.id)" @click="toggleTag(tag.id)">{{ tag.label }}</q-chip>
          </div>
        </q-expansion-item>
        <div ref="results" class="model-gallery__scroll">
          <p v-if="loading && !cards.length" role="status">Carregando modelos…</p>
          <div v-else-if="error && !cards.length" role="status">{{ error }} <q-btn flat no-caps label="Tentar novamente" @click="emit('retry')" /></div>
          <p v-else-if="!visibleCards.length" role="status">Nenhum modelo encontrado.</p>
          <div v-else class="model-gallery__grid">
            <article v-for="card in visibleCards" :key="card.id" class="model-gallery__card">
              <AitoVideoModelPreview :files="card.preview" :type="card.type" :fallback-position="card.poster" />
              <div class="model-gallery__info">
                <small>{{ card.maker }}</small><h3>{{ card.label }}</h3><p>{{ card.summary }}</p>
                <div v-if="card.tags?.length" class="model-gallery__card-tags"><q-badge v-for="tag in card.tags" :key="tag.id" :color="tag.color" :label="tag.label" /></div>
                <strong v-if="card.availability === 'coming_soon'">Em breve</strong>
                <strong v-else-if="Number.isFinite(card.minimum)">A partir de ≈ {{ tokens.format(card.minimum) }} AitoTokens/s</strong>
                <strong v-else>Preço por segundo sob consulta</strong>
                <details v-if="card.modes.length">
                  <summary>{{ card.modes.length }} {{ card.modes.length === 1 ? 'modalidade' : 'modalidades' }}</summary>
                  <dl>
                    <div v-for="mode in card.modes" :key="mode.id">
                      <dt>{{ mode.label }}</dt>
                      <dd v-if="mode.resolutions?.length || mode.durationLabel">{{ [...(mode.resolutions || []), mode.durationLabel].filter(Boolean).join(' · ') }}</dd>
                      <dd>{{ modePrice(mode) }}</dd>
                    </div>
                  </dl>
                </details>
                <button v-if="card.choice" type="button" :disabled="disabled" @click="emit('choose', card.choice); opened = false">
                  Usar modelo <q-icon name="mdi-arrow-top-right" size="17px" />
                </button>
                <span v-if="card.availability === 'contact_sales'">Disponibilidade sob consulta</span>
                <span v-else-if="!card.choice && card.availability !== 'coming_soon'">Indisponível para a seleção atual</span>
              </div>
            </article>
          </div>
        </div>
      </div>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.model-gallery { width: min(1160px, 96vw); max-width: 96vw; max-height: 90dvh; display: flex; flex-direction: column; gap: 15px; padding: clamp(15px, 3vw, 30px); border: 1px solid var(--aito-ai-line); background: var(--aito-ai-bg); color: var(--aito-ai-text); border-radius: 19px; font-family: var(--aito-ai-font); }
.model-gallery__body { display: contents; }
.model-gallery__filter-panel { flex: 0 1 auto; max-height: 40dvh; overflow-y: auto; }
.model-gallery__header { display: flex; align-items: flex-start; justify-content: space-between; }
.model-gallery h2, .model-gallery h3, .model-gallery p { margin: 0; line-height: 1.3; }
.model-gallery h2 { font-size: clamp(1.35rem, 3vw, 2.15rem); }
.model-gallery__tags, .model-gallery__card-tags { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; }
.model-gallery__tags .q-chip { margin: 0; font-size: .75rem; }
.model-gallery__card-tags .q-badge { white-space: normal; font-size: .7rem; }
.model-gallery__header span, .model-gallery__info small, .model-gallery__info > span, .model-gallery dd { color: var(--aito-ai-muted); font-size: .8rem; }
.model-gallery__filters { display: grid; grid-template-columns: minmax(12rem, 1fr) auto minmax(9rem, auto); align-items: end; gap: .7rem; }
.model-gallery__search, .model-gallery__price-filter input, .model-gallery__price-filter select { box-sizing: border-box; min-width: 0; height: 44px; padding: 8px 12px; border: 1px solid var(--aito-ai-line); border-radius: 10px; background: var(--aito-ai-panel); color: var(--aito-ai-text); font: inherit; }
.model-gallery__search { display: flex; align-items: center; gap: 9px; }
.model-gallery__search input { min-width: 0; width: 100%; height: 30px; background: transparent; color: inherit; border: none; font: inherit; }
.model-gallery__price-filter { min-width: 0; display: grid; gap: 4px; font-size: .8rem; color: var(--aito-ai-muted); }
.model-gallery__price-filter input, .model-gallery__price-filter select { width: 100%; font-size: .9rem; }
.model-gallery__price-filter :is(input, select):focus-visible,
.model-gallery__search:focus-within { outline: 2px solid var(--aito-ai-purple); }
.model-gallery__scroll { overflow: auto; min-height: 0; overscroll-behavior: contain; }
.model-gallery__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; padding: 2px 4px 6px 1px; align-items: stretch; grid-auto-rows: 27rem; }
.model-gallery__card { min-width: 0; display:flex; flex-direction:column; background: var(--aito-ai-panel); border: 1px solid var(--aito-ai-line); border-radius: 12px; overflow: hidden; }
.model-gallery__card :deep(.aito-model-preview) { border-radius: 0; width: 100%; max-height: 165px; }
.model-gallery__info { min-height:0; overflow-y:auto; scrollbar-width:thin; display: grid; gap: 8px; padding: 14px; }
.model-gallery__info h3 { font-size: 1.12rem; letter-spacing: -.02em; }
.model-gallery__info p { font-size: .88rem; }
.model-gallery__info strong { color: var(--aito-ai-gold); font-size: .82rem; }
.model-gallery__info summary { cursor: pointer; color: var(--aito-ai-purple); font-size: .84rem; padding-block: 4px; }
.model-gallery dl { margin: 6px 0; }
.model-gallery dl > div { padding-block: 6px; border-top: 1px solid var(--aito-ai-line); }
.model-gallery dt { font-size: .84rem; font-weight: 650; }
.model-gallery dd { margin: 0; }
.model-gallery__info button { display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: var(--aito-ai-accent-soft); color: var(--aito-ai-accent); border: 1px solid var(--aito-ai-line); border-radius: 8px; cursor: pointer; font: inherit; font-size: .85rem; font-weight: 650; }
.model-gallery__info button:disabled { opacity: .55; }
@media (min-width: 900px) { .model-gallery__card:nth-child(7n+1) { grid-column: span 2; } .model-gallery__card:nth-child(7n+1) :deep(.aito-model-preview) { max-height: 205px; } }
@media (max-width: 899px) { .model-gallery__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 690px) {
  .model-gallery__filters { grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); }
  .model-gallery__search { grid-column: 1 / -1; }
}
@media (max-width: 599.98px) {
  .model-gallery { width: 100%; height: 100dvh; max-width: 100%; max-height: 100dvh; padding: max(12px, env(safe-area-inset-top)) 12px max(12px, env(safe-area-inset-bottom)); overflow: hidden; }
  .model-gallery__header { flex: none; }
  .model-gallery__body { display: block; flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
  .model-gallery__filter-panel, .model-gallery__scroll { max-height: none; overflow: visible; }
  .model-gallery__filter-panel { margin-bottom: 10px; }
  .model-gallery__tags { padding-block: 8px; }
  .model-gallery__filters :is(input, select) { font-size: 16px; }
  .model-gallery__grid { gap: 8px; }
  .model-gallery__info { padding: 9px; overflow-wrap: anywhere; }
}
</style>
