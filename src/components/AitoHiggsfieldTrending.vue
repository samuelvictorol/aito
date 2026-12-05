<script setup>
import { computed, ref, watch } from 'vue'
import { higgsfieldReferenceCategories, searchHiggsfieldReferenceCollections, validateHiggsfieldReferenceFile } from 'src/data/higgsfieldReferenceCollections'

const props = defineProps({ signedIn: Boolean, disabled: Boolean, disabledReason: String })
const emit = defineEmits(['source', 'login'])
const expanded = ref(true)
const query = ref('')
const category = ref('all')
const rightsConfirmed = ref(false)
const picker = ref(null)
const fileError = ref('')
const collections = computed(() => searchHiggsfieldReferenceCollections(query.value, category.value))

watch(() => props.signedIn, signedIn => {
  if (!signedIn) { rightsConfirmed.value = false; fileError.value = '' }
})

function selectFile(event) {
  const target = event.target
  const file = target.files?.[0]
  target.value = '' // Allow retrying the same file after correcting an error.
  fileError.value = ''
  if (!file || props.disabled || !props.signedIn || !rightsConfirmed.value) return
  const error = validateHiggsfieldReferenceFile(file)
  if (error) { fileError.value = error; return }
  emit('source', file)
  rightsConfirmed.value = false
}
</script>

<template>
  <details id="higgsfield-trending" class="higgsfield-trending" :open="expanded" @toggle="expanded = $event.currentTarget.open">
    <summary>
      <q-icon name="mdi-fire" size="25px" aria-hidden="true" />
      <span>Trending · Higgsfield</span>
      <span class="higgsfield-trending__external">Explorar no site oficial</span>
      <q-icon class="higgsfield-trending__chevron" name="mdi-chevron-down" size="22px" aria-hidden="true" />
    </summary>
    <div v-if="expanded" class="higgsfield-trending__body">
      <div class="higgsfield-trending__intro">
        <div>
          <h3>Encontre referências e tendências</h3>
          <p>As publicações da comunidade podem ser exploradas no Higgsfield. Não há um feed público documentado para integrá-las aqui; os atalhos abaixo abrem as coleções oficiais, sem copiar nem hospedar vídeos de terceiros.</p>
          <p class="higgsfield-trending__docs">
            <a href="https://higgsfield.ai/creator-hub/help-center/community/what-is-higgsfield-community" target="_blank" rel="noopener noreferrer">Como funciona a comunidade</a>
            · <a href="https://docs.higgsfield.ai/docs" target="_blank" rel="noopener noreferrer">API oficial</a>
            · <a href="https://higgsfield.ai/terms-of-use-agreement" target="_blank" rel="noopener noreferrer">Termos da plataforma</a>
          </p>
        </div>
        <a class="higgsfield-trending__primary" href="https://higgsfield.ai/" target="_blank" rel="noopener noreferrer">
          Ver Trending <q-icon name="mdi-open-in-new" size="17px" aria-hidden="true" />
        </a>
      </div>
      <div class="higgsfield-trending__controls">
        <label class="higgsfield-trending__search">
          <q-icon name="mdi-magnify" size="20px" aria-hidden="true" />
          <input v-model="query" type="search" placeholder="Buscar coleções (ex.: dança, animação)" aria-label="Buscar coleções Higgsfield" />
        </label>
        <div class="higgsfield-trending__filters" role="group" aria-label="Categorias das coleções Higgsfield">
          <button v-for="item in higgsfieldReferenceCategories" :key="item.id" type="button"
            :aria-pressed="category === item.id" @click="category = item.id">{{ item.label }}</button>
        </div>
      </div>
      <p class="higgsfield-trending__count" aria-live="polite">{{ collections.length }} {{ collections.length === 1 ? 'coleção' : 'coleções' }} · Abertura em nova aba</p>
      <div v-if="collections.length" class="higgsfield-trending__grid">
        <a v-for="item in collections" :key="item.id" :href="item.url" target="_blank" rel="noopener noreferrer"
          class="higgsfield-trending__card" :class="`higgsfield-trending__card--${item.tone}`">
          <div class="higgsfield-trending__visual">
            <q-icon :name="item.icon" size="38px" aria-hidden="true" />
            <q-icon class="higgsfield-trending__out" name="mdi-arrow-top-right" size="19px" aria-hidden="true" />
          </div>
          <div class="higgsfield-trending__card-body">
            <small>{{ item.label }}</small>
            <strong>{{ item.title }}</strong>
            <p>{{ item.description }}</p>
            <span v-if="item.creation" class="higgsfield-trending__account">Pode exigir conta para usar a ferramenta</span>
          </div>
        </a>
      </div>
      <div v-else class="higgsfield-trending__empty" role="status">
        Nenhuma coleção encontrada. <button type="button" @click="query = ''; category = 'all'">Limpar filtros</button>
      </div>
      <div class="higgsfield-trending__import">
        <div>
          <h3><q-icon name="mdi-filmstrip" size="20px" aria-hidden="true" /> Usar vídeo no projeto</h3>
          <p>Se você já tem o arquivo original, importe-o diretamente do seu dispositivo para o Vídeo Master. Não importamos vídeos nem links de publicações do Higgsfield.</p>
          <label v-if="signedIn" class="higgsfield-trending__rights"><input v-model="rightsConfirmed" type="checkbox" :disabled="disabled" /> O vídeo é meu ou tenho autorização para utilizá-lo.</label>
          <p v-else class="higgsfield-trending__notice">Entre para importar um arquivo no seu projeto.</p>
        </div>
        <input ref="picker" type="file" accept="video/*" hidden aria-label="Selecionar vídeo autorizado" @change="selectFile" />
        <button v-if="!signedIn" class="higgsfield-trending__upload" type="button" @click="emit('login')">
          <q-icon name="mdi-login" size="20px" aria-hidden="true" /> Entrar para importar
        </button>
        <button v-else class="higgsfield-trending__upload" type="button" :disabled="disabled || !rightsConfirmed" @click="picker?.click()">
          <q-icon name="mdi-folder-open-outline" size="20px" aria-hidden="true" /> Importar vídeo autorizado
        </button>
        <p v-if="disabled && disabledReason" class="higgsfield-trending__notice" role="status">{{ disabledReason }}</p>
        <p v-if="fileError" class="higgsfield-trending__error" role="alert">{{ fileError }}</p>
      </div>
    </div>
  </details>
