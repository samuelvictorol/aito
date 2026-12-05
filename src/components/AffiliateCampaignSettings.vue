<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'boot/axios'
import { brl, campaignDateInput, campaignDateIso, formatDate } from 'src/services/affiliatePresentation'
import AdminPasswordDialog from './AdminPasswordDialog.vue'
import { adminConfirmationHeaders } from 'src/services/adminConfirmation'

const $q = useQuasar()
const config = ref(null)
const loading = ref(false)
const failure = ref('')
const passwordOpen = ref(false)
const reviewed = ref(null)
const form = reactive({ active: false, startsAt: '', endsAt: '', monthlyBudget: null, commissionCap: 50, feePercent: 4.2, overheadPercent: 1, minimumMarginPercent: 1 })
const headers = () => ({ headers: { Authorization: 'Bearer ' + localStorage.getItem('aito_admin_token') } })
const toCents = value => Math.round(Number(value) * 100)
const bps = value => Math.round(Number(value) * 100)
const startIso = computed(() => campaignDateIso(form.startsAt))
const endIso = computed(() => campaignDateIso(form.endsAt))
const validWindow = computed(() => startIso.value && endIso.value && +new Date(endIso.value) > Date.now() && +new Date(endIso.value) > +new Date(startIso.value) && +new Date(endIso.value) - +new Date(startIso.value) <= 90 * 86400000)
const validAmount = value => value !== '' && value != null && Number.isFinite(Number(value)) && Number(value)>=0 && Number.isSafeInteger(toCents(value))
const validPercent = value => validAmount(value) && Number(value)<=30
const canSave = computed(() => config.value && validAmount(form.monthlyBudget) && form.monthlyBudget<=10000000 && validAmount(form.commissionCap) && form.commissionCap<=50 && validPercent(form.feePercent)
  && validPercent(form.overheadPercent) && validPercent(form.minimumMarginPercent) && (!form.active || (validWindow.value && form.monthlyBudget>0 && form.commissionCap>0)))
const spent = computed(() => config.value?.campaignSpentMonthCents)
const remaining = computed(() => config.value?.campaignRemainingMonthCents ?? Math.max(0, Number(config.value?.monthlyBudgetCents || 0) - Number(spent.value || 0)))
const state = computed(() => {
  if (!config.value?.active) return 'Pausada'
  const now = Date.now()
  if (config.value.startsAt && +new Date(config.value.startsAt)>now) return 'Programada'
  if (config.value.endsAt && +new Date(config.value.endsAt)<=now) return 'Encerrada'
  return 'Ativa'
})
function fill(data) {
  config.value = data
  Object.assign(form, {
    active: !!data.active, startsAt: campaignDateInput(data.startsAt), endsAt: campaignDateInput(data.endsAt),
    monthlyBudget: Number(data.monthlyBudgetCents || 0)/100, commissionCap: Number(data.commissionCapCents ?? 5000)/100,
    feePercent: Number(data.feeBps ?? 420)/100, overheadPercent: Number(data.overheadBps ?? 100)/100, minimumMarginPercent: Number(data.minimumMarginBps ?? 100)/100,
  })
}
async function load() {
  loading.value=true; failure.value=''
  try { fill((await api.get('/admin/affiliate-campaign',headers())).data.data) }
  catch(error) { failure.value=error.response?.data?.message||'Falha ao consultar campanha.' }
  finally { loading.value=false }
}
function suggestWindow() {
  const now = new Date()
  form.startsAt=campaignDateInput(now)
  form.endsAt=campaignDateInput(new Date(+now+90*86400000))
}
async function save(confirmation) {
  if (!confirmation?.confirmationToken || !reviewed.value || loading.value) return
  const body=reviewed.value
  reviewed.value=null
  loading.value=true; failure.value=''
  try {
    fill((await api.put('/admin/affiliate-campaign',body,adminConfirmationHeaders(confirmation))).data.data)
    $q.notify({type:'positive',message:'Regras da campanha atualizadas. Pagamentos existentes mantêm as condições já registradas.'})
  }
  catch(error) { failure.value=error.response?.data?.message||'Não foi possível salvar a campanha.' }
  finally { loading.value=false }
}
function confirmSave() {
  if (!canSave.value || loading.value || passwordOpen.value) return
  reviewed.value={ active:form.active, startsAt:startIso.value, endsAt:endIso.value, monthlyBudgetCents:toCents(form.monthlyBudget),
    commissionCapCents:toCents(form.commissionCap), feeBps:bps(form.feePercent), overheadBps:bps(form.overheadPercent), minimumMarginBps:bps(form.minimumMarginPercent) }
  passwordOpen.value=true
}
watch(passwordOpen, open=>{if(!open)reviewed.value=null})
onMounted(load)
</script>

