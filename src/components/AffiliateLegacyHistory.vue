<script setup>
import { onMounted, ref } from 'vue'
import { api } from 'boot/axios'
import { brl, formatDate, reais } from 'src/services/affiliatePresentation'

const props = defineProps({ admin: Boolean, balance: Object })
const accounts = ref([]), selected = ref(null), legacyBalance = ref(null), rows = ref([]), loading = ref(false), failure = ref('')
const headers = () => ({ headers:{ Authorization:'Bearer '+localStorage.getItem(props.admin?'aito_admin_token':'aito_affiliate_token') } })
const columns = [
  { name:'date', label:'Pagamento', align:'left', field:r=>formatDate(r.paidAt) },
  { name:'coupon', label:'Cupom anterior', align:'left', field:'couponCode' },
  { name:'sale', label:'Valor da venda', field:r=>r.amountCents==null?'—':brl(r.amountCents) },
  { name:'commission', label:'Comissão registrada', field:r=>brl(r.commissionCents) },
]
let sequence=0
async function load() {
  const id=++sequence
  rows.value=[];legacyBalance.value=null;failure.value=''
  if (props.admin&&!selected.value) {loading.value=false;return}
  loading.value=true
  try {
    const response=props.admin?await api.get('/admin/affiliate-legacy',{...headers(),params:{affiliateId:selected.value}}):await api.get('/affiliate/legacy-purchases',headers())
    if(id!==sequence)return
    if(props.admin){legacyBalance.value=response.data.data.balance;rows.value=response.data.data.rows||[]}
    else{legacyBalance.value=props.balance;rows.value=response.data.data||[]}
  }catch(error){if(id===sequence)failure.value=error.response?.data?.message||'Não foi possível consultar as vendas anteriores.'}
  finally{if(id===sequence)loading.value=false}
}
onMounted(async()=>{
  if(props.admin){
    try{accounts.value=(await api.get('/admin/affiliates',headers())).data.data||[]}
    catch(error){failure.value=error.response?.data?.message||'Não foi possível carregar afiliados.'}
  }else load()
})
</script>
<template>
  <section class="legacy-history" :class="{ 'legacy-history--admin':admin }">
    <header><div><h2>Histórico do programa anterior</h2><p>Consulta somente leitura. Comissões e saques já adquiridos permanecem separados das novas recargas de AitoTokens.</p></div><q-btn v-if="!admin||selected" outline no-caps icon="mdi-refresh" label="Atualizar" :loading="loading" @click="load"/></header>
    <q-select v-if="admin" v-model="selected" dark outlined clearable label="Selecione o afiliado" :options="accounts.map(a=>({label:a.name+' · '+a.email,value:a._id||a.id}))" emit-value map-options @update:model-value="load"/>
    <q-banner class="legacy-alert" v-if="failure" rounded>{{failure}}</q-banner>
    <div v-if="legacyBalance" class="legacy-metrics"><article v-for="item in [{label:'Comissões registradas',key:'earned'},{label:'Solicitado',key:'requested'},{label:'Pago',key:'paid'},{label:'Disponível',key:'available'}]" :key="item.key"><span>{{item.label}}</span><strong>{{reais(legacyBalance[item.key])}}</strong></article></div>
    <q-table v-if="!admin||selected" :dark="admin" flat bordered wrap-cells row-key="_id" :rows="rows" :columns="columns" :loading="loading" :pagination="{rowsPerPage:10}" no-data-label="Nenhuma venda neste histórico"/>
    <small v-if="!admin||selected">A tabela exibe os últimos 100 registros de licenças do programa anterior. Os saldos mantêm todas as obrigações históricas registradas.</small>
  </section>
</template>
<style scoped>
.legacy-history{--legacy-surface:#f7fff9;--legacy-ink:#21513d;--legacy-muted:#567969;--legacy-line:#d0e8db;display:grid;gap:16px;color:var(--legacy-ink);min-width:0}.legacy-history--admin{--legacy-surface:#222326;--legacy-ink:#f2f3f5;--legacy-muted:#b5bcc5;--legacy-line:#ffffff24}.legacy-history header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.legacy-history h2{font-size:clamp(22px,3vw,31px);line-height:1.2;margin:0 0 6px;font-weight:760}.legacy-history p{color:var(--legacy-muted);font-size:.82rem;line-height:1.6;margin:0}.legacy-history small{font-size:.74rem;color:var(--legacy-muted)}.legacy-history>.q-field{max-width:500px}.legacy-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,175px),1fr));gap:10px}.legacy-metrics article{padding:16px;border:1px solid var(--legacy-line);background:var(--legacy-surface);border-radius:15px;display:grid;gap:8px;min-width:0}.legacy-metrics span{font-size:.75rem;color:var(--legacy-muted)}.legacy-metrics strong{font-size:clamp(20px,3vw,26px);font-weight:770;overflow-wrap:anywhere}.legacy-history :deep(.q-table__container){border-radius:14px;min-width:0;color:var(--legacy-ink);background:var(--legacy-surface);border-color:var(--legacy-line)}.legacy-history :deep(.q-table__middle){overflow-x:auto}.legacy-alert{color:#644e22;background:#ffefc9}@media(max-width:600px){.legacy-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.legacy-history header{flex-wrap:wrap}}
</style>
