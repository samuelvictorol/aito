<script setup>
import { computed, ref, shallowRef, watch } from 'vue'
import { errorMessage, http, unwrap } from '../services/http.js'

const memberIds = defineModel({ type: Array, required: true })
const selected = computed(() => new Set(memberIds.value))
const selectedOnly = ref(false)
const search = ref('')
const page = ref(1)
const limit = 10
const rows = shallowRef([])
const busy = ref(false)
const error = ref('')
const total = ref(0)
const pages = computed(() => Math.max(1, Math.ceil(total.value / limit)))

function toggle(id, checked) {
  memberIds.value = checked
    ? [...memberIds.value, id]
    : memberIds.value.filter(item => item !== id)
}

// Keep IDs from the group even for members that aren't on the active page.
// The selected tab resolves at most ten labels, without mapping 10,000 chips.
const selectedPage = computed(() => selectedOnly.value
  ? memberIds.value.slice((page.value - 1) * limit, page.value * limit)
  : null)

watch([selectedOnly, search], () => { page.value = 1 })
watch([page, search, selectedPage], async (_value, _previous, onCleanup) => {
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  const ids = selectedPage.value
  error.value = ''
  rows.value = []
  busy.value = false
  if (ids && !ids.length) {
    total.value = memberIds.value.length
    page.value = pages.value
    return
  }
  busy.value = true
  try {
    const params = ids ? { ids: ids.join(','), page: 1, limit } : {
      active: true, page: page.value, limit, search: search.value?.trim() || undefined, match: 'contains',
    }
    const data = unwrap(await http.get('/contacts', { params, signal: controller.signal }))
    if (controller.signal.aborted) return
    if (ids) {
      const byId = new Map(data.items.map(item => [item.id, item]))
      rows.value = ids.map(id => byId.get(id) || { id, displayName: 'Contato indisponível' })
      total.value = memberIds.value.length
    } else {
      rows.value = data.items
      total.value = data.total
    }
    if (page.value > pages.value) page.value = pages.value
  } catch (cause) {
    if (!controller.signal.aborted) error.value = errorMessage(cause, 'Não foi possível consultar os membros.')
  } finally {
    if (!controller.signal.aborted) busy.value = false
  }
}, { immediate: true })
</script>

<template>
  <section aria-label="Membros do grupo">
    <div class="row items-center justify-between q-mb-sm">
      <strong>Membros ({{ memberIds.length }})</strong>
      <q-toggle v-model="selectedOnly" dense label="Só selecionados" />
    </div>
    <q-input v-if="!selectedOnly" v-model="search" debounce="350" maxlength="200" dense outlined clearable
      label="Buscar contato para adicionar" @keydown.enter.prevent />
    <q-linear-progress v-if="busy" indeterminate />
    <p v-else-if="error" class="q-mt-sm text-negative" role="alert">{{ error }}</p>
    <p v-else-if="!rows.length" class="q-mt-sm">{{ selectedOnly ? 'Nenhum membro selecionado.' : 'Nenhum contato encontrado.' }}</p>
    <q-list v-else separator class="members q-mt-xs" :key="page">
      <q-item v-for="row in rows" :key="row.id" tag="label" dense>
        <q-item-section side>
          <q-checkbox :model-value="selected.has(row.id)" :disable="!selected.has(row.id) && selected.size >= 10000"
            :aria-label="row.displayName" @update:model-value="toggle(row.id, $event)" />
        </q-item-section>
        <q-item-section data-sensitive>
          <q-item-label>{{ row.displayName || row.name || 'Sem nome' }}</q-item-label>
          <q-item-label caption>{{ row.email || row.phone || row.telegramUsername }}</q-item-label>
        </q-item-section>
      </q-item>
    </q-list>
    <div v-if="pages > 1" class="row items-center justify-end q-mt-xs">
      <q-btn type="button" flat round dense icon="chevron_left" aria-label="Página anterior de membros" :disable="busy || page <= 1" @click="page--" />
      <span>{{ page }} / {{ pages }}</span>
      <q-btn type="button" flat round dense icon="chevron_right" aria-label="Próxima página de membros" :disable="busy || page >= pages" @click="page++" />
    </div>
  </section>
</template>

<style scoped>
.members { max-height: 15rem; overflow-y: auto; overflow-wrap: anywhere; }
</style>