</template>

<style scoped>
.higgsfield-trending { grid-column: 1 / -1; min-width: 0; margin-block-start: 1rem; color: var(--aito-ai-text); background: var(--aito-ai-surface); border: 1px solid var(--aito-ai-line); border-radius: 14px; overflow: hidden; }
.higgsfield-trending summary { display: flex; align-items: center; gap: .65rem; min-height: 56px; padding: .9rem clamp(14px,2.3vw,22px); border-radius: 13px; background: linear-gradient(130deg,#141a1a,#0b0d11 75%); color: #fff; list-style: none; font-size: 1rem; font-weight: 730; cursor: pointer; }
.higgsfield-trending[open] > summary { border-radius: 13px 13px 0 0; }
.higgsfield-trending summary::-webkit-details-marker { display: none; }
.higgsfield-trending summary > .q-icon { flex: none; color: #b6f6df; }
.higgsfield-trending__external { margin-left: auto; color: #c7d6d0; font-weight: 500; font-size: .73rem; }
.higgsfield-trending__chevron { margin-left: auto; }
.higgsfield-trending[open] .higgsfield-trending__chevron { transform: rotate(180deg); }
.higgsfield-trending__body { padding: clamp(14px,2.3vw,22px); min-width: 0; }
.higgsfield-trending__intro { display: flex; align-items: center; gap: 14px; justify-content: space-between; flex-wrap: wrap; }
.higgsfield-trending__intro > div { flex: 1 1 220px; }
.higgsfield-trending h3 { font-size: 1rem; line-height: 1.4; margin: 0 0 4px; font-weight: 720; }
.higgsfield-trending p { font-size: .84rem; line-height: 1.5; color: var(--aito-ai-muted); margin: 0; }
.higgsfield-trending__docs { margin-top: 5px !important; font-size: .76rem !important; }
.higgsfield-trending__docs a { color: var(--aito-ai-accent); text-underline-offset: 2px; }
.higgsfield-trending__primary, .higgsfield-trending__upload { display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 9px 14px; min-height: 40px; border: 1px solid var(--aito-ai-line); border-radius: 10px; background: var(--aito-ai-gradient); box-shadow: inset 0 1px #ffffff55; color: var(--aito-ai-on-accent); font-size: .83rem; font-weight: 700; text-decoration: none; cursor: pointer; text-align: center; }
.higgsfield-trending__upload:disabled { opacity: .55; cursor: default; }
.higgsfield-trending__controls { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 16px 0 8px; }
.higgsfield-trending__search { display: flex; align-items: center; gap: 7px; flex: 1 1 220px; min-width: 0; min-height: 40px; border: 1px solid var(--aito-ai-line); border-radius: 9px; padding-inline: 10px; background: var(--aito-ai-panel); color: var(--aito-ai-muted); }
.higgsfield-trending__search input { width: 100%; min-width: 0; background: transparent; border: 0; color: var(--aito-ai-text); font: inherit; font-size: .85rem; }
.higgsfield-trending__search input::placeholder { color: var(--aito-ai-muted); }
.higgsfield-trending__search input:focus { outline: none; }
.higgsfield-trending__search:focus-within { outline: 2px solid var(--aito-ai-accent); outline-offset: 1px; }
.higgsfield-trending__filters { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.higgsfield-trending__filters button { min-height: 36px; white-space: normal; border: 1px solid var(--aito-ai-line); border-radius: 99px; padding: 6px 11px; background: var(--aito-ai-panel); color: var(--aito-ai-text); font: inherit; font-size: .79rem; font-weight: 600; cursor: pointer; }
.higgsfield-trending__filters button[aria-pressed=true] { border-color: var(--aito-ai-accent); color: var(--aito-ai-accent); background: var(--aito-ai-accent-soft); }
.higgsfield-trending__count { margin-bottom: 10px !important; font-size: .74rem !important; }
.higgsfield-trending__grid { display: grid; grid-template-columns: repeat(auto-fill,minmax(min(202px,100%),1fr)); gap: 12px; }
.higgsfield-trending__card { display: flex; flex-direction: column; min-width: 0; overflow: hidden; color: var(--aito-ai-text); text-decoration: none; border-radius: 13px; border: 1px solid var(--aito-ai-line); background: var(--aito-ai-panel); }
.higgsfield-trending__card:hover { border-color: var(--aito-ai-accent); }
.higgsfield-trending__card--amber { --visual-tint: #a35e0a; --visual-shade: #2c120a; }
.higgsfield-trending__card--teal { --visual-tint: #167967; --visual-shade: #072d2d; }
.higgsfield-trending__card--violet { --visual-tint: #7050a0; --visual-shade: #24123e; }
.higgsfield-trending__card--blue { --visual-tint: #37658e; --visual-shade: #101e3c; }
.higgsfield-trending__card--pink { --visual-tint: #ac496f; --visual-shade: #360b25; }
.higgsfield-trending__visual { position: relative; display: grid; place-items: center; min-height: 78px; color: #fff; background: radial-gradient(ellipse at 30% 20%,var(--visual-tint),var(--visual-shade) 100%); }
.higgsfield-trending__out { position: absolute; top: 9px; right: 10px; opacity: .9; }
.higgsfield-trending__card-body { display: flex; flex: 1; flex-direction: column; gap: 5px; padding: 12px; min-width: 0; }
.higgsfield-trending__card-body small { font-size: .69rem; color: var(--aito-ai-accent); text-transform: uppercase; letter-spacing: .04em; font-weight: 700; }
.higgsfield-trending__card-body strong { font-size: .96rem; line-height: 1.3; }
.higgsfield-trending__card-body p { flex: 1; font-size: .78rem; }
.higgsfield-trending__account { font-size: .68rem; color: var(--aito-ai-muted); }
.higgsfield-trending__empty { padding: 26px 12px; text-align: center; border: 1px dashed var(--aito-ai-line); border-radius: 9px; color: var(--aito-ai-muted); }
.higgsfield-trending__empty button { border: 0; padding: 3px 5px; background: transparent; color: var(--aito-ai-accent); text-decoration: underline; font: inherit; cursor: pointer; }
.higgsfield-trending__import { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px; padding: 14px; margin-top: 16px; border: 1px solid var(--aito-ai-line); border-radius: 10px; background: var(--aito-ai-accent-soft); }
.higgsfield-trending__import > div { flex: 1 1 260px; min-width: 0; }
.higgsfield-trending__import h3 { display: flex; align-items: center; gap: 7px; }
.higgsfield-trending__rights { display: flex; align-items: center; gap: 7px; margin-top: 9px; font-size: .82rem; color: var(--aito-ai-text); cursor: pointer; }
.higgsfield-trending__rights input { width: 18px; height: 18px; flex: none; margin: 0; accent-color: var(--aito-ai-accent-strong); }
.higgsfield-trending__notice, .higgsfield-trending__error { width: 100%; }
.higgsfield-trending__error { color: var(--aito-ai-error) !important; }
.higgsfield-trending :is(button,a,summary):focus-visible { outline: 2px solid var(--aito-ai-accent); outline-offset: -3px; }
@media (max-width: 620px) {
  .higgsfield-trending__external { display: none; }
  .higgsfield-trending__grid { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 8px; }
  .higgsfield-trending__card-body { padding: 10px; }
  .higgsfield-trending__primary,.higgsfield-trending__upload { width: 100%; }
}
@media (max-width: 370px) { .higgsfield-trending__grid { grid-template-columns: minmax(0,1fr); } }
</style>
