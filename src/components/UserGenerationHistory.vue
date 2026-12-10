<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { api } from 'boot/axios'
import { financeHeaders, purchaseDate } from 'src/services/purchase-history'

const rows = ref([]), total = ref(0), page = ref(1), limit = ref(20), loading = ref(false), error = ref('')
const maxPage = computed(() => Math.max(1, Math.ceil(total.value / limit.value)))
const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 4 })
const states = { applied: 'Concluído', released: 'Reserva liberada', reserved: 'Reservado', reconciliation: 'Em conciliação' }
const operations = { video_generation: 'Vídeo', image_generation: 'Imagem', image_edit: 'Edição de imagem', responses: 'Chat / IA', audio_speech: 'Locução', audio_transcription: 'Transcrição',
  metadata_image_conversion: 'Remoção de tags · imagem', metadata_video_conversion: 'Remoção de tags · vídeo' }
let controller
async function load() {
  controller?.abort(); const request = new AbortController(); controller = request
  loading.value = true; error.value = ''
  try {
    const { data } = await api.get('/aitoia/usage-history', { ...financeHeaders(), params: { page: page.value }, signal: request.signal })
    if (!request.signal.aborted) { rows.value = data.data?.items || []; total.value = data.data?.total || 0; limit.value = data.data?.limit || 20 }
  } catch (cause) { if (!request.signal.aborted) error.value = cause.response?.data?.message || 'Não foi possível carregar os registros de uso.' }
  finally { if (!request.signal.aborted) loading.value = false }
}
function link(row) {
  if (!row.videoUrl || Date.parse(row.expiresAt) <= Date.now()) return ''
  try { const url = new URL(row.videoUrl); return url.protocol === 'https:' && !url.username && !url.password ? url.href : '' } catch { return '' }
}
onMounted(load)
onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <section class="generation-history" aria-labelledby="generation-history-title">
    <header><div><h2 id="generation-history-title">Histórico de uso de IA</h2><p>{{ total }} registros · valores em reais aproximados à taxa registrada no uso.</p></div><q-btn flat round icon="mdi-refresh" aria-label="Atualizar histórico de IA" :loading="loading" @click="load" /></header>
    <q-linear-progress v-if="loading" indeterminate color="teal-4" />
    <q-banner v-if="error" rounded class="bg-red-10 text-white">{{ error }}<template #action><q-btn flat label="Tentar novamente" @click="load" /></template></q-banner>
    <div v-else-if="!loading && !rows.length" class="generation-history__empty">Nenhum registro de consumo ainda.</div>
    <div v-else class="generation-history__table" tabindex="0" aria-label="Histórico de uso, tabela rolável">
      <table><thead><tr><th>Data</th><th>Modelo / operação</th><th>Estado</th><th>AitoTokens</th><th>Valor aprox.</th><th>Prompt / vídeo</th></tr></thead>
        <tbody><tr v-for="row in rows" :key="row.id"><td>{{ purchaseDate(row.createdAt) }}</td><td><strong>{{ row.model }}</strong><small>{{ operations[row.operation] || row.operation }}</small></td><td>{{ states[row.state] || row.state }}</td><td>{{ Number.isFinite(row.aitoTokens) ? number.format(row.aitoTokens) : '—' }}</td><td>{{ Number.isFinite(row.brl) ? money.format(row.brl) : '—' }}</td><td><span class="generation-history__prompt">{{ row.prompt || '—' }}</span><a v-if="link(row)" :href="link(row)" target="_blank" rel="noopener noreferrer">Visualizar vídeo ↗</a></td></tr></tbody>
      </table>
    </div>
    <q-pagination v-if="maxPage > 1" v-model="page" :max="maxPage" :max-pages="5" direction-links color="teal-4" @update:model-value="load" />
    <small>Reservas não concluídas ainda não são gastos. Prompts e vídeos aparecem quando o registro e o arquivo ainda estão disponíveis.</small>
  </section>
</template>

<style scoped>
.generation-history{display:grid;gap:14px;min-width:0;padding:clamp(16px,3vw,24px);border:1px solid #43716d;border-radius:22px;background:var(--glass-surface,#0b2626);color:#effff9}
.generation-history header{display:flex;justify-content:space-between;align-items:center;gap:12px}.generation-history h2{margin:0;font-size:1.35rem;line-height:1.3;font-weight:700}.generation-history p,.generation-history small{margin:5px 0 0;color:#b9d4cf;font-size:.78rem}
.generation-history__table{overflow-x:auto;border:1px solid #43716d;border-radius:15px}.generation-history table{border-collapse:collapse;width:100%;min-width:760px;text-align:left}.generation-history th,.generation-history td{padding:12px 10px;border-bottom:1px solid #ffffff20;vertical-align:top;font-size:.82rem}.generation-history th{color:#9be4d0;background:#203a37}.generation-history td small,.generation-history td a{display:block}.generation-history td a{color:#98f3d8;margin-top:5px}.generation-history__prompt{display:block;max-width:220px;overflow-wrap:anywhere}.generation-history__empty{padding:24px;text-align:center;color:#bed8cf}
</style>
