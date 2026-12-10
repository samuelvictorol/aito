<script setup>
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import AitoDeviceMediaDownload from './AitoDeviceMediaDownload.vue'

const props = defineProps({ access: { type: Function, required: true }, signedIn: Boolean, walletId: String, disabled: Boolean })
const emit = defineEmits(['login', 'balance', 'busy', 'wallet'])
const formats = {
  image: { fee: 1000, maxMb: 12, type: 'image/png', extension: 'png', pattern: /\.(?:png|jpe?g|webp)$/i },
  video: { fee: 2000, maxMb: 60, type: 'video/mp4', extension: 'mp4', pattern: /\.(?:mp4|mov)$/i },
}
const file = shallowRef(null)
const converted = shallowRef(null)
const download = ref(null)
const busy = ref(false)
const message = ref('')
const canRecharge = ref(false)
const kind = computed(() => Object.keys(formats).find(item => formats[item].pattern.test(file.value?.name || '')))
const format = computed(() => formats[kind.value])
const tokens = new Intl.NumberFormat('pt-BR')
let requestId
let operation

watch([file, () => props.walletId], () => {
  requestId = undefined
  converted.value = null
  message.value = ''
  canRecharge.value = false
})
onBeforeUnmount(() => operation?.abort())

function rejected() {
  message.value = 'Escolha um JPEG, PNG, WebP, MP4 ou MOV.'
}

async function problem(cause) {
  const body = cause.response?.data
  if (!(body instanceof Blob)) return body?.message || cause.message
  try { return JSON.parse(await body.text()).message } catch { return null }
}

async function convert() {
  if (!props.signedIn) { emit('login'); return }
  if (!file.value || !format.value || props.disabled || busy.value) return
  const { fee, maxMb, type, extension } = format.value
  if (file.value.size > maxMb * 1024 * 1024) {
    message.value = 'O arquivo deve ter até ' + maxMb + ' MB.'
    return
  }
  const source = file.value
  const owner = props.access()
  const controller = new AbortController()
  const form = new FormData()
  form.append('file', source)
  form.append('kind', kind.value)
  form.append('confirmedAitoTokens', String(fee))
  form.append('walletId', props.walletId || 'web')
  requestId ||= crypto.randomUUID()
  operation = controller
  busy.value = true
  message.value = ''
  canRecharge.value = false
  emit('busy', true)
  try {
    const { data } = await owner.post('/aitoia/marketing/media/metadata', form, {
      responseType: 'blob', headers: { 'X-Aito-Request-Id': requestId }, signal: controller.signal, timeout: 135000,
    })
    if (controller.signal.aborted || !owner.current() || file.value !== source) return
    if (data.type !== type || !data.size) throw new Error('O resultado recebido está incompleto. Tente novamente.')
    const filename = source.name.replace(/\.[^.]+$/, '').slice(0, 80) + '-convertido.' + extension
    converted.value = new File([data], filename, { type })
    emit('balance')
  } catch (cause) {
    if (!controller.signal.aborted && owner.current()) {
      canRecharge.value = cause.response?.status === 402
      message.value = await problem(cause) || 'Não foi possível converter este arquivo.'
    }
  } finally {
    operation = null
    busy.value = false
    emit('busy', false)
  }
}

function save() {
  if (converted.value) void download.value?.start(converted.value, { filename: converted.value.name })
}
</script>

<template>
  <div class="media-metadata">
    <p>Remova tags de IA e outros metadados opcionais incorporados ao arquivo. Marcas visíveis e rótulos adicionados pela plataforma ficam fora da conversão.</p>
    <div class="media-metadata__prices">
      <div><q-icon name="mdi-image-outline" size="20px" /><span>Imagem <strong>1.000 AitoTokens</strong></span><small>JPEG, PNG ou WebP estático até 12 MB → PNG</small></div>
      <div><q-icon name="mdi-filmstrip" size="20px" /><span>Vídeo <strong>2.000 AitoTokens</strong></span><small>MP4 ou MOV até 60 MB e 5 min → MP4</small></div>
    </div>
    <q-file v-model="file" outlined clearable label="Escolher arquivo" accept=".jpg,.jpeg,.png,.webp,.mp4,.mov"
      :disable="disabled || busy" @rejected="rejected">
      <template #prepend><q-icon name="mdi-paperclip" /></template>
    </q-file>
    <p v-if="message" class="media-metadata__error" role="alert">{{ message }}</p>
    <div class="media-metadata__actions">
      <q-btn v-if="converted" unelevated no-caps icon="mdi-download-outline" label="Baixar arquivo convertido" @click="save" />
      <q-btn v-else unelevated no-caps icon="mdi-tag-off-outline" :loading="busy" :disable="disabled || !format"
        :label="!signedIn ? 'Entrar para converter' : format ? 'Converter por ' + tokens.format(format.fee) + ' AitoTokens' : 'Converter arquivo'"
        @click="convert" />
      <q-btn v-if="canRecharge" flat no-caps label="Recarregar saldo" @click="emit('wallet')" />
    </div>
    <AitoDeviceMediaDownload ref="download" />
  </div>
</template>

<style scoped>
.media-metadata { display: grid; gap: .8rem; }
.media-metadata p { margin: 0; color: var(--aito-ai-muted); }
.media-metadata__prices { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: .6rem; }
.media-metadata__prices > div {
  display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: .25rem .5rem;
  background: var(--aito-ai-surface); border: 1px solid var(--aito-ai-line); border-radius: 10px; padding: .7rem;
}
.media-metadata__prices .q-icon { color: var(--aito-ai-accent); }
.media-metadata__prices strong { font-size: .84rem; margin-inline-start: .3rem; }
.media-metadata__prices small { grid-column: 2; color: var(--aito-ai-muted); }
.media-metadata .media-metadata__error { color: var(--aito-ai-text); border-inline-start: 3px solid #ca510c; padding-inline-start: .55rem; }
.media-metadata__actions { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem; }
.media-metadata__actions .q-btn:first-child { background: var(--aito-ai-gradient); color: var(--aito-ai-on-accent); }
</style>
