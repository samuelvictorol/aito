<script setup>
import { computed } from 'vue'
import { maxUgcLineLength, maxUgcLines, ugcLanguages, ugcVoices } from 'src/services/aitoUgcCreator'

const props = defineProps({
  disabled: Boolean,
  projectVoices: { type: Array, default: () => [] },
  supportsVoice: Boolean,
})
const model = defineModel({ type: Object, required: true })
const sampleId = defineModel('sample', { type: String, default: '' })

const selectedVoice = computed({
  get: () => sampleId.value ? 'project:' + sampleId.value : model.value.voice,
  set: value => {
    sampleId.value = value.startsWith('project:') ? value.slice(8) : ''
    if (!sampleId.value) update('voice', value)
  },
})
const voiceOptions = computed(() => [
  ...ugcVoices,
  ...props.projectVoices.map(item => ({ value: 'project:' + item.id, label: item.title + ' · voz do projeto' })),
])

function update(field, value) { model.value = { ...model.value, [field]: value } }
function changeLine(index, value) {
  const lines = [...model.value.lines]
  lines[index] = value
  update('lines', lines)
}
</script>

<template>
  <section class="ugc-fields" aria-label="Voz e roteiro UGC">
    <div class="ugc-fields__choices">
      <label>Idioma das falas
        <select :value="model.language" :disabled="disabled" @change="update('language', $event.target.value)">
          <option v-for="language in ugcLanguages" :key="language.value" :value="language.value">{{ language.label }}</option>
        </select>
      </label>
      <label>Voz
        <select v-model="selectedVoice" :disabled="disabled" aria-describedby="ugc-voice-help">
          <option v-for="voice in voiceOptions" :key="voice.value" :value="voice.value">{{ voice.label }}</option>
        </select>
      </label>
    </div>
    <label v-if="model.language === 'other'">Qual idioma?
      <input :value="model.customLanguage" maxlength="60" placeholder="Ex. Italiano" :disabled="disabled"
        @input="update('customLanguage', $event.target.value)" />
    </label>
    <p id="ugc-voice-help" class="ugc-fields__hint">
      {{ sampleId ? supportsVoice ? 'O modelo recebe a voz salva como referência de interpretação.' : 'Escolha uma voz nativa ou remova referências incompatíveis para continuar.' : 'O modelo cria a voz a partir da direção escolhida.' }}
    </p>
    <div class="ugc-fields__heading">
      <strong>Falas <small>opcional</small></strong>
      <q-btn no-caps flat dense icon="mdi-message-plus-outline" label="Adicionar fala"
        :disable="disabled || model.lines.length >= maxUgcLines" @click="update('lines', [...model.lines, ''])" />
    </div>
    <div v-for="(line, index) in model.lines" :key="index" class="ugc-fields__bubble">
      <q-icon name="mdi-message-text-outline" aria-hidden="true" />
      <textarea :value="line" :aria-label="`Fala ${index + 1}`" rows="2" :maxlength="maxUgcLineLength"
        :disabled="disabled" placeholder="O que seu creator vai dizer?" @input="changeLine(index, $event.target.value)" />
      <q-btn flat round dense icon="mdi-close" :aria-label="`Remover fala ${index + 1}`" :disable="disabled"
        @click="update('lines', model.lines.filter((_, position) => position !== index))" />
    </div>
  </section>
</template>

<style scoped>
.ugc-fields { display: grid; gap: 10px; min-width: 0; }
.ugc-fields__choices { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.ugc-fields label { display: grid; gap: 4px; min-width: 0; font-weight: 650; }
.ugc-fields select, .ugc-fields input, .ugc-fields textarea {
  width: 100%; min-width: 0; font: inherit; color: var(--aito-ai-text); background: var(--aito-ai-panel);
  border: 1px solid var(--aito-ai-line); border-radius: 12px; padding: 9px 10px; min-height: 42px;
}
.ugc-fields__heading { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 5px; }
.ugc-fields small, .ugc-fields__hint { color: var(--aito-ai-muted); font-weight: 500; }
.ugc-fields__hint { margin: 0; font-size: .82rem; }
.ugc-fields__bubble {
  border-radius: 15px 15px 15px 4px; display: grid; align-items: start; grid-template-columns: auto minmax(0, 1fr) auto; gap: 8px;
  background: var(--aito-ai-panel); border: 1px solid var(--aito-ai-line); padding: 9px; color: var(--aito-ai-text);
}
.ugc-fields__bubble > .q-icon { margin: 9px 0 0 3px; }
.ugc-fields__bubble textarea { background: transparent; border: 0; resize: vertical; }
@media (max-width: 390px) { .ugc-fields__choices { grid-template-columns: 1fr; } }
</style>
