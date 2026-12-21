<script setup>
import { onMounted, onBeforeUnmount, ref, watch, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useMeta } from 'quasar'
import { api } from 'boot/axios'
import { purchaseMoney, safeReceiptUrl } from 'src/services/purchase-history'
import { openPaymentCheckout } from 'src/services/paymentCheckoutNotice'
import { tiktokPixel } from 'src/services/tiktokPixel'
import { metaPixel } from 'src/services/metaPixel'

const route = useRoute()
useMeta({ title: 'Recarga do projeto · AitoTokens', meta: {
  robots: { name: 'robots', content: 'noindex,nofollow' },
  referrer: { name: 'referrer', content: 'no-referrer' },
} })
const number = new Intl.NumberFormat('pt-BR')
const offers = ref(null)
const projectLogo = computed(() => {
  if (offers.value?.logoId) return api.getUri({ url: '/files/' + encodeURIComponent(offers.value.logoId) })
  const name = String(offers.value?.title || '').normalize('NFD').replace(/[^A-Za-z0-9]/g, '').toLowerCase()
  return name === 'eletronogueira' ? '/eletronogueira.png' : '/aitotokens.svg'
})
const selected = ref(null)
const order = ref(null)
const loading = ref(false)
const buying = ref(false)
const checking = ref(false)
const error = ref('')
const checkError = ref('')
let session
let timer

function call(current, action, body = {}) {
  return api.post('/aito-tokens/project-recharge/' + action, { token: current.token, ...body }, {
    signal: current.controller.signal, withCredentials: false,
  }).then(response => response.data.data)
}

async function openLink(hash) {
  session?.controller.abort()
  const token = hash.slice(1)
  const current = { token, controller: new AbortController(), storageKey: '' }
  session = current
  offers.value = order.value = selected.value = null
  error.value = checkError.value = ''
  checking.value = buying.value = false
  loading.value = true
  try {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw Error('link')
    const data = await call(current, 'offers')
    if (session !== current) return
    offers.value = data
    selected.value = data.plans?.[0]?.usdCents ?? null
    // Remember only the order reference, scoped to this link, across checkout navigation.
    try {
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
      if (session !== current) return
      current.storageKey = 'aito.project-order.' + Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('')
      const saved = sessionStorage.getItem(current.storageKey)
      if (saved) {
        order.value = { orderNsu: saved, status: 'pending' }
        await checkOrder()
      }
    } catch { /* The active tab can still follow its order when storage is unavailable. */ }
  } catch (cause) {
    if (session === current) error.value = cause.response?.status >= 500 || cause.code === 'ERR_NETWORK'
      ? 'Não foi possível consultar os pacotes. Tente novamente.'
      : 'Link de recarga inválido ou indisponível. Solicite o link ao administrador do projeto.'
  } finally {
    if (session === current) loading.value = false
  }
}

async function buy() {
  const current = session
  const plan = offers.value?.plans.find(item => item.usdCents === selected.value)
  if (buying.value || !offers.value?.checkoutConfigured || !plan) return
  buying.value = true
  error.value = ''
  try {
    const result = await call(current, 'checkout', { usdCents: plan.usdCents, expectedBrlCents: plan.brlCents,
      ...tiktokPixel.attribution(), ...metaPixel.attribution() })
    if (session !== current) return
    const url = safeReceiptUrl(result?.url)
    if (!url || !result?.orderNsu) throw new Error('O link de pagamento não está disponível.')
    order.value = { orderNsu: result.orderNsu, status: 'pending' }
    checkError.value = ''
    try { if (current.storageKey) sessionStorage.setItem(current.storageKey, result.orderNsu) } catch { /* Optional. */ }
    if (!openPaymentCheckout(url)) throw new Error('O link de pagamento não está disponível.')
  } catch (cause) {
    if (session === current && cause.response?.data?.code === 'AITO_RECHARGE_QUOTE_CHANGED') {
      try {
        const data = await call(current, 'offers')
        if (session === current) {
          offers.value = data          selected.value = data.plans.find(item => item.usdCents === plan.usdCents)?.usdCents ?? data.plans[0]?.usdCents ?? null
        }
      } catch { /* The original warning remains visible until the next attempt. */ }
    }
    if (session === current) error.value = cause.response?.data?.message
      || (cause.code === 'ERR_NETWORK' ? 'Não foi possível gerar o pagamento.' : cause.message)
      || 'Não foi possível gerar o pagamento.'
  } finally { if (session === current) buying.value = false }
}

async function checkOrder() {
  const current = session
  const id = order.value?.orderNsu
  if (!id || checking.value || order.value.status !== 'pending') return
  checking.value = true
  try {
    const result = await call(current, 'order', { orderNsu: id })
    if (session === current && order.value?.orderNsu === id) {
      order.value = { ...order.value, ...result }
      checkError.value = ''
    }
  } catch (cause) {
    if (session === current && order.value?.orderNsu === id) {
      checkError.value = 'Não foi possível verificar este pedido.'
      if ([403, 404].includes(cause.response?.status)) {
        order.value = null
        try { sessionStorage.removeItem(current.storageKey) } catch { /* Optional. */ }
      }
    }
  } finally { if (session === current) checking.value = false }
}

