<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { api } from 'boot/axios'
import { financeHeaders } from 'src/services/purchase-history'

const modalities = [
  { label: 'Todas as figurinhas', value: '' },
  { label: 'Com áudio', value: 'sticker_creation_audio' },
  { label: 'Sem áudio', value: 'sticker_creation' },
]
const states = { applied: 'Cobrada', reserved: 'Reservada', released: 'Liberada', reconciliation: 'Em conferência' }
const number = new Intl.NumberFormat('pt-BR')
const date = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'medium' })
const limit = 10
const operation = ref('')
const rows = ref([])
const page = ref(0)
const total = ref(0)
const busy = ref(true)
const failed = ref(false)
let request

async function load(nextPage = 0) {
  request?.abort()
  const controller = new AbortController()
  request = controller
  busy.value = true
  failed.value = false
  try {
    const { data } = await api.get('/aito-tokens/admin/usage/live', {
      ...financeHeaders(true), signal: controller.signal,
      params: { feature: 'whatsapp_stickers', provider: 'aito', operation: operation.value || undefined, offset: nextPage * limit, limit },
    })
    if (controller.signal.aborted) return
    rows.value = data.data.logs
    total.value = data.data.total
    page.value = nextPage
  } catch {
    if (!controller.signal.aborted) failed.value = true
  } finally {
    if (!controller.signal.aborted) busy.value = false
  }
}
onMounted(() => load())
onBeforeUnmount(() => request?.abort())
</script>

<template>
  <section class="sticker-charges" aria-labelledby="sticker-charges-title">
    <header>
      <div><h3 id="sticker-charges-title">Cobranças de figurinhas</h3><p>Últimos 30 dias · Horário de Brasília</p></div>
      <q-select v-model="operation" outlined dense dark emit-value map-options :options="modalities"
        label="Modalidade" @update:model-value="load(0)" />
      <q-btn round flat icon="mdi-refresh" aria-label="Atualizar cobranças de figurinhas" :loading="busy" @click="load(page)" />
    </header>
    <p v-if="failed" role="alert">Não foi possível consultar o extrato. <q-btn flat no-caps label="Tentar novamente" @click="load(page)" /></p>
    <p v-else-if="busy" role="status">Consultando o extrato…</p>
    <p v-else-if="!rows.length" role="status">Nenhuma cobrança de figurinha no período para esta modalidade.</p>
    <ul v-else>
      <li v-for="row in rows" :key="row._id">
        <div>
          <strong>{{ row.operation === 'sticker_creation_audio' ? 'Figurinha com áudio' : 'Figurinha sem áudio' }}</strong>
          <span>{{ row.actorName || row.clientName || row.actorId || row.clientId }} · {{ row.title }}</span>
        </div>
        <div><time :datetime="row.createdAt">{{ date.format(new Date(row.createdAt)) }}</time>
          <span>{{ states[row.state] || row.state }}</span></div>
        <strong class="sticker-charges__amount">{{ row.billedAitoTokens == null ? '—' : number.format(row.billedAitoTokens) + ' AitoTokens' }}</strong>
        <small>Requisição <code>{{ row.requestId }}</code></small>
      </li>
    </ul>
    <nav v-if="!failed && total > limit" aria-label="Páginas de cobranças de figurinhas">
      <q-btn flat no-caps label="Anterior" :disable="busy || page === 0" @click="load(page - 1)" />
      <span>{{ page + 1 }} de {{ Math.ceil(total / limit) }}</span>
      <q-btn flat no-caps label="Próxima" :disable="busy || (page + 1) * limit >= total" @click="load(page + 1)" />
    </nav>
  </section>
</template>

<style scoped>
.sticker-charges { padding-block: 1.5rem; border-block-start: 1px solid #39534e; margin-block-start: 1.5rem; }
header, nav { display: flex; gap: .75rem; align-items: center; flex-wrap: wrap; }
header > div:first-child { flex: 1 1 15rem; }
h3 { margin: 0; font-size: 1.3rem; line-height: 1.3; }
header p, li span, small { color: #bfd7d0; }
header p { margin: .35rem 0 0; }
.q-select { min-width: 12rem; }
ul { list-style: none; padding: 0; margin-block: 1rem; }
li { display: grid; grid-template-columns: 1.4fr 1fr auto; align-items: start; gap: .3rem 1rem; padding-block: .85rem; border-block-start: 1px solid #39534e; }
li > div { display: grid; gap: .2rem; overflow-wrap: anywhere; }
small { grid-column: 1 / -1; overflow-wrap: anywhere; }
.sticker-charges__amount { font-variant-numeric: tabular-nums; color: #99f7d7; }
nav { justify-content: flex-end; }
@media (max-width: 600px) { li { grid-template-columns: 1fr; } }
</style>
