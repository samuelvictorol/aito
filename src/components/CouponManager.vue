<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'boot/axios'

const props = defineProps({ affiliateId: { type: String, default: '' } })
const $q = useQuasar(), all = ref([]), affiliates = ref([]), loading = ref(false), saving = ref(false), dialog = ref(false), search = ref('')
const blank = () => ({ _id: '', title: '', description: '', affiliateId: props.affiliateId, active: true })
const form = reactive(blank())
const headers = () => ({ headers: { Authorization: 'Bearer ' + localStorage.getItem('aito_admin_token') } })
const ownerId = row => String(row?.affiliate?._id || row?.affiliate || '')
const rows = computed(() => all.value.filter(row => (!props.affiliateId || ownerId(row) === props.affiliateId) &&
  [row.title, row.description, row.affiliate?.name].some(v=>String(v||'').toLowerCase().includes(String(search.value||'').trim().toLowerCase()))))
const columns = [
  { name: 'title', label: 'Cupom', field: 'title', align: 'left' },
  { name: 'affiliate', label: 'Afiliado', field: r => r.affiliate?.name || '—', align: 'left' },
  { name: 'discount', label: 'Desconto', field: () => '5%' },
  { name: 'commission', label: 'Aquisição / recorrência', field: () => 'Até 30% / até 1%' },
  { name: 'usageCount', label: 'Recargas', field: r => r.usageCount || 0 },
  { name: 'active', label: 'Status', field: r => r.active ? 'Ativo' : 'Pausado', align: 'left' },
  { name: 'actions', label: '', align: 'right' },
]
const required = v => Boolean(String(v ?? '').trim()) || 'Informe este campo.'
function open(row) {
  Object.assign(form, blank(), row ? { _id: row._id, title: row.title, description: row.description || '', affiliateId: ownerId(row), active: row.active } : {})
  dialog.value = true
}
function error(e) { $q.notify({ type: 'negative', message: e.response?.data?.message || 'Não foi possível concluir a operação.' }) }
async function load() {
  loading.value = true
  try {
    const [c,a] = await Promise.all([api.get('/admin/coupons', headers()), api.get('/admin/affiliates', headers())])
    all.value = c.data.data || []
    affiliates.value = a.data.data || []
  } catch(e) { error(e) } finally { loading.value = false }
}
async function save() {
  if (saving.value) return
  saving.value = true
  try {
    const body = { title: form.title.trim(), description: form.description.trim(), affiliateId: form.affiliateId, active: form.active }
    if (form._id) await api.put('/admin/coupons/' + form._id, body, headers())
    else await api.post('/admin/coupons', body, headers())
    dialog.value = false
    await load()
    $q.notify({ type: 'positive', message: 'Cupom de recargas salvo.' })
  } catch(e) { error(e) } finally { saving.value = false }
}
function remove(row) {
  $q.dialog({ title: 'Pausar cupom', message: 'Novas recargas não poderão usar ' + row.title + '. Os pagamentos anteriores e suas comissões serão preservados.', cancel: true, persistent: true, dark: true })
    .onOk(async()=>{try{ await api.delete('/admin/coupons/'+row._id,headers()); await load() }catch(e){error(e)}})
}
onMounted(load)
</script>

