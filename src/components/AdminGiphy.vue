<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { date, useQuasar } from 'quasar'
import { api } from 'boot/axios'
import { financeHeaders } from 'src/services/purchase-history'
import { adminConfirmationHeaders } from 'src/services/adminConfirmation'
import AdminPasswordDialog from './AdminPasswordDialog.vue'
import AdminAitoProviderKeys from './AdminAitoProviderKeys.vue'
import AdminStickerCharges from './AdminStickerCharges.vue'

const labels = { published: 'Publicado', sending: 'Enviando', review: 'Em análise', failed: 'Recusado' }
const states = Object.entries(labels).map(([value, label]) => ({ value, label }))
const page = ref(0), status = ref(null), rows = ref([]), more = ref(false), loading = ref(false), error = ref('')
const password = ref(false), selected = ref(null)
const currentChannel = ref(''), channel = ref(''), channelError = ref('')
const $q = useQuasar()
let request
async function load(nextPage = 0) {
  request?.abort()
  const controller = new AbortController()
  request = controller
  error.value = ''
  loading.value = true
  try {
    const { data } = await api.get('/giphy/admin/publications', { ...financeHeaders(true),
      params: { page: nextPage, status: status.value || undefined }, signal: controller.signal })
    if (controller.signal.aborted) return
    rows.value = data.data.items
    more.value = data.data.hasMore
    page.value = nextPage
  } catch {
    if (!controller.signal.aborted) error.value = 'Não foi possível carregar as publicações.'
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}
async function loadChannel() {
  try {
    const { data } = await api.get('/giphy/admin/channel', financeHeaders(true))
    currentChannel.value = channel.value = data.data.channel
    channelError.value = ''
  } catch { channelError.value = 'Não foi possível consultar o canal configurado.' }
}
function ask(row) { selected.value = { row }; password.value = true }
function askChannel() { selected.value = { channel: channel.value }; password.value = true }
async function moderate(proof) {
  const action = selected.value
  if (!action) return
  selected.value = null
  try {
    if (action.channel) {
      const { data } = await api.put('/giphy/admin/channel', { channel: action.channel }, adminConfirmationHeaders(proof))
      currentChannel.value = channel.value = data.data.channel
      $q.notify({ type: 'positive', message: 'Canal de publicação atualizado.' })
      return
    }
    const { row } = action
    await api.patch('/giphy/admin/publications/' + row.id, { hidden: !row.hidden }, adminConfirmationHeaders(proof))
    $q.notify({ type: 'positive', message: row.hidden ? 'Publicação visível na galeria Aito.' : 'Publicação ocultada na galeria Aito.' })
    await load(page.value)
  } catch { $q.notify({ type: 'negative', message: 'Não foi possível salvar a alteração.' }) }
}
onMounted(() => { load(); loadChannel() })
onBeforeUnmount(() => request?.abort())
</script>

<template>
  <section class="giphy-admin">
    <h2>GIPHY</h2>
    <AdminAitoProviderKeys only="giphy" />
    <form class="giphy-admin__channel" @submit.prevent="askChannel">
      <q-input v-model.trim="channel" outlined dark dense label="Canal autorizado para uploads" prefix="@" maxlength="50" />
      <q-btn type="submit" no-caps outline label="Salvar canal" :disable="!currentChannel || channel === currentChannel || !/^[a-zA-Z0-9_][\w.-]{0,49}$/.test(channel)" />
    </form>
    <p v-if="channelError" role="alert">{{ channelError }} <q-btn flat size="sm" no-caps label="Tentar novamente" @click="loadChannel" /></p>
    <p>O GIPHY precisa aprovar a chave para publicar no canal indicado.</p>
    <div class="giphy-admin__heading">
      <h3>Publicações da AitoSoftwares</h3>
      <q-select v-model="status" outlined dense dark emit-value map-options clearable label="Situação" :options="states" @update:model-value="load(0)" />
      <q-btn flat round icon="mdi-refresh" aria-label="Atualizar publicações" :loading="loading" @click="load(page)" />
    </div>
    <p>Ocultar remove o item da galeria Aito. Para excluir o GIF do GIPHY, abra a publicação com a conta proprietária do canal.</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="!loading && !rows.length">Nenhuma publicação encontrada.</p>
    <article v-for="row in rows" :key="row.id" class="giphy-admin__row">
      <div><strong>{{ row.title }}</strong><small>{{ row.author }} · {{ date.formatDate(row.createdAt, 'DD/MM/YYYY HH:mm') }}</small></div>
      <span>{{ labels[row.status] }}{{ row.hidden ? ' · Oculto na Aito' : '' }}</span>
      <q-btn v-if="row.url" outline no-caps size="sm" :href="row.url" target="_blank" rel="noopener noreferrer" label="Abrir no GIPHY" icon-right="mdi-open-in-new" />
      <q-btn flat no-caps size="sm" :label="row.hidden ? 'Restaurar na galeria' : 'Ocultar na galeria'" @click="ask(row)" />
    </article>
    <nav v-if="page || more" aria-label="Publicações"><q-btn flat no-caps :disable="loading || !page" label="Anterior" @click="load(page - 1)" /> {{ page + 1 }} <q-btn flat no-caps :disable="loading || !more" label="Próxima" @click="load(page + 1)" /></nav>
    <AdminStickerCharges />
    <AdminPasswordDialog v-model="password" @verified="moderate">
      <p v-if="selected?.channel">Alterar o canal de publicação para @{{ selected.channel }}?</p>
      <p v-else>{{ selected?.row?.hidden ? 'Restaurar' : 'Ocultar' }} “{{ selected?.row?.title }}” na galeria Aito?</p>
    </AdminPasswordDialog>
  </section>
</template>

<style scoped>
.giphy-admin { max-width: 1080px; margin-inline: auto; }
.giphy-admin h2, .giphy-admin h3 { font-size: clamp(1.25rem, 3vw, 1.8rem); line-height: 1.25; }
.giphy-admin__heading,.giphy-admin__row,.giphy-admin__channel { display: flex; flex-wrap: wrap; align-items: center; gap: .8rem; }
.giphy-admin__channel { margin-top: 1rem; }
.giphy-admin__channel .q-input { flex: 0 1 350px; }
.giphy-admin__heading h3,.giphy-admin__row div { flex: 1 1 250px; }
.giphy-admin__heading .q-select { min-width: 160px; }
.giphy-admin__row { border-block-start: 1px solid #39534e; padding-block: 1rem; }
.giphy-admin__row small { display: block; color: #bfd7d0; }
</style>
