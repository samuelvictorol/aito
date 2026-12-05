<script setup>
defineProps({ modelValue: { type: Boolean, default: true }, disabled: Boolean })
defineEmits(['update:modelValue'])
</script>

<template>
  <div class="aito-video-audio-toggle">
    <q-checkbox :model-value="modelValue" :label="`Gerar com áudio? ${modelValue ? 'Sim' : 'Não'}`"
      :disable="disabled" color="teal" @update:model-value="$emit('update:modelValue', $event)" />
    <small>O preço depende do modelo e da configuração. Consulte a cotação para verificar se há economia sem áudio.</small>
  </div>
</template>

<style scoped>
.aito-video-audio-toggle { display: grid; gap: 2px; color: var(--aito-ai-text); }
.aito-video-audio-toggle small { color: var(--aito-ai-muted); font-size: .75rem; line-height: 1.4; padding-left: 10px; }
</style>