const checkVisible = () => { if (!document.hidden) void checkOrder() }
watch(() => route.hash, openLink, { immediate: true })
onMounted(() => {
  timer = setInterval(checkVisible, 10000)
  window.addEventListener('focus', checkVisible)
  document.addEventListener('visibilitychange', checkVisible)
})
onBeforeUnmount(() => {
  session?.controller.abort()
  session = null
  clearInterval(timer)
  window.removeEventListener('focus', checkVisible)
  document.removeEventListener('visibilitychange', checkVisible)
})
</script>

<template>
  <main class="project-recharge">
    <header><img src="/aito-logo-restored.png" width="34" height="34" alt="" /> AitoSoftwares</header>
    <section aria-labelledby="recharge-title">
      <div class="project-recharge__heading">
        <img :src="projectLogo" class="project-mark" width="88" height="88" :alt="offers?.title || ''" />
        <div><h1 id="recharge-title">Recarregar AitoTokens</h1><p v-if="offers">{{ offers.title }}</p></div>
      </div>
      <p v-if="loading" role="status"><q-spinner /> Consultando carteira…</p>
      <div v-if="error" role="alert" class="project-recharge__notice">{{ error }}
        <q-btn v-if="!offers" flat no-caps label="Tentar novamente" @click="openLink(route.hash)" />
      </div>
      <template v-if="offers">
        <fieldset :disabled="buying"><legend>Escolha o valor da recarga</legend>
          <label v-for="pack in offers.plans" :key="pack.usdCents" :class="{ selected: selected === pack.usdCents }">
            <input v-model="selected" type="radio" name="pacote" :value="pack.usdCents" />
            <span><strong>{{ number.format(pack.approximateTokens) }}</strong> AitoTokens no total</span>
            <b><small>Total a pagar</small>{{ purchaseMoney(pack.brlCents) }}</b>
          </label>
        </fieldset>
        <q-btn no-caps unelevated class="project-recharge__pay" label="Gerar pagamento" icon="mdi-wallet-plus-outline"
          :loading="buying" :disable="!offers.checkoutConfigured || !selected" @click="buy" />
        <p v-if="!offers.checkoutConfigured" role="status">O checkout está temporariamente indisponível.</p>
        <div v-if="order" class="project-recharge__status" aria-live="polite">
          <template v-if="order.status === 'pending'">
            <strong>Aguardando pagamento</strong>
            <p>Os créditos entram na carteira de {{ offers.title }} após a confirmação da InfinitePay.</p>
            <q-btn flat no-caps icon="mdi-refresh" label="Verificar pagamento" :loading="checking" @click="checkOrder" />
          </template>
          <strong v-else-if="order.credited">Recarga confirmada · {{ number.format(order.approximateTokens) }} AitoTokens creditados</strong>
          <strong v-else-if="order.status === 'paid'">Pagamento recebido. Consulte o administrador sobre a liberação dos créditos.</strong>
          <strong v-else>Pedido encerrado. Você pode gerar outro pagamento.</strong>
        </div>
        <p v-if="checkError" role="alert">{{ checkError }}</p>
      </template>
    </section>
  </main>
</template>

<style scoped>
.project-recharge { min-height: 100vh; padding: clamp(1rem, 4vw, 3rem); color: #112f2a; background: linear-gradient(125deg,#dff7ef,#fff 52%,#eee6fa); font-family: inherit; }
.project-recharge header, .project-recharge section { width: min(100%, 760px); margin: 0 auto; }
.project-recharge header { display: flex; align-items: center; gap: .6rem; font-weight: 700; margin-bottom: clamp(1.5rem,5vw,4rem); }
.project-recharge section { background: #ffffffed; border: 1px solid #b8d8d0; border-radius: 1.4rem; padding: clamp(1.2rem,4vw,2.5rem); box-shadow: 0 16px 50px #125b4c14; }
.project-recharge__heading { display: flex; align-items: center; gap: 1rem; margin-bottom: 1.8rem; }
.project-recharge h1 { font-size: clamp(1.5rem,4.5vw,2.4rem); line-height: 1.12; font-weight: 700; margin: 0; letter-spacing: -.035em; }
.project-recharge p { margin: .4rem 0; }
.project-recharge fieldset { border: 0; margin: 0 0 1.25rem; padding: 0; display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,170px),1fr)); gap: .65rem; }
.project-recharge legend { padding: 0 0 .8rem; font-weight: 650; }
.project-recharge label { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: .3rem .6rem; padding: .85rem; cursor: pointer; border: 1px solid #b8d8d0; border-radius: .8rem; background: linear-gradient(145deg,#ffffff,#eee6fa); }
.project-recharge label.selected { border-color: #07816a; background: linear-gradient(145deg,#ffffff,#d6f5e9); }
.project-recharge input { accent-color: #07816a; }
.project-recharge label strong { display: block; font-size: 1.25rem; line-height: 1.2; }
.project-recharge label b { grid-column: 2; color: #125b4c; }
.project-mark { width: clamp(64px, 12vw, 96px); height: clamp(64px, 12vw, 96px); object-fit: contain; border-radius: 18%; }
.project-recharge__pay { width: 100%; min-height: 54px; font-size: 1.1rem; font-weight: 700; color: #082f25; background: linear-gradient(135deg,#c3f3e3,#7ad9bc); }
.project-recharge__status, .project-recharge__notice { margin: 1rem 0; padding: 1rem; border-radius: .75rem; background: #e1f6ef; }
.project-recharge label b { display: grid; font-size: 1.25rem; }
.project-recharge label b small { font-size: .73rem; font-weight: 550; }
</style>
