<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'boot/axios'
import CouponManager from './CouponManager.vue'

const $q=useQuasar(), rows=ref([]), search=ref(''), loading=ref(false), saving=ref(false), dialog=ref(false), couponAffiliate=ref(null)
const blank=()=>({_id:'',name:'',email:'',phone:'',active:true,instagram:'',tiktok:'',youtube:''}), form=reactive(blank())
const headers=()=>({headers:{Authorization:'Bearer '+localStorage.getItem('aito_admin_token')}})
const columns=[
  {name:'name',label:'Afiliado',field:'name',align:'left'},
  {name:'email',label:'E-mail',field:'email',align:'left'},
  {name:'active',label:'Acesso',field:r=>r.active?'Ativo · MFA obrigatório':'Suspenso',align:'left'},
  {name:'actions',label:'',align:'right'},
]
const required=v=>Boolean(String(v||'').trim())||'Informe este campo.'
function open(row){Object.assign(form,blank(),row||{});dialog.value=true}
function error(e){$q.notify({type:'negative',message:e.response?.data?.message||'Não foi possível concluir a operação.'})}
let loadId=0
async function load(){
  const id=++loadId; loading.value=true
  try{
    const response=await api.get('/admin/affiliates',{...headers(),params:{q:search.value||undefined}})
    if(id===loadId) rows.value=response.data.data||[]
  }catch(e){if(id===loadId)error(e)}finally{if(id===loadId)loading.value=false}
}
async function save(){
  if(saving.value)return
  saving.value=true
  try{
    const body={name:form.name,email:form.email,phone:form.phone,active:form.active,instagram:form.instagram,tiktok:form.tiktok,youtube:form.youtube}
    if(form._id||form.id)await api.put('/admin/affiliates/'+(form._id||form.id),body,headers())
    else await api.post('/admin/affiliates',body,headers())
    dialog.value=false;await load()
    $q.notify({type:'positive',message:'Afiliado salvo. Acesso somente com código por e-mail.'})
  }catch(e){error(e)}finally{saving.value=false}
}
function remove(row){
  $q.dialog({title:'Suspender afiliado',message:'Suspender '+row.name+' e seus cupons? Recargas e comissões anteriores serão preservadas.',cancel:true,persistent:true,dark:true})
    .onOk(async()=>{try{await api.delete('/admin/affiliates/'+row._id,headers());await load()}catch(e){error(e)}})
}
async function copy(){
  try{await navigator.clipboard.writeText(window.location.origin+'/affiliate/login');$q.notify({type:'positive',message:'Link de acesso copiado.'})}
  catch{$q.notify({type:'info',message:window.location.origin+'/affiliate/login'})}
}
onMounted(load)
</script>

