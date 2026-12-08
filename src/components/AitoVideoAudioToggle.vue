<script setup>
defineProps({ modelValue: { type: Boolean, default: true }, disabled: Boolean })
defineEmits(['update:modelValue'])
</script>

<template>
  <div class="aito-video-audio-toggle">
    <q-checkbox :model-value="modelValue" :label="`Gerar com áudio? ${modelValue ? 'Sim' : 'Não'}`"
      :disable="disabled" color="teal" @update:model-value="$emit('update:modelValue', $event)" />
  </div>
</template>

<style scoped>
.aito-video-audio-toggle { display: grid; gap: 2px; color: var(--aito-ai-text); }
</style>
