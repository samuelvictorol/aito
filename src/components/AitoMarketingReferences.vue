<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { copyToClipboard, useQuasar } from 'quasar'
import { marketingReferences, filterMarketingReferences, marketingReferencePrompt, shuffleMarketingReferences } from 'src/data/marketingReferences'
import RevealImage from './RevealImage.vue'

defineProps({ disabled: Boolean, dark: Boolean, saving: Boolean })
const emit = defineEmits(['use-reference'])
const $q = useQuasar()
const expanded = ref(true)
const query = ref('')
const category = ref('')
const shuffledReferences = ref(shuffleMarketingReferences())
const limit = ref(12)
const preview = ref(null)
const manualPrompt = ref('')
const manualInput = ref(null)
const categories = [...new Set(marketingReferences.map(item => item.category))]
const filtered = computed(() => filterMarketingReferences(query.value, category.value,
  category.value ? marketingReferences : shuffledReferences.value))
watch([query, category], () => { limit.value = 12 })
const source = item => '/marketing-referencias/' + item.id + '.webp'

function selectCategory(option) {
  category.value = option
  if (option === '') {
    shuffledReferences.value = shuffleMarketingReferences()
    limit.value = 12
  }
}
function searchTag(tag) {
  query.value = tag
  if (category.value) selectCategory('')
}

async function copyPrompt(item) {
  const instruction = marketingReferencePrompt(item)
  manualPrompt.value = ''
  preview.value = null
  try {
    await copyToClipboard(instruction)
    $q.notify({ type: 'positive', position: 'top', message: 'Prompt de marketing copiado.' })
  } catch {
    manualPrompt.value = instruction
    await nextTick()
    manualInput.value?.focus()
    manualInput.value?.select()
  }
}
function useReference(item) {
  preview.value = null
  emit('use-reference', { collection: 'marketing', id: item.id })
}
</script>

<template>
  <details class="marketing-refs" :open="expanded" @toggle="expanded = $event.currentTarget.open">
    <summary>
      <q-icon name="mdi-bullhorn-outline" size="24px" />
      <span>Referências de Marketing</span>
      <span class="marketing-refs__count">{{ marketingReferences.length }} ideias</span>
      <q-icon class="marketing-refs__chevron" name="mdi-chevron-down" size="22px" />
    </summary>
    <div v-if="expanded" class="marketing-refs__body">
      <q-input v-model="query" :dark="dark" outlined dense clearable label="Buscar referências de marketing" placeholder="Ex.: skincare, vlog, carros, imóveis" class="marketing-refs__search">
        <template #prepend><q-icon name="mdi-magnify" /></template>
      </q-input>
      <div class="marketing-refs__filters" aria-label="Filtrar por segmento">
        <button v-for="option in ['', ...categories]" :key="option" type="button" :aria-pressed="category === option" @click="selectCategory(option)">{{ option || 'Todas' }}</button>
      </div>
      <p class="marketing-refs__results" aria-live="polite">{{ filtered.length }} {{ filtered.length === 1 ? 'referência encontrada' : 'referências encontradas' }}</p>
      <ul v-if="filtered.length" class="marketing-refs__grid">
        <li v-for="item in filtered.slice(0, limit)" :key="item.id" class="marketing-refs__card">
          <button type="button" class="marketing-refs__image" :aria-label="'Ampliar ' + item.label" @click="preview = item">
            <RevealImage :src="source(item)" :alt="item.label" />
            <q-icon name="mdi-arrow-expand" size="18px" />
          </button>
          <div class="marketing-refs__info">
            <strong>{{ item.label }}</strong>
            <p class="marketing-refs__prompt">{{ marketingReferencePrompt(item) }}</p>
            <div class="marketing-refs__tags"><button v-for="tag in item.tags" :key="tag" type="button" @click="searchTag(tag)">{{ tag }}</button></div>
            <div class="marketing-refs__actions">
              <q-btn outline dense no-caps icon="mdi-content-copy" label="Copiar prompt" @click="copyPrompt(item)" />
              <q-btn outline dense no-caps icon="mdi-image-plus-outline" label="Usar referência" :disable="disabled || saving" @click="useReference(item)" />
            </div>
          </div>
        </li>
      </ul>
      <p v-else>Nenhuma referência corresponde à busca. Experimente outras palavras.</p>
      <q-btn v-if="limit < filtered.length" class="marketing-refs__more" outline no-caps label="Ver mais referências" icon="mdi-chevron-down" @click="limit += 12" />
      <label v-if="manualPrompt" class="marketing-refs__manual">Copie o prompt selecionado para a área de transferência.
        <textarea ref="manualInput" :value="manualPrompt" readonly rows="4" @focus="$event.target.select()" />
      </label>
    </div>
  </details>
  <q-dialog :model-value="!!preview" @update:model-value="value => { if (!value) preview = null }">
    <q-card v-if="preview" :dark="dark" class="marketing-refs__dialog aito-ai-theme">
      <q-card-section class="row items-center justify-between"><strong>{{ preview.label }}</strong><q-btn flat round dense icon="mdi-close" aria-label="Fechar" v-close-popup /></q-card-section>
      <img :src="source(preview)" :alt="preview.label" />
      <q-card-section>{{ preview.description }}</q-card-section>
      <q-card-actions align="right">
        <q-btn outline no-caps icon="mdi-content-copy" label="Copiar prompt" @click="copyPrompt(preview)" />
        <q-btn outline no-caps icon="mdi-image-plus-outline" label="Usar referência" :disable="disabled || saving" @click="useReference(preview)" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.marketing-refs { margin-block-start: 1rem; overflow: hidden; color: var(--aito-ai-text); background: var(--aito-ai-surface); border: 1px solid var(--aito-ai-line); border-radius: 18px; }
