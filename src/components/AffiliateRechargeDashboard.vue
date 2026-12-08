<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'boot/axios'
import CostChart from './CostChart.vue'
import AdminPasswordDialog from './AdminPasswordDialog.vue'
import { adminConfirmationHeaders } from 'src/services/adminConfirmation'
import { affiliateKind, affiliateState, aitoShare, asCents, brl, currentAffiliatePeriod, formatDate, formatMonth, integer, netCommission, netPayment, reais } from 'src/services/affiliatePresentation'

const props = defineProps({ admin: Boolean })
const emit = defineEmits(['loaded'])
const $q = useQuasar()
const report = ref(null)
const affiliates = ref([])
const loading = ref(false)
const failure = ref('')
const filters = reactive({ ...currentAffiliatePeriod(), affiliateId: null, couponCode: '', kind: null, state: null })
const limit = 20
let request = 0
const headers = () => ({ headers: { Authorization: 'Bearer ' + localStorage.getItem(props.admin ? 'aito_admin_token' : 'aito_affiliate_token') } })
const totals = computed(() => report.value?.totals || {})
const months = computed(() => report.value?.monthly || [])
const rows = computed(() => report.value?.rows || [])
const pages = computed(() => Math.max(1, Math.ceil((report.value?.total || 0) / (report.value?.limit || limit))))
const cards = computed(() => {
  const t = totals.value
  const common = [
    { title: 'Recargas confirmadas', value: integer(t.orders), detail: integer(t.customers) + ' cliente(s) · ' + integer(t.aitoTokens) + ' AitoTokens nos pacotes', icon: 'mdi-credit-card-check-outline' },
    { title: 'Faturamento após estornos', value: brl(t.amountCents), detail: brl(t.discountCents) + ' em descontos', icon: 'mdi-cash-multiple' },
    { title: 'Comissões geradas', value: brl(netCommission(t)), detail: integer(t.acquisitionOrders) + ' aquisição · ' + integer(t.recurringOrders) + ' recorrência', icon: 'mdi-hand-coin-outline' },
    { title: 'Receita Aito após comissões', value: brl(aitoShare(t)), detail: 'Antes dos custos da operação', icon: 'mdi-wallet-outline' },
  ]
  if (props.admin) common.push(
    { title: 'Custo previsto do provedor', value: brl(t.providerEstimateCents), detail: 'Estimativa conservadora do saldo vendido', icon: 'mdi-server-outline' },
    { title: 'Taxas e provisões estimadas', value: brl(asCents(t.feeEstimateCents) + asCents(t.overheadReserveCents)), detail: 'Pagamento + despesas previstas', icon: 'mdi-percent-outline' },
    { title: 'Resultado estimado', value: brl(t.marginEstimateCents), detail: 'Após custos e comissões estimados', icon: 'mdi-chart-line', negative: asCents(t.marginEstimateCents) < 0 },
    { title: 'Estornos registrados', value: brl(t.refundedCents), detail: 'Valores devolvidos e reconciliados', icon: 'mdi-cash-refund' },
  )
  return common
})
const kinds = [{ label: 'Aquisição', value: 'acquisition' }, { label: 'Recorrência', value: 'recurring' }]
const states = [{ label: 'Em carência', value: 'held' }, { label: 'Liberada', value: 'available' }, { label: 'Sem comissão', value: 'no_commission' }, { label: 'Estornada', value: 'reversed' }]
const affiliateName = id => id?.name || affiliates.value.find(a=>String(a._id||a.id)===String(id))?.name || String(id||'—')
const reasonLabels = { self_referral:'Autoindicação bloqueada', affiliate_unavailable:'Afiliado indisponível', minimum_margin:'Margem mínima não atingida', campaign_budget:'Orçamento da campanha esgotado', campaign_inactive:'Campanha inicial inativa', campaign:'Comissão de aquisição elegível', recurring:'Comissão recorrente', identity_used:'Cliente já recebeu o benefício inicial', identity_unavailable:'Identificação insuficiente', unallocated:'Crédito não alocado', ineligible:'Recarga não elegível à comissão' }
const columns = computed(() => [
  { name: 'date', label: 'Pagamento', field: r => formatDate(r.paidAt), align: 'left' },
  ...(props.admin ? [{ name: 'customer', label: 'Cliente', field: r => r.customer?.name || r.customerId || '—', align: 'left' },
    { name: 'affiliate', label: 'Afiliado', field: r => affiliateName(r.affiliate), align: 'left' }] : [{ name: 'customer', label: 'Cliente (código)', field: r => r.customerReference || '—', align: 'left' }]),
  { name: 'coupon', label: 'Cupom', field: 'couponCode', align: 'left' },
  { name: 'kind', label: 'Tipo', field: r => affiliateKind(r.kind), align: 'left' },
  { name: 'tokens', label: 'AitoTokens', field: r => integer(r.aitoTokens) },
  { name: 'amount', label: 'Pago líquido', field: r => brl(netPayment(r)) },
  { name: 'discount', label: 'Desconto', field: r => brl(r.discountCents) },
  { name: 'commission', label: 'Comissão líquida', field: r => brl(netCommission(r)) },
  { name: 'aito', label: 'Receita Aito¹', field: r => brl(aitoShare(r)) },
  ...(props.admin ? [
    { name: 'cost', label: 'Custos estimados', field: r => brl(asCents(r.providerEstimateCents) + asCents(r.feeEstimateCents) + asCents(r.overheadReserveCents)) },
    { name: 'margin', label: 'Resultado estimado', field: r => brl(r.marginEstimateCents) },
  ] : []),
  { name: 'state', label: 'Comissão', field: affiliateState, align: 'left' },
  { name: 'release', label: 'Carência até', field: r => formatDate(r.availableAt), align: 'left' },
  { name: 'detail', label: '', align: 'right' },
])
const details = ref(null)
const refund = reactive({ row: null, amount: null, proof: '' })
const refundBusy = ref(false)
const refundPasswordOpen = ref(false)
let reviewedRefund = null
const refundCents = computed(() => Math.round(Number(refund.amount || 0) * 100))
const validRefund = computed(() => refund.row && Number.isSafeInteger(refundCents.value) && refundCents.value > asCents(refund.row.refundedCents)
  && refundCents.value <= asCents(refund.row.amountCents) && refund.proof.trim().length >= 5)

