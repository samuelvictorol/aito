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
})
const emit = defineEmits(['update:modelValue'])
const { isDark } = useAitoIATheme()
const selectedModel = computed(() => props.models.find(model => model.id === props.modelValue))
const tokenRate = model => Number.isFinite(model?.estimatedAitoTokensPerSecond)
  ? `≈ ${model.estimatedAitoTokensPerSecond.toLocaleString('pt-BR')} AitoTokens/s` : ''
</script>

<template>
  <q-select class="aito-video-model-select" :model-value="modelValue" :options="models" :label="label"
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
    <textarea readonly :value="videoModelSpecialty(selectedModel)" rows="2" />
  </label>
</template>

<style scoped>
.aito-video-model-select { min-width: 0; align-self: start; }
.aito-video-model-select :deep(.q-field__control) { background: var(--aito-ai-bg); border-radius: 9px; }
.aito-video-model-select__selected { display: inline-flex; align-items: center; min-width: 0; gap: 8px; padding-block: 5px; }
.aito-video-model-select__selected img, .aito-video-model-select__thumb { width: 62px; height: 36px; border-radius: 5px; object-fit: cover; }
.aito-video-model-select__description { display: grid; gap: 5px; color: var(--aito-ai-muted); font-size: .84rem; }
.aito-video-model-select__description textarea { resize: vertical; width: 100%; padding: 10px 12px; border: 1px solid var(--aito-ai-line); border-radius: 9px; background: var(--aito-ai-bg); color: var(--aito-ai-text); line-height: 1.45; }
</style>
