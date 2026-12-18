import { onScopeDispose, ref, shallowRef } from 'vue'
import { asList, http, paginationOf, unwrap } from './http.js'

// One request per page. Changing tabs or filters invalidates even an already
// resolving response. If the last row disappears, fetch the last valid page.
export function useDirectoryPage(path, parameters, onError, client = http) {
  const rows = shallowRef([])
  const loading = ref(false)
  const pagination = ref({ page: 1, rowsPerPage: 10, rowsNumber: 0, sortBy: null, descending: true })
  let pending

  function cancel() {
    pending?.abort()
    pending = null
    loading.value = false
  }
  onScopeDispose(cancel)

  async function load(next = pagination.value) {
    cancel()
    const request = new AbortController()
    pending = request
    loading.value = true
    try {
      const params = {
        ...parameters(),
        page: next.page,
        limit: next.rowsPerPage,
        match: 'contains',
        sortBy: next.sortBy || undefined,
        descending: next.sortBy ? next.descending : true,
      }
      const data = unwrap(await client.get(path, { params, signal: request.signal }))
      if (request.signal.aborted) return
      const items = asList(data)
      const meta = paginationOf(data, { ...next, rowsNumber: items.length })
      const last = Math.max(1, Math.ceil(meta.rowsNumber / meta.rowsPerPage))
      if (next.page > last && !items.length) return load({ ...next, page: last })
      rows.value = items
      pagination.value = { ...next, ...meta }
    } catch (error) {
      if (!request.signal.aborted) {
        rows.value = []
        onError(error)
      }
    } finally {
      if (pending === request) {
        loading.value = false
        pending = null
      }
    }
  }

  return { rows, loading, pagination, load, cancel, first: () => load({ ...pagination.value, page: 1 }) }
}
