import { onBeforeUnmount, ref, shallowRef } from 'vue'
import { useQuasar } from 'quasar'
import { errorMessage, http, unwrap } from './http.js'

export function usePagedLibrary(path) {
  const $q = useQuasar()
  const items = shallowRef([])
  const page = ref(1)
  const pages = ref(1)
  const search = ref('')
  const loading = ref(false)
  let pending

  async function load(next = page.value) {
    pending?.abort()
    const request = pending = new AbortController()
    const params = { page: next, limit: 12, search: search.value?.trim() || undefined }
    loading.value = true
    try {
      const data = unwrap(await http.get(path, { params, signal: request.signal }))
      if (request.signal.aborted) return
      const last = Math.max(1, data.pages || 1)
      if (next > last) return load(last)
      page.value = next
      pages.value = last
      items.value = data.items
    } catch (error) {
      if (!request.signal.aborted) $q.notify({ type: 'negative', message: errorMessage(error) })
    } finally {
      if (pending === request) loading.value = false
    }
  }

  onBeforeUnmount(() => pending?.abort())
  return { items, page, pages, search, loading, load }
}
