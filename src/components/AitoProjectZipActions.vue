<script setup>
import { ref } from 'vue'

const props = defineProps({
  studio: { type: String, required: true },
  signedIn: Boolean,
  disableImport: Boolean,
  disableExport: Boolean,
  highlightExport: Boolean,
  missingMedia: Number,
})
const emit = defineEmits(['import', 'export', 'login'])
const open = ref(false)
const fileInput = ref(null)

function chooseAction(action) {
  if (action === 'import' && props.signedIn) {
    fileInput.value?.click()
    return
  }
  open.value = false
  if (action === 'export' && (props.signedIn || props.studio === 'video')) emit('export')
  else emit('login')
}

function selectFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file || !props.signedIn || props.disableImport) return
  open.value = false
  emit('import', file)
}
</script>

<template>
  <button type="button" aria-label="Importar ou exportar projeto" aria-haspopup="dialog" :aria-expanded="open" @click="open = true">
    <q-icon name="mdi-folder-arrow-down-outline" size="20px" />
    <q-tooltip>Importar ou exportar projeto</q-tooltip>
  </button>
  <q-dialog v-model="open" aria-labelledby="project-zip-title">
    <q-card class="aito-ai-theme project-zip">
      <header><h2 id="project-zip-title">Arquivos do projeto</h2><q-btn v-close-popup flat round dense icon="mdi-close" aria-label="Fechar" /></header>
      <p>Escolha um arquivo .zip exportado pelo {{ studio === 'video' ? 'VideoStudio' : 'MarketingStudio' }}. Ele contém o projeto e as mídias disponíveis.</p>
      <small v-if="missingMedia">{{ missingMedia }} mídia(s) indisponível(is) ficarão fora do ZIP.</small>
      <input ref="fileInput" type="file" accept=".zip,application/zip" hidden @change="selectFile" />
      <div class="project-zip__actions">
        <q-btn no-caps outline icon="mdi-folder-arrow-down-outline" label="Importar Projeto" :disable="disableImport" @click="chooseAction('import')" />
        <q-btn no-caps unelevated icon="mdi-folder-arrow-up-outline" label="Exportar projeto" class="project-zip__download"
          :class="{ 'project-zip__download--urgent': highlightExport }" :disable="disableExport" @click="chooseAction('export')" />
      </div>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.project-zip { width: min(430px, 100%); padding: 18px; background: var(--aito-ai-surface); color: var(--aito-ai-text); }
.project-zip header { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.project-zip h2 { margin: 0; font-size: 1.1rem; line-height: 1.45; font-weight: 700; }
.project-zip p { margin: 8px 0 0; line-height: 1.5; }
.project-zip small { display: block; margin-top: 8px; color: var(--aito-ai-muted); }
.project-zip__actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.project-zip__actions .q-btn { flex: 1 1 150px; min-height: 44px; border-radius: 10px; color: var(--aito-ai-accent); font-weight: 650; }
.project-zip .project-zip__download { border: 1px solid var(--aito-ai-line); color: var(--aito-ai-text); background: var(--aito-ai-panel); }
.project-zip .project-zip__download--urgent { color: var(--aito-ai-on-accent); background: var(--aito-ai-gradient); }
</style>
