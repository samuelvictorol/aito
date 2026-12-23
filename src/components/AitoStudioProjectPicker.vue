<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useAitoIATheme } from 'src/composables/useAitoIATheme'
import { AITOIA_STUDIO_LIMIT, canRenewStudio } from 'src/services/aitoiaLocal'
import AitoProjectZipActions from './AitoProjectZipActions.vue'

const props = defineProps({
  projects: { type: Array, default: () => [] },
  activeId: { type: String, default: '' },
  loading: Boolean,
  disabled: Boolean,
  storageError: { type: String, default: '' },
  cloudState: { type: String, default: 'local' },
  drawer: Boolean,
  colored: Boolean,
  studio: { type: String, required: true },
  signedIn: Boolean,
  highlightExport: Boolean,
  missingMedia: Number,
})
const emit = defineEmits(['create', 'open', 'remove', 'renew', 'import', 'export', 'login'])
const { isDark } = useAitoIATheme()
const deleting = ref(false)
const now = ref(Date.now())
let timer
onMounted(() => { timer = setInterval(() => { now.value = Date.now() }, 10000) })
onUnmounted(() => clearInterval(timer))
const activeProject = computed(() => props.projects.find(project => project.id === props.activeId))
const atLimit = computed(() => props.projects.length >= AITOIA_STUDIO_LIMIT)
const canRenew = computed(() => canRenewStudio(activeProject.value?.expiresAt, now.value))
const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const expirationLabel = computed(() => {
  const value = Number(activeProject.value?.expiresAt)
  return Number.isFinite(value) && value > 0 ? date.format(value) : ''
})
const projectColor = project => /^#[0-9a-f]{6}$/i.test(project?.projectColor || '') ? project.projectColor : '#13BC9D'
</script>

<template>
  <div class="aito-projects" :class="{ 'aito-projects--drawer': drawer }">
    <div class="aito-projects__controls">
      <div v-if="signedIn" class="aito-projects__selector">
        <span id="aito-project-list-title"><q-icon name="mdi-folder-multiple-outline" size="18px" /> Projetos · {{ projects.length }}/{{ AITOIA_STUDIO_LIMIT }}</span>
        <q-select v-if="colored" class="aito-projects__color-select" :model-value="activeProject" :options="projects"
          option-label="title" option-value="id" behavior="menu" :dark="isDark" outlined dense aria-label="Escolher projeto"
          :disable="disabled || loading || !projects.length" :loading="loading" :display-value="activeProject?.title || 'Nenhum projeto salvo'"
          @update:model-value="project => emit('open', project.id)">
          <template v-if="activeProject" #selected><span class="aito-projects__color-option"><i :style="{ backgroundColor: projectColor(activeProject) }" aria-hidden="true" />{{ activeProject.title }}</span></template>
          <template #option="{ itemProps, opt }"><q-item v-bind="itemProps"><q-item-section><span class="aito-projects__color-option"><i :style="{ backgroundColor: projectColor(opt) }" aria-hidden="true" />{{ opt.title }}</span></q-item-section></q-item></template>
        </q-select>
        <select v-else :value="activeId" aria-labelledby="aito-project-list-title" :disabled="disabled || loading || !projects.length" @change="emit('open', $event.target.value)">
          <option v-if="!activeId" value="" disabled>{{ loading ? 'Carregando projetos…' : projects.length ? 'Escolha um projeto' : 'Nenhum projeto salvo' }}</option>
          <option v-for="project in projects" :key="project.id" :value="project.id">{{ project.title }}</option>
        </select>
      </div>
      <button v-if="signedIn" type="button" :disabled="disabled || loading || atLimit" @click="emit('create')"><q-icon name="mdi-plus" size="19px" /> Novo projeto</button>
      <button v-else type="button" @click="emit('login')"><q-icon name="mdi-login" size="19px" /> Entrar para salvar projetos</button>
      <AitoProjectZipActions :studio="studio" :signed-in="signedIn" :disable-import="disabled || loading || atLimit"
        :disable-export="disabled || loading || (signedIn && studio === 'marketing' && !activeId)"
        :highlight-export="highlightExport" :missing-media="missingMedia" @login="emit('login')" @import="emit('import', $event)" @export="emit('export')" />
      <button v-if="activeProject" type="button" aria-label="Excluir projeto" :disabled="disabled || loading" @click="deleting = true"><q-icon name="mdi-delete-outline" size="20px" /></button>
    </div>
    <small v-if="atLimit">Exclua um projeto para criar ou importar outro.</small>
    <small v-if="activeProject" role="status">
      <template v-if="cloudState === 'pending'">Alterações pendentes · </template>
      <template v-else-if="cloudState === 'saving'">Sincronizando · </template>
      <template v-else-if="cloudState === 'saved'"><q-icon name="mdi-cloud-check-outline" /> Salvo na nuvem · </template>
      <template v-else-if="cloudState === 'local'"><q-icon name="mdi-cloud-off-outline" /> Apenas neste aparelho · </template>
      {{ expirationLabel ? `Expira em ${expirationLabel}` : 'Prazo indisponível' }}
    </small>
    <q-btn v-if="canRenew" outline no-caps color="teal-3" icon="mdi-calendar-plus" label="Renovar por 30 dias" :disable="disabled || loading" @click="emit('renew', activeId)" />
    <small v-if="storageError" class="aito-projects__error" role="status">{{ storageError }}</small>
    <q-dialog v-model="deleting">
      <q-card class="aito-ai-theme aito-projects__dialog">
        <q-card-section><h2>Excluir projeto?</h2><p>A montagem e as referências de {{ activeProject?.title }} serão removidas. Cenas reutilizadas em outros projetos continuam lá até a data de expiração.</p></q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat no-caps label="Cancelar" />
          <q-btn v-close-popup unelevated no-caps color="red-9" label="Excluir" :disable="disabled || loading || !activeId" @click="emit('remove', activeId)" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<style scoped>
