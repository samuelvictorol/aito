<script setup>
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import { downloadAitoIAFile } from 'src/services/aitoiaArchive'
import { canShareDeviceMedia, deviceMediaFile, isAppleMobile, shareDeviceMedia } from 'src/services/aitoiaDeviceMedia'

const props = defineProps({ prepareVideo: Function })
const opened = ref(false)
const loading = ref(false)
const sharing = ref(false)
const title = ref('Mídia')
const error = ref('')
const file = shallowRef(null)
const apple = isAppleMobile()
const shareAvailable = computed(() => canShareDeviceMedia(file.value))
const photoMedia = computed(() => /^image\//.test(file.value?.type || '') || ['video/mp4', 'video/quicktime', 'video/x-m4v'].includes(file.value?.type))
const photoAction = computed(() => file.value?.type.startsWith('video/') ? 'Salvar Vídeo' : 'Salvar Imagem')
let request

function close() {
  request?.abort()
  request = null
  loading.value = false
  sharing.value = false
  file.value = null
  error.value = ''
  opened.value = false
}

function saveFile() {
  if (!file.value) return
  downloadAitoIAFile(file.value, file.value.name)
  close()
}

async function start(source, options = {}) {
  if (sharing.value) return
  close()
  const controller = new AbortController()
  request = controller
  title.value = options.title || 'Mídia'
  opened.value = true
  loading.value = true
  try {
    const blob = typeof source === 'function' ? await source(controller.signal) : source
    controller.signal.throwIfAborted()
    if (request !== controller) return
    let prepared = deviceMediaFile(blob, options.filename)
    if (apple && props.prepareVideo && prepared.type.startsWith('video/') && !['video/mp4', 'video/quicktime', 'video/x-m4v'].includes(prepared.type)) {
      try { prepared = deviceMediaFile(await props.prepareVideo(prepared, controller.signal), options.filename) }
      catch { controller.signal.throwIfAborted() /* Keep the original available in Arquivos. */ }
    }
    controller.signal.throwIfAborted()
    if (request !== controller) return
    file.value = prepared
    if (!apple) saveFile()
  } catch (cause) {
    if (!controller.signal.aborted && request === controller) error.value = cause.message || 'Não foi possível baixar este arquivo.'
  } finally { if (request === controller) loading.value = false }
}

async function savePhotos() {
  if (!file.value || sharing.value) return
  sharing.value = true
  error.value = ''
  try {
    await shareDeviceMedia(file.value)
    close()
  } catch (cause) {
    if (cause?.name !== 'AbortError') error.value = 'O compartilhamento não foi aberto. Tente novamente ou baixe em Arquivos.'
  } finally { sharing.value = false }
}

defineExpose({ start })
onBeforeUnmount(close)
</script>

<template>
  <q-dialog :model-value="opened" :persistent="sharing" @update:model-value="value => { if (!value) close() }">
    <q-card class="aito-device-download aito-ai-theme">
      <q-card-section class="row items-center justify-between no-wrap q-gutter-sm">
        <div class="aito-device-download__title"><q-icon name="mdi-download-outline" size="24px" /><h3>Baixar no dispositivo</h3></div>
        <q-btn flat round dense icon="mdi-close" aria-label="Fechar download" :disable="sharing" @click="close" />
      </q-card-section>
      <q-card-section class="aito-device-download__body">
        <strong>{{ title }}</strong>
        <div v-if="loading" class="row items-center q-gutter-sm" role="status"><q-spinner size="23px" /><span>Preparando arquivo…</span></div>
        <template v-else-if="file">
          <small>{{ file.name }}</small>
          <p v-if="shareAvailable && photoMedia">No menu do iPhone, escolha <strong>{{ photoAction }}</strong> para adicionar à galeria Fotos.</p>
          <p v-else>Baixe o arquivo em Arquivos. O formato ou o navegador atual pode não oferecer o salvamento direto no Fotos.</p>
        </template>
        <p v-if="error" class="aito-device-download__error" role="alert">{{ error }}</p>
      </q-card-section>
      <q-card-actions align="right" class="aito-device-download__actions">
        <q-btn v-if="file && shareAvailable" unelevated no-caps color="teal-7" icon="mdi-share-variant-outline" :label="photoMedia ? 'Salvar no Fotos' : 'Compartilhar'" :loading="sharing" @click="savePhotos" />
        <q-btn v-if="file" outline no-caps icon="mdi-download-outline" :label="apple ? 'Baixar em Arquivos' : 'Baixar arquivo'" :disable="sharing" @click="saveFile" />
        <q-btn v-else flat no-caps label="Cancelar" @click="close" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.aito-device-download { width: min(440px, 94vw); color: var(--aito-ai-text); background: var(--aito-ai-surface); border: 1px solid var(--aito-ai-line); border-radius: 17px; }
.aito-device-download__title { display: flex; align-items: center; gap: 8px; min-width: 0; }
.aito-device-download__title h3 { margin: 0; font-size: 1.12rem; font-weight: 720; line-height: 1.3; }
.aito-device-download__body { display: grid; gap: 8px; overflow-wrap: anywhere; }
.aito-device-download__body p { margin: 0; line-height: 1.5; }
.aito-device-download__body small { color: var(--aito-ai-muted); }
.aito-device-download__error { color: var(--aito-ai-error, #e34848); }
.aito-device-download__actions { flex-wrap: wrap; gap: 5px; padding: 8px 16px 16px; }
@media (max-width: 480px) { .aito-device-download__actions .q-btn { width: 100%; min-height: 44px; } }
</style>
