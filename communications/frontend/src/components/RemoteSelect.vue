<script setup>
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useQuasar } from 'quasar'
import { errorMessage } from '../services/http.js'
import { fetchByIds, fetchOptions, optionId } from '../services/remote-options.js'

const props = defineProps({
  path: { type: String, required: true },
  params: { type: Object, default: () => ({}) },
  modelValue: { type: [Array, String, Number], default: null },
  multiple: { type: Boolean, default: true },
  summarize: Boolean,
  optionLabel: { type: [Function, String], default: 'name' },
  optionValue: { type: [Function, String], default: null },
  loading: Boolean,
})
const emit = defineEmits(['update:modelValue', 'selected'])
const $q = useQuasar()
const field = (item, key) => !item ? null : typeof key === 'function' ? key(item) : item?.[key]
const id = item => field(item, props.optionValue || optionId)
const label = item => item?.unresolved ? String(item.id) : field(item, props.optionLabel)
const paramsKey = computed(() => JSON.stringify([props.path, props.params]))
const ids = computed(() => [].concat(props.modelValue ?? []).filter(Boolean).map(String))
const summarized = computed(() => props.summarize && props.multiple && ids.value.length > 40)
const options = shallowRef([])
const selected = shallowRef(new Map())
const values = computed(() => {
  const rows = ids.value.map(key => selected.value.get(key) || { id: key, unresolved: true })
  return props.multiple ? rows : rows[0] || null
})
const busy = ref(false)
const hasMore = ref(false)
const limit = 40
let search = ''
let page = 0
let loadRequest
let selectionRequest

function notify(error) {
  $q.notify({ type: 'negative', message: errorMessage(error, 'Não foi possível carregar as opções.') })
}

function update(value) {
  const rows = [].concat(value ?? [])
  selectionRequest?.abort()
  selected.value = new Map(rows.filter(row => !row.unresolved).map(row => [String(id(row)), row]))
  const keys = rows.map(row => row.unresolved ? row.id : id(row))
  emit('update:modelValue', props.multiple ? keys : keys[0] ?? null)
}

watch(paramsKey, () => {
  loadRequest?.abort()
  busy.value = hasMore.value = false
  options.value = []
  selected.value = new Map()
})
watch([paramsKey, () => ids.value.join(',')], async () => {
  selectionRequest?.abort()
  const controller = selectionRequest = new AbortController()
  const records = new Map(ids.value.filter(key => selected.value.has(key)).map(key => [key, selected.value.get(key)]))
  const missing = summarized.value ? [] : ids.value.filter(key => !records.has(key))
  try {
    if (missing.length) {
      const rows = await fetchByIds(props.path, missing, props.params, controller.signal)
      if (controller.signal.aborted) return
      for (const row of rows) records.set(String(id(row)), row)
    }
    selected.value = records
    const result = ids.value.map(key => records.get(key)).filter(Boolean)
    emit('selected', props.multiple ? result : result[0] || null)
  } catch (error) {
    if (!controller.signal.aborted) notify(error)
  }
}, { immediate: true })

async function load(next, done = callback => callback()) {
  loadRequest?.abort()
  const controller = loadRequest = new AbortController()
  busy.value = true
  try {
    const data = await fetchOptions(props.path, { ...props.params, page: next, limit, search: search || undefined }, controller.signal)
    if (controller.signal.aborted) return
    done(() => {
      page = next
      options.value = next === 1 ? data.items : [...options.value, ...data.items]
      hasMore.value = next < data.pages && data.items.length > 0
    })
  } catch (error) {
    if (controller.signal.aborted) return
    done(() => { if (next === 1) options.value = [] })
    notify(error)
  } finally {
    if (loadRequest === controller) busy.value = false
  }
}

function filter(text, done) {
  search = text.trim().slice(0, 160)
  hasMore.value = false
  load(1, done)
}
function nextPage() {
  if (hasMore.value && !busy.value) load(page + 1)
}
function scroll({ to, direction }) {
  if (direction !== 'decrease' && to >= options.value.length - 3) nextPage()
}
onBeforeUnmount(() => {
  loadRequest?.abort()
  selectionRequest?.abort()
})
</script>

<template>
  <q-select :model-value="values" :multiple="multiple" :options="options" :loading="loading || busy"
    :option-value="id" :option-label="label" use-input :input-debounce="300" :emit-value="false" :map-options="false"
    @update:model-value="update" @filter="filter" @virtual-scroll="scroll">
    <template v-if="summarized" #selected>{{ ids.length }} selecionados</template>
    <template v-if="$slots.option" #option="scope"><slot name="option" v-bind="scope" /></template>
    <template v-if="$slots.prepend" #prepend><slot name="prepend" /></template>
    <template v-if="$slots.append" #append><slot name="append" /></template>
    <template v-if="$slots.hint" #hint><slot name="hint" /></template>
    <template #no-option>
      <q-item><q-item-section>{{ busy ? 'Carregando…' : 'Nenhum resultado' }}</q-item-section></q-item>
    </template>
    <template v-if="hasMore" #after-options>
      <q-btn flat no-caps class="full-width" label="Carregar mais" :loading="busy" @click.stop="nextPage" />
    </template>
  </q-select>
</template>