function params(page) {
  return { page, limit, from: filters.from || undefined, to: filters.to || undefined, kind: filters.kind || undefined,
    couponCode: filters.couponCode?.trim() || undefined, state: filters.state || undefined, ...(props.admin && { affiliateId: filters.affiliateId || undefined }) }
}
async function load(page = 1) {
  if (filters.from && filters.to && filters.from > filters.to) {
    failure.value = 'A data inicial não pode ser posterior à data final.'
    return
  }
  const id = ++request
  loading.value = true
  failure.value = ''
  try {
    const response = await api.get(props.admin ? '/admin/affiliate-dashboard' : '/affiliate/dashboard', { ...headers(), params: params(page) })
    if (id !== request) return
    report.value = response.data.data
    emit('loaded', report.value)
  } catch (error) {
    if (id !== request) return
    report.value = null
    failure.value = error.response?.data?.message || 'Não foi possível carregar as recargas. Tente novamente.'
  } finally {
    if (id === request) loading.value = false
  }
}
function resetFilters() {
  Object.assign(filters, currentAffiliatePeriod(), { affiliateId: null, couponCode: '', kind: null, state: null })
  load()
}
function openRefund(row) {
  details.value = null
  Object.assign(refund, { row, amount: asCents(row.amountCents) / 100, proof: '' })
}
function closeRefund() {
  if (refundBusy.value) return
  Object.assign(refund, { row: null, amount: null, proof: '' })
}
function reviewRefund() {
  if (!validRefund.value || refundBusy.value || refundPasswordOpen.value) return
  reviewedRefund={ orderNsu: refund.row.orderNsu || refund.row._id, refundedCents: refundCents.value, proof: refund.proof.trim() }
  refundPasswordOpen.value=true
}
async function registerRefund(confirmation) {
  if (!confirmation?.confirmationToken || !reviewedRefund || refundBusy.value) return
  const operation=reviewedRefund
  reviewedRefund=null
  refundBusy.value = true
  try {
    await api.post('/admin/affiliate-refunds', operation, adminConfirmationHeaders(confirmation))
    refundBusy.value = false
    closeRefund()
    $q.notify({ type: 'positive', message: 'Estorno reconciliado no histórico de comissões.' })
    await load()
  } catch (error) {
    $q.notify({ type: 'negative', message: error.response?.data?.message || 'Não foi possível registrar o estorno.' })
  } finally {
    refundBusy.value = false
  }
}
watch(refundPasswordOpen,open=>{if(!open)reviewedRefund=null})
function filterAffiliate(id) { filters.affiliateId=id; load() }
onMounted(() => {
  load()
  if (props.admin) api.get('/admin/affiliates', headers()).then(response => {
    affiliates.value = response.data.data || []
  }).catch(() => $q.notify({ type: 'warning', message: 'Não foi possível carregar os afiliados para o filtro.' }))
})
onBeforeUnmount(() => { request++ })
</script>

