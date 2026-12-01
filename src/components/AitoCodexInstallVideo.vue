<script setup>
import LandingVideoMonitor from './landing3d/LandingVideoMonitor.vue'
import { useLandingVideo } from 'src/composables/useLandingVideos'

defineProps({ collapsible: Boolean })
const slotName = 'codex-installation'
const source = useLandingVideo(slotName, '')
</script>

<template>
  <component :is="collapsible ? 'details' : 'div'" v-if="source" class="codex-tutorial">
    <summary v-if="collapsible">Ver vídeo de instalação</summary>
    <LandingVideoMonitor :video="{ src: source }" title="Como instalar o AitoCodex no Windows" />
  </component>
</template>

<style scoped>
.codex-tutorial summary { border-top: 1px solid #335052; padding-top: .85rem; cursor: pointer; color: #a1eed6; }
.codex-tutorial[open] summary { margin-bottom: .7rem; }
.codex-tutorial :deep(.video-monitor__frame) { padding: 6px 6px 0; border-radius: 12px; }
.codex-tutorial :deep(.video-monitor__screen) { aspect-ratio: 16 / 9; }
.codex-tutorial :deep(.video-monitor__placeholder) { gap: 6px; padding: 10px; }
.codex-tutorial :deep(.video-monitor__placeholder img) { width: clamp(27px, 5vw, 44px); height: clamp(27px, 5vw, 44px); }
.codex-tutorial :deep(.video-monitor__chin) { height: 18px; }
.codex-tutorial :deep(.video-monitor__stand) { height: 17px; }
.codex-tutorial :deep(.video-monitor__base) { height: 5px; }
</style>
