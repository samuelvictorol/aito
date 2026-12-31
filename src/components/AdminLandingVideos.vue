<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'boot/axios'
import { financeHeaders } from 'src/services/purchase-history'
import { landingVideoDefaults, landingVideoPages } from 'src/data/landingVideoSlots'
import { botBuilderHeroVideo } from 'src/data/landingHeroVideo'
import { isCodexVideoUpload, youtubeEmbedUrl, youtubeVideoId } from 'src/services/landingVideoSources'
import AdminStudioMediaCatalog from './AdminStudioMediaCatalog.vue'
import AdminVideoReferences from 'src/components/AdminVideoReferences.vue'

const $q = useQuasar()
const revision = ref(0)
const baseline = ref({})
const draft = ref({})
const loading = ref(true)
const saving = ref(false)
const loaded = ref(false)
const error = ref('')
const preview = ref(null)
const recording = ref(null)
const publishing = ref(false)
const codexSlot = 'codex-presentation'
const inherited = ref({})
const controller = new AbortController()
const slots = landingVideoPages.flatMap(page => page.slots)
const modes = [
  { label: 'Usar padrão da página', value: 'default' },
  { label: 'YouTube', value: 'youtube' },
  { label: 'Mostrar capa sem vídeo', value: 'hidden' },
]
const options = () => ({ ...financeHeaders(true), signal: controller.signal, timeout: 12000 })

function apply({ videos, revision: nextRevision }) {
  revision.value = nextRevision
  baseline.value = videos
  draft.value = Object.fromEntries(slots.map(({ id }) => {
    const value = videos[id]
    if (isCodexVideoUpload(value)) return [id, { mode: 'file', url: '' }]
    return [id, { mode: value === undefined ? 'default' : value === null ? 'hidden' : 'youtube', url: value || '' }]
  }))
}
const updates = computed(() => Object.fromEntries(slots.flatMap(({ id }) => {
  const row = draft.value[id]
  if (!row || row.mode === 'default') return []
  if (row.mode === 'file') return [[id, baseline.value[id]]]
  return [[id, row.mode === 'hidden' ? null : row.url.trim()]]
})))
const dirty = computed(() => slots.some(({ id }) => baseline.value[id] !== updates.value[id]))
const valid = computed(() => Object.entries(updates.value).every(([id, value]) =>
  value === null || youtubeVideoId(value) || (id === codexSlot && draft.value[id].mode === 'file' && isCodexVideoUpload(value))))
const defaultSource = id => inherited.value[id] || landingVideoDefaults[id] || ''
const slotModes = id => isCodexVideoUpload(baseline.value[id]) ? [...modes, { label: 'Gravação publicada', value: 'file' }] : modes
function previewSource(id) {
  const row = draft.value[id]
  if (!row || row.mode === 'hidden') return ''
  if (row.mode === 'file') return api.getUri({ url: baseline.value[id] })
  if (row.mode === 'default' && defaultSource(id) === botBuilderHeroVideo.src) return botBuilderHeroVideo.src
  return youtubeEmbedUrl(row.mode === 'default' ? defaultSource(id) : row.url)
}
async function publishRecording() {
  const file = recording.value
  if (!file || publishing.value || saving.value || loading.value) return
  publishing.value = true
  error.value = ''
  try {
    const pending = slots.filter(({ id }) => id !== codexSlot && baseline.value[id] !== updates.value[id])
      .map(({ id }) => [id, { ...draft.value[id] }])
    const config = options()
    const { data } = await api.post('/admin/landing-videos/codex-presentation/upload', file, {
      ...config, params: { revision: revision.value }, timeout: 180000,
      headers: { ...config.headers, 'Content-Type': file.type },
    })
    apply(data.data)
    Object.assign(draft.value, Object.fromEntries(pending))
    recording.value = null
    $q.notify({ type: 'positive', message: 'Gravação publicada na página e nas janelas do AitoCodex.' })
  } catch (cause) {
    if (!controller.signal.aborted) error.value = cause.response?.data?.message || 'Não foi possível publicar a gravação.'
  } finally { publishing.value = false }
}

