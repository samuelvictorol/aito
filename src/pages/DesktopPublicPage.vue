<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from 'boot/axios'
import DesktopRevocationForm from 'src/components/DesktopRevocationForm.vue'

const route = useRoute()
const mode = ref('')
const loading = ref(false)
const slug = computed(() => {
  const value = String(route.params.slug || '')
  return /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(value) ? value : ''
})
const section = computed(() => (Array.isArray(route.params.section)
  ? route.params.section.join('/') : String(route.params.section || '')).replace(/\/$/, '') || 'meu-perfil')
const src = computed(() => {
  if (mode.value !== 'legacy' || !slug.value
    || !/^(?:invite\/[a-zA-Z0-9_-]+|notificacao\/[a-zA-Z0-9_-]+|meu-perfil|whatsapp-web\/catalogo\/[a-zA-Z0-9_-]+)$/.test(section.value)) return ''
  const params = new URLSearchParams(route.query)
  params.set('desktop', slug.value)
  return '/comunicacao/app/' + section.value + '?' + params + route.hash
})
const revocation = computed(() => mode.value === 'revocation' && ['meu-perfil', 'revogar'].includes(section.value))

watch(slug, async (id, _previous, onCleanup) => {
  mode.value = ''
  loading.value = Boolean(id)
  if (!id) return
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  try {
    const response = await api.get('/desktop-public/' + id + '/info', {
      withCredentials: false,
      signal: controller.signal,
      timeout: 12000,
    })
    if (!controller.signal.aborted) mode.value = response.data?.data?.publicMode || ''
  } catch {
    // A missing project or unavailable gateway leaves the visitor page closed.
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}, { immediate: true })
</script>

<template>
  <main class="desktop-public">
    <DesktopRevocationForm v-if="revocation" :key="slug" :slug="slug" />
    <iframe v-else-if="src" :src="src" title="Portal público da instalação" referrerpolicy="no-referrer" />
    <p v-else class="desktop-public-status" role="status">{{ loading ? 'Carregando acesso…' : 'Página pública não disponível.' }}</p>
  </main>
</template>

<style scoped>
.desktop-public { min-height: 100dvh; background: #f4fbf9; display: flow-root; }
.desktop-public iframe { width: 100%; height: 100dvh; border: 0; display: block; }
.desktop-public-status { margin: 48px 24px; text-align: center; }
</style>
