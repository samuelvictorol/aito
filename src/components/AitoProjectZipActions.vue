<script setup>
import { ref } from 'vue'

defineProps({
  showImport: { type: Boolean, default: true },
  showExport: { type: Boolean, default: true },
  disableImport: Boolean,
  disableExport: Boolean,
  highlightExport: Boolean,
})
const emit = defineEmits(['import', 'export'])
const fileInput = ref(null)

function selectFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (file) emit('import', file)
}
</script>

<template>
  <div class="project-zip" role="group" aria-label="Arquivos do projeto">
    <template v-if="showImport">
      <input ref="fileInput" type="file" accept=".zip,application/zip" hidden @change="selectFile" />
      <q-btn no-caps outline icon="mdi-folder-upload-outline" label="Importar projeto ZIP" :disable="disableImport" @click="fileInput?.click()" />
    </template>
    <q-btn v-if="showExport" no-caps unelevated icon="mdi-folder-zip-outline" label="Baixar projeto ZIP"
      class="project-zip__download" :class="{ 'project-zip__download--urgent': highlightExport }" :disable="disableExport" @click="emit('export')" />
  </div>
</template>

<style scoped>
.project-zip { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.project-zip .q-btn { min-height: 44px; padding: 6px 12px; border-radius: 9px; color: var(--aito-ai-accent); font-weight: 650; }
.project-zip .project-zip__download { border: 1px solid var(--aito-ai-line); color: var(--aito-ai-text); background: var(--aito-ai-panel); }
.project-zip .project-zip__download--urgent { color: var(--aito-ai-on-accent); background: var(--aito-ai-gradient); }
</style>
