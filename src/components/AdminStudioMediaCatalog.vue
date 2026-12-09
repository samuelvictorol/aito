<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { api } from 'boot/axios'
import { financeHeaders } from 'src/services/purchase-history'
import { loadStudioCatalog } from 'src/services/studioMediaCatalog'
const cryptoId = () => crypto.randomUUID()
const props = defineProps({ name: String, label: String })
const rows = ref([]), revision = ref(0), ready = ref(false), busy = ref(false), message = ref('')
const controller = new AbortController()
async function load() {
  busy.value = true
  try {
    const data = await loadStudioCatalog(props.name, controller.signal)
    revision.value = data.revision
    rows.value = data.items.map(({ id, title, url, direction }) => ({ id, title, url, direction: direction || '' }))
    ready.value = true
    message.value = ''
  } catch { message.value = 'Não foi possível carregar a galeria.' }
  finally { busy.value = false }
}
async function save() {
  if (!ready.value || busy.value) return
  busy.value = true
  try {
    const { data } = await api.put('/admin/studio-media/' + props.name, { revision: revision.value, items: rows.value }, financeHeaders(true))
    revision.value = data.data.revision
    message.value = 'Galeria publicada.'
  } catch (error) { message.value = error.response?.data?.message || 'Não foi possível publicar.' }
  finally { busy.value = false }
}
onMounted(load)
onBeforeUnmount(() => controller.abort())
</script>
<template>
  <q-expansion-item :label="label" icon="mdi-play-box-multiple-outline" :caption="ready ? rows.length + ' referências' : ''">
    <form class="q-pa-md" @submit.prevent="save">
      <fieldset :disabled="busy || !ready" style="border:0;padding:0">
        <div v-for="(row,i) in rows" :key="row.id" class="row items-center q-col-gutter-sm q-mb-sm">
          <q-input v-model.trim="row.title" class="col-12 col-sm-3" outlined dense required maxlength="140" label="Título" />
          <q-input v-model.trim="row.url" class="col" outlined dense required type="url" pattern="https://.+" label="Link HTTPS de mídia, YouTube ou Vimeo" />
          <q-btn flat round icon="mdi-delete-outline" :aria-label="'Remover ' + row.title" @click="rows.splice(i,1)" />
          <q-input v-if="name === 'factory'" v-model.trim="row.direction" class="col-12" outlined dense required maxlength="1000" label="Direção de estilo para o roteiro" />
        </div>
        <q-btn flat no-caps icon="mdi-plus" label="Adicionar referência" :disable="rows.length >= 200" @click="rows.push({ id:cryptoId(), title:'', url:'', direction:'' })" />
        <q-btn unelevated no-caps color="primary" label="Publicar galeria" type="submit" />
      </fieldset>
      <p role="status">{{ message }}</p><q-btn v-if="message && !busy" flat no-caps label="Recarregar dados publicados" @click="load" />
    </form>
  </q-expansion-item>
</template>
