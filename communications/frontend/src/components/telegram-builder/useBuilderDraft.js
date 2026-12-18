import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useQuasar } from 'quasar'
import { errorMessage, http, unwrap } from '../../services/http.js'

const endpoint = '/telegram-builder'

export function useBuilderDraft() {
  const $q = useQuasar()
  const draft = ref(null)
  const status = shallowRef({})
  const issues = ref([])
  const busy = ref('')
  const loadError = ref('')
  const saved = ref('')
  const serialized = computed(() => JSON.stringify(draft.value))
  const dirty = computed(() => !!draft.value && serialized.value !== saved.value)
  const past = ref([])
  const future = ref([])
  let restoring = ''
  let typing = null
  let lastEdit = 0

  // Combine consecutive keystrokes in one input. Graph operations are atomic
  // because Vue batches mutations from the same synchronous action.
  watch(serialized, (after, before) => {
    if (!draft.value || after === restoring) {
      restoring = ''
      typing = null
      return
    }
    const input = document.activeElement?.matches('input,textarea') ? document.activeElement : null
    if (!input || input !== typing || Date.now() - lastEdit > 700) {
      past.value.push(before)
      if (past.value.length > 30) past.value.shift()
    }
    lastEdit = Date.now()
    typing = input
    future.value = []
    issues.value = dirty.value ? [] : status.value.issues
  })

  function travel(back) {
    const from = back ? past : future
    const to = back ? future : past
    if (!from.value.length || busy.value) return
    to.value.push(serialized.value)
    restoring = from.value.pop()
    draft.value = JSON.parse(restoring)
    issues.value = dirty.value ? [] : status.value.issues
  }

  function confirm(title, message, label) {
    return new Promise(resolve => {
      $q.dialog({
        title, message, ok: { label, noCaps: true, color: 'blue-8' },
        cancel: { label: 'Cancelar', noCaps: true, flat: true, color: 'blue-grey-8' },
      }).onOk(() => resolve(true)).onDismiss(() => resolve(false))
    })
  }

  async function load() {
    if (busy.value) return
    if (dirty.value && !await confirm('Recarregar o fluxo?', 'As mudanças que você ainda não salvou serão descartadas.', 'Recarregar')) return
    busy.value = 'load'
    loadError.value = ''
    try {
      const { draft: graph, ...meta } = unwrap(await http.get(endpoint))
      status.value = meta
      issues.value = meta.issues
      saved.value = restoring = JSON.stringify(graph)
      draft.value = graph
      past.value = []
      future.value = []
    } catch (e) {
      loadError.value = errorMessage(e)
      if (draft.value) $q.notify({ type: 'negative', message: loadError.value })
    } finally {
      busy.value = ''
    }
  }

  // Only explicit saves send credentials. Simulating, publishing and history
  // never read them. A late response cannot replace more recent local edits.
  async function update(action, credentials = {}, graph = draft.value) {
    if (busy.value) return false
    const revision = status.value.revision
    const before = serialized.value
    busy.value = action
    try {
      const response = action === 'save'
        ? await http.put(endpoint, { revision, draft: graph, ...credentials })
        : await http.post(endpoint + '/' + action, { revision })
      const { draft: stored, ...meta } = unwrap(response)
      status.value = meta
      saved.value = JSON.stringify(stored)
      if (action === 'save' && serialized.value === before) {
        restoring = saved.value === before ? '' : saved.value
        draft.value = stored
      }
      issues.value = dirty.value ? [] : meta.issues
      const message = { save: 'Rascunho salvo.', publish: 'Bot publicado no Telegram.', disable: 'Fluxo desativado.' }[action]
      $q.notify({ type: 'positive', message })
      return true
    } catch (e) {
      const details = e.response?.data?.error?.details || e.response?.data?.details
      if (Array.isArray(details) && details.some(d => d.nodeId)) issues.value = details
      $q.notify({ type: 'negative', message: errorMessage(e), timeout: 6500 })
      return false
    } finally {
      busy.value = ''
    }
  }

  const leave = event => {
    if (dirty.value) {
      event.preventDefault()
      event.returnValue = ''
    }
  }
  onMounted(() => { window.addEventListener('beforeunload', leave); load() })
  onBeforeUnmount(() => window.removeEventListener('beforeunload', leave))
  onBeforeRouteLeave(() => !dirty.value || confirm('Sair do editor?', 'Você tem mudanças que ainda não salvou.', 'Sair sem salvar'))

  return { draft, status, issues, busy, loadError, load, dirty, update, confirm, travel, past, future }
}