<template>
  <section class="partners">
    <header><div><small>ACESSOS · PROGRAMA DE AFILIADOS</small><h2>Gerenciar afiliados</h2><p>As contas são criadas exclusivamente pela administração. Cada parceiro tem acesso ao seu painel, cupons e comissões sobre recargas.</p></div><div class="row q-gutter-sm"><q-btn outline no-caps icon="mdi-link" label="Link de acesso" @click="copy"/><q-btn unelevated no-caps color="teal-8" icon="mdi-account-plus-outline" label="Novo afiliado" @click="open()"/></div></header>
    <q-banner rounded class="partners-note"><q-icon name="mdi-email-lock-outline" size="24px"/> O acesso é individual, com código de verificação por e-mail. Ao suspender a conta, seus cupons são pausados; pagamentos e obrigações anteriores continuam registrados.</q-banner>
    <q-input v-model="search" dark outlined dense clearable label="Buscar por nome ou e-mail" debounce="350" @update:model-value="load"><template #prepend><q-icon name="mdi-magnify"/></template></q-input>
    <q-table dark flat bordered wrap-cells row-key="_id" :rows="rows" :columns="columns" :loading="loading" :pagination="{rowsPerPage:10}" no-data-label="Nenhum afiliado cadastrado">
      <template #body-cell-active="p"><q-td :props="p"><q-badge outline :color="p.row.active?'positive':'grey-5'">{{p.value}}</q-badge></q-td></template>
      <template #body-cell-actions="p"><q-td :props="p"><q-btn flat round dense icon="mdi-ticket-percent-outline" aria-label="Gerenciar cupons" @click="couponAffiliate=p.row"><q-tooltip>Cupons de recarga do afiliado</q-tooltip></q-btn><q-btn flat round dense icon="mdi-pencil-outline" aria-label="Editar afiliado" @click="open(p.row)"/><q-btn flat round dense color="negative" icon="mdi-account-cancel-outline" aria-label="Suspender afiliado" :disable="!p.row.active" @click="remove(p.row)"/></q-td></template>
    </q-table>
    <q-dialog v-model="dialog" persistent>
      <q-card dark class="partner-dialog">
        <q-card-section class="row justify-between items-center"><strong>{{form._id?'Editar afiliado':'Cadastrar afiliado'}}</strong><q-btn flat round dense icon="mdi-close" v-close-popup :disable="saving"/></q-card-section>
        <q-form @submit.prevent="save"><q-card-section class="partner-form-fields"><q-banner rounded class="partners-note">O afiliado recebe um código no e-mail sempre que solicita acesso. Não há senha para esse perfil.</q-banner><q-input v-model.trim="form.name" dark outlined label="Nome" :rules="[required]"/><q-input v-model.trim="form.email" dark outlined type="email" label="E-mail de acesso e multifator" :rules="[required]"/><q-input v-model.trim="form.phone" dark outlined label="Telefone (opcional)"/><q-input v-model.trim="form.instagram" dark outlined label="Instagram (opcional)"/><q-input v-model.trim="form.tiktok" dark outlined label="TikTok (opcional)"/><q-input v-model.trim="form.youtube" dark outlined label="YouTube (opcional)"/><q-toggle v-model="form.active" label="Acesso ativo" color="teal-5"/></q-card-section><q-card-actions align="right"><q-btn flat no-caps label="Cancelar" v-close-popup :disable="saving"/><q-btn unelevated color="teal-8" no-caps type="submit" label="Salvar afiliado" :loading="saving"/></q-card-actions></q-form>
      </q-card>
    </q-dialog>
    <q-dialog :model-value="Boolean(couponAffiliate)" @update:model-value="v=>{if(!v)couponAffiliate=null}"><q-card dark class="partner-coupons"><q-card-section class="row justify-between items-center"><strong>{{couponAffiliate?.name}}</strong><q-btn flat round dense icon="mdi-close" @click="couponAffiliate=null"/></q-card-section><q-card-section><CouponManager v-if="couponAffiliate" :affiliate-id="String(couponAffiliate._id||couponAffiliate.id)"/></q-card-section></q-card></q-dialog>
  </section>
</template>

<style scoped>
.partners{display:grid;gap:16px;color:#eef1f4;min-width:0}.partners>header{display:flex;align-items:center;justify-content:space-between;gap:18px}.partners small{color:#8be5c9;font-size:.65rem;letter-spacing:.13em;font-weight:800}.partners h2{font-size:clamp(24px,3vw,31px);font-weight:760;line-height:1.25;margin:6px 0}.partners p{color:#bbc1ca;font-size:.84rem;line-height:1.6;margin:0}.partners-note{font-size:.78rem;line-height:1.6;background:#8be5c912;color:#c4eee0;border:1px solid #8be5c939}.partners-note>.q-icon{margin-right:5px;vertical-align:middle}.partners :deep(.q-table__container){background:#222326;color:#eef1f4;border-color:#ffffff24;border-radius:15px;min-width:0}.partners :deep(.q-table__middle){overflow-x:auto}.partner-dialog{width:min(560px,94vw);border-radius:20px;background:#252629;color:#eef1f4}.partner-coupons{width:min(1100px,96vw);max-width:96vw;background:#252629;border-radius:20px;color:#eef1f4}.partner-form-fields{display:grid;gap:12px}@media(max-width:700px){.partners>header{align-items:start;flex-direction:column}}
</style>
