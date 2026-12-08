<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { copyToClipboard, useQuasar } from 'quasar'
import { useRouter } from 'vue-router'
import { api } from 'boot/axios'
import SupportTicketsPanel from 'components/SupportTicketsPanel.vue'
import AffiliateRechargeDashboard from 'components/AffiliateRechargeDashboard.vue'
import AffiliateLegacyHistory from 'components/AffiliateLegacyHistory.vue'
import { formatDate, reais, brl, integer } from 'src/services/affiliatePresentation'
import { isAffiliatePhone } from 'src/services/affiliateIdentity'

const $q=useQuasar(), router=useRouter(), active=ref('overview'), loading=ref(false), saving=ref(false), notices=ref(false)
const balance=ref(null), legacy=ref(null), affiliate=ref({}), coupons=ref([]), withdrawals=ref([]), notifications=ref([])
const profile=reactive({name:'',phone:'',instagram:'',tiktok:'',youtube:''})
const withdrawal=reactive({scope:'recharge',amount:null,description:''})
const headers=()=>({headers:{Authorization:'Bearer '+localStorage.getItem('aito_affiliate_token')}})
const tabs=computed(()=>[
  {id:'overview',label:'Performance e logs',icon:'mdi-chart-timeline-variant'},
  {id:'coupons',label:'Meus cupons',icon:'mdi-ticket-percent-outline'},
  {id:'withdrawals',label:'Saques',icon:'mdi-bank-transfer-out'},
  ...(hasLegacy.value ? [{id:'legacy',label:'Histórico anterior',icon:'mdi-history'}] : []),
  {id:'tickets',label:'Chamados',icon:'mdi-lifebuoy'},
  {id:'profile',label:'Meu perfil',icon:'mdi-account-outline'},
])
const unread=computed(()=>notifications.value.filter(n=>!n.read).length)
const hasLegacy=computed(()=>['earned','requested','paid','available'].some(key=>Number(legacy.value?.[key]||0)!==0))
const withdrawBalance=computed(()=>withdrawal.scope==='legacy'?legacy.value:balance.value)
const available=computed(()=>Number(withdrawBalance.value?.available||0))
const validWithdrawal=computed(()=>Number.isFinite(Number(withdrawal.amount))&&Number(withdrawal.amount)>=50&&Math.round(Number(withdrawal.amount)*100)<=Math.round(available.value*100))
const stateLabel=v=>({withdrawal_requested:'Em análise',withdrawal_completed:'Pago',withdrawal_rejected:'Recusado'})[v]||v
const scopeLabel=item=>item.metadata?.product==='aito-tokens'?'Recargas AitoTokens':'Histórico anterior'
function error(e){$q.notify({type:'negative',message:e.response?.data?.message||'Não foi possível concluir a operação.'})}
function clearAffiliateSession(){
  localStorage.removeItem('aito_affiliate_token')
  localStorage.removeItem('aito_affiliate_user')
  window.dispatchEvent(new Event('aito:session-changed'))
  router.replace('/affiliate/login')
}
function applyBalance(data){if(data?.balance)balance.value=data.balance;if(data?.legacy)legacy.value=data.legacy}
async function load(){
  loading.value=true
  try{
    const results=await Promise.allSettled([api.get('/affiliate/me',headers()),api.get('/affiliate/coupons',headers()),api.get('/affiliate/withdrawals',headers()),api.get('/affiliate/notifications',headers())])
    const [me,c,w,n]=results
    if(me.status==='rejected'&&[401,403].includes(me.reason.response?.status)){error(me.reason);clearAffiliateSession();return}
    if(me.status==='fulfilled'){
      affiliate.value=me.value.data.data.affiliate
      for(const key of Object.keys(profile))profile[key]=affiliate.value[key]||''
      applyBalance(me.value.data.data)
    }
    if(c.status==='fulfilled')coupons.value=c.value.data.data||[]
    if(w.status==='fulfilled'){withdrawals.value=w.value.data.data||[];applyBalance(w.value.data)}
    if(n.status==='fulfilled')notifications.value=n.value.data.data||[]
    const rejection=results.find(result=>result.status==='rejected')
    if(rejection)error(rejection.reason)
  }finally{loading.value=false}
}
async function save(){
  if(saving.value)return
  saving.value=true
  try{
    const {data}=await api.put('/affiliate/me',{name:profile.name,phone:profile.phone,instagram:profile.instagram,tiktok:profile.tiktok,youtube:profile.youtube},headers())
    affiliate.value={...affiliate.value,...data.data}
    for(const key of Object.keys(profile))profile[key]=affiliate.value[key]||''
    $q.notify({type:'positive',message:'Perfil salvo.'})
  }
  catch(e){error(e)}finally{saving.value=false}
}
async function requestWithdrawal(){
  if(saving.value||!validWithdrawal.value)return
  saving.value=true
  try{await api.post('/affiliate/withdrawals',{...withdrawal,amount:Math.round(Number(withdrawal.amount)*100)/100},headers());Object.assign(withdrawal,{amount:null,description:''});await load();$q.notify({type:'positive',message:'Solicitação enviada. Acompanhe o status em Saques.'})}
  catch(e){error(e)}finally{saving.value=false}
}
const simulation = ref(null)
const simulating = ref(false)
async function previewCoupon(coupon) {
  if (simulating.value) return
  simulating.value = true
  try {
    const { data } = await api.get('/affiliate/coupon-simulation', { ...headers(), params: { couponCode: coupon.title } })
    simulation.value = { title: coupon.title, plans: data.data }
  } catch (e) { error(e) }
  finally { simulating.value = false }
}
async function copy(coupon,link=false){
  const value=link?window.location.origin+'/aitotokens?cupom='+encodeURIComponent(coupon.title):coupon.title
  try{await copyToClipboard(value);$q.notify({type:'positive',message:link?'Link de recarga copiado.':'Código do cupom copiado.'})}
  catch{$q.dialog({title:'Copie seu '+(link?'link':'cupom'),message:value})}
}
async function read(n){if(!n.read){try{await api.patch('/affiliate/notifications/'+n._id+'/read',{},headers());n.read=true}catch(e){error(e)}}}
async function logout(){
  try{await api.post('/auth/logout',{audience:'affiliate'},headers())}catch(e){error(e)}
  finally{clearAffiliateSession()}
}
onMounted(load)
</script>