.aito-projects { display: grid; gap: 5px; min-width: 0; }
.aito-projects__controls { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; }
.aito-projects__selector { display: flex; align-items: center; gap: 9px; min-width: 0; }
.aito-projects__selector > span { display: inline-flex; align-items: center; gap: 5px; font-weight: 700; }
.aito-projects__controls select, .aito-projects__controls button { min-height: 37px; border: 1px solid var(--aito-ai-line); border-radius: 8px; background: var(--aito-ai-panel); color: var(--aito-ai-text); padding: 5px 8px; font: inherit; }
.aito-projects__controls select { min-width: 0; width: min(200px, 100%); text-overflow: ellipsis; }
.aito-projects__color-select { width: 100%; min-width: 0; }
.aito-projects__color-option { display: inline-flex; align-items: center; gap: 9px; min-width: 0; overflow-wrap: anywhere; }
.aito-projects__color-option i { display: inline-block; width: 10px; height: 10px; flex: 0 0 10px; border-radius: 50%; border: 1px solid var(--aito-ai-line); }
.aito-projects__controls button { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
.aito-projects__controls button:disabled { opacity: .54; cursor: not-allowed; }
.aito-projects__controls button:focus-visible, .aito-projects__controls select:focus-visible { outline: 2px solid var(--aito-ai-accent); outline-offset: 2px; }
.aito-projects--drawer { gap: 9px; }
.aito-projects--drawer .aito-projects__controls { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px; }
.aito-projects--drawer .aito-projects__controls:has([aria-label="Excluir projeto"]) { grid-template-columns: minmax(0, 1fr) auto auto; }
.aito-projects--drawer .aito-projects__selector { display: grid; grid-column: 1 / -1; align-items: stretch; gap: 8px; }
.aito-projects--drawer .aito-projects__selector > span { font-size: .9rem; }
.aito-projects--drawer .aito-projects__controls select { width: 100%; padding-inline: 11px; }
.aito-projects--drawer .aito-projects__controls button { justify-content: center; padding-inline: 10px; }
.aito-projects--drawer .aito-projects__controls :is(select, button) { min-height: 44px; }
.aito-projects--drawer small { line-height: 1.4; }
.aito-projects small { color: var(--aito-ai-muted); }
.aito-projects__error { color: var(--aito-ai-error) !important; }
.aito-projects__dialog { width: min(420px, 95vw); background: var(--aito-ai-surface); color: var(--aito-ai-text); }
.aito-projects__dialog h2 { margin: 0 0 8px; font-size: 1.15rem; }
.aito-projects__dialog p { margin: 0; }
</style>
