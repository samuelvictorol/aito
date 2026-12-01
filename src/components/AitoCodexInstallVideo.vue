<script setup>
import LandingVideoMonitor from './landing3d/LandingVideoMonitor.vue'
import RevealImage from './RevealImage.vue'
import { useLandingVideo } from 'src/composables/useLandingVideos'

const props = defineProps({ tutorial: Boolean })
const installation = useLandingVideo('codex-installation', '')
const presentation = useLandingVideo('codex-presentation', installation)
</script>

<template>
  <div v-if="!props.tutorial || (installation && installation !== presentation)" class="codex-tutorial">
    <LandingVideoMonitor :video="{ src: props.tutorial ? installation : presentation }"
      :title="props.tutorial ? 'Como instalar o AitoCodex no Windows' : 'Demonstração do AitoCodex'">
      <template #cover><RevealImage class="codex-tutorial__cover" src="/links-studio/codex-1.webp" alt="Codex mostrando os três arquivos de uma alteração" width="550" height="305" /></template>
    </LandingVideoMonitor>
  </div>
</template>

<style scoped>
.codex-tutorial__cover { display: block; height: 100%; width: 100%; object-fit: contain; background: #092825; }
.codex-tutorial :deep(.video-monitor) { filter: drop-shadow(0 15px 14px #152e3b24); }
.codex-tutorial :deep(.video-monitor__frame) { padding: 6px 6px 0; border-radius: 12px; }
.codex-tutorial :deep(.video-monitor__screen) { aspect-ratio: 16 / 9; }
.codex-tutorial :deep(.video-monitor__placeholder) { gap: 6px; padding: 10px; }
.codex-tutorial :deep(.video-monitor__placeholder img) { width: clamp(27px, 5vw, 44px); height: clamp(27px, 5vw, 44px); }
.codex-tutorial :deep(.video-monitor__chin) { height: 18px; }
.codex-tutorial :deep(.video-monitor__stand) { height: 17px; }
.codex-tutorial :deep(.video-monitor__base) { height: 5px; }
</style>
