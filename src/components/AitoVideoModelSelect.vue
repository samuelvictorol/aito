<script setup>
import PagedResults from 'src/components/PagedResults.vue'
import { computed, ref } from 'vue'
import { useAitoIATheme } from 'src/composables/useAitoIATheme'
import { videoModelDurationLabel, videoModelPreview, videoModelSpecialty, videoModelTags } from 'src/data/aitoiaVideoCatalog'
import { sortVideoModelsByPrice, videoModelRate } from 'src/services/aitoVideoModelSorting'
import AitoVideoModelCarousel from './AitoVideoModelCarousel.vue'

const props = defineProps({
  modelValue: String,
  models: { type: Array, required: true },
  label: { type: String, default: 'Modelo de vídeo' },
  disable: Boolean,
  detailed: Boolean,
  showDescription: Boolean,
  rateText: String,
  carousel: Boolean,
  tokensPerUsd: Number,
  sourceLimit: Number,
  sharedCatalog: Boolean,
})
const emit = defineEmits(['update:modelValue', 'browse'])
const { isDark } = useAitoIATheme()
const selectedModel = computed(() => props.models.find(model => model.id === props.modelValue))
const priceOrder = ref('asc')
const allOpen = ref(false)
const search = ref('')
const sortedModels = computed(() => sortVideoModelsByPrice(props.models, props.tokensPerUsd, props.carousel ? priceOrder.value : 'asc'))
const duration = model => videoModelDurationLabel(model, { sourceLimit: props.sourceLimit })
function browse() {
  if (props.sharedCatalog) return emit('browse')
  allOpen.value = true
  search.value = ''
}
const cards = computed(() => sortedModels.value.map(model => {
  const rate = videoModelRate(model, props.tokensPerUsd)
  return { id: model.id, name: model.label || model.id, maker: 'Higgsfield', type: 'video', preview: videoModelPreview(model),
    summary: videoModelSpecialty(model), tags: videoModelTags(model), perSecond: Number.isFinite(rate) ? `≈ ${Math.ceil(rate).toLocaleString('pt-BR')} AitoTokens` : '', durationLabel: duration(model) }
}))
const visibleCards = computed(() => {
  const term = String(search.value || '').trim().toLocaleLowerCase('pt-BR')
  return cards.value.filter(card => !term || `${card.name} ${card.summary || ''}`.toLocaleLowerCase('pt-BR').includes(term))
})
const tokenRate = model => Number.isFinite(model?.estimatedAitoTokensPerSecond)
  ? `≈ ${model.estimatedAitoTokensPerSecond.toLocaleString('pt-BR')} AitoTokens/s` : ''
</script>

<template>
  <section v-if="carousel" class="aito-video-model-select__carousel">
    <div class="row items-center justify-between q-gutter-sm"><strong>{{ label }}</strong><select v-model="priceOrder" aria-label="Ordenar modelos por preço"><option value="asc">Mais barato → mais caro</option><option value="desc">Mais caro → mais barato</option></select><q-btn outline no-caps icon="mdi-view-grid-outline" label="Ver todos" @click="browse" /></div>
    <AitoVideoModelCarousel :cards="cards" :selected-id="modelValue" active start-at-beginning :disabled="disable" @select="emit('update:modelValue', $event)" />
    <q-dialog v-model="allOpen" :maximized="$q.screen.lt.sm" aria-label="Todos os modelos compatíveis">
      <q-card class="aito-ai-theme aito-model-picker-dialog" :dark="isDark">
        <q-card-section class="row items-center justify-between no-wrap"><div><div class="text-h6">Todos os modelos</div><div class="text-caption">{{ label }} · {{ cards.length }} opções compatíveis</div></div><q-btn v-close-popup flat round icon="mdi-close" aria-label="Fechar modelos" /></q-card-section>
        <q-card-section class="q-pt-none"><q-input v-model="search" outlined dense clearable label="Buscar modelo" :dark="isDark"><template #prepend><q-icon name="mdi-magnify" /></template></q-input></q-card-section>
        <PagedResults :items="visibleCards" :filter-key="search" v-slot="{ items: pageItems }">
          <q-list separator><q-item v-for="card in pageItems" :key="card.id" clickable :disable="disable" @click="emit('update:modelValue', card.id); allOpen = false">
            <q-item-section avatar><q-avatar rounded size="64px"><img v-if="card.preview?.cover" :src="card.preview.cover" alt="" loading="lazy" /><q-icon v-else name="mdi-filmstrip" /></q-avatar></q-item-section>
            <q-item-section><q-item-label>{{ card.name }}</q-item-label><q-item-label caption>{{ card.summary }}</q-item-label><q-item-label v-if="card.durationLabel" caption>{{ card.durationLabel }}</q-item-label><q-item-label class="aito-model-picker-dialog__rate">{{ card.perSecond ? card.perSecond + '/s' : 'Preço sob consulta' }}</q-item-label></q-item-section>
            <q-item-section side><q-icon :name="modelValue === card.id ? 'mdi-check-circle' : 'mdi-chevron-right'" color="teal-7" /></q-item-section>
          </q-item><q-item v-if="!visibleCards.length"><q-item-section>Nenhum modelo encontrado.</q-item-section></q-item></q-list>
        </PagedResults>
      </q-card>
    </q-dialog>
  </section>
  <q-select v-else class="aito-video-model-select" :class="{ 'aito-video-model-select--detailed': detailed }" :model-value="modelValue" :options="sortedModels" :label="label" :stack-label="detailed"
    option-value="id" emit-value map-options outlined dense :dark="isDark" :disable="disable"
    @update:model-value="emit('update:modelValue', $event)">
    <template v-if="selectedModel" #selected>
      <div class="aito-video-model-select__selected">
        <img v-if="detailed && videoModelPreview(selectedModel)?.cover" :src="videoModelPreview(selectedModel).cover" width="68" height="40" alt="" />
        <span class="aito-video-model-select__selected-label">{{ selectedModel.label }}<small v-if="duration(selectedModel)">{{ duration(selectedModel) }}</small></span>
      </div>
    </template>
    <template #option="scope">
      <q-item v-bind="scope.itemProps" class="aito-video-model-select__option">
        <q-item-section v-if="detailed && videoModelPreview(scope.opt)?.cover" side class="aito-video-model-select__option-media">
          <img class="aito-video-model-select__thumb" :src="videoModelPreview(scope.opt).cover" width="68" height="40" loading="lazy" alt="" />
        </q-item-section>
        <q-item-section>
          <q-item-label>{{ scope.opt.label }}</q-item-label>
          <q-item-label v-if="videoModelSpecialty(scope.opt)" caption>{{ videoModelSpecialty(scope.opt) }}</q-item-label>
          <q-item-label v-if="duration(scope.opt)" caption>{{ duration(scope.opt) }}</q-item-label>
          <q-item-label v-if="tokenRate(scope.opt)" caption>{{ tokenRate(scope.opt) }}</q-item-label>
        </q-item-section>
        <q-tooltip v-if="videoModelSpecialty(scope.opt)" :delay="350">{{ videoModelSpecialty(scope.opt) }}</q-tooltip>
      </q-item>
    </template>
  </q-select>
  <q-btn v-if="sharedCatalog && !carousel" class="aito-video-model-select__browse" outline no-caps icon="mdi-view-grid-outline" label="Ver todos os modelos" @click="browse" />
  <label v-if="showDescription && selectedModel && videoModelSpecialty(selectedModel)" class="aito-video-model-select__description">
    Especialidade do modelo
    <textarea readonly :value="videoModelSpecialty(selectedModel)" rows="3" />
  </label>
  <label v-if="showDescription && selectedModel" class="aito-video-model-select__description">
    {{ rateText ? 'Preço estimado desta configuração' : 'Preço inicial estimado do modelo' }}
    <span class="aito-video-model-select__rate"><img src="/aitotokens.svg" alt="" width="23" height="23" />
      <input readonly :value="rateText || tokenRate(selectedModel) || 'Sob consulta'" aria-label="Preço em AitoTokens por segundo" />
    </span>
  </label>