<template>
  <section class="campaign-settings">
    <header><div><span>ESTRATÉGIA DE AQUISIÇÃO</span><h2>Campanha de afiliados</h2><p>Comissões sobre recargas dos AitoTokens. Gerencie o investimento e preserve a saúde da carteira.</p></div><q-btn outline no-caps icon="mdi-refresh" label="Atualizar" :loading="loading" @click="load" /></header>
    <div class="campaign-rates"><article><q-icon name="mdi-gift-outline" size="25px"/><strong>5%</strong><span>desconto para o cliente elegível</span></article><article><q-icon name="mdi-account-star-outline" size="25px"/><strong>30%</strong><span>comissão inicial, com teto</span></article><article><q-icon name="mdi-repeat" size="25px"/><strong>1%</strong><span>comissão recorrente elegível</span></article></div>
    <q-banner v-if="failure" rounded class="campaign-alert">{{ failure }}</q-banner>
    <q-linear-progress v-if="loading" indeterminate color="teal-6" rounded />
    <template v-if="config">
      <div class="campaign-summary"><div><span>Situação</span><strong>{{ state }}</strong><small>Comissão especial depende de vigência e orçamento.</small></div><div><span>Orçamento mensal</span><strong>{{ brl(config.monthlyBudgetCents) }}</strong><small>Investimento autorizado para a aquisição.</small></div><div><span>Comissão de aquisição no mês</span><strong>{{ brl(spent) }}</strong><small>Registros contabilizados.</small></div><div><span>Disponível estimado no mês</span><strong>{{ brl(remaining) }}</strong><small>Após comissões e reservas informadas.</small></div></div>
      <q-form class="campaign-form" @submit.prevent="confirmSave">
        <div class="campaign-block">
          <div class="campaign-block__title"><div><h3>Campanha inicial de 30%</h3><p>Vigência de até 90 dias. O limite por cliente evita que uma só recarga consuma o orçamento da ação.</p></div><q-toggle v-model="form.active" color="teal-5" label="Ativar campanha" /></div>
          <div class="campaign-fields"><q-input v-model="form.startsAt" dark outlined type="datetime-local" label="Início · horário de Brasília" stack-label/><q-input v-model="form.endsAt" dark outlined type="datetime-local" label="Fim · horário de Brasília" stack-label/><q-input v-model.number="form.monthlyBudget" dark outlined type="number" min="0" max="10000000" step="0.01" prefix="R$" label="Orçamento mensal" /><q-input v-model.number="form.commissionCap" dark outlined type="number" min="0" max="50" step="0.01" prefix="R$" label="Teto da comissão na 1ª recarga" /></div>
          <q-btn flat no-caps icon="mdi-calendar-range" label="Sugerir período de 90 dias" @click="suggestWindow" />
          <small v-if="form.active&&!validWindow" class="campaign-error">Informe início e fim válidos em um período de até 90 dias.</small>
          <small v-if="config.endsAt">Vigência registrada até {{ formatDate(config.endsAt) }}.</small>
        </div>
        <div class="campaign-block">
          <div><h3>Segurança de margem</h3><p>A condição de elegibilidade das recargas usa o custo previsto mais conservador entre os provedores e as despesas estimadas. Revise as taxas de pagamento e provisões com frequência.</p></div>
          <div class="campaign-fields"><q-input v-model.number="form.feePercent" dark outlined type="number" min="0" max="30" step="0.01" suffix="%" label="Taxa de pagamento estimada"/><q-input v-model.number="form.overheadPercent" dark outlined type="number" min="0" max="30" step="0.01" suffix="%" label="Provisão de custos adicionais"/><q-input v-model.number="form.minimumMarginPercent" dark outlined type="number" min="0" max="30" step="0.01" suffix="%" label="Margem mínima da recorrência"/></div>
          <q-banner class="campaign-info" rounded><q-icon name="mdi-shield-check-outline" size="22px"/> Comissão de aquisição uma vez por cliente, troca de cupom sem renovar o bônus inicial, carência de 30 dias, saque mínimo de R$ 50 e estornos conciliados proporcionalmente. O cupom e a comissão recorrente dependem da margem mínima. Se a campanha estiver pausada ou sem orçamento, a recarga poderá receber apenas a comissão recorrente elegível.</q-banner>
        </div>
        <div class="campaign-cta"><q-btn outline no-caps label="Restaurar valores salvos" :disable="loading" @click="load"/><q-btn unelevated no-caps type="submit" icon="mdi-content-save-check-outline" color="teal-8" label="Salvar regras" :disable="!canSave" :loading="loading"/></div>
      </q-form>
    </template>
    <AdminPasswordDialog v-model="passwordOpen" @verified="save">
      <p v-if="reviewed">{{ reviewed.active ? 'Ativar ou atualizar' : 'Pausar ou atualizar' }} campanha com orçamento de {{brl(reviewed.monthlyBudgetCents)}} por mês, teto de {{brl(reviewed.commissionCapCents)}} e margem mínima de {{reviewed.minimumMarginBps/100}}%. As recargas existentes mantêm suas condições registradas.</p>
    </AdminPasswordDialog>
  </section>