.marketing-refs summary { display: flex; align-items: center; gap: .6rem; min-height: 56px; padding: 14px 20px; list-style: none; font-weight: 730; cursor: pointer; }
.marketing-refs summary::-webkit-details-marker { display: none; }
.marketing-refs summary .q-icon { color: var(--aito-ai-accent); }
.marketing-refs__count { margin-left: auto; font-size: .75rem; color: var(--aito-ai-muted); white-space: nowrap; }
.marketing-refs[open] .marketing-refs__chevron { transform: rotate(180deg); }
.marketing-refs__body { padding: 0 clamp(12px, 2vw, 22px) 20px; }
.marketing-refs__body > p { color: var(--aito-ai-muted); margin: 0 0 12px; }
.marketing-refs__search { max-width: 480px; }
.marketing-refs__filters, .marketing-refs__tags { display: flex; flex-wrap: wrap; gap: 6px; }
.marketing-refs__filters { margin: 12px 0; }
.marketing-refs__filters button, .marketing-refs__tags button { border: 1px solid var(--aito-ai-line); border-radius: 999px; background: var(--aito-ai-panel); color: var(--aito-ai-text); padding: 5px 10px; font: inherit; cursor: pointer; }
.marketing-refs__filters button[aria-pressed="true"] { border-color: var(--aito-ai-accent); color: var(--aito-ai-accent); font-weight: 700; }
.marketing-refs__filters button:focus-visible, .marketing-refs__tags button:focus-visible, .marketing-refs__image:focus-visible { outline: 2px solid var(--aito-ai-accent); outline-offset: 2px; }
.marketing-refs__results { font-size: .8rem; }
.marketing-refs__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr)); gap: 14px; padding: 0; list-style: none; margin: 0; }
.marketing-refs__card { min-width: 0; display: flex; flex-direction: column; border: 1px solid var(--aito-ai-line); background: var(--aito-ai-panel); border-radius: 14px; overflow: hidden; }
.marketing-refs__image { position: relative; display: block; width: 100%; padding: 0; border: 0; background: var(--aito-ai-bg); cursor: zoom-in; }
.marketing-refs__image img { display: block; width: 100%; aspect-ratio: 4 / 5; object-fit: contain; }
.marketing-refs__image .q-icon { position: absolute; right: 8px; top: 8px; background: #151515c7; color: white; border-radius: 8px; padding: 5px; box-sizing: content-box; }
.marketing-refs__info { display: flex; flex: 1; flex-direction: column; gap: 9px; padding: 12px; }
.marketing-refs__info .marketing-refs__prompt { display: none; }
.marketing-refs__card { position: relative; }
.marketing-refs__prompt { position: absolute; z-index: 1; inset: 38px 0 auto; max-height: min(145px, 45%); overflow: auto; margin: 0; padding: 10px; white-space: pre-line; border: 1px solid #ffffff36; border-radius: 9px; background: #151a20f4; color: #fff; font-size: .78rem; line-height: 1.45; }
@media (hover: hover) and (pointer: fine) and (min-width: 761px) {
  .marketing-refs__card:hover .marketing-refs__prompt, .marketing-refs__card:focus-within .marketing-refs__prompt { display: block; }
}
.marketing-refs__tags { font-size: .72rem; margin-bottom: 4px; }
.marketing-refs__tags button { padding: 3px 7px; }
.marketing-refs__info .q-btn { margin-top: auto; color: var(--aito-ai-accent); }
.marketing-refs__actions { display: grid; gap: 6px; margin-top: auto; }
.marketing-refs__manual { display: grid; gap: .4rem; margin-top: .8rem; }
.marketing-refs__manual textarea { width: 100%; padding: .65rem; color: var(--aito-ai-text); background: var(--aito-ai-panel); border: 1px solid var(--aito-ai-line); border-radius: 8px; font: inherit; }
.marketing-refs__more { display: flex; margin: 16px auto 0; color: var(--aito-ai-accent); }
.marketing-refs__dialog { width: min(650px, 94vw); color: var(--aito-ai-text); background: var(--aito-ai-panel); }
.marketing-refs__dialog img { display: block; width: 100%; max-height: 65vh; object-fit: contain; }
@media (max-width: 760px), (pointer: coarse) and (orientation: landscape) and (max-width: 960px) and (max-height: 500px) {
  .marketing-refs__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
  .marketing-refs__info { padding: 8px; gap: 6px; }
  .marketing-refs__info strong { font-size: .85rem; line-height: 1.3; overflow-wrap: anywhere; }
  .marketing-refs__tags { gap: 4px; }
  .marketing-refs__tags button { max-width: 100%; padding: 3px 6px; font-size: .69rem; overflow-wrap: anywhere; }
  .marketing-refs__actions .q-btn { min-height: 36px; padding-inline: 3px; font-size: .75rem; line-height: 1.2; }
  .marketing-refs__actions :deep(.q-icon) { font-size: 16px; margin-right: 4px; }
}
</style>