<template>
  <section class="affiliate-report" :class="{ 'affiliate-report--admin': admin }" aria-label="Dashboard de recargas">
    <header class="report-head">
      <div><span class="report-eyebrow">AITOTOKENS · INDICAÇÕES</span><h2>{{ admin ? 'Performance dos afiliados' : 'Sua performance' }}</h2><p>Recargas pagas, comissões e evolução por mês. Período em horário de Brasília.</p></div>
      <q-btn outline no-caps icon="mdi-refresh" label="Atualizar" :loading="loading" @click="load(report?.page || 1)" />
    </header>
    <q-form class="report-filters" @submit.prevent="load()">
      <q-input v-model="filters.from" :dark="admin" outlined dense type="date" label="De" stack-label />
      <q-input v-model="filters.to" :dark="admin" outlined dense type="date" label="Até" stack-label />
      <q-select v-if="admin" v-model="filters.affiliateId" dark outlined dense clearable label="Afiliado" :options="affiliates.map(a=>({ label: a.name + ' · ' + a.email, value: a._id || a.id }))" emit-value map-options />
      <q-input v-model="filters.couponCode" :dark="admin" outlined dense clearable label="Cupom" maxlength="32" />
      <q-select v-model="filters.kind" :dark="admin" outlined dense clearable label="Tipo de indicação" :options="kinds" emit-value map-options />
      <q-select v-model="filters.state" :dark="admin" outlined dense clearable label="Estado da comissão" :options="states" emit-value map-options />
      <div class="report-actions"><q-btn unelevated color="teal-8" no-caps type="submit" icon="mdi-filter-outline" label="Filtrar" :loading="loading" /><q-btn flat no-caps label="Limpar" :disable="loading" @click="resetFilters" /></div>
    </q-form>
    <q-banner v-if="failure" rounded class="report-warning"><q-icon name="mdi-alert-circle-outline" size="20px" /> {{ failure }}</q-banner>
    <q-linear-progress v-if="loading" indeterminate color="teal-6" rounded />
    <template v-if="report">
      <div class="report-grid">
        <article v-for="card in cards" :key="card.title" class="report-metric" :class="{ 'report-metric--negative': card.negative }">
          <q-icon :name="card.icon" size="24px" /><span>{{ card.title }}</span><strong>{{ card.value }}</strong><small>{{ card.detail }}</small>
        </article>
      </div>
      <div class="report-charts">
        <CostChart title="Recargas pagas por mês (R$)" type="bar" :light="!admin" :labels="months.map(m=>formatMonth(m.month))" :values="months.map(m=>asCents(m.amountCents)/100)" :colors="['#139c81']" />
        <CostChart title="Comissões por mês (R$)" type="bar" :light="!admin" :labels="months.map(m=>formatMonth(m.month))" :values="months.map(m=>netCommission(m)/100)" :colors="['#a38ae6']" />
        <CostChart v-if="admin" title="Resultado estimado por mês (R$)" type="bar" :labels="months.map(m=>formatMonth(m.month))" :values="months.map(m=>asCents(m.marginEstimateCents)/100)" :colors="months.map(m=>asCents(m.marginEstimateCents)<0?'#db7279':'#94d5ad')" />
        <CostChart v-else title="Receita Aito após comissão (R$)" type="bar" light :labels="months.map(m=>formatMonth(m.month))" :values="months.map(m=>aitoShare(m)/100)" :colors="['#54aaa7']" />
      </div>
      <div v-if="admin && report.balance" class="report-table">
        <div class="report-table__title"><div><h3>Carteira do afiliado selecionado</h3><p>Saldos gerais do parceiro, independentemente do período dos logs.</p></div></div>
        <div class="report-grid">
          <article class="report-metric" v-for="item in [{label:'Disponível para saque',key:'available'},{label:'Em carência',key:'pending'},{label:'Solicitado',key:'requested'},{label:'Pago',key:'paid'}]" :key="item.key"><span>{{item.label}}</span><strong>{{reais(report.balance[item.key])}}</strong></article>
        </div>
        <small v-if="report.legacy">Histórico anterior · disponível: {{reais(report.legacy.available)}}. Consulte a aba Histórico anterior para detalhes.</small>
      </div>
      <div v-if="admin && report.ranking?.length" class="report-table">
        <div class="report-table__title"><div><h3>Ranking de faturamento por afiliado</h3><p>Até 100 resultados, considerando o período selecionado.</p></div></div>
        <div class="report-ranking">
          <button v-for="(item,index) in report.ranking" :key="item.affiliateId" type="button" @click="filterAffiliate(item.affiliateId)">
            <span class="report-ranking__position">#{{index+1}}</span><span><strong>{{affiliateName(item.affiliateId)}}</strong><small>{{integer(item.orders)}} recarga(s) · Comissão {{brl(item.commissionCents)}}</small></span><strong>{{brl(item.amountCents)}}</strong><q-icon name="mdi-chevron-right" size="18px"/>
          </button>
        </div>
      </div>
      <div class="report-table">
        <div class="report-table__title"><div><h3>Logs de recarga</h3><p>{{ integer(report.total) }} registro(s) no período selecionado.</p></div><q-badge outline color="teal-6" label="Pagamentos confirmados" /></div>
        <q-table flat bordered wrap-cells row-key="_id" :dark="admin" :rows="rows" :columns="columns" :loading="loading" :pagination="{ rowsPerPage: 0 }" hide-bottom no-data-label="Nenhuma recarga para os filtros selecionados">
          <template #body-cell-state="p"><q-td :props="p"><q-badge outline :color="p.row.state==='reversed'?'negative':netCommission(p.row)===0?'grey-6':p.row.state==='available'?'positive':'primary'">{{ affiliateState(p.row) }}</q-badge></q-td></template>
          <template #body-cell-margin="p"><q-td :props="p"><strong :class="asCents(p.row.marginEstimateCents)<0?'text-negative':''">{{ p.value }}</strong></q-td></template>
          <template #body-cell-detail="p"><q-td :props="p"><q-btn flat round dense icon="mdi-eye-outline" aria-label="Ver detalhes da recarga" @click="details=p.row"><q-tooltip>Detalhes e composição do pagamento</q-tooltip></q-btn></q-td></template>
        </q-table>
        <div class="report-pagination" v-if="report.total"><q-btn flat no-caps icon="mdi-chevron-left" label="Anterior" :disable="loading || report.page<=1" @click="load(report.page-1)" /><span>Página {{ report.page }} de {{ pages }}</span><q-btn flat no-caps icon-right="mdi-chevron-right" label="Próxima" :disable="loading || report.page>=pages" @click="load(report.page+1)" /></div>
        <small>¹ Receita Aito após estornos e comissão, antes dos custos. {{ admin ? 'Os custos de provedor, taxas, provisões e resultado são estimativas conservadoras no momento da recarga, não o consumo real.' : 'Este valor não representa o lucro líquido da AitoSoftwares.' }}</small>
      </div>
    </template>
    <q-dialog :model-value="Boolean(details)" @update:model-value="v=>{if(!v)details=null}">
      <q-card v-if="details" class="report-dialog" :class="{ 'report-dialog--admin': admin }" :dark="admin">
        <q-card-section class="row justify-between items-center"><strong>Composição da recarga</strong><q-btn v-close-popup flat round dense icon="mdi-close" aria-label="Fechar" /></q-card-section>
        <q-card-section>
          <p>{{ details.couponCode }} · {{ affiliateKind(details.kind) }} · {{ integer(details.aitoTokens) }} AitoTokens · {{ formatDate(details.paidAt) }}</p>
          <dl class="report-breakdown"><div><dt>Valor original</dt><dd>{{ brl(details.originalBrlCents) }}</dd></div><div><dt>Desconto</dt><dd>{{ brl(details.discountCents) }}</dd></div><div><dt>Valor pago</dt><dd>{{ brl(details.amountCents) }}</dd></div><div><dt>Estorno</dt><dd>{{ brl(details.refundedCents) }}</dd></div><div><dt>Comissão inicial registrada</dt><dd>{{ brl(details.commissionCents) }}</dd></div><div><dt>Comissão estornada</dt><dd>{{ brl(details.reversedCommissionCents) }}</dd></div><div><dt>Comissão líquida</dt><dd>{{ brl(netCommission(details)) }}</dd></div><div><dt>Receita Aito após comissão</dt><dd>{{ brl(aitoShare(details)) }}</dd></div><template v-if="admin"><div><dt>Custo previsto do provedor</dt><dd>{{ brl(details.providerEstimateCents) }}</dd></div><div><dt>Taxa e provisão</dt><dd>{{ brl(asCents(details.feeEstimateCents)+asCents(details.overheadReserveCents)) }}</dd></div><div><dt>Resultado estimado</dt><dd>{{ brl(details.marginEstimateCents) }}</dd></div></template><div><dt>Estado da comissão</dt><dd>{{ affiliateState(details) }}</dd></div><div><dt>Carência até</dt><dd>{{ formatDate(details.availableAt) }}</dd></div></dl>
          <p v-if="details.reason" class="report-note">{{ reasonLabels[details.reason] || details.reason }}</p>
        </q-card-section>
        <q-card-actions v-if="admin" align="right"><q-btn outline no-caps color="negative" label="Conciliar estorno já realizado" :disable="asCents(details.amountCents)<=asCents(details.refundedCents)" @click="openRefund(details)" /></q-card-actions>
      </q-card>
    </q-dialog>
    <q-dialog v-if="admin" :model-value="Boolean(refund.row)" persistent @update:model-value="v=>{if(!v)closeRefund()}">
      <q-card v-if="refund.row" dark class="report-dialog report-dialog--admin">
        <q-card-section class="row justify-between items-center"><strong>Conciliar estorno confirmado</strong><q-btn flat dense round icon="mdi-close" :disable="refundBusy" @click="closeRefund" /></q-card-section>
        <q-form @submit.prevent="reviewRefund">
          <q-card-section class="report-refund-body"><q-banner rounded class="report-warning">Use somente após confirmar a devolução no provedor de pagamento. Esta ação não devolve dinheiro: registra o valor e ajusta a comissão proporcionalmente. Confira o comprovante antes de prosseguir.</q-banner><p>Recarga: {{ brl(refund.row.amountCents) }} · Estorno já registrado: {{ brl(refund.row.refundedCents) }}</p><q-input v-model="refund.amount" dark outlined type="number" step="0.01" min="0.01" :max="refund.row.amountCents/100" prefix="R$" label="Total acumulado já devolvido" /><q-input v-model="refund.proof" dark outlined type="textarea" autogrow maxlength="500" counter label="Comprovante, referência ou motivo da conciliação" /></q-card-section>
          <q-card-actions align="right"><q-btn flat no-caps label="Cancelar" :disable="refundBusy" @click="closeRefund" /><q-btn unelevated color="negative" no-caps type="submit" label="Registrar estorno" :disable="!validRefund||refundPasswordOpen" :loading="refundBusy" /></q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
    <AdminPasswordDialog v-if="admin" v-model="refundPasswordOpen" @verified="registerRefund"><p>Confirme sua senha para reconciliar {{brl(reviewedRefund?.refundedCents)}} de estorno acumulado. O provedor não será acionado.</p></AdminPasswordDialog>
  </section>
