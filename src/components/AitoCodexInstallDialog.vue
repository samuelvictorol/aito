<script setup>
import { useId } from 'vue'
import { codexInstallSteps } from 'src/services/aitoCodexInstall'
import AitoCodexDownloads from './AitoCodexDownloads.vue'
import AitoCodexInstallVideo from './AitoCodexInstallVideo.vue'

const open = defineModel({ type: Boolean, default: false })
const titleId = useId()
</script>

<template>
  <q-dialog v-model="open" :aria-labelledby="titleId">
    <q-card dark class="codex-install">
      <header>
        <img src="/codex-app-icon.png" alt="" width="32" height="32" />
        <h2 :id="titleId">Instalar AitoCodex no Windows</h2>
        <q-btn v-close-popup flat round dense icon="mdi-close" aria-label="Fechar guia de instalação" />
      </header>
      <AitoCodexDownloads />
      <ol>
        <li v-for="step in codexInstallSteps" :key="step.title"><strong>{{ step.title }}</strong><p>{{ step.text }}</p></li>
      </ol>
      <AitoCodexInstallVideo collapsible />
    </q-card>
  </q-dialog>
</template>

<style scoped>
.codex-install { display: grid; gap: 1.1rem; width: min(600px, 100%); padding: clamp(18px, 4vw, 28px); border: 1px solid #396460; border-radius: 16px; background: #0a1c1e; color: #f2fcf7; }
.codex-install header { display: flex; gap: 10px; align-items: center; }
.codex-install h2 { flex: 1; margin: 0; font-size: clamp(1.12rem, 4vw, 1.45rem); font-weight: 700; line-height: 1.3; }
.codex-install ol { display: grid; gap: .9rem; padding-left: 1.65rem; margin: 0; }
.codex-install li { padding-left: .35rem; }
.codex-install li::marker { color: #92e2cc; font-weight: 700; }
.codex-install p { margin: .2rem 0 0; color: #c0d4d1; line-height: 1.55; }
</style>