<template>
  <q-layout view="hHh Lpr fFf" class="partner-app">
    <q-header class="partner-header">
      <q-toolbar><router-link to="/affiliate" class="partner-brand"><img src="/aito-logo-restored.png" alt=""/><strong>AitoSoftwares <small>Afiliados</small></strong></router-link><q-space/><span>{{affiliate.name}}</span><q-btn flat round icon="mdi-bell-outline" aria-label="Notificações" @click="notices=true"><q-badge v-if="unread" floating color="negative">{{ unread }}</q-badge></q-btn><q-btn flat round icon="mdi-logout" aria-label="Sair" @click="logout"/></q-toolbar>
    </q-header>
    <q-page-container>
      <q-page class="partner-page">
        <nav aria-label="Navegação do afiliado"><button v-for="item in tabs" :key="item.id" type="button" :class="{selected:active===item.id}" :aria-pressed="active===item.id" @click="active=item.id"><q-icon :name="item.icon"/>{{item.label}}</button></nav>
        <section v-if="active==='overview'" class="partner-overview">
          <header class="partner-hero"><div><small>PROGRAMA DE AFILIADOS · AITOTOKENS</small><h1>{{affiliate.name ? 'Olá, '+affiliate.name.split(' ')[0]+'.' : 'Seu painel de afiliado'}}<br/>Cada indicação conta.</h1><p>Veja o saldo das suas comissões, a evolução das recargas e as oportunidades de trazer novos usuários para o ecossistema de IA.</p><q-btn unelevated no-caps color="teal-8" icon="mdi-link-variant" label="Divulgar meus cupons" @click="active='coupons'"/></div><div class="partner-hero__rates"><article><strong>30%</strong><small>até esse percentual na campanha inicial</small></article><article><strong>1%</strong><small>até esse percentual nas recargas recorrentes</small></article><article><strong>5%</strong><small>de desconto nas recargas elegíveis do indicado</small></article></div></header>
          <div class="partner-stats">
            <article><q-icon name="mdi-wallet-outline" size="26px"/><span>Disponível para saque</span><strong>{{balance ? reais(balance.available) : '—'}}</strong><small>Saldo liberado, sem reservas de saque</small></article>
            <article><q-icon name="mdi-clock-outline" size="26px"/><span>Em carência</span><strong>{{balance ? reais(balance.pending) : '—'}}</strong><small>Comissões aguardando 30 dias</small></article>
            <article><q-icon name="mdi-cash-check" size="26px"/><span>Comissões acumuladas</span><strong>{{balance ? reais(balance.earned) : '—'}}</strong><small>Valor líquido de estornos registrados</small></article>
            <article><q-icon name="mdi-bank-transfer-out" size="26px"/><span>Já recebido</span><strong>{{balance ? reais(balance.paid) : '—'}}</strong><small>Saques concluídos</small></article>
          </div>
          <div v-if="hasLegacy" class="partner-tip"><q-icon name="mdi-history" size="25px"/><div><strong>Seu saldo anterior está preservado.</strong><p>Disponível no programa anterior: {{ reais(legacy.available) }}. Consulte o histórico separado em Saques.</p></div><q-btn outline no-caps label="Ver saques" @click="active='withdrawals'"/></div>
          <AffiliateRechargeDashboard @loaded="applyBalance" />
        </section>
        <section v-else-if="active==='coupons'" class="partner-section">
          <header><small>SEUS CÓDIGOS</small><h2>Compartilhe. Indique. Ganhe.</h2><p>Envie seu cupom ou link de recarga. O cliente pode usar o código novamente enquanto estiver ativo e a recarga for elegível. Sua comissão especial é válida uma única vez por cliente, dentro da campanha disponível. Para testar seu próprio código, use a simulação abaixo. Compras na sua conta pessoal são consideradas autoindicação e o checkout bloqueia o cupom.</p></header>
          <q-linear-progress v-if="loading" indeterminate color="teal-7" rounded/>
          <div class="partner-coupons">
            <article v-for="coupon in coupons" :key="coupon._id">
              <div class="row justify-between items-center q-gutter-sm"><strong>{{coupon.title}}</strong><q-badge :color="coupon.active?'teal-8':'grey-7'">{{coupon.active?'Ativo':'Pausado'}}</q-badge></div>
              <p v-if="coupon.description">{{coupon.description}}</p>
              <dl><div><dt>Desconto do cliente</dt><dd>5%</dd></div><div><dt>Comissão inicial elegível</dt><dd>Até 30%</dd></div><div><dt>Comissão recorrente elegível</dt><dd>Até 1%</dd></div><div><dt>Recargas confirmadas</dt><dd>{{coupon.usageCount||0}}</dd></div></dl>
              <div class="partner-coupon-actions"><q-btn outline no-caps icon="mdi-calculator" label="Simular recarga" :disable="!coupon.active || simulating" @click="previewCoupon(coupon)"/><q-btn outline no-caps icon="mdi-content-copy" label="Copiar código" :disable="!coupon.active" @click="copy(coupon)"/><q-btn unelevated color="teal-8" no-caps icon="mdi-link" label="Copiar link" :disable="!coupon.active" @click="copy(coupon,true)"/></div>
            </article>
            <p v-if="!loading&&!coupons.length">A equipe ainda não vinculou um cupom ao seu perfil. Abra um chamado para conversar com a gente.</p>
          </div>
        </section>
        <section v-else-if="active==='withdrawals'" class="partner-section">
          <header><small>CARTEIRA DO AFILIADO</small><h2>Receba suas comissões.</h2><p>As comissões de AitoTokens ficam disponíveis após 30 dias, descontados eventuais estornos. O saque mínimo é de R$ 50 por carteira.</p></header>
          <div class="partner-stats partner-stats--withdrawal">
            <article><span>Disponível em recargas</span><strong>{{balance?reais(balance.available):'—'}}</strong><small>Carência: {{balance?reais(balance.pending):'—'}}</small></article>
            <article><span>Saques de recargas solicitados</span><strong>{{balance?reais(balance.requested):'—'}}</strong><small>Pago: {{balance?reais(balance.paid):'—'}}</small></article>
            <article v-if="hasLegacy" class="partner-rank"><span>Saldo anterior disponível</span><strong>{{reais(legacy.available)}}</strong><small>Programa anterior · mantido separadamente</small></article>
          </div>
          <q-form class="partner-form" @submit.prevent="requestWithdrawal">
            <q-select v-if="hasLegacy" v-model="withdrawal.scope" outlined label="Carteira para saque" :options="[{label:'Recargas AitoTokens',value:'recharge'},{label:'Saldo anterior',value:'legacy'}]" emit-value map-options @update:model-value="withdrawal.amount=null"/>
            <q-input v-model="withdrawal.amount" outlined type="number" min="50" :max="Math.max(0,available)" step="0.01" prefix="R$" label="Valor do saque" :hint="'Disponível: '+reais(available)" :rules="[v=>Number(v)>=50||'Valor mínimo de R$ 50.',v=>Number(v)<=available||'Valor acima do saldo disponível.']"/>
            <q-input v-model="withdrawal.description" outlined type="textarea" autogrow maxlength="5000" label="Observações para a equipe"/>
            <q-btn unelevated no-caps color="teal-8" type="submit" icon="mdi-bank-transfer-out" label="Solicitar saque" :disable="!validWithdrawal||loading" :loading="saving"/>
          </q-form>
          <h3>Histórico de saques</h3>
          <div v-for="item in withdrawals" :key="item._id" class="partner-withdrawal"><div><strong>{{reais(item.amount)}}</strong><small>{{scopeLabel(item)}} · {{formatDate(item.createdAt)}}</small></div><q-badge outline :color="item.status==='withdrawal_completed'?'positive':item.status==='withdrawal_rejected'?'negative':'teal-8'">{{stateLabel(item.status)}}</q-badge></div>
          <p v-if="!loading&&!withdrawals.length">Nenhuma solicitação de saque registrada.</p>
        </section>
        <section v-else-if="active==='legacy'" class="partner-section"><AffiliateLegacyHistory :balance="legacy"/></section>
        <section v-else-if="active==='tickets'" class="partner-section"><SupportTicketsPanel affiliate/></section>
        <section v-else class="partner-section">
          <h2>Seu perfil de parceiro</h2>
          <q-form class="partner-form" @submit.prevent="save">
            <h3>Dados pessoais e de contato</h3>
            <q-input v-model="profile.name" outlined label="Nome *" maxlength="120" :rules="[v=>Boolean(v?.trim())||'Informe seu nome.']"/>
            <q-input :model-value="affiliate.email" outlined readonly label="Gmail de acesso"><template #prepend><q-icon name="mdi-google"/></template></q-input>
            <q-input v-model="profile.phone" outlined type="tel" label="Telefone *" :rules="[v=>isAffiliatePhone(v)||'Informe o telefone com DDD ou +código do país.']"/>
            <q-input v-model="profile.instagram" outlined label="Instagram"/>
            <q-input v-model="profile.tiktok" outlined label="TikTok"/>
            <q-input v-model="profile.youtube" outlined label="YouTube"/>
            <q-btn unelevated no-caps type="submit" color="teal-8" label="Salvar perfil" :loading="saving||loading"/>
          </q-form>
          <div class="partner-form">
            <h3>Dados cadastrados para pagamentos</h3>
            <p>Por segurança, a conta Google, chave Pix e documentos são administrados pela equipe. Para solicitar correções, entre em contato na seção Chamados.</p>
            <q-input :model-value="affiliate.pixKey||'Não cadastrado'" outlined readonly label="Chave Pix"/>
            <q-input v-if="affiliate.cpf" :model-value="affiliate.cpf" outlined readonly label="CPF"/>
            <q-input v-if="affiliate.cnpj" :model-value="affiliate.cnpj" outlined readonly label="CNPJ"/>
            <q-btn outline no-caps color="teal-8" icon="mdi-lifebuoy" label="Solicitar alteração" @click="active='tickets'"/>
          </div>
        </section>
      </q-page>
    </q-page-container>
    <q-dialog :model-value="Boolean(simulation)" @update:model-value="open => { if (!open) simulation = null }">
      <q-card v-if="simulation" class="partner-simulation">
        <q-card-section class="row items-center justify-between"><strong>Simulação · {{ simulation.title }}</strong><q-btn v-close-popup flat round dense icon="mdi-close" aria-label="Fechar simulação"/></q-card-section>
        <q-card-section class="q-pt-none">
          <p>Estimativas para um cliente indicado com as condições de hoje. A primeira recarga considera o bônus de 25.000 AitoTokens. O valor definitivo depende das condições no pagamento. Simular não cria pedido nem comissão.</p>
          <q-list bordered separator>
            <q-item v-for="plan in simulation.plans" :key="plan.approximateTokens"><q-item-section>
              <q-item-label><strong>{{ integer(plan.approximateTokens) }} AitoTokens</strong></q-item-label>
              <template v-if="plan.eligible"><q-item-label>Cliente paga {{ brl(plan.amountCents) }} · desconto {{ brl(plan.discountCents) }}</q-item-label>
                <q-item-label>Comissão inicial {{ brl(plan.firstCents) }} · recorrente {{ brl(plan.recurringCents) }}</q-item-label></template>
              <q-item-label v-else>Pacote inelegível ao desconto pela margem atual.</q-item-label>
            </q-item-section></q-item>
          </q-list>
        </q-card-section>
      </q-card>
    </q-dialog>
    <q-dialog v-model="notices"><q-card class="partner-notices"><q-card-section class="row items-center justify-between"><strong>Notificações</strong><q-btn flat round icon="mdi-close" v-close-popup/></q-card-section><q-card-section><button v-for="n in notifications" :key="n._id" type="button" @click="read(n)"><strong>{{n.title}}</strong><span>{{n.message}}</span><small>{{n.read?'Lida':'Nova'}}</small></button><p v-if="!notifications.length">Nenhuma notificação.</p></q-card-section></q-card></q-dialog>
  </q-layout>