<template>
  <section class="coupon-manager">
    <header><div><small>AITOTOKENS · PROGRAMA DE AFILIADOS</small><h2>Cupons de recarga</h2><p>Crie códigos para seus parceiros, sem alterar os percentuais globais do programa.</p></div><q-btn unelevated no-caps color="teal-8" icon="mdi-plus" label="Novo cupom" @click="open()" /></header>
    <q-banner rounded class="coupon-note"><q-icon name="mdi-ticket-percent-outline" size="24px"/> Cada cupom oferece 5% de desconto na recarga elegível. A primeira indicação pode gerar até 30% de comissão, conforme campanha, orçamento e teto. As demais geram até 1% com proteção de margem. Trocar de cupom não reinicia a aquisição.</q-banner>
    <q-input v-model="search" dark outlined dense clearable label="Buscar cupom, descrição ou afiliado"><template #prepend><q-icon name="mdi-magnify"/></template></q-input>
    <q-table dark flat bordered wrap-cells row-key="_id" :rows="rows" :columns="columns" :loading="loading" :pagination="{rowsPerPage:10}" no-data-label="Nenhum cupom de recarga cadastrado">
      <template #body-cell-title="p"><q-td :props="p"><strong class="coupon-code">{{ p.row.title }}</strong></q-td></template>
      <template #body-cell-active="p"><q-td :props="p"><q-badge outline :color="p.row.active?'positive':'grey-5'">{{p.row.active?'Ativo':'Pausado'}}</q-badge></q-td></template>
      <template #body-cell-actions="p"><q-td :props="p"><q-btn flat round dense icon="mdi-pencil-outline" aria-label="Editar cupom" @click="open(p.row)"/><q-btn flat round dense color="negative" icon="mdi-pause-circle-outline" aria-label="Pausar cupom" :disable="!p.row.active" @click="remove(p.row)"/></q-td></template>
    </q-table>
    <q-dialog v-model="dialog" persistent>
      <q-card dark class="coupon-dialog">
        <q-card-section class="row justify-between items-center"><strong>{{form._id?'Editar cupom':'Novo cupom de recarga'}}</strong><q-btn flat round dense icon="mdi-close" v-close-popup :disable="saving"/></q-card-section>
        <q-form @submit.prevent="save">
          <q-card-section class="coupon-form">
            <q-input v-model.trim="form.title" dark outlined label="Código do cupom" maxlength="32" counter :readonly="!!form._id" :hint="form._id?'O código é permanente. Para alterar, crie outro cupom.':'De 3 a 32 letras, números, _ ou -.'" :rules="[required,v=>/^[A-Za-z0-9_-]{3,32}$/.test(v)||'Use um código válido.']"/>
            <q-select v-model="form.affiliateId" dark outlined label="Afiliado" :options="affiliates.map(a=>({label:a.name+' · '+a.email,value:a._id||a.id,disable:!a.active}))" emit-value map-options :disable="!!props.affiliateId || !!form._id" :rules="[required]"/>
            <q-input v-model="form.description" dark outlined type="textarea" autogrow maxlength="500" label="Descrição (opcional)" />
            <q-toggle v-model="form.active" color="teal-5" label="Cupom ativo" />
            <q-banner rounded class="coupon-note">A comissão inicial e recorrente seguem a configuração vigente da campanha. O crédito do cliente é integral para o pacote adquirido.</q-banner>
          </q-card-section>
          <q-card-actions align="right"><q-btn flat no-caps label="Cancelar" v-close-popup :disable="saving"/><q-btn unelevated no-caps color="teal-8" type="submit" icon="mdi-content-save-outline" label="Salvar cupom" :loading="saving"/></q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
  </section>
</template>

<style scoped>
.coupon-manager{display:grid;gap:16px;color:#eef1f4;min-width:0}.coupon-manager header{display:flex;gap:15px;align-items:center;justify-content:space-between}.coupon-manager small{font-size:.65rem;font-weight:800;letter-spacing:.13em;color:#8be5c9}.coupon-manager h2{font-size:clamp(24px,3vw,31px);font-weight:760;margin:6px 0;line-height:1.2}.coupon-manager p{font-size:.84rem;line-height:1.6;color:#bbc1ca;margin:0}.coupon-note{font-size:.78rem;line-height:1.6;background:#8be5c912;color:#c4eee0;border:1px solid #8be5c939}.coupon-note>.q-icon{margin-right:5px;vertical-align:middle;color:#8be5c9}.coupon-code{letter-spacing:.03em;color:#9febd2}.coupon-manager :deep(.q-table__container){background:#222326;color:#eef1f4;border-color:#ffffff24;border-radius:15px;min-width:0}.coupon-manager :deep(.q-table__middle){overflow-x:auto}.coupon-dialog{width:min(620px,95vw);max-width:95vw;border-radius:20px;color:#eef1f3;background:#252629}.coupon-form{display:grid;gap:13px}.coupon-dialog strong{font-size:1rem}@media(max-width:600px){.coupon-manager header{align-items:start;flex-direction:column}}
</style>
