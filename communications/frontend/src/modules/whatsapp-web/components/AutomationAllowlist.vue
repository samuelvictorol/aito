<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { http, unwrap } from '../../../services/http.js'
import { api, messageOf } from '../services.js'

const props = defineProps({ blocked: Boolean })
const endpoint = props.blocked ? '/settings/automation-blocklist' : '/settings/automation-allowlist'
const title = props.blocked ? 'Blacklist' : 'Whitelist'
const selected = ref([])
const options = ref([])
const savedIds = ref([])
const loading = ref(false)
const saving = ref(false)
const ready = ref(false)
const status = ref('')
const error = ref('')
const helpOpen = ref(false)
const selectedIds = computed(() => selected.value.map(contact => contact.id))
const dirty = computed(() => selectedIds.value.length !== savedIds.value.length ||
  selectedIds.value.some(id => !savedIds.value.includes(id)))
let searchController

function contactLabel(contact) {
  return [contact.displayName || 'Contato sem nome', contact.phone, contact.active === false ? 'Indisponível' : '']
    .filter(Boolean).join(' · ')
}

function apply(data) {
  savedIds.value = data.contactIds
  selected.value = data.items
  ready.value = true
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    apply((await api.get(endpoint)).data)
  } catch (cause) {
    error.value = messageOf(cause)
  } finally {
    loading.value = false
  }
}

async function filter(value, update, abort) {
  searchController?.abort()
  const controller = new AbortController()
  searchController = controller
  try {
    const result = unwrap(await http.get('/contacts', {
      params: { search: value.trim(), active: true, limit: 20 },
      signal: controller.signal,
    }))
    if (!controller.signal.aborted) update(() => { options.value = result.items || [] })
  } catch (cause) {
    if (!controller.signal.aborted) {
      error.value = messageOf(cause)
      abort()
    }
  }
}

async function save() {
  if (!dirty.value || saving.value) return
  saving.value = true
  status.value = ''
  error.value = ''
  try {
    apply((await api.put(endpoint, { contactIds: selectedIds.value })).data)
    status.value = `${title} salva.`
  } catch (cause) {
    error.value = messageOf(cause)
  } finally {
    saving.value = false
  }
}

onMounted(load)
onUnmounted(() => searchController?.abort())
</script>

<template>
  <article class="card automation-list">
    <header class="automation-list__head">
      <q-icon :name="blocked ? 'block' : 'verified_user'" size="22px" aria-hidden="true" />
      <div><h2>{{ title }}</h2><p>{{ blocked ? 'Contatos bloqueados nas automações' : 'Contatos permitidos nas automações' }}</p></div>
      <q-btn flat round dense icon="help_outline" :aria-label="`Como funciona a ${title}`" @click="helpOpen = true" />
    </header>
    <q-select
      v-model="selected"
      :options="options"
      :option-label="contactLabel"
      :loading="loading"
      :disable="!ready || saving"
      :max-values="500"
      label="Buscar contato por nome ou telefone"
      option-value="id"
      input-debounce="300"
      dense
      outlined
      multiple
      use-chips
      use-input
      @filter="filter"
    >
      <template #no-option>
        <q-item><q-item-section>Nenhum contato encontrado.</q-item-section></q-item>
      </template>
    </q-select>
    <p v-if="ready" class="automation-list__scope">
      {{ selectedIds.length ? `${selectedIds.length} contato(s) selecionado(s)` : blocked ? 'Nenhum contato bloqueado.' : 'Lista vazia. Valem as regras normais de automação.' }}
    </p>
    <div class="automation-list__footer">
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-else-if="status" role="status">{{ status }}</p>
      <q-btn v-if="error && !ready" outline no-caps label="Tentar novamente" :loading="loading" @click="load" />
      <q-btn v-else unelevated color="primary" no-caps label="Salvar lista" :disable="!dirty || !ready" :loading="saving" @click="save" />
    </div>
    <q-dialog v-model="helpOpen">
      <q-card class="automation-list__help" role="document">
        <q-card-section>
          <h2>Como funciona a {{ title }}</h2>
          <p v-if="blocked">O bot, a IA e os fluxos nunca respondem automaticamente a quem estiver nesta lista. Se o mesmo contato também estiver na Whitelist, o bloqueio tem prioridade.</p>
          <p v-else>Quando esta lista tem contatos, o bot, a IA e os fluxos só respondem automaticamente aos contatos selecionados. Com a lista vazia, valem as regras normais de automação e os bloqueios da Blacklist.</p>
          <p>As mensagens continuam chegando à caixa de entrada e podem ser respondidas manualmente.</p>
        </q-card-section>
        <q-card-actions align="right"><q-btn flat no-caps label="Entendi" v-close-popup /></q-card-actions>
      </q-card>
    </q-dialog>
  </article>
</template>

<style scoped>
.automation-list{min-width:0;padding:16px;display:grid;align-content:start;gap:10px}
.automation-list__head{display:flex;align-items:center;gap:10px}
.automation-list__head>.q-icon,.automation-list__head>.q-btn{color:var(--q-primary)}
.automation-list__head>.q-btn{margin-left:auto;min-width:36px;min-height:36px}
.automation-list h2,.automation-list__help h2{margin:0;font:800 1.08rem Inter,'Segoe UI',sans-serif}
.automation-list p,.automation-list__help p{margin:3px 0 0;font-size:.8rem;line-height:1.5}
.automation-list__help{width:min(440px, 100%);border-radius:16px}
.automation-list__help p{margin-top:10px;font-size:.9rem}
.automation-list__footer{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:10px;margin-top:auto}
.automation-list__footer p{margin-right:auto}
.automation-list__footer [role=alert]{color:#a02839}
</style>
