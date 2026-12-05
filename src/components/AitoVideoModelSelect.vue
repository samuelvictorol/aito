<script setup>
import { computed } from 'vue'
import { useAitoIATheme } from 'src/composables/useAitoIATheme'
import { videoModelPreview, videoModelSpecialty } from 'src/data/aitoiaVideoCatalog'

const props = defineProps({
  modelValue: String,
  models: { type: Array, required: true },
  label: { type: String, default: 'Modelo de vídeo' },
  disable: Boolean,
  inverse: Boolean,
  detailed: Boolean,
  showDescription: Boolean,
  rateText: String,
})
const emit = defineEmits(['update:modelValue'])
const { isDark } = useAitoIATheme()
const selectedModel = computed(() => props.models.find(model => model.id === props.modelValue))
const tokenRate = model => Number.isFinite(model?.estimatedAitoTokensPerSecond)
  ? `≈ ${model.estimatedAitoTokensPerSecond.toLocaleString('pt-BR')} AitoTokens/s` : ''
</script>

<template>
  <q-select class="aito-video-model-select" :class="{ 'aito-video-model-select--detailed': detailed }" :model-value="modelValue" :options="models" :label="label" :stack-label="detailed"
    option-value="id" emit-value map-options outlined dense :dark="inverse ? !isDark : isDark" :disable="disable"
    @update:model-value="emit('update:modelValue', $event)">
    <template v-if="detailed && selectedModel" #selected>
      <span class="aito-video-model-select__selected">
        <img v-if="videoModelPreview(selectedModel)?.cover" :src="videoModelPreview(selectedModel).cover" alt="" />
        <span>{{ selectedModel.label }}</span>
      </span>
    </template>
    <template #option="scope">
      <q-item v-bind="scope.itemProps">
        <q-item-section v-if="detailed && videoModelPreview(scope.opt)?.cover" side>
          <img class="aito-video-model-select__thumb" :src="videoModelPreview(scope.opt).cover" width="62" height="36" loading="lazy" alt="" />
        </q-item-section>
        <q-item-section>
          <q-item-label>{{ scope.opt.label }}</q-item-label>
          <q-item-label v-if="videoModelSpecialty(scope.opt)" caption>{{ videoModelSpecialty(scope.opt) }}</q-item-label>
          <q-item-label v-if="tokenRate(scope.opt)" caption>{{ tokenRate(scope.opt) }}</q-item-label>
        </q-item-section>
        <q-tooltip v-if="videoModelSpecialty(scope.opt)" :delay="350">{{ videoModelSpecialty(scope.opt) }}</q-tooltip>
      </q-item>
    </template>
  </q-select>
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
.aito-video-model-select :deep(.q-field__control) { background: var(--aito-ai-bg); border-radius: 9px; }
.aito-video-model-select--detailed :deep(.q-field__control) { min-height: 72px; }
.aito-video-model-select--detailed :deep(.q-field__native) { padding-top: 22px; padding-bottom: 5px; min-height: 69px; }
.aito-video-model-select--detailed :deep(.q-field__append) { min-height: 69px; }
.aito-video-model-select__selected { display: inline-flex; align-items: center; min-width: 0; gap: 11px; padding-block: 2px; font-weight: 650; }
.aito-video-model-select__selected img, .aito-video-model-select__thumb { width: 62px; height: 36px; border-radius: 5px; object-fit: cover; }
.aito-video-model-select__description { display: grid; gap: 5px; color: var(--aito-ai-muted); font-size: .84rem; }
.aito-video-model-select__description textarea { resize: vertical; width: 100%; padding: 10px 12px; border: 1px solid color-mix(in srgb,var(--aito-ai-purple) 44%,var(--aito-ai-line)); border-radius: 9px; background: var(--aito-ai-purple-soft); color: var(--aito-ai-text); line-height: 1.45; cursor: default; }
.aito-video-model-select__rate { display: flex; align-items: center; gap: 9px; padding: 8px 12px; border: 1px solid var(--aito-ai-line); border-radius: 9px; background: var(--aito-ai-gold-soft); }
.aito-video-model-select__rate input { width: 100%; min-width: 0; border: 0; outline: none; color: var(--aito-ai-gold); background: transparent; font: inherit; font-weight: 700; cursor: default; }
</style>
