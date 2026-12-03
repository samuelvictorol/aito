<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { api } from 'boot/axios'
import { financeHeaders } from 'src/services/purchase-history'

const checking = ref(false)
const report = ref(null)
const error = ref('')
const usd = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD', maximumFractionDigits: 6 })
const signedUsd = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD', maximumFractionDigits: 6, signDisplay: 'exceptZero' })
const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'medium', timeZone: 'America/Sao_Paulo' })
const dollars = (micros, format = usd) => format.format(micros / 1_000_000)
const hasPendingTotals = computed(() => [report.value?.pendingCount, report.value?.pendingProviderUsdMicros]
  .every(value => Number.isSafeInteger(value) && value >= 0))
let request

async function check() {
  if (checking.value) return
  const controller = new AbortController()
  request = controller
  checking.value = true
  error.value = ''
  report.value = null
  try {
    const { data } = await api.get('/aito-tokens/admin/higgsfield/usage-check', { ...financeHeaders(true), signal: controller.signal, timeout: 30000 })
    if (controller.signal.aborted) return
    const result = data.data
    if (!result || !Number.isFinite(Date.parse(result.start)) || !Number.isFinite(Date.parse(result.end)) ||
        ![result.providerSpendUsdMicros, result.localSpendUsdMicros, result.differenceUsdMicros].every(Number.isSafeInteger)) {
      throw Error('invalid_report')
    }
    report.value = result
  } catch (cause) {
    if (!controller.signal.aborted) error.value = cause.response?.data?.message || 'Conferência indisponível. Tente novamente.'
  } finally {
    checking.value = false
  }
}

onBeforeUnmount(() => request?.abort())
</script>

<template>
  <div class="usage-check">
    <q-btn outline no-caps color="teal-3" type="button" icon="mdi-compare-horizontal" label="Conferir consumo na Higgsfield" :loading="checking" @click="check" />
    <div aria-live="polite">
      <p v-if="error" class="text-amber-3">{{ error }}</p>
      <template v-else-if="report">
        <p><strong>Período conferido</strong><br />{{ date.format(new Date(report.start)) }} a {{ date.format(new Date(report.end)) }} (Brasília)</p>
        <dl>
          <div><dt>Consumo analítico da Higgsfield</dt><dd>{{ dollars(report.providerSpendUsdMicros) }}</dd></div>
          <div><dt>Consumo liquidado na Aito</dt><dd>{{ dollars(report.localSpendUsdMicros) }}</dd></div>
          <div><dt>Diferença (Higgsfield − Aito)</dt><dd>{{ dollars(report.differenceUsdMicros, signedUsd) }}</dd></div>
        </dl>
        <section class="usage-check__pending" aria-label="Reservas pendentes no período">
          <span>Pedidos concluídos na Higgsfield no período, com reserva em aberto na Aito</span>
          <strong v-if="hasPendingTotals">{{ dollars(report.pendingProviderUsdMicros) }} · {{ report.pendingCount.toLocaleString('pt-BR') }} {{ report.pendingCount === 1 ? 'pedido' : 'pedidos' }}</strong>
          <strong v-else>Indisponível</strong>
          <small v-if="hasPendingTotals && report.pendingCount > 0">O valor reservado é o teto previsto pela Aito. Confira o custo de cada pedido antes de liquidar a reserva.</small>
        </section>
        <small>O relatório pode atrasar. Confira eventuais diferenças no extrato do provedor.</small>
      </template>
    </div>
  </div>
</template>

<style scoped>
.usage-check { min-width: 0; }
.usage-check p { margin: .6rem 0; }
.usage-check dl { display: grid; gap: .3rem; margin: .5rem 0; }
.usage-check dl > div { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .2rem .75rem; }
.usage-check dt { color: #c2d9d3; }
.usage-check dd { margin: 0; font-weight: 700; font-variant-numeric: tabular-nums; }
.usage-check__pending { display: grid; gap: .2rem; margin: .7rem 0; padding-inline-start: .7rem; border-inline-start: 2px solid #91f4d6; }
.usage-check__pending strong { font-variant-numeric: tabular-nums; }
</style>
