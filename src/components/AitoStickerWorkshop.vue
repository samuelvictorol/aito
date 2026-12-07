<script setup>
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import AitoGiphyGallery from './AitoGiphyGallery.vue'
import { api } from 'boot/axios'
import { stickerRequestId } from 'src/services/aitoStickerIntent'

const props = defineProps({ access: { type: Function, required: true }, signedIn: Boolean, accountId: String,
  walletId: { type: String, default: 'web' }, studio: { type: String, default: 'video' },
  sources: { type: Array, default: () => [] }, initial: Object, adminMode: Boolean, dark: Boolean,
  section: String, active: { type: Boolean, default: true }, sceneDisabled: Boolean })
const emit = defineEmits(['login', 'scene', 'reference', 'charged', 'busy', 'wallet'])
const stickerFee = 1000
const feeLabel = stickerFee.toLocaleString('pt-BR') + ' AitoTokens'
const confirmFee = ref(false), insufficient = ref(false), galleryOpen = ref(true)
const galleryVisited = ref(true), stickerOpen = ref(false), editorSection = ref(null)
const galleryView = ref('discover')
const gallerySection = ref(null)
const galleryTabs = [{ label: 'Explorar', value: 'discover', icon: 'mdi-compass-outline' }, { label: 'Publicações', value: 'posts', icon: 'mdi-image-multiple-outline' }]
watch(galleryOpen, open => { if (open) galleryVisited.value = true })
watch([() => props.active, () => props.section], async ([active, section]) => {
  if (!active || section !== 'giphy') return
  galleryOpen.value = true
  galleryView.value = 'discover'
  await nextTick()
  if (props.active && props.section === 'giphy') gallerySection.value?.scrollIntoView({ block: 'start',
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}, { immediate: true, flush: 'post' })
const source = shallowRef(null), soundtrack = shallowRef(null), result = shallowRef(null), staticResult = ref(false)
const url = ref(''), resultUrl = ref(''), clipPreviewUrl = ref(''), input = ref(null), preview = ref(null)
const mode = ref('sticker'), start = ref(0), length = ref(5), audioStart = ref(0), knownLength = ref(0)
const label = ref(''), lettering = ref(''), color = ref('#4933a1'), templateOpen = ref(false)
const status = ref(''), error = ref(''), busy = ref(''), sourceId = ref(null)
const posts = shallowRef([]), nextPage = ref(0), morePosts = ref(true), postsLoading = ref(false), feed = ref('gallery')
const postStatus = { sending: 'Enviando', published: 'Publicado', failed: 'Envio recusado', review: 'Em conferência' }
const publicationId = ref(''), pendingId = ref('')
let controller, postRequest, version = 0
const sound = ref(''), audioEl = ref(null), trackLength = ref(0)
const isVideo = computed(() => source.value?.type?.startsWith('video/'))
const staticImage = computed(() => /image\/(jpeg|png)/.test(source.value?.type || ''))
const paidMode = computed(() => mode.value === 'sticker' || mode.value === 'sticker-audio')
const soundMode = computed(() => mode.value === 'sticker-audio')
const maxLength = computed(() => paidMode.value ? 10 : 30)
const fileType = computed(() => result.value?.type || '')
const validNumber = (value, min, max) => Number.isFinite(value) && value >= min && value <= max
const validCut = computed(() => validNumber(start.value, 0, 600) && validNumber(length.value, .1, maxLength.value)
  && (!knownLength.value || start.value < knownLength.value))
const validAudio = computed(() => !soundMode.value || (soundtrack.value
  ? validNumber(audioStart.value, 0, 600) && (!trackLength.value || audioStart.value < trackLength.value)
  : isVideo.value))
function release(target) { if (target.value) URL.revokeObjectURL(target.value); target.value = '' }
function releasePreview() { release(clipPreviewUrl); status.value = '' }
function resetResult() { release(resultUrl); release(clipPreviewUrl); result.value = null; staticResult.value = false; status.value = ''; error.value = ''; insufficient.value = false; confirmFee.value = false }
function resetPublication() { publicationId.value = ''; pendingId.value = '' }
function clearSource() {
  controller?.abort(); controller = null; busy.value = ''
  resetResult(); resetPublication(); release(url); release(sound)
  source.value = null; soundtrack.value = null; knownLength.value = 0; trackLength.value = 0
  sourceId.value = null; label.value = ''; audioStart.value = 0
}
function setSource(item, focusEditor = false) {
  if (!props.signedIn) { emit('login'); return }
  if (!item?.file || busy.value) return
  if (!/^(image\/(gif|webp|jpeg|png)|video\/)/.test(item.file.type) || item.file.size > 35*1024*1024) { error.value = 'Escolha um vídeo, GIF, WebP, JPEG ou PNG de até 35 MB.'; return }
  clearSource()
  source.value = item.file; label.value = (item.title || item.file.name || 'Figurinha').slice(0,100)
  url.value = URL.createObjectURL(item.file); sourceId.value = item.id || null
  const from = Number(item.start), duration = Number(item.duration)
  start.value = validNumber(from, 0, 600) && !staticImage.value ? from : 0
  length.value = duration >= .1 && Number.isFinite(duration) ? Math.min(maxLength.value, duration) : 5
  stickerOpen.value = true
  if (focusEditor) nextTick(() => editorSection.value?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
}
watch([() => props.signedIn, () => props.accountId], ([active, account], [wasActive, previous]) => {
  if (wasActive && (!active || (previous && previous !== account))) clearSource()
})
watch(() => props.initial, value => {
  if (!value) return
  if (busy.value) clearSource()
  setSource(value)
}, { immediate: true })
function selectFile(e) { const file = e.target.files?.[0]; if (file) setSource({file}); e.target.value = '' }
function selectAudio(e) {
  const file = e.target.files?.[0]; e.target.value = ''
  if (!file) return
  if (file.size > 35*1024*1024) { error.value = 'Escolha um áudio de até 35 MB.'; return }
  release(sound); soundtrack.value = file; audioStart.value = 0; trackLength.value = 0
  sound.value = URL.createObjectURL(file); mode.value = 'sticker-audio'
}
function useOriginalAudio() { release(sound); soundtrack.value = null; audioStart.value = 0; trackLength.value = 0 }
function loaded(e) { const duration = e.target.duration; if (Number.isFinite(duration)) { knownLength.value = duration; length.value = Math.min(length.value,Math.max(.1,duration-start.value)); e.target.currentTime = start.value } }
function seek() { if (preview.value && knownLength.value) preview.value.currentTime = Math.min(start.value || 0, knownLength.value) }
function syncAudio() {
  if (!preview.value || !audioEl.value) return
  const time = Number(audioStart.value) + Math.max(0, preview.value.currentTime - Number(start.value))
  if (Number.isFinite(audioEl.value.duration) && time < audioEl.value.duration && Math.abs(audioEl.value.currentTime - time) > .2) audioEl.value.currentTime = time
}
function endPreview() {
  if (!preview.value) return
  if (preview.value.currentTime >= Number(start.value) + Number(length.value)) { preview.value.pause(); seek() }
  else syncAudio()
}
function playPreview() {
  if (!preview.value) return
  if (preview.value.currentTime < start.value || preview.value.currentTime >= Number(start.value)+Number(length.value)) seek()
  syncAudio(); if (audioEl.value) void audioEl.value.play().catch(() => {})
}
async function makeArt() {
  if (!props.signedIn) { emit('login'); return }
  const words = lettering.value.trim()
  if (!words) return
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = color.value; ctx.beginPath(); ctx.roundRect(18, 82, 476, 348, 76); ctx.fill()
  const lines = words.split(/\n/).slice(0,3)
  let size = 92
  do { ctx.font = '900 '+size+'px system-ui'; if (lines.every(v => ctx.measureText(v).width <= 424)) break; size -= 2 } while (size > 16)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = Math.max(2,size/18); ctx.lineJoin = 'round'
  lines.forEach((line,index) => { const y = 256 + (index-(lines.length-1)/2)*size*1.1;ctx.strokeStyle = '#17131e';ctx.strokeText(line,256,y,424);ctx.fillStyle = 'white';ctx.fillText(line,256,y,424) })
  const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'))
  if (blob) { setSource({ file: new File([blob],'figurinha.png',{type:'image/png'}), title: lines.join(' ') });templateOpen.value = false }
}
async function friendly(cause) {
  const data = cause.response?.data
  if (data instanceof Blob) { try { return JSON.parse(await data.text()).message || 'O processamento da mídia falhou.' } catch { return 'O processamento da mídia falhou.' } }
  return data?.message || cause.message || 'A operação não pôde ser concluída.'
}
function payload(format) {
  const form = new FormData()
  form.set('file',source.value,source.value.name || 'cena'); form.set('format',format)
  form.set('start',String(start.value)); form.set('duration',String(length.value))
  if (soundtrack.value && soundMode.value && ['sticker-audio', 'mp4'].includes(format)) { form.set('audio',soundtrack.value); form.set('audioStart',String(audioStart.value)) }
  return form
}
function requestExport() {
  if (!props.signedIn) { emit('login'); return }
  if (!source.value || busy.value || !validCut.value || !validAudio.value || result.value) return
  if (mode.value === 'gif' && !props.adminMode) return
  if (paidMode.value) confirmFee.value = true
  else void render(mode.value, 'export')
}
function confirmExport() {
  if (!confirmFee.value) return
  confirmFee.value = false
  void render(mode.value, 'create')
}
async function render(target, action) {
  if (!props.signedIn) { emit('login'); return }
  if (target === 'gif' && !props.adminMode) return
  if (!source.value || busy.value || !validCut.value || !validAudio.value) return
  const auth = props.access(); const req = new AbortController(); controller = req
  error.value = ''; status.value = ''; insufficient.value = false; busy.value = action
  try {
    const form = payload(target), headers = {}
    if (action === 'create') {
      form.set('walletId', props.walletId)
      form.set('confirmedAitoTokens', String(stickerFee))
      headers['X-Aito-Request-Id'] = await stickerRequestId({ accountId: props.accountId, walletId: props.walletId, format: target,
        file: source.value, start: start.value, duration: length.value, audio: soundMode.value ? soundtrack.value : null, audioStart: audioStart.value })
      if (!auth.current() || req.signal.aborted) return
    }
    const response = await auth.post('/giphy/export', form, { headers, responseType:'blob', signal:req.signal, timeout:120000 })
    if (!auth.current() || req.signal.aborted) return
    if (action === 'preview') {
      preview.value?.pause(); audioEl.value?.pause()
      release(clipPreviewUrl); clipPreviewUrl.value = URL.createObjectURL(response.data)
      status.value = 'Prévia do trecho pronta.'
      return
    }
    const extension = target === 'sticker' ? 'webp' : target === 'sticker-audio' ? 'mp4' : target
    const output = new File([response.data], (label.value || 'aito').replace(/[<>:"/\\|?*]/g,' ').slice(0,90)+'.'+extension, { type: response.data.type })
    let still = false
    if (target === 'sticker') {
      const header = new Uint8Array(await output.slice(0, 21).arrayBuffer())
      still = String.fromCharCode(...header.slice(12, 16)) !== 'VP8X' || !(header[20] & 2)
    }
    if (!auth.current() || req.signal.aborted) return
    if (action === 'reference' || action === 'scene') { emit(action, output); return }
    release(resultUrl); result.value = output; staticResult.value = still; resultUrl.value = URL.createObjectURL(output)
    if (action === 'create') emit('charged')
    status.value = action === 'create' ? 'Figurinha pronta. Você pode salvá-la ou compartilhá-la novamente.' : 'Arquivo pronto.'
  } catch (e) {
    if (!req.signal.aborted && auth.current()) {
      insufficient.value = e.response?.status === 402
      error.value = insufficient.value ? 'Saldo insuficiente. Esta figurinha custa ' + feeLabel + '.'
        : action === 'create' && !e.response ? 'A conexão foi interrompida. Tente novamente com os mesmos ajustes para recuperar o pedido.'
        : await friendly(e)
    }
  }
  finally { if (controller === req) busy.value = '' }
}
async function share() {
  const file = result.value
  if (!file) return
  try {
    if (navigator.canShare?.({files:[file]})) await navigator.share({ files:[file],title:label.value })
    else { const a=document.createElement('a');a.href=resultUrl.value;a.download=file.name;a.click();status.value='Arquivo salvo para anexar no WhatsApp.' }
  } catch (e) { if (e.name !== 'AbortError') error.value = 'Use Salvar arquivo e anexe no WhatsApp.' }
}
const nativeShare = computed(() => !!result.value && !!navigator.canShare?.({ files: [result.value] }))
const supportsClipboard = type => typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write
  && (ClipboardItem.supports ? ClipboardItem.supports(type) : type === 'image/png')
const copyImage = computed(() => staticResult.value && supportsClipboard('image/png'))
const copySupported = computed(() => !!fileType.value && supportsClipboard(fileType.value))
async function asPng(file) {
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width; canvas.height = bitmap.height
    canvas.getContext('2d').drawImage(bitmap, 0, 0)
    const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
    if (!png) throw Error('Falha ao preparar a imagem.')
    return png
  } finally { bitmap.close() }
}
async function copy() {
  if (!result.value) return
  const png = copyImage.value
  try {
    const type = png ? 'image/png' : fileType.value
    const data = png ? asPng(result.value) : result.value
    await navigator.clipboard.write([new ClipboardItem({[type]:data})])
    status.value = png ? 'Imagem PNG copiada. Cole na conversa do WhatsApp.' : 'Arquivo copiado.'
  }
  catch { error.value = 'Este navegador bloqueou a cópia. Use Compartilhar ou Salvar arquivo.' }
}
async function publish() {
  if (!props.signedIn) { emit('login'); return }
  if (!props.adminMode || !source.value || busy.value || publicationId.value || !label.value.trim() || !validCut.value) return
  const auth=props.access(), req=new AbortController(); controller=req; busy.value='publish'; error.value=''; status.value=''
  const form = payload('gif'); form.set('title',label.value.trim())
  pendingId.value ||= crypto.randomUUID()
  try {
    const {data} = await auth.post('/giphy/publications', form, {headers:{'X-Aito-Request-Id':pendingId.value},signal:req.signal,timeout:125000})
    if (auth.current() && !req.signal.aborted) { publicationId.value = data.data.id;status.value = data.data.status === 'published' ? 'GIF publicado no GIPHY.' : 'Publicação registrada. Acompanhe em Publicações.' }
  } catch(e) {
    if (!req.signal.aborted && auth.current()) {
      // Keep the same ID for timeouts and ambiguous network failures.
      if (e.response?.data?.code === 'AITO_GIPHY_UPLOAD_REJECTED') pendingId.value = ''
      error.value = await friendly(e)
    }
  }
  finally { if (controller===req) busy.value='' }
}
async function loadPosts() {
  const ownPosts = feed.value === 'mine'
  if ((ownPosts && (!props.signedIn || !props.adminMode)) || postRequest || !morePosts.value) return
  const auth = ownPosts ? props.access() : null
  const req = new AbortController(), attempt = version
  const current = () => attempt === version && !req.signal.aborted && (!auth || auth.current())
  postRequest=req; postsLoading.value=true; error.value=''
  try {
    const options = { params: { page: nextPage.value }, signal: req.signal }
    const { data } = auth ? await auth.get('/giphy/publications', options) :
      await api.get('/giphy/gallery', { ...options, withCredentials: false })
    if (current()) {posts.value=[...posts.value,...data.data.items];nextPage.value++;morePosts.value=data.data.hasMore}
  } catch(e) {if (current()) error.value=await friendly(e)}
  finally { if (postRequest===req) {postRequest=null;postsLoading.value=false} }
}
watch([galleryView,feed,()=>props.signedIn,()=>props.accountId],()=>{version++;postRequest?.abort();postRequest=null;posts.value=[];postsLoading.value=false;nextPage.value=0;morePosts.value=true;error.value='';if (galleryOpen.value && galleryView.value==='posts') void loadPosts()},{immediate:true})
watch(galleryOpen, open => { if (open && galleryView.value === 'posts' && !posts.value.length) void loadPosts() })
watch(() => props.adminMode, admin => {
  if (admin) return
  if (feed.value === 'mine') feed.value = 'gallery'
  if (mode.value === 'gif') mode.value = 'sticker'
})
watch([start,length,mode,soundtrack,audioStart,() => props.walletId],resetResult)
watch([start,length,label],resetPublication)
watch(start,seek)
watch(mode,()=>{length.value=Math.min(maxLength.value,length.value)})
watch(busy, value => emit('busy', value === 'create' || value === 'publish'), { flush: 'sync' })
onBeforeUnmount(()=>{ clearSource();postRequest?.abort() })
</script>
<template>
<section class="sticker-workshop" aria-label="Ferramentas de figurinhas e GIFs">
  <div ref="editorSection" class="sticker-panel-wrap">
  <q-expansion-item v-model="stickerOpen" :dark="dark" class="sticker-panel sticker-panel--whatsapp">
    <template #header>
      <q-item-section avatar><span class="sticker-brand" role="img" aria-label="WhatsApp"><span class="sticker-brand__symbol" /></span></q-item-section>
      <q-item-section><q-item-label class="sticker-banner-title">Criador de figurinhas WhatsApp</q-item-label>
        <q-item-label class="sticker-banner-subtitle">Com ou sem áudio · {{ feeLabel }} por criação</q-item-label></q-item-section>
      <q-item-section side><span class="sticker-audio-badge"><q-icon name="mdi-volume-high" /> Com áudio</span></q-item-section>
    </template>
  <div class="sticker-editor">
    <div class="sticker-fields">
      <h3>Origem da figurinha</h3>
      <div class="sticker-actions"><q-btn no-caps outline icon="mdi-folder-open-outline" label="Escolher arquivo" :disable="!!busy" @click="signedIn ? input.click() : emit('login')" /><q-btn flat no-caps icon="mdi-format-text" label="Criar do zero" @click="signedIn ? templateOpen=true : emit('login')" :disable="!!busy" /><input ref="input" hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif,video/*" @change="selectFile"/></div>
      <label v-if="sources.length">{{ studio === 'marketing' ? 'Imagens do projeto' : 'Cenas do projeto' }}<select :value="sourceId || ''" :disabled="!!busy" @change="setSource(sources.find(s=>s.id===$event.target.value))"><option value="">Escolher mídia…</option><option v-for="s in sources" :key="s.id" :value="s.id">{{ s.title }}</option></select></label>
      <template v-if="source"><label>Nome<input v-model="label" maxlength="100" :disabled="!!busy" /></label>
        <label>Formato<select v-model="mode" :disabled="!!busy"><option value="sticker">Figurinha sem áudio · WebP</option><option value="sticker-audio">Figurinha com áudio · MP4</option><option v-if="adminMode" value="gif">GIF animado</option></select></label>
        <div class="sticker-times"><label v-if="!staticImage">Início (s)<input v-model.number="start" type="number" min="0" :max="knownLength || 600" step="0.1" :disabled="!!busy" /></label><label>Duração (s)<input v-model.number="length" type="number" min="0.1" :max="maxLength" step="0.1" :disabled="!!busy" /></label></div>
        <label v-if="soundMode">{{ isVideo ? 'Substituir áudio do vídeo' : 'Adicionar áudio' }}<input type="file" accept="audio/*" :disabled="!!busy" @change="selectAudio"/></label>
        <div v-if="soundtrack && soundMode" class="sticker-times"><label>Início do áudio (s)<input v-model.number="audioStart" type="number" min="0" max="600" step="0.1" :disabled="!!busy" /></label><q-btn flat no-caps :label="isVideo ? 'Usar áudio original' : 'Remover áudio'" :disable="!!busy" @click="useOriginalAudio"/></div>
        <small v-if="soundMode">O arquivo com som é um vídeo MP4 de 512 × 512 px para compartilhar no WhatsApp.</small>
        <q-btn class="sticker-primary" unelevated no-caps icon="mdi-export" :loading="busy==='export' || busy==='create'" :disable="!!busy || !!result || !validCut || !validAudio"
          :label="paidMode ? 'Criar figurinha · '+feeLabel : 'Gerar GIF'" @click="requestExport" />
      </template>
    </div>
    <div class="sticker-stage"><div class="sticker-screen">
      <video v-if="clipPreviewUrl" :src="clipPreviewUrl" controls playsinline :muted="!soundMode" aria-label="Prévia do trecho selecionado"/>
      <video v-else-if="source && isVideo" ref="preview" :key="url" :src="url" :muted="!!soundtrack || !soundMode" controls playsinline @loadedmetadata="loaded" @play="playPreview" @pause="audioEl?.pause()" @timeupdate="endPreview" @seeked="syncAudio" />
      <img v-else-if="source" :src="url" :alt="label"/><div v-else class="sticker-empty"><q-icon name="mdi-sticker-outline" size="54px"/><span>Prévia da figurinha</span></div>
      </div><audio v-if="sound && soundMode" ref="audioEl" :src="sound" preload="metadata" @loadedmetadata="trackLength=$event.target.duration"/>
      <div v-if="source" class="sticker-actions"><q-btn v-if="!clipPreviewUrl" flat no-caps icon="mdi-play-outline" label="Prévia do trecho" :loading="busy==='preview'" :disable="!!busy || !validCut || !validAudio" @click="render('mp4','preview')"/><q-btn v-else flat no-caps icon="mdi-rewind" label="Ver original" :disable="!!busy" @click="releasePreview"/><template v-if="studio === 'video'"><q-btn flat no-caps icon="mdi-movie-plus-outline" label="Adicionar cena" :disable="!!busy || !validCut || !validAudio" @click="render('mp4','scene')" /><q-btn flat no-caps icon="mdi-creation" label="Usar em vídeo com IA" :disable="!!busy || !validCut || !validAudio" @click="render('mp4','reference')" /></template>
        <q-btn v-else flat no-caps icon="mdi-image-plus-outline" label="Usar como referência de imagem" :disable="!!busy" @click="emit('reference', source)" />
      </div>
      <div v-if="result" class="sticker-output"><strong>Arquivo gerado</strong><video v-if="fileType==='video/mp4'" :src="resultUrl" controls playsinline/><img v-else :src="resultUrl" alt="Resultado da exportação" />
        <div class="sticker-actions"><a :href="resultUrl" :download="result.name">{{ fileType==='image/webp' ? 'Salvar figurinha' : 'Salvar arquivo' }}</a><q-btn v-if="nativeShare" flat no-caps icon="mdi-share-variant-outline" label="Compartilhar" @click="share"/><a v-else href="https://web.whatsapp.com/" target="_blank" rel="noopener noreferrer">Abrir WhatsApp Web ↗</a><q-btn v-if="copyImage || copySupported" flat no-caps :label="copyImage ? 'Copiar imagem' : 'Copiar arquivo'" @click="copy"/></div></div>
    </div>
  </div>
  </q-expansion-item>
  </div>
  <slot name="before-giphy" />
  <div ref="gallerySection" class="sticker-giphy-section">
  <q-expansion-item v-model="galleryOpen" :dark="dark" class="sticker-panel sticker-panel--giphy">
    <template #header>
      <q-item-section avatar><img class="sticker-giphy-brand" src="/giphy-attribution-horizontal.png" alt="Powered by GIPHY" width="132" height="28" /></q-item-section>
      <q-item-section><q-item-label class="sticker-banner-title">Biblioteca GIPHY</q-item-label><q-item-label caption>GIFs, clipes e referências do projeto</q-item-label></q-item-section>
    </template>
    <div v-if="galleryVisited" class="sticker-giphy-content">
      <q-btn-toggle v-model="galleryView" no-caps unelevated :options="galleryTabs" :disable="!!busy" toggle-color="teal-8" :color="dark ? 'grey-9' : 'grey-2'" :text-color="dark ? 'white' : 'grey-9'" />
      <AitoGiphyGallery v-show="galleryView === 'discover'" :access="access" :signed-in="signedIn" :disabled="!!busy"
        :active="active && galleryOpen && galleryView === 'discover'" :save-scenes="studio === 'video'" :scene-disabled="!!busy || sceneDisabled"
        @login="emit('login')" @source="item => setSource(item, true)" @scene="emit('scene', $event)" />
      <section v-if="galleryView === 'posts'" class="sticker-posts">
        <label v-if="adminMode">Exibir<select v-model="feed"><option value="gallery">Galeria AitoSoftwares</option><option value="mine">Minhas publicações</option></select></label>
        <p v-if="!posts.length && !morePosts">Nenhuma publicação por aqui ainda.</p>
        <ul v-if="posts.length"><li v-for="post in posts" :key="post.id"><strong>{{ post.title }}</strong><a v-if="post.url" :href="post.url" target="_blank" rel="noopener noreferrer">Ver no GIPHY ↗</a><span v-else>{{ postStatus[post.status] || 'Em análise' }}</span></li></ul>
        <q-btn v-if="morePosts" flat no-caps label="Carregar publicações" :loading="postsLoading" @click="loadPosts" />
      </section>
      <section v-if="adminMode && signedIn" class="sticker-publish">
        <div><h3>Publicar um GIF oficial</h3><p>{{ source ? 'Mídia selecionada: ' + label + ' · o GIF terá a marca AitoSoftwares.' : 'Escolha uma mídia no criador acima ou na biblioteca.' }}</p></div>
        <q-btn outline no-caps icon="mdi-cloud-upload-outline" label="Publicar no GIPHY" :loading="busy==='publish'" :disable="!source || !!busy || !!publicationId || !label.trim() || !validCut" @click="publish"/>
      </section>
    </div>
  </q-expansion-item>
  </div>
  <p v-if="error || status" class="sticker-status" role="status">{{ error || status }}</p>
  <q-btn v-if="insufficient" flat no-caps icon="mdi-wallet-outline" :label="walletId === 'platform' ? 'Ver carteira' : 'Recarregar AitoTokens'" @click="emit('wallet')" />
  <q-dialog v-model="confirmFee"><q-card class="sticker-art aito-ai-theme" role="document">
    <h3>Criar figurinha {{ soundMode ? 'com áudio' : 'sem áudio' }}?</h3>
    <p>A criação custa <strong>{{ feeLabel }}</strong> na carteira selecionada. Salvar ou compartilhar o arquivo pronto é gratuito.</p>
    <div class="sticker-actions"><q-btn flat no-caps label="Voltar" @click="confirmFee=false"/><q-btn unelevated no-caps class="sticker-primary" :label="'Confirmar por '+feeLabel" @click="confirmExport"/></div>
  </q-card></q-dialog>
  <q-dialog v-model="templateOpen"><q-card class="sticker-art aito-ai-theme"><h3>Figurinha de texto</h3><label>Texto (até três linhas)<textarea v-model="lettering" maxlength="72" rows="3" placeholder="Escreva sua frase" /></label><label>Cor de fundo<input v-model="color" type="color" /></label><div class="sticker-actions"><q-btn flat no-caps label="Cancelar" @click="templateOpen=false"/><q-btn unelevated no-caps label="Aplicar" :disable="!lettering.trim()" @click="makeArt"/></div></q-card></q-dialog>
</section>
</template>
<style scoped>
.sticker-workshop,.sticker-art{color:var(--aito-ai-text);font-family:var(--aito-ai-font)}
.sticker-workshop{display:grid;gap:1rem;min-width:0}
.sticker-panel{border:1px solid var(--aito-ai-line);border-radius:1rem;overflow:hidden;background:var(--aito-ai-panel)}
.sticker-panel-wrap{scroll-margin-top:100px}
.sticker-panel--whatsapp :deep(.q-expansion-item__container > .q-item){min-height:98px;background:linear-gradient(112deg,#07564b 0%,#0a795a 62%,#138367 100%);color:#fff;padding:1rem clamp(.7rem,2vw,1.5rem)}
.sticker-panel--whatsapp :deep(.q-item__section--side){color:#fff}
.sticker-panel--giphy :deep(.q-expansion-item__container > .q-item){min-height:86px;padding:1rem clamp(.7rem,2vw,1.5rem);background:#050505;color:#fff}
.sticker-panel--giphy :deep(.q-item__section--avatar){min-width:0}
.sticker-panel--giphy :deep(.q-item__section--side){color:#fff}
.sticker-panel--giphy :deep(.q-item__label--caption){margin-top:.3rem;color:#ddd;font-size:.84rem}
.sticker-brand{display:grid;place-items:center;width:55px;height:55px;border-radius:15px;background:#fff;box-shadow:0 4px 18px #003d324d}
.sticker-brand__symbol{display:block;width:38px;height:38px;background:#25d366;mask:url('/brands/whatsapp.svg') center/contain no-repeat;-webkit-mask:url('/brands/whatsapp.svg') center/contain no-repeat}
.sticker-banner-title{font-size:clamp(1.05rem,2.3vw,1.42rem);font-weight:800;letter-spacing:-.025em}
.sticker-banner-subtitle{margin-top:.3rem;color:#d1fae5;font-size:.84rem}
.sticker-audio-badge{display:flex;align-items:center;gap:.4rem;border:1px solid #ffffff73;background:#ffffff20;border-radius:999px;padding:.4rem .7rem;font-weight:650;white-space:nowrap}
.sticker-giphy-brand{display:block;width:clamp(100px,16vw,145px);height:auto;object-fit:contain}
.sticker-giphy-section{min-width:0;scroll-margin-top:calc(var(--video-header-height,58px) + var(--video-tabs-height,0px) + 12px)}
.sticker-giphy-content{display:grid;gap:1rem;padding:1rem clamp(.85rem,2vw,1.35rem) 1.15rem;min-width:0}
.sticker-giphy-content>.q-btn-group{justify-self:start;max-width:100%}
.sticker-actions,.sticker-publish,.sticker-posts li{display:flex;align-items:center;gap:.75rem;flex-wrap:wrap}
.sticker-workshop h3,.sticker-art h3{font:750 1.15rem/1.16 var(--aito-ai-font);letter-spacing:-.035em;margin:0}
.sticker-workshop small,.sticker-publish p{margin:.35rem 0 0;color:var(--aito-ai-muted);line-height:1.45}
.sticker-art p{margin:0}
.sticker-editor{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:1rem;padding:1rem clamp(.7rem,2vw,1.5rem)}.sticker-fields,.sticker-stage,.sticker-output,.sticker-art{display:grid;align-content:start;gap:.85rem;min-width:0}
.sticker-workshop label,.sticker-art label{display:grid;gap:.35rem;font-weight:600}.sticker-workshop input:not([type=checkbox]),.sticker-workshop select,.sticker-art textarea{border:1px solid var(--aito-ai-line);background:var(--aito-ai-panel);border-radius:.55rem;padding:.65rem;color:inherit;font:inherit;width:100%;min-width:0}
.sticker-times{display:flex;gap:.65rem}.sticker-times>*{flex:1;min-width:0}.sticker-primary{background:var(--aito-ai-accent);color:var(--aito-ai-on-accent)}
.sticker-screen{display:grid;place-items:center;min-height:12rem;aspect-ratio:16/10;background:repeating-conic-gradient(#fafafa 0% 25%,#e2e7e5 0% 50%) 50% / 26px 26px;border-radius:.75rem;overflow:hidden}.sticker-screen>img,.sticker-screen>video{width:100%;height:100%;object-fit:contain;min-height:0}.sticker-empty{display:grid;justify-items:center;gap:.5rem;color:#43504c}
.sticker-output{padding:.75rem;border:1px solid var(--aito-ai-line);border-radius:.65rem}.sticker-output img,.sticker-output video{width:100%;max-height:13rem;object-fit:contain}.sticker-workshop a{color:var(--aito-ai-accent-strong)}
.sticker-publish{grid-column:1/-1;border-top:1px solid var(--aito-ai-line);padding-top:1rem}.sticker-publish>div:first-child{flex:1 1 18rem}.sticker-posts label{max-width:22rem}.sticker-posts ul{padding:0}.sticker-posts li{justify-content:space-between;padding:.65rem 0;border-bottom:1px solid var(--aito-ai-line)}.sticker-art{background:var(--aito-ai-surface);width:min(26rem,95vw);padding:1.3rem}.sticker-status{margin:0;font-weight:600}
@media(max-width:730px){.sticker-editor{grid-template-columns:1fr}.sticker-stage{order:1}.sticker-publish{order:2}.sticker-audio-badge{display:none}.sticker-brand{width:46px;height:46px}.sticker-brand__symbol{width:33px;height:33px}}
</style>
