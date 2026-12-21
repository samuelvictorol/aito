<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { api } from 'boot/axios'
import { financeHeaders } from 'src/services/purchase-history'

const report = shallowRef(null)
const loading = ref(false)
const failed = ref(false)
const studio = ref('all')
const filter = ref('all')
const studios = { video: 'Vídeo', marketing: 'Marketing', chat: 'Chat' }
const operations = { save: 'Salvar projeto', list: 'Listar projetos', remove: 'Excluir projeto',
  renew: 'Renovar projeto', upload: 'Enviar mídia', download: 'Baixar mídia' }
const redis = computed(() => report.value?.redis)
const disk = computed(() => report.value?.disk)
const memoryFill = computed(() => redis.value?.limit && redis.value.used != null ? redis.value.used / redis.value.limit : null)
const diskFill = computed(() => disk.value?.total ? 1 - disk.value.free / disk.value.total : null)
const lowDisk = computed(() => disk.value && disk.value.free <= 256 * 1024 ** 2)
const slow = event => event.ms >= 1000
const error = event => event.status >= 400
const rows = computed(() => report.value?.events.filter(event =>
  (studio.value === 'all' || studio.value === event.studio) &&
  (filter.value === 'all' || (filter.value === 'slow' ? slow(event) : error(event)))) || [])
const format = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const stamp = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit' })
const ms = value => value == null ? '—' : format.format(value) + ' ms'
function bytes(value) {
  if (value == null) return '—'
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB']
  const unit = Math.min(units.length - 1, Math.floor(Math.log2(Math.max(1, value)) / 10))
  return format.format(value / 1024 ** unit) + ' ' + units[unit]
}

let request
let timer
async function refresh() {
  if (loading.value || document.hidden) return
  loading.value = true
  request = new AbortController()
  try {
    const { data } = await api.get('/aito-tokens/admin/usage/studio-storage',
      { ...financeHeaders(true), signal: request.signal, timeout: 10000 })
    report.value = data.data
    failed.value = false
  } catch {
    if (!request.signal.aborted) failed.value = true
  } finally { loading.value = false }
}
onMounted(() => {
  refresh()
  timer = setInterval(refresh, 15000)
  document.addEventListener('visibilitychange', refresh)
})
onBeforeUnmount(() => {
  clearInterval(timer)
  document.removeEventListener('visibilitychange', refresh)
  request?.abort()
})
</script>