</template>

<style scoped>
.partner-app{background:#edf8f2;color:#214b39}.partner-header{background:#fffffff2;border-bottom:1px solid #d4e9dd;color:#214b39}.partner-header .q-toolbar{max-width:1280px;margin:auto;min-height:70px;gap:15px;padding:10px 24px}.partner-header .q-toolbar>span{font-size:.8rem}.partner-brand{display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit}.partner-brand img{width:38px;height:38px;object-fit:contain}.partner-brand strong{font-size:17px;display:grid;line-height:1.1}.partner-brand small{font-size:.65rem;font-weight:500;color:#67917d;margin-top:3px}.partner-page{width:min(1210px,100%);margin:auto;padding:22px clamp(14px,3vw,28px);min-width:0}.partner-page nav{display:flex;gap:8px;flex-wrap:wrap}.partner-page nav button{display:flex;gap:8px;align-items:center;padding:10px 15px;border:1px solid #cce3d5;border-radius:12px;background:#fff;color:#4c705f;font:inherit;font-size:.78rem;font-weight:650;cursor:pointer}.partner-page nav button.selected{background:#caefdc;color:#166940;border-color:#a4ddc0}.partner-overview{padding:24px 0 36px;display:grid;gap:21px;min-width:0}.partner-hero{display:grid;grid-template-columns:1.35fr .65fr;gap:24px;align-items:center;padding:clamp(20px,3vw,32px);border:1px solid #cae7d5;border-radius:24px;background:radial-gradient(ellipse at 100% 10%,#d5f8e9,transparent 55%),#f8fff9c9;box-shadow:0 12px 30px #155c3610}.partner-hero small,.partner-section header>small{font-size:.66rem;letter-spacing:.12em;font-weight:800;color:#19876a}.partner-overview h1{font-size:clamp(29px,4.5vw,48px);line-height:1.1;font-weight:800;margin:13px 0;color:#18472e;letter-spacing:-.035em}.partner-overview p{max-width:700px;line-height:1.65;color:#4b7564;font-size:.86rem}.partner-hero__rates{display:grid;gap:9px}.partner-hero__rates article{display:flex;align-items:center;gap:15px;border-radius:15px;border:1px solid #cce7d8;background:#f8fffbad;padding:10px 14px}.partner-hero__rates article strong{font-size:30px;min-width:65px;font-weight:850;color:#16896c}.partner-hero__rates article:nth-child(2) strong{color:#8562b6}.partner-hero__rates article small{letter-spacing:0;font-weight:600;color:#486a5b;line-height:1.4;font-size:.8rem}.partner-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:12px}.partner-stats article{display:grid;gap:9px;border-radius:19px;background:#fff;border:1px solid #d1e8db;padding:20px;min-width:0}.partner-stats article>.q-icon{color:#19876a}.partner-stats article>span{font-size:.78rem;color:#527967}.partner-stats strong{font-size:clamp(21px,3vw,30px);color:#167e4f;font-weight:800;line-height:1.2;font-variant-numeric:tabular-nums}.partner-stats small{font-size:.7rem;color:#5f8270}.partner-stats .partner-rank{background:#f8f0d5;border-color:#e5d6a3}.partner-rank strong{color:#9a7a2a}.partner-tip{display:flex;gap:15px;padding:17px;background:#e3f5e9;border-radius:17px;align-items:center}.partner-tip .q-icon{color:#3a9a68}.partner-tip p{margin:4px 0 0;font-size:.78rem}.partner-tip>.q-btn{margin-left:auto}.partner-section{padding:27px 0;display:grid;gap:16px;min-width:0}.partner-section h2{font-size:clamp(25px,3vw,34px);line-height:1.2;font-weight:780;letter-spacing:-.025em;margin:8px 0}.partner-section h3{font-size:1.15rem;font-weight:750;margin:8px 0}.partner-section p{font-size:.85rem;line-height:1.65;color:#537b69;margin:5px 0}.partner-coupons{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,275px),1fr));gap:15px}.partner-coupons article{background:#fff;border:1px solid #d5e8dc;padding:22px;border-radius:19px;min-width:0}.partner-coupons article>div>strong{font-size:23px;color:#187046;letter-spacing:.05em;overflow-wrap:anywhere}.partner-coupons dl div{display:flex;justify-content:space-between;font-size:.82rem;padding:11px 0;gap:10px;border-bottom:1px solid #e5eee9}.partner-coupons dt{color:#587a67}.partner-coupons dd{margin:0;font-weight:750;white-space:nowrap}.partner-coupon-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:16px}.partner-form{max-width:620px;display:grid;gap:15px;padding:18px;border:1px solid #d1e8db;background:#f7fff9b5;border-radius:18px}.partner-form>.q-btn{justify-self:start}.partner-withdrawal{display:flex;align-items:center;justify-content:space-between;gap:15px;background:#fff;border:1px solid #d4e8dc;border-radius:12px;padding:15px}.partner-withdrawal>div{display:grid;gap:4px}.partner-withdrawal small{color:#5b846c;font-size:.7rem}.partner-section :deep(.q-field__control){background:#fff;color:#31523d;border-radius:12px}.partner-section :deep(.q-field__native),.partner-section :deep(.q-field__label){color:#31523d}.partner-section :deep(.portal-module),.partner-section :deep(.portal-module__table td),.partner-section :deep(.portal-module__table th){color:#355c43}.partner-section :deep(.portal-module__eyebrow){color:#3c9562}.partner-notices{width:min(500px,95vw);background:#f5fcf8;color:#244b36;border-radius:20px}.partner-notices button{display:grid;gap:10px;width:100%;padding:16px;text-align:left;color:#355b42;background:#fff;border:1px solid #d2e7d9;margin-bottom:10px;border-radius:10px}.partner-notices span{font-size:13px}.partner-notices small{color:#5a8e6b}@media(max-width:750px){.partner-hero{grid-template-columns:1fr}.partner-hero__rates{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.partner-hero__rates article{min-width:0;display:grid;padding:9px;gap:4px}.partner-hero__rates article strong{font-size:25px;min-width:0}.partner-hero__rates article small{font-size:.66rem}.partner-stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.partner-stats article{padding:13px}.partner-stats strong{font-size:clamp(17px,4.7vw,23px);overflow-wrap:anywhere}.partner-header .q-toolbar{padding-inline:13px;gap:6px}.partner-header .q-toolbar>span{display:none}.partner-brand strong{font-size:15px}.partner-page nav{gap:5px}.partner-page nav button{padding:10px 11px;font-size:.7rem}.partner-tip{flex-wrap:wrap}.partner-tip>.q-btn{margin-left:0}.partner-withdrawal{gap:10px}}
.partner-simulation{width:min(520px,95vw);border-radius:18px}.partner-simulation p{line-height:1.55}
</style>
