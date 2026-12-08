<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import { api } from 'boot/axios'
import AitoGiphyGallery from './AitoGiphyGallery.vue'

const props = defineProps({
  access: { type: Function, required: true },
  signedIn: Boolean,
  accountId: String,
  adminMode: Boolean,
  dark: Boolean,
  disabled: Boolean,
  disabledReason: String,
  sceneDisabled: Boolean,
  preserveAnimation: Boolean,
  format: { type: String, default: 'image', validator: value => ['image', 'video'].includes(value) },
})
const emit = defineEmits(['login', 'source', 'scene', 'sticker'])
const open = ref(true)
const view = ref('discover')
const feed = ref('gallery')
const posts = ref([])
const page = ref(0)
const more = ref(true)
const loading = ref(false)
const error = ref('')
let request

const views = [
  { label: 'Explorar', value: 'discover', icon: 'mdi-compass-outline' },
  { label: 'Publicações', value: 'posts', icon: 'mdi-image-multiple-outline' },
]
const statusLabels = { sending: 'Enviando', published: 'Publicado', failed: 'Envio recusado', review: 'Em conferência' }

async function loadPosts() {
  if (request || !more.value) return
  const own = feed.value === 'mine'
  if (own && (!props.adminMode || !props.signedIn)) return
  const access = own ? props.access() : null
  const controller = new AbortController()
  request = controller
  loading.value = true
  error.value = ''
  const current = () => request === controller && !controller.signal.aborted && (!access || access.current())
  try {
    const options = { params: { page: page.value }, signal: controller.signal }
    const { data } = access ? await access.get('/giphy/publications', options)
      : await api.get('/giphy/gallery', { ...options, withCredentials: false })
    if (!current()) return
    posts.value.push(...data.data.items)
    page.value++
    more.value = data.data.hasMore
  } catch {
    if (current()) error.value = 'Não foi possível carregar as publicações.'
  } finally {
    if (request === controller) {
      request = null
      loading.value = false
    }
  }
}

watch([view, feed, () => props.accountId, () => props.signedIn, () => props.adminMode], () => {
  request?.abort()
  request = null
  posts.value = []
  page.value = 0
  more.value = true
  loading.value = false
  error.value = ''
  if (feed.value === 'mine' && (!props.adminMode || !props.signedIn)) {
    feed.value = 'gallery'
    return
  }
  if (open.value && view.value === 'posts') void loadPosts()
})
watch(open, expanded => {
  if (expanded && view.value === 'posts' && !posts.value.length) void loadPosts()
})
onBeforeUnmount(() => request?.abort())
</script>

<template>
  <q-expansion-item v-model="open" :dark="dark" class="sticker-panel giphy-library">
    <template #header>
      <q-item-section avatar>
        <img class="giphy-library__brand" src="/giphy-attribution-horizontal.png" alt="Powered by GIPHY" width="132" height="28" />
      </q-item-section>
      <q-item-section>
        <q-item-label class="giphy-library__title">Biblioteca GIPHY</q-item-label>
        <q-item-label caption>GIFs, clipes e referências do projeto</q-item-label>
      </q-item-section>
    </template>
    <div class="giphy-library__body">
      <q-btn-toggle v-model="view" no-caps unelevated :options="views" toggle-color="teal-8"
        :color="dark ? 'grey-9' : 'grey-2'" :text-color="dark ? 'white' : 'grey-9'" />
      <AitoGiphyGallery v-show="view === 'discover'" :access="access" :signed-in="signedIn" :source-format="format"
        :source-label="preserveAnimation ? 'Usar como base' : 'Usar como referência'" :preserve-animation="preserveAnimation"
        :active="open && view === 'discover'" :disabled="disabled" :disabled-reason="disabledReason" save-scenes :scene-disabled="sceneDisabled"
        @login="emit('login')" @source="emit('source', $event)" @scene="emit('scene', $event)" @sticker="emit('sticker', $event)" />
      <section v-if="view === 'posts'" class="giphy-library__posts">
        <label v-if="adminMode && signedIn">Exibir
          <select v-model="feed">
            <option value="gallery">Galeria AitoSoftwares</option>
            <option value="mine">Minhas publicações</option>
          </select>
        </label>
        <p v-if="error" role="alert">{{ error }}</p>
        <p v-else-if="!posts.length && !more">Nenhuma publicação por aqui ainda.</p>
        <ul v-if="posts.length">
          <li v-for="post in posts" :key="post.id">
            <strong>{{ post.title }}</strong>
            <a v-if="post.url" :href="post.url" target="_blank" rel="noopener noreferrer">Ver no GIPHY ↗</a>
            <span v-else>{{ statusLabels[post.status] || 'Em análise' }}</span>
          </li>
        </ul>
        <q-btn v-if="more" flat no-caps label="Carregar publicações" :loading="loading" @click="loadPosts" />
      </section>
    </div>
  </q-expansion-item>
</template>

<style scoped>
.giphy-library { min-width: 0; overflow: hidden; border-radius: 16px; border: 1px solid var(--aito-ai-line); background: var(--aito-ai-panel); color: var(--aito-ai-text); }
.giphy-library :deep(.q-expansion-item__container > .q-item) { min-height: 86px; padding: 1rem clamp(.7rem, 2vw, 1.5rem); background: #050505; color: #fff; }
.giphy-library :deep(.q-item__section--avatar) { min-width: 0; }
.giphy-library :deep(.q-item__section--side) { color: #fff; }
.giphy-library :deep(.q-item__label--caption) { margin-top: .3rem; color: #ddd; }
.giphy-library__title { font-size: clamp(1rem, 2vw, 1.3rem); font-weight: 800; }
.giphy-library__brand { width: clamp(85px, 16vw, 145px); height: auto; object-fit: contain; }
.giphy-library__body { display: grid; gap: 1rem; min-width: 0; padding: 1rem clamp(.85rem, 2vw, 1.35rem); }
.giphy-library__body > .q-btn-group { justify-self: start; max-width: 100%; }
.giphy-library__posts ul { padding: 0; }
.giphy-library__posts li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .75rem; padding: .65rem 0; border-bottom: 1px solid var(--aito-ai-line); }
.giphy-library__posts a { color: var(--aito-ai-accent); }
.giphy-library__posts select { margin-inline-start: .5rem; color: inherit; background: var(--aito-ai-panel); border: 1px solid var(--aito-ai-line); padding: .45rem; border-radius: .5rem; }
</style>
