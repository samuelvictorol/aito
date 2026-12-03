<script setup>
import { computed, ref, watch } from 'vue'
import AitoVideoModelPreview from './AitoVideoModelPreview.vue'

const opened = defineModel({ type: Boolean, default: false })
const props = defineProps({ cards: { type: Array, required: true }, loading: Boolean, disabled: Boolean, error: String })
const emit = defineEmits(['choose', 'retry'])
const search = ref('')
const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const visibleCards = computed(() => {
  const query = normalize(search.value.trim())
  if (!query) return props.cards
  return props.cards.filter(card => normalize([card.label, card.maker, card.summary, ...card.modes.map(mode => mode.label)].join(' ')).includes(query))
})
const tokens = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
watch(opened, value => { if (!value) search.value = '' })
</script>

<template>
  <q-dialog v-model="opened" aria-labelledby="model-gallery-title">
    <q-card class="model-gallery aito-ai-theme">
      <header class="model-gallery__header">
        <div><h2 id="model-gallery-title">Catálogo de modelos de vídeo</h2><span>{{ cards.length }} modelos</span></div>
        <q-btn v-close-popup flat round icon="mdi-close" aria-label="Fechar catálogo" />
      </header>
      <label class="model-gallery__search"><q-icon name="mdi-magnify" size="21px" />
        <input v-model="search" type="search" placeholder="Buscar modelo, fabricante ou recurso" aria-label="Buscar no catálogo de modelos" />
      </label>
      <div class="model-gallery__scroll">
        <p v-if="loading && !cards.length" role="status">Carregando modelos…</p>
        <div v-else-if="error && !cards.length" role="status">{{ error }} <q-btn flat no-caps label="Tentar novamente" @click="emit('retry')" /></div>
        <p v-else-if="!visibleCards.length" role="status">Nenhum modelo encontrado.</p>
        <div v-else class="model-gallery__grid">
          <article v-for="card in visibleCards" :key="card.id" class="model-gallery__card">
            <AitoVideoModelPreview :files="card.preview" :type="card.type" :fallback-position="card.poster" />
            <div class="model-gallery__info">
              <small>{{ card.maker }}</small><h3>{{ card.label }}</h3><p>{{ card.summary }}</p>
              <strong v-if="Number.isFinite(card.minimum)">A partir de ≈ {{ tokens.format(card.minimum) }} AitoTokens/s</strong>
              <details v-if="card.modes.length">
                <summary>{{ card.modes.length }} {{ card.modes.length === 1 ? 'modalidade' : 'modalidades' }}</summary>
                <dl>
                  <div v-for="mode in card.modes" :key="mode.id">
                    <dt>{{ mode.label }}</dt>
                    <dd v-if="mode.resolutions?.length || mode.durationLabel">{{ [...(mode.resolutions || []), mode.durationLabel].filter(Boolean).join(' · ') }}</dd>
                    <dd>{{ Number.isFinite(mode.estimatedAitoTokens) ? '≈ ' + tokens.format(mode.estimatedAitoTokens) + ' AitoTokens/s' : 'Preço sob consulta' }}</dd>
                  </div>
                </dl>
              </details>
              <button v-if="card.choice" type="button" :disabled="disabled" @click="emit('choose', card.choice); opened = false">
                Usar modelo <q-icon name="mdi-arrow-top-right" size="17px" />
              </button>
              <span v-if="card.availability === 'contact_sales'">Disponibilidade sob consulta</span>
              <span v-else-if="!card.choice">Indisponível para a seleção atual</span>
            </div>
          </article>
        </div>
      </div>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.model-gallery { width: min(1160px, 96vw); max-width: 96vw; max-height: 90dvh; display: flex; flex-direction: column; gap: 15px; padding: clamp(15px, 3vw, 30px); border: 1px solid var(--aito-ai-line); background: var(--aito-ai-bg); color: var(--aito-ai-text); border-radius: 19px; font-family: var(--aito-ai-font); }
.model-gallery__header { display: flex; align-items: flex-start; justify-content: space-between; }
.model-gallery h2, .model-gallery h3, .model-gallery p { margin: 0; line-height: 1.3; }
.model-gallery h2 { font-size: clamp(1.35rem, 3vw, 2.15rem); }
.model-gallery__header span, .model-gallery__info small, .model-gallery__info > span, .model-gallery dd { color: var(--aito-ai-muted); font-size: .8rem; }
.model-gallery__search { display: flex; align-items: center; gap: 9px; padding: 8px 14px; border: 1px solid var(--aito-ai-line); border-radius: 10px; background: var(--aito-ai-panel); }
.model-gallery__search input { width: 100%; height: 30px; background: transparent; color: inherit; border: none; font: inherit; }
.model-gallery__search:focus-within { outline: 2px solid var(--aito-ai-purple); }
.model-gallery__scroll { overflow: auto; min-height: 0; overscroll-behavior: contain; }
.model-gallery__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; padding: 2px 4px 6px 1px; align-items: start; }
.model-gallery__card { min-width: 0; background: var(--aito-ai-panel); border: 1px solid var(--aito-ai-line); border-radius: 12px; overflow: hidden; }
.model-gallery__card :deep(.aito-model-preview) { border-radius: 0; width: 100%; max-height: 165px; }
.model-gallery__info { display: grid; gap: 8px; padding: 14px; }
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
@media (max-width: 560px) { .model-gallery { max-width: 100vw; width: 100vw; max-height: 96dvh; } .model-gallery__grid { grid-template-columns: minmax(0, 1fr); } }
</style>
