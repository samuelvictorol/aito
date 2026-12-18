import { onScopeDispose, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { asList, errorMessage, http, unwrap } from './http.js'
import { canArea } from './access.js'
import { getStoredUser } from './tokens.js'

// All requests for a table share a cursor so a late socket refresh cannot replace a newer page.
export function useChannelPage(path, { size = 10, params = () => ({}), post = false, prepare = async page => page } = {}) {
  const $q = useQuasar()
  const pagination = ref({ page: 1, rowsPerPage: size, rowsNumber: 0 })
  const rows = ref([])
  const loading = ref(false)
  const result = ref(null)
  let request
  function reset() {
    request?.abort()
    request = null
    rows.value = []
    loading.value = false
    result.value = null
    pagination.value = { page: 1, rowsPerPage: pagination.value.rowsPerPage, rowsNumber: 0 }
  }
  async function load({ pagination: next = pagination.value, showError = true } = {}) {
    request?.abort()
    const controller = new AbortController()
    request = controller
    const { signal } = controller
    loading.value = true
    const options = { ...params(), page: next.page, limit: next.rowsPerPage }
    try {
      const data = unwrap(await (post ? http.post(path, options, { signal }) : http.get(path, { signal, params: options })))
      if (signal.aborted) return
      const total = Number(data.total || 0)
      const last = Math.max(1, Math.ceil(total / options.limit))
      if (options.page > last) return load({ pagination: { ...next, page: last }, showError })
      const values = await prepare(asList(data), signal)
      if (signal.aborted) return
      rows.value = values
      result.value = data
      pagination.value = { page: Number(data.page || options.page), rowsPerPage: Number(data.limit || options.limit), rowsNumber: total }
      return data
    } catch (err) {
      if (!signal.aborted && showError) $q.notify({ type: 'warning', message: errorMessage(err) })
    } finally {
      if (request === controller) loading.value = false
    }
  }
  function first() { return load({ pagination: { ...pagination.value, page: 1 } }) }
  onScopeDispose(() => request?.abort())
  return { rows, pagination, loading, result, load, first, reset }
}

export function useAudience(channel, form, search, dialog) {
  const inputs = () => ({
    channel,
    groupIds: form.recipientMode === 'groups' ? form.groupIds : [],
    contactIds: form.recipientMode === 'contacts' ? form.contactIds : [],
  })
  const preview = useChannelPage('/privacy/contacts/eligibility', { post: true, params: inputs, size: channel === 'whatsapp_cloud' ? 12 : 8 })
  const details = useChannelPage('/privacy/contacts/eligibility', { post: true, params: () => ({
    ...inputs(), search: String(search?.value || '').trim().slice(0, 200),
  }) })
  function refresh() {
    const selection = inputs()
    if (!selection.groupIds.length && !selection.contactIds.length) return
    if (dialog?.value) details.load()
    return preview.first()
  }
  watch(inputs, (_next, _prev, onCleanup) => {
    preview.reset()
    details.reset()
    const timer = setTimeout(refresh, 180)
    onCleanup(() => clearTimeout(timer))
  }, { deep: true })
  if (dialog) watch([dialog, search], () => dialog.value ? details.first() : details.reset())
  return { preview, details, refresh }
}

export async function pageContacts(rows, signal) {
  const ids = [...new Set(rows.map(item => item.contactId || item.context?.contactId).filter(id => /^[a-f\d]{24}$/i.test(id)))]
  if (!ids.length || !canArea(getStoredUser(), 'contacts')) return []
  const payload = unwrap(await http.get('/contacts', { params: { ids: ids.join(','), limit: ids.length, page: 1 }, signal }))
  return asList(payload)
}

export async function countOptions(path, params) {
  const response = await http.get(path, { params: { ...params, page: 1, limit: 1 } })
  return Number(unwrap(response).total || 0)
}

export const groupParams = { match: 'contains', enabled: true, active: true, compact: true }
export const groupLabel = group => `${group.name || 'Grupo sem nome'} · ${group.contactCount ?? group.contacts?.length ?? 0} contato(s)`
export const recipientParams = channel => ({ channel, authorized: true, enabled: true, active: true, match: 'contains' })