<template>
  <section class="storage" aria-label="Monitoramento dos projetos">
    <div class="toolbar">
      <div>
        <h3>Projetos e Redis</h3>
        <small>Atualização a cada 15 s <template v-if="report">· Última leitura em {{ stamp.format(report.at) }}</template></small>
      </div>
      <q-btn outline no-caps icon="mdi-refresh" label="Atualizar" :loading="loading" @click="refresh" />
    </div>
    <q-banner v-if="failed" rounded class="bg-red-10 text-white" role="alert">
      Não foi possível atualizar o monitor. {{ report ? 'Os dados abaixo são da última leitura.' : 'Tente novamente.' }}
    </q-banner>
    <template v-if="report">
      <div class="health" :class="{ danger: !redis || !disk || report.check?.ok === false || lowDisk }" role="status">
        <q-icon name="mdi-cloud-outline" size="20px" />
        <strong>{{ redis ? 'Redis conectado' : 'Redis indisponível' }}</strong>
        <span v-if="!disk">Disco indisponível</span>
        <span v-else-if="lowDisk">Espaço insuficiente para novos uploads</span>
        <span v-if="report.check">
          Teste de gravação e leitura na inicialização {{ report.check.ok ? 'concluído' : 'falhou' }}
          · {{ stamp.format(report.check.at) }} · {{ ms(report.check.ms) }}
        </span>
      </div>
      <div class="metrics">
        <article>
          <span>Memória do Redis</span>
          <strong>{{ bytes(redis?.used) }} <small v-if="redis?.limit">/ {{ bytes(redis.limit) }}</small></strong>
          <q-linear-progress v-if="memoryFill != null" rounded dark size="6px" :value="Math.min(1, memoryFill)"
            :color="memoryFill >= 0.85 ? 'orange-4' : 'teal-3'" aria-label="Memória ocupada" />
          <small>Pico de {{ bytes(redis?.peak) }} · {{ redis?.evicted ?? '—' }} chaves expulsas</small>
        </article>
        <article>
          <span>Disco compartilhado</span>
          <strong>{{ bytes(disk?.free) }} <small>livres</small></strong>
          <q-linear-progress v-if="diskFill != null" rounded dark size="6px" :value="diskFill"
            :color="lowDisk || diskFill >= 0.8 ? 'orange-4' : 'teal-3'" aria-label="Disco ocupado" />
          <small>Total de {{ bytes(disk?.total) }} · Reserva de 256 MiB</small>
        </article>
        <article>
          <span>Latência do Redis</span>
          <strong>{{ ms(redis?.pingMs) }}</strong>
          <small>{{ redis?.ops ?? '—' }} operações/s · {{ redis?.clients ?? '—' }} conexões</small>
          <small>Conexões recusadas desde o início do Redis · {{ redis?.rejected ?? '—' }}</small>
        </article>
        <article>
          <span>Tempo de resposta · P95</span>
          <strong :class="{ warning: report.p95 >= 1000 }">{{ ms(report.p95) }}</strong>
          <small v-if="report.events.length">95% das últimas {{ report.events.length }} operações demoraram até esse tempo.</small>
          <small v-else>Aguardando a primeira operação.</small>
          <small>Memória da API · {{ bytes(report.rss) }}</small>
        </article>
      </div>
      <div class="counters">
        <span>Em andamento <b>{{ report.active }}</b></span>
        <span>Uploads ativos <b>{{ report.uploads }}</b></span>
        <span>Contas aguardando limpeza <b>{{ redis?.backlog ?? '—' }}</b></span>
      </div>
      <div class="toolbar">
        <div>
          <h3>Operações recentes</h3>
          <small>Até {{ report.limit }} registros desde o início da API, sem conteúdo dos projetos.</small>
        </div>
        <div class="filters">
          <select v-model="studio" aria-label="Área">
            <option value="all">Todas as áreas</option>
            <option v-for="(name, id) in studios" :key="id" :value="id">{{ name }}</option>
          </select>
          <select v-model="filter" aria-label="Filtrar operações">
            <option value="all">Todas as operações</option>
            <option value="slow">Lentas (≥ 1 s)</option>
            <option value="error">Erros (HTTP ≥ 400)</option>
          </select>
        </div>
      </div>
      <div v-if="rows.length" class="entries">
        <table>
          <thead><tr><th>Data e hora</th><th>Área</th><th>Operação</th><th>HTTP</th><th>Tempo</th><th>Tamanho</th></tr></thead>
          <tbody>
            <tr v-for="(row, index) in rows" :key="index">
              <td>{{ stamp.format(row.at) }}</td><td>{{ studios[row.studio] }}</td><td>{{ operations[row.operation] }}</td>
              <td><b :class="{ danger: error(row) }">{{ row.status }}</b></td>
              <td :class="{ warning: slow(row) }">{{ ms(row.ms) }}</td><td>{{ bytes(row.bytes) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <small v-else>{{ report.events.length ? 'Nenhuma operação corresponde aos filtros.' : 'As próximas operações dos projetos aparecerão aqui.' }}</small>
    </template>
  </section>
</template>

<style scoped>
.storage { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; color: #f3f7f7; }
.toolbar, .health, .counters, .filters { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.toolbar { justify-content: space-between; }
.health, .counters { padding: 10px 14px; border-radius: 10px; background: #ffffff0a; }
.health, b { color: #83e7d2; }
.health span, small { font-size: .84rem; line-height: 1.5; }
small, .counters, th { color: #bdcdce; }
.counters { column-gap: 24px; font-size: .9rem; }
.counters b { margin-left: 4px; }
.metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr)); gap: 12px; }
article { display: flex; flex-direction: column; gap: 8px; border-radius: 14px; padding: 16px; border: 1px solid #ffffff24; background: #ffffff08; }
article strong { font-size: 1.5rem; font-variant-numeric: tabular-nums; }
.danger { color: #ffaaa5; }
.warning { color: #ffd691; }
select { border-radius: 9px; border: 1px solid #586467; background: #24292b; color: inherit; padding: 9px; max-width: 100%; }
.entries { overflow: auto; max-height: min(55vh, 520px); border-radius: 10px; }
table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; white-space: nowrap; }
th, td { padding: 10px 12px; text-align: left; border-bottom: 1px solid #ffffff17; }
th { position: sticky; top: 0; background: #262d2e; }
:is(th, td):nth-last-child(-n+2) { text-align: right; }
tbody tr:hover { background: #ffffff08; }
</style>