</template>

<style scoped>
.campaign-settings{display:grid;gap:18px;color:#eef1f3}.campaign-settings>header{display:flex;align-items:center;justify-content:space-between;gap:13px}.campaign-settings header span{color:#8be5c9;font-size:.65rem;font-weight:780;letter-spacing:.13em}.campaign-settings h2{font-size:clamp(24px,3.5vw,33px);font-weight:780;line-height:1.2;margin:6px 0}.campaign-settings p{font-size:.84rem;color:#b9bec5;line-height:1.6;margin:0}.campaign-rates,.campaign-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px}.campaign-rates article,.campaign-summary>div,.campaign-block{display:grid;gap:9px;padding:20px;background:linear-gradient(150deg,#ffffff0a,#ffffff02),#212226;border:1px solid #ffffff24;border-radius:17px}.campaign-rates article{background:radial-gradient(ellipse at 5% 0%,#8be5c91b,transparent 80%),#242629}.campaign-rates article:nth-child(2){background:radial-gradient(ellipse at 5% 0%,#ab8bde29,transparent 80%),#252328}.campaign-rates .q-icon{color:#8be5c9}.campaign-rates article:nth-child(2) .q-icon{color:#c0a2f0}.campaign-rates strong{font-size:36px;font-weight:800;line-height:1.1}.campaign-rates span,.campaign-summary span{font-size:.78rem;color:#c5c8ce}.campaign-summary strong{font-size:23px;font-weight:780}.campaign-summary small,.campaign-block small{font-size:.73rem;color:#b4bac3;line-height:1.45}.campaign-form{display:grid;gap:14px}.campaign-block{gap:15px}.campaign-block h3{font-size:1.05rem;margin:0 0 5px;font-weight:740}.campaign-block__title{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.campaign-fields{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))}.campaign-block>.q-btn{justify-self:start;color:#8be5c9}.campaign-info{background:#8be5c914;color:#c2e8dc;line-height:1.55}.campaign-info>.q-icon{margin-right:4px;color:#8be5c9}.campaign-alert{background:#ffe8b6;color:#573d21}.campaign-block .campaign-error{color:#ff9c9c}.campaign-cta{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}@media(max-width:600px){.campaign-rates{grid-template-columns:repeat(3,minmax(0,1fr))}.campaign-rates article{padding:12px;gap:8px}.campaign-rates strong{font-size:25px}.campaign-rates span{font-size:.68rem}.campaign-summary{grid-template-columns:repeat(2,minmax(0,1fr))}.campaign-summary>div{padding:13px}.campaign-summary strong{font-size:19px}.campaign-block{padding:14px}.campaign-settings>header{align-items:flex-start}.campaign-settings>header>.q-btn :deep(.block){font-size:0}}
</style>
