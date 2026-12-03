<script setup>
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { GiphyFetch } from '@giphy/js-fetch-api'
import { api } from 'boot/axios'

const props = defineProps({
  access: { type: Function, required: true },
  signedIn: Boolean,
  compact: Boolean,
  referenceFormat: { type: String, validator: value => ['image', 'video'].includes(value) },
  disabled: Boolean,
  disabledReason: String,
})
const emit = defineEmits(['login', 'open', 'source'])
const query = ref('')
const type = ref('gifs')
const filters = [{ id: 'gifs', label: 'GIFs' }, { id: 'videos', label: 'Clips' }, { id: 'stickers', label: 'Figurinhas' }]
const list = shallowRef([])
const chosen = shallowRef(null)
const licensed = ref(false)
const error = ref('')
const pickError = ref('')
const picking = ref(false)
const message = ref('')
const loading = ref(false)
const hasNext = ref(false)
const sentinel = ref(null)
const grid = ref(null)
const columnWidth = ref(160)
let client, observer, timer, offset = 0, epoch = 0, mediaRequest
let sizeObserver, impressionObserver
const observedItems = new WeakMap()
const title = item => item.title || item.alt_text || 'Animação'
const poster = item => item.images?.fixed_width?.url || item.images?.original?.url
const movie = item => item.video?.assets?.source?.url || item.video?.assets?.['720p']?.url || item.images?.original?.mp4
const creator = item => item.user?.display_name || item.username || 'GIPHY'
const external = computed(() => chosen.value?.url || '')
function tileStyle(item) {
  const rendition = item.images?.fixed_width
  const aspect = Number(rendition?.height) / Number(rendition?.width) || .8
  const height = Math.max(72, Math.min(284, columnWidth.value * aspect))
  return { gridRowEnd: 'span ' + Math.ceil((height + 6) / 8) }
}
watch(grid, el => {
  sizeObserver?.disconnect()
  if (!el || typeof ResizeObserver === 'undefined') return
  sizeObserver = new ResizeObserver(() => {
    const columns = getComputedStyle(el).gridTemplateColumns.split(' ').length || 1
    columnWidth.value = (el.clientWidth - 6 * (columns - 1)) / columns
  })
  sizeObserver.observe(el)
})
const vImpression = {
  mounted(el, binding) {
    if (typeof IntersectionObserver === 'undefined') return
    impressionObserver ||= new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting || !observedItems.has(entry.target)) continue
        track(observedItems.get(entry.target), 'onload')
        impressionObserver.unobserve(entry.target)
      }
    }, { threshold: .5 })
    observedItems.set(el, binding.value)
    impressionObserver.observe(el)
  },
  unmounted(el) { impressionObserver?.unobserve(el); observedItems.delete(el) },
}
function track(item, action) {
  const href = item.analytics?.[action]?.url
  if (!href) return
  try {
    const u = new URL(href)
    if (u.protocol === 'https:' && (u.hostname === 'giphy.com' || u.hostname.endsWith('.giphy.com'))) {
      fetch(u, { mode: 'no-cors', credentials: 'omit', keepalive: true }).catch(() => {})
    }
  } catch { /* Tracking does not affect selection. */ }
}
async function more() {
  if (loading.value || !hasNext.value) return
  const attempt = epoch
  loading.value = true
  error.value = ''
  try {
    if (!client) {
      const r = await api.get('/giphy/discovery-config', { withCredentials: false })
      if (attempt !== epoch) return
      if (!r.data?.data?.apiKey) throw Error('A busca GIPHY ainda não foi configurada.')
      client = new GiphyFetch(r.data.data.apiKey)
    }
    const limit = props.referenceFormat ? 25 : 10
    const options = { type: type.value, limit, offset, rating: 'pg-13' }
    const term = query.value.trim()
    const result = term ? await client.search(term, { ...options, lang: 'pt' }) : await client.trending(options)
    if (attempt !== epoch) return
    const rows = (result.data || []).slice(0, limit)
    const ids = new Set(list.value.map(item => item.id))
    const additions = []
    for (const row of rows) {
      if (row.id && !ids.has(row.id)) { ids.add(row.id); additions.push(row) }
    }
    list.value = [...list.value, ...additions]
    offset += rows.length
    hasNext.value = !props.referenceFormat && rows.length === limit && offset <= (term ? 4999 : 499) && (result.pagination?.total_count == null || offset < result.pagination.total_count)
  } catch (cause) {
    if (attempt === epoch) error.value = cause?.status === 429 ? 'Limite de consultas do GIPHY atingido. Tente novamente em alguns minutos.'
      : type.value === 'videos' ? 'Os clips estão indisponíveis para esta consulta ou chave GIPHY.' : 'A busca GIPHY está indisponível. Tente novamente.'
  } finally { if (attempt === epoch) loading.value = false }
}
watch([query, type], () => {
  ++epoch; clearTimeout(timer); loading.value = false; offset = 0; list.value = []; error.value = ''; hasNext.value = true
  timer = setTimeout(more, query.value ? 350 : 0)
}, { immediate: true })
watch(() => props.signedIn, signedIn => { if (!signedIn) close() })
watch(sentinel, async el => {
  observer?.disconnect()
  if (!el || typeof IntersectionObserver === 'undefined') return
  await nextTick()
  observer = new IntersectionObserver(entries => { if (entries.some(i => i.isIntersecting) && !error.value) void more() })
  observer.observe(el)
})
function preview(item) {
  chosen.value = item; licensed.value = false; pickError.value = ''; message.value = ''; track(item, 'onclick')
}
function close() { mediaRequest?.abort(); chosen.value = null }
function requestLogin() { close(); emit('login') }
async function copyLink() {
  if (!props.signedIn) return requestLogin()
  try { await navigator.clipboard.writeText(external.value); message.value = 'Link copiado.' }
  catch { message.value = 'Abra o original para copiar o link.' }
}
async function pick() {
  if (!props.signedIn) return requestLogin()
  const item = chosen.value
  if (!item || props.disabled || !licensed.value || picking.value) return
  const access = props.access()
  const controller = new AbortController()
  mediaRequest = controller; picking.value = true; pickError.value = ''
  try {
    const image = item.images?.original?.url || item.images?.fixed_width?.url
    const url = props.referenceFormat === 'image' ? image : movie(item) || image
    if (!url) throw Error('Esta mídia não está disponível.')
    const res = await fetch(url, { credentials: 'omit', signal: controller.signal })
    if (!res.ok) throw Error('O GIPHY não liberou este arquivo para importação.')
    const max = 35 * 1024 * 1024
    if (Number(res.headers.get('Content-Length')) > max) throw Error('Escolha uma mídia de até 35 MB.')
    const blob = await res.blob()
    if (!blob.size || blob.size > max) throw Error('Escolha uma mídia de até 35 MB.')
    const contentType = blob.type.split(';')[0]
    const ext = { 'video/mp4': 'mp4', 'image/webp': 'webp', 'image/gif': 'gif' }[contentType]
    if (!ext) throw Error('Este formato não está disponível para edição.')
    let file = new File([blob], 'giphy-' + item.id + '.' + ext, { type: contentType })
    if (props.referenceFormat === 'video' && ext === 'gif') {
      const { visualComponentFile } = await import('src/services/aitoiaComponentMedia')
      file = await visualComponentFile(file, { signal: controller.signal })
    }
    if (chosen.value !== item || controller.signal.aborted || !props.signedIn || !access.current() || props.disabled) return
    track(item, 'onsent')
    emit('source', { file, title: title(item), origin: 'giphy' })
    chosen.value = null
  } catch (e) { if (!controller.signal.aborted) pickError.value = e.message }
  finally { if (mediaRequest === controller) picking.value = false }
}
onBeforeUnmount(() => { ++epoch; clearTimeout(timer); observer?.disconnect(); sizeObserver?.disconnect(); impressionObserver?.disconnect(); mediaRequest?.abort() })
</script>
<template>
  <section class="giphy-gallery" :aria-label="referenceFormat ? 'Seleção de GIFs' : 'Biblioteca GIPHY'">
    <div v-if="!referenceFormat" class="giphy-tools">
      <label class="giphy-search"><q-icon name="mdi-magnify" aria-hidden="true"/><input v-model="query" maxlength="50" type="search" aria-label="Buscar no GIPHY" placeholder="Buscar no GIPHY" /></label>
      <div class="giphy-filters" aria-label="Tipo de mídia"><button v-for="f in filters" :key="f.id" type="button" :aria-pressed="f.id === type" @click="type = f.id">{{ f.label }}</button></div>
      <a href="https://giphy.com" target="_blank" rel="noopener noreferrer" class="giphy-brand"><img src="/giphy-attribution.gif" alt="Powered by GIPHY" width="100" height="28" /></a>
      <q-btn v-if="compact" flat dense no-caps icon-right="mdi-arrow-top-right" label="Abrir biblioteca" @click="emit('open')" />
    </div>
    <div class="giphy-results" :class="{ 'giphy-results--compact': compact || referenceFormat }">
      <div ref="grid" class="giphy-grid"><button v-for="item in list" :key="item.id" v-impression="item" :style="tileStyle(item)" type="button" :aria-label="title(item) + ' por ' + creator(item)" @click="preview(item)">
        <img :src="poster(item)" :alt="title(item)" loading="lazy" decoding="async" :width="item.images?.fixed_width?.width || 200" :height="item.images?.fixed_width?.height || 150" />
        <span>{{ creator(item) }}</span></button></div>
      <div v-if="error" class="giphy-state" role="status">{{ error }} <q-btn flat dense no-caps label="Tentar novamente" @click="more" /></div>
      <p v-else-if="loading" class="giphy-state" role="status">Buscando…</p>
      <p v-else-if="!list.length && !hasNext" class="giphy-state" role="status">{{ referenceFormat ? 'Nenhum GIF disponível no momento.' : 'Nenhum resultado. Tente outro termo.' }}</p>
      <div v-if="list.length && hasNext && !error" ref="sentinel" class="giphy-state"><q-btn flat dense no-caps label="Carregar mais 10" :disable="loading" @click="more" /></div>
    </div>
    <q-dialog :model-value="!!chosen" @update:model-value="v => { if (!v) close() }">
      <q-card v-if="chosen" class="giphy-detail aito-ai-theme"><div class="giphy-detail-head"><h3>{{ title(chosen) }}</h3><q-btn flat round dense icon="mdi-close" aria-label="Fechar" @click="close" /></div>
        <video v-if="!referenceFormat && movie(chosen)" :src="movie(chosen)" controls playsinline :poster="poster(chosen)" />
        <img v-else :src="chosen.images?.original?.url || poster(chosen)" :alt="title(chosen)" />
        <div class="giphy-detail-links"><a :href="external" target="_blank" rel="noopener noreferrer">Ver {{ creator(chosen) }} no GIPHY ↗</a><q-btn v-if="signedIn && !referenceFormat" flat no-caps label="Copiar link" @click="copyLink" /></div>
        <template v-if="signedIn">
          <q-checkbox v-model="licensed" :disable="disabled || picking" label="Tenho autorização para editar e usar esta mídia no projeto." />
          <p v-if="disabled && disabledReason" role="status">{{ disabledReason }}</p>
          <q-btn unelevated no-caps :label="referenceFormat ? 'Usar como base' : 'Usar no Estúdio'" :disable="disabled || !licensed" :loading="picking" @click="pick" />
        </template>
        <q-btn v-else unelevated no-caps icon="mdi-login" :label="referenceFormat ? 'Entrar para usar como base' : 'Entrar para usar no Estúdio'" @click="requestLogin" />
        <p v-if="message || pickError" role="status">{{ pickError || message }}</p>
      </q-card>
    </q-dialog>
  </section>