</template>

<style scoped>
.aito-video-model-select { min-width: 0; align-self: start; }
.aito-video-model-select__browse { justify-self: start; }
.aito-video-model-select__carousel { display:grid; gap:10px; min-width:0; grid-column:1/-1; }
:global(.aito-model-picker-dialog) { width:min(650px,94vw); background:var(--aito-ai-surface); color:var(--aito-ai-text); }
:global(.aito-model-picker-dialog__rate) { color:var(--aito-ai-accent); font-weight:700; font-size:.8rem; }
.aito-video-model-select :deep(.q-field__control) { background: var(--aito-ai-bg); border-radius: 9px; }
.aito-video-model-select--detailed :deep(.q-field__control) { min-height: 80px; }
.aito-video-model-select--detailed :deep(.q-field__native) { padding-top: 26px; padding-bottom: 10px; min-height: 80px; }
.aito-video-model-select--detailed :deep(.q-field__append) { min-height: 80px; align-self: center; }
.aito-video-model-select :deep(.aito-video-model-select__selected) { display: flex; align-items: center; width: 100%; min-width: 0; gap: 14px; padding-block: 2px; font-weight: 650; }
.aito-video-model-select :deep(.aito-video-model-select__selected img) { display: block; flex: 0 0 68px; width: 68px; height: 40px; border-radius: 6px; object-fit: cover; }
.aito-video-model-select :deep(.aito-video-model-select__selected-label) { min-width: 0; overflow-wrap: anywhere; white-space: normal; line-height: 1.35; }
.aito-video-model-select :deep(.aito-video-model-select__selected-label small) { display: block; color: var(--aito-ai-muted); font-weight: 500; }
/* QSelect menus are teleported outside the component tree. */
:global(.aito-video-model-select__option) { align-items: center; min-width: 0; padding-block: 10px; }
:global(.aito-video-model-select__option-media) { padding-right: 14px; }
:global(.aito-video-model-select__thumb) { display: block; flex: none; width: 68px; height: 40px; border-radius: 6px; object-fit: cover; }
.aito-video-model-select__description { display: grid; gap: 5px; color: var(--aito-ai-muted); font-size: .84rem; }
.aito-video-model-select__description textarea { resize: vertical; width: 100%; padding: 10px 12px; border: 1px solid color-mix(in srgb,var(--aito-ai-purple) 44%,var(--aito-ai-line)); border-radius: 9px; background: var(--aito-ai-purple-soft); color: var(--aito-ai-text); line-height: 1.45; cursor: default; }
.aito-video-model-select__rate { display: flex; align-items: center; gap: 9px; padding: 8px 12px; border: 1px solid var(--aito-ai-line); border-radius: 9px; background: var(--aito-ai-gold-soft); }
.aito-video-model-select__rate input { width: 100%; min-width: 0; border: 0; outline: none; color: var(--aito-ai-gold); background: transparent; font: inherit; font-weight: 700; cursor: default; }
</style>
