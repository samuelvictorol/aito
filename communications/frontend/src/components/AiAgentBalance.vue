<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ASSISTANT_CONFIG_EVENT, assistantCreditsApi } from '../services/admin-assistant.js'

const account = ref(null)
const stale = ref(false)
const loading = ref(false)
const coin = import.meta.env.BASE_URL + 'aitotokens.svg'
const formatter = new Intl.NumberFormat('pt-BR')
const label = computed(() => {
  if (account.value?.unlimited) return 'Uso administrativo'
  const tokens = account.value?.approximateTokens
  return account.value?.licenseRequired || !Number.isFinite(tokens) ? 'AitoTokens' : formatter.format(tokens)
})
const description = computed(() => {
  if (stale.value) return 'Saldo indisponível. Tente atualizar na carteira.'
  if (account.value?.unlimited) return 'Uso administrativo dos AitoTokens'
  if (account.value?.licenseRequired) return 'Vincule uma licença para consultar AitoTokens'
  return account.value ? label.value + ' AitoTokens · Consultar saldo e recargas' : 'Consultar AitoTokens'
})
let timer, controller, disposed = false
async function load() {
  if (loading.value || disposed || document.hidden) return
  loading.value = true
  try {
    const status = await assistantCreditsApi.status()
    if (disposed) return
    account.value = status
    stale.value = false
    if (!status.unlimited && !status.licenseRequired && status.managed !== false && !controller) void watchEvents()
  } catch { if (!disposed) stale.value = true }
  finally { loading.value = false }
}
async function watchEvents() {
  const current = new AbortController()
  controller = current
  let reader
  try {
    const stream = await assistantCreditsApi.events(current.signal)
    reader = stream.pipeThrough(new TextDecoderStream()).getReader()
    let buffer = ''
    while (!current.signal.aborted) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += value
      if (buffer.length > 8192) break
      const events = buffer.split(/\r?\n\r?\n/)
      buffer = events.pop()
      if (events.some(event => /(?:^|\n)event:\s*(?:recharge|balance)\s*(?:\r?\n|$)/.test(event))) void load()
    }
  } catch { /* The periodic check remains available. */ }
  finally {
    await reader?.cancel().catch(() => {})
    if (controller === current) controller = undefined
  }
}
function onVisibility() {
  if (document.hidden) controller?.abort()
  else void load()
}
onMounted(() => {
  void load()
  timer = setInterval(load, 15000)
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('focus', load)
  window.addEventListener(ASSISTANT_CONFIG_EVENT, load)
})
onBeforeUnmount(() => {
  disposed = true
  clearInterval(timer)
  controller?.abort()
  document.removeEventListener('visibilitychange', onVisibility)
  window.removeEventListener('focus', load)
  window.removeEventListener(ASSISTANT_CONFIG_EVENT, load)
})
</script>

<template>
  <q-btn flat dense no-caps :to="{ name: 'aito-tokens' }" :aria-label="description" class="agent-balance" :class="{ 'agent-balance--stale': stale }">
    <img :src="coin" alt="" width="21" height="21" />
    <span>{{ label }}<small v-if="account && !account.unlimited && !account.licenseRequired && Number.isFinite(account.approximateTokens)"> AitoTokens</small></span>
    <q-tooltip>{{ description }}</q-tooltip>
  </q-btn>
</template>

<style scoped>
.agent-balance{margin:0 2px;padding:5px 8px;min-height:36px;border-radius:10px;background:#fff6dd;color:#70511a;white-space:nowrap;font-weight:650;line-height:1.2}
.agent-balance :deep(.q-btn__content){gap:6px}
.agent-balance img{flex-shrink:0}
.agent-balance small{font-weight:500;font-size:10px}
.agent-balance--stale{opacity:.7}
@media(max-width:650px){.agent-balance{font-size:11px;padding:4px 6px}.agent-balance small{display:none}.agent-balance img{width:17px;height:17px}}
</style>