</template>
<style scoped>
.giphy-gallery,.giphy-detail{color:var(--aito-ai-text);font-family:var(--aito-ai-font)}
.giphy-tools,.giphy-filters,.giphy-detail-links,.giphy-detail-head{display:flex;align-items:center;flex-wrap:wrap;gap:.6rem}
.giphy-tools{padding:.3rem 0 .85rem}.giphy-search{display:flex;align-items:center;gap:.45rem;border:1px solid var(--aito-ai-line);padding:.45rem .7rem;border-radius:.6rem;background:var(--aito-ai-surface)}
.giphy-search input{border:0;background:transparent;color:inherit;min-width:0;width:11rem;font:inherit}
.giphy-filters button{border:1px solid var(--aito-ai-line);border-radius:2rem;background:var(--aito-ai-surface);color:inherit;padding:.4rem .8rem;cursor:pointer}
.giphy-filters button[aria-pressed=true],.giphy-detail>.q-btn{background:var(--aito-ai-accent);color:var(--aito-ai-on-accent)}
.giphy-brand{margin-inline-start:auto;display:flex}.giphy-brand img{object-fit:contain;background:#101010;border-radius:4px}
.giphy-results--compact{max-height:21rem;overflow:auto;overscroll-behavior:contain}.giphy-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(9rem,100%),1fr));grid-auto-rows:2px;gap:6px}
.giphy-grid button{position:relative;overflow:hidden;border:0;border-radius:.55rem;background:var(--aito-ai-panel);cursor:pointer;padding:0;display:block;width:100%}
.giphy-grid img{display:block;width:100%;height:100%;object-fit:cover}.giphy-grid span{position:absolute;inset:auto 0 0;text-align:start;color:white;background:linear-gradient(transparent,#121212df);padding:1.1rem .5rem .35rem;font-size:.72rem;overflow-wrap:anywhere}
.giphy-state{padding:.6rem;color:var(--aito-ai-muted);text-align:center}.giphy-detail{background:var(--aito-ai-panel);width:min(30rem,95vw);display:grid;gap:.65rem;padding:1rem}.giphy-detail h3{font:700 1.1rem/1.35 var(--aito-ai-font);margin:0;flex:1}.giphy-detail-head{flex-wrap:nowrap}
.giphy-detail>img,.giphy-detail>video{width:100%;max-height:48vh;object-fit:contain;background:#101010;border-radius:.55rem}.giphy-detail-links{justify-content:space-between}.giphy-detail a{color:var(--aito-ai-accent-strong)}
@media(max-width:520px){.giphy-search{flex:1}.giphy-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.giphy-brand{margin-inline-start:0}}
</style>