async function loadCatalogSources() {
  if (import.meta.env.VITE_AITOLEARN_VIDEO_URL) inherited.value['aitolearn-preview'] = import.meta.env.VITE_AITOLEARN_VIDEO_URL
  try {
    const { data } = await api.get('/products/aitonotify/catalog', { ...options(), headers: {}, withCredentials: false })
    inherited.value['desktop-presentation'] = data?.data?.products?.desktop?.media?.heroVideo
  } catch { /* Compiled fallbacks remain available if the catalog is offline. */ }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await api.get('/admin/landing-videos', options())
    apply(data.data)
    loaded.value = true
  } catch (cause) {
    if (!controller.signal.aborted) error.value = cause.response?.data?.message || 'Não foi possível carregar os vídeos.'
  } finally { loading.value = false }
}
async function save() {
  if (saving.value || loading.value || publishing.value || !dirty.value || !valid.value) return
  saving.value = true
  error.value = ''
  try {
    const { data } = await api.put('/admin/landing-videos', { revision: revision.value, videos: updates.value }, options())
    apply(data.data)
    $q.notify({ type: 'positive', message: 'Vídeos do site atualizados.' })
  } catch (cause) {
    if (!controller.signal.aborted) error.value = cause.response?.status === 409
      ? 'Os vídeos foram alterados em outra sessão. Recarregue e aplique suas mudanças novamente.'
      : cause.response?.data?.message || 'Não foi possível salvar os vídeos.'
  } finally { saving.value = false }
}
function reload() {
  if (!dirty.value) return load()
  $q.dialog({ title: 'Recarregar vídeos?', message: 'As alterações em edição serão descartadas.', cancel: true }).onOk(load)
}
onMounted(load)
onMounted(loadCatalogSources)
onBeforeUnmount(() => controller.abort())
</script>

<template>
  <section class="site-videos" aria-labelledby="site-videos-title">
    <header class="site-videos__header">
      <div><h2 id="site-videos-title">Vídeos do site e dos guias de ajuda</h2><p>Escolha o vídeo de cada monitor, incluindo os tutoriais de Chat, Vídeo e Marketing. A demonstração do AitoCodex aceita um link do YouTube ou uma gravação sua.</p></div>
      <q-btn flat round icon="mdi-refresh" aria-label="Recarregar vídeos" :loading="loading" :disable="saving || publishing" @click="reload" />
    </header>
    <q-banner v-if="error" rounded class="site-videos__error" role="alert">{{ error }}</q-banner>
    <q-form v-if="loaded" class="site-videos__form" @submit.prevent="save">
      <q-card v-for="page in landingVideoPages" :key="page.path" flat bordered dark class="site-videos__page">
        <q-card-section class="site-videos__page-head"><h3>{{ page.title }}</h3><small>{{ page.path }}</small></q-card-section>
        <q-card-section v-for="slot in page.slots" :key="slot.id" class="site-videos__slot">
          <div class="site-videos__slot-head">
            <h4><q-icon name="mdi-monitor" size="20px" /> {{ slot.section }}</h4>
            <a :href="page.path + '#' + slot.anchor" target="_blank" rel="noopener">Abrir seção <q-icon name="mdi-arrow-top-right" /></a>
          </div>
          <div class="site-videos__fields">
            <q-select v-model="draft[slot.id].mode" dark outlined dense emit-value map-options :options="slotModes(slot.id)" label="Exibição" :disable="saving || loading || publishing" />
            <template v-if="draft[slot.id].mode === 'youtube'">
              <q-input v-model.trim="draft[slot.id].url" dark outlined dense maxlength="2048" label="Link do YouTube" :aria-label="'Link do YouTube · ' + slot.section"
                inputmode="url" lazy-rules :rules="[value => Boolean(youtubeVideoId(value)) || 'Cole um link de vídeo válido do YouTube.']" :disable="saving || loading || publishing" />
            </template>
            <small v-else-if="draft[slot.id].mode === 'default'" class="site-videos__source">
              {{ defaultSource(slot.id) || 'Capa sem vídeo' }}
            </small>
            <q-btn v-if="draft[slot.id].mode === 'youtube' || previewSource(slot.id)" flat no-caps icon="mdi-play-box-outline" label="Prévia" :aria-label="'Prévia · ' + slot.section" :disable="!previewSource(slot.id)"
              @click="preview = { title: slot.section, src: previewSource(slot.id), file: draft[slot.id].mode === 'file' }" />
          </div>
          <div v-if="slot.id === codexSlot" class="site-videos__upload">
            <q-file v-model="recording" clearable dark outlined dense accept="video/mp4,video/webm" :max-file-size="60 * 1024 * 1024"
              label="Gravação em MP4 ou WebM · até 60 MB" :disable="publishing || saving || loading"
              @rejected="error = 'Escolha um arquivo MP4 ou WebM de até 60 MB.'" />
            <q-btn no-caps outline icon="mdi-upload" label="Publicar gravação" :disable="!recording || saving || loading" :loading="publishing" @click="publishRecording" />
          </div>
        </q-card-section>
      </q-card>
      <div class="site-videos__actions">
        <q-btn unelevated no-caps type="submit" color="teal-8" icon="mdi-content-save-outline" label="Salvar vídeos"
          :loading="saving" :disable="loading || publishing || !dirty || !valid" />
      </div>
    </q-form>
    <q-linear-progress v-else-if="loading" indeterminate color="teal-4" aria-label="Carregando vídeos" />
    <q-dialog :model-value="Boolean(preview)" @update:model-value="!$event && (preview = null)">
      <q-card v-if="preview" dark class="site-videos__preview">
        <q-card-section class="site-videos__slot-head"><h3>{{ preview.title }}</h3><q-btn flat round dense icon="mdi-close" aria-label="Fechar prévia" @click="preview = null" /></q-card-section>
        <video v-if="preview.file || preview.src === botBuilderHeroVideo.src" :src="preview.src" :aria-label="preview.title" controls playsinline preload="metadata">
          <track v-if="preview.src === botBuilderHeroVideo.src" kind="captions" srclang="pt-BR" label="Português (Brasil)" :src="botBuilderHeroVideo.captions" />
        </video>
        <iframe v-else :src="preview.src" :title="preview.title" allow="fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" />
      </q-card>
    </q-dialog>
  </section>
  <AdminStudioMediaCatalog name="trending" label="Trending Aito" />
  <AdminStudioMediaCatalog name="factory" label="Conteúdo explicativo" />
  <AdminVideoReferences />