</template>

<style scoped>
.affiliate-report{--report-ink:#174b3b;--report-muted:#4d7366;--report-accent:#118a71;--report-surface:#f5fff9dc;--report-line:#c7e4d7;display:grid;gap:20px;min-width:0;color:var(--report-ink)}
.affiliate-report--admin{--report-ink:#f2f3f5;--report-muted:#b7bdc4;--report-accent:#8be5c9;--report-surface:#202125;--report-line:#ffffff24}
.report-head{display:flex;align-items:center;justify-content:space-between;gap:14px}
.report-head h2{font-size:clamp(24px,3.5vw,35px);line-height:1.15;margin:5px 0 8px;font-weight:780;letter-spacing:-.025em}
.report-head p,.report-table p,.report-note{font-size:.84rem;color:var(--report-muted);margin:0;line-height:1.55}
.report-eyebrow{font-size:.65rem;font-weight:800;color:var(--report-accent);letter-spacing:.13em}
.report-filters{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:13px;background:var(--report-surface);border:1px solid var(--report-line);border-radius:16px}
.report-filters>.q-field{flex:1 1 135px;min-width:0}.report-actions{display:flex;gap:4px;margin-left:auto}
.report-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr));gap:12px}
.report-metric{display:grid;gap:8px;padding:18px;border-radius:17px;border:1px solid var(--report-line);background:var(--report-surface);box-shadow:inset 0 1px 0 #ffffff12}
.report-metric>.q-icon{color:var(--report-accent)}.report-metric>span{font-size:.8rem;color:var(--report-muted)}.report-metric strong{font-size:clamp(19px,2.4vw,29px);line-height:1.15;font-weight:800;font-variant-numeric:tabular-nums}.report-metric small{font-size:.7rem;color:var(--report-muted);line-height:1.4}.report-metric--negative strong{color:#df767d}
.report-charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:12px}
.affiliate-report:not(.affiliate-report--admin) :deep(.cost-chart){background:var(--report-surface);border-color:var(--report-line)}.affiliate-report:not(.affiliate-report--admin) :deep(.cost-chart__head),.affiliate-report:not(.affiliate-report--admin) :deep(.cost-chart__empty){color:var(--report-muted)}
.report-table{display:grid;gap:12px;padding:15px;background:var(--report-surface);border:1px solid var(--report-line);border-radius:18px;min-width:0;overflow:hidden}
.report-table__title{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.report-table h3{margin:0 0 5px;font-size:1.05rem;font-weight:740}.report-table :deep(.q-table__container){min-width:0;border-color:var(--report-line);background:var(--report-surface);color:var(--report-ink)}.report-table :deep(.q-table__middle){overflow-x:auto}
.report-table small{font-size:.74rem;line-height:1.5;color:var(--report-muted)}.report-pagination{display:flex;justify-content:center;align-items:center;gap:10px;flex-wrap:wrap;font-size:.78rem;color:var(--report-muted)}.report-warning{background:#fff3da;color:#76541a;line-height:1.5}.report-warning>.q-icon{margin-right:4px}
.report-ranking{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:8px;max-height:420px;overflow:auto}.report-ranking button{display:flex;align-items:center;gap:8px;min-width:0;border:1px solid var(--report-line);border-radius:12px;background:#ffffff06;padding:10px;color:var(--report-ink);font:inherit;text-align:left;cursor:pointer}.report-ranking button:hover,.report-ranking button:focus-visible{border-color:var(--report-accent)}.report-ranking button>span:nth-child(2){display:grid;min-width:0;overflow-wrap:anywhere;flex:1;gap:3px}.report-ranking button>strong{font-size:.82rem;white-space:nowrap;color:var(--report-accent)}.report-ranking__position{font-size:.72rem;color:var(--report-muted)}
.report-dialog{--report-line:#cee6db;--report-muted:#4d7366;width:min(620px,94vw);max-width:94vw;background:#f5fff9;color:#174b3b;border-radius:20px}.report-dialog--admin{--report-line:#ffffff24;--report-muted:#b7bdc4;background:#27282d;color:#f2f4f5}.report-dialog strong{font-size:1rem}
.report-breakdown{display:grid;gap:0;margin:0 0 12px}.report-breakdown>div{display:flex;align-items:center;justify-content:space-between;gap:14px;border-bottom:1px solid var(--report-line);padding:9px 0;font-size:.84rem}.report-breakdown dt{color:var(--report-muted)}.report-breakdown dd{font-weight:650;margin:0;text-align:right;white-space:nowrap}.report-refund-body{display:grid;gap:12px}
@media(max-width:600px){.report-head{align-items:flex-start}.report-head>.q-btn{min-width:40px}.report-head>.q-btn :deep(.block){font-size:0}.report-filters>.q-field{flex-basis:calc(50% - 5px)}.report-actions{width:100%;justify-content:space-between}.report-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.report-metric{padding:12px}.report-table{padding:10px}.report-breakdown>div{font-size:.76rem}}
</style>