</template>

<style scoped>
.site-videos { display: grid; gap: 1rem; }
.site-videos__header,.site-videos__slot-head { display: flex; justify-content: space-between; align-items: center; gap: .75rem; }
.site-videos h2,.site-videos h3,.site-videos h4,.site-videos__preview h3 { margin: 0; font-weight: 700; line-height: 1.3; }
.site-videos h2 { font-size: clamp(1.35rem, 4vw, 2rem); }
.site-videos h3,.site-videos__preview h3 { font-size: 1.05rem; }
.site-videos h4 { font-size: .9rem; }
.site-videos__header p { margin: .45rem 0 0; color: #bfd5d0; }
.site-videos__form { display: grid; gap: .85rem; }
.site-videos__page { overflow: hidden; border-color: #315653; border-radius: .85rem; background: #0c2325; }
.site-videos__page-head { display: flex; align-items: center; flex-wrap: wrap; gap: .55rem; background: #163336; }
.site-videos__page-head small { color: #b8d3ca; overflow-wrap: anywhere; }
.site-videos__slot { display: grid; gap: .65rem; border-top: 1px solid #315653; }
.site-videos__slot a { color: #94efdc; text-decoration: none; white-space: nowrap; font-size: .77rem; }
.site-videos__source { align-self: center; color: #b8d3ca; overflow-wrap: anywhere; }
.site-videos__fields { display: grid; grid-template-columns: minmax(11rem, .75fr) minmax(0, 1.3fr) auto; align-items: start; gap: .6rem; }
.site-videos__actions { display: flex; justify-content: flex-end; }
.site-videos__error { color: #ffdadd; background: #50212c; }
.site-videos__preview { width: min(42rem, 94vw); max-width: 94vw; }
.site-videos__upload { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; }
.site-videos__upload .q-field { flex: 1 1 18rem; }
.site-videos__preview iframe,.site-videos__preview video { display: block; width: 100%; aspect-ratio: 16 / 9; min-height: 200px; border: none; }
@media (max-width: 720px) { .site-videos__fields { grid-template-columns: minmax(0, 1fr); } .site-videos__fields .q-btn { justify-self: start; } }
</style>
