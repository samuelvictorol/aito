<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useQuasar } from 'quasar'
import { aitoTokens, brl, usd } from 'src/composables/useAitoIA'
import { useAitoIATheme } from 'src/composables/useAitoIATheme'
import { aitoTokenPackagePresentation } from 'src/services/aitoTokenPackagePresentation'

const props = defineProps({ modelValue: Boolean, state: { type: Object, required: true }, initialPackage: Number })
const { isDark } = useAitoIATheme()
const route = useRoute()
const $q = useQuasar()
defineEmits(['update:modelValue'])
const { adminMode, status, walletId, walletLoading, walletError, pending, checkoutBusy, paymentBusy, paymentNotice } = props.state
const plans = computed(() => (status.value?.plans || []).map(plan => ({ ...plan, display: aitoTokenPackagePresentation(plan) })))
const defaultPackage = () => props.initialPackage || 1500
const selectedAmount = ref(defaultPackage())
const selected = computed(() => plans.value.find(plan => plan.usdCents === selectedAmount.value))
watch([() => props.initialPackage, () => props.modelValue], () => {
  if (props.modelValue) selectedAmount.value = defaultPackage()
})
const couponDraft = ref('')
const promotionDismissed = ref(false)
const couponSaved = ref('')
const couponQuote = ref(null)
const couponBusy = ref(false)
const loadingCouponPreference = ref(false)
let preferenceRequest = 0
const couponError = ref('')
const couponMessage = ref('')
const pendingPanel = ref(null)
let couponRevision = 0
const normalizedCoupon = computed(() => couponDraft.value.trim().toUpperCase())
const effectiveQuote = computed(() => couponQuote.value && couponQuote.value.couponCode === normalizedCoupon.value &&
  couponQuote.value.usdCents === selectedAmount.value ? couponQuote.value : null)
const checkoutTotal = computed(() => effectiveQuote.value?.brlCents ?? selected.value?.brlCents)
const couponNeedsValidation = computed(() => Boolean(normalizedCoupon.value && !effectiveQuote.value))
function editCoupon() {
  couponRevision++
  couponQuote.value = null
  couponError.value = ''
  couponMessage.value = ''
  couponBusy.value = false
}
async function loadCoupon() {
  const request = ++preferenceRequest
  loadingCouponPreference.value = false
  editCoupon()
  couponDraft.value = ''
  couponSaved.value = ''
  if (!props.modelValue || adminMode.value || !props.state.signedIn.value) return
  loadingCouponPreference.value = true
  const linkedCoupon = typeof route.query.cupom === 'string' ? route.query.cupom.trim().slice(0, 32) : ''
  couponDraft.value = linkedCoupon
  const access = props.state.access()
  const revision = couponRevision
  try {
    const response = await access.get('/aitoia/recharge-coupon', { timeout: 8000 })
    if (!access.current() || revision !== couponRevision) return
    couponSaved.value = response.data.data?.couponCode || response.data.data?.unavailableCouponCode || ''
    couponDraft.value = linkedCoupon || response.data.data?.couponCode || ''
    if (!linkedCoupon && response.data.data?.unavailableCouponCode) couponMessage.value = 'Seu cupom salvo não está mais disponível. Você pode removê-lo ou escolher outro.'
    if (couponDraft.value && selected.value) void validateCoupon()
  } catch {
    if (access.current() && revision === couponRevision) {
      if (linkedCoupon && selected.value) void validateCoupon()
      else couponMessage.value = 'Não foi possível consultar o cupom salvo. Confira o código e o total antes de pagar.'
    }
  } finally {
    if (request === preferenceRequest) loadingCouponPreference.value = false
  }
}
async function validateCoupon() {
  if (!selected.value || !normalizedCoupon.value || couponBusy.value || checkoutBusy.value) return
  const revision = ++couponRevision
  const access = props.state.access()
  const code = normalizedCoupon.value
  const amount = selectedAmount.value
  const wallet = walletId.value
  couponBusy.value = true
  couponError.value = ''
  couponMessage.value = ''
  couponQuote.value = null
  try {
    const response = await access.post('/aitoia/checkout/quote', { usdCents: amount, walletId: wallet, couponCode: code })
    if (!access.current() || revision !== couponRevision || walletId.value !== wallet || selectedAmount.value !== amount) return
    const quote = response.data.data
    if (!quote || quote.couponCode !== code || quote.usdCents !== amount || !Number.isSafeInteger(quote.brlCents) || !Number.isSafeInteger(quote.discountCents)) throw new Error('Cotação inválida.')
    couponQuote.value = quote
  } catch (error) {
    if (access.current() && revision === couponRevision) couponError.value = error.response?.data?.message || 'Não foi possível validar o cupom.'
  } finally {
    if (revision === couponRevision) couponBusy.value = false
  }
}
async function saveCoupon(code) {
  if (couponBusy.value || checkoutBusy.value) return
  const access = props.state.access()
  const revision = ++couponRevision
  couponBusy.value = true
  couponError.value = ''
  couponMessage.value = ''
  try {
    const response = await access.put('/aitoia/recharge-coupon', { couponCode: code })
    if (!access.current() || revision !== couponRevision) return
    couponSaved.value = response.data.data?.couponCode || ''
    couponMessage.value = code ? 'Cupom salvo em sua conta para futuras recargas.' : 'Cupom removido da sua conta.'
  } catch (error) {
    if (access.current() && revision === couponRevision) couponError.value = error.response?.data?.message || 'Não foi possível salvar sua preferência.'
  } finally {
    if (revision === couponRevision) couponBusy.value = false
  }
}
async function removeCoupon() {
  editCoupon()
  couponDraft.value = ''
  if (couponSaved.value) await saveCoupon('')
}
async function createCheckout() {
  if (!selected.value || loadingCouponPreference.value || couponBusy.value || couponNeedsValidation.value || checkoutBusy.value) return
  const usedQuote = effectiveQuote.value
  // Reserve the tab during the user's click, before the asynchronous checkout.
  // If a browser blocks it, use the current tab once the verified URL arrives.
  const paymentWindow = window.open('about:blank', '_blank')
  if (paymentWindow) paymentWindow.opener = null
  let success = false
  try {
    success = await props.state.checkout(selected.value, usedQuote)
    if (!success && usedQuote) couponQuote.value = null
    if (success && pending.value?.url) {
      if (paymentWindow && !paymentWindow.closed) paymentWindow.location.replace(pending.value.url)
      else window.location.assign(pending.value.url)
      await nextTick(); pendingPanel.value?.scrollIntoView({ block: 'nearest' })
    }
  } finally { if (!success && paymentWindow && !paymentWindow.closed) paymentWindow.close() }
}
watch([() => props.modelValue, props.state.accountId, () => route.query.cupom], loadCoupon, { immediate: true, flush: 'post' })
watch([selectedAmount, walletId], () => {
  if (!normalizedCoupon.value) return
  editCoupon()
  if (props.modelValue && normalizedCoupon.value && selected.value) void validateCoupon()
})
watch(() => selected.value?.usdCents, (amount, old) => {
  if (amount && !old && normalizedCoupon.value && !couponBusy.value) void validateCoupon()
})
onBeforeUnmount(() => { couponRevision++ })
const wallets = computed(() => status.value?.wallets || [])
</script>

<template>
  <q-dialog :model-value="modelValue" :maximized="$q.screen.lt.sm" @update:model-value="$emit('update:modelValue', $event)">
    <q-card :dark="isDark" class="aito-ai-theme aito-wallet">
      <header class="aito-wallet__header">
        <img src="/aitotokens.svg" alt="" width="42" height="42" />
        <h2>{{ status ? `≈ ${aitoTokens(status.approximateTokens)} AitoTokens` : 'AitoTokens' }}</h2>
        <button type="button" class="aito-wallet__icon" aria-label="Atualizar saldo" :disabled="walletLoading" @click="state.refreshStatus()"><q-icon name="mdi-refresh" size="22px" /></button>
        <button v-close-popup type="button" class="aito-wallet__icon" aria-label="Fechar saldo"><q-icon name="mdi-close" size="22px" /></button>
      </header>
      <div class="aito-wallet__body">
      <div v-if="walletError" class="aito-wallet__notice aito-wallet__notice--error" role="alert">{{ walletError }}</div>
      <div v-if="paymentNotice" class="aito-wallet__notice row items-center no-wrap" role="status"><span class="col">{{ paymentNotice }}</span><q-btn flat round dense icon="mdi-close" aria-label="Fechar aviso de pagamento" @click="paymentNotice = ''" /></div>
      <div v-if="!promotionDismissed && (status?.firstRechargeEligible || status?.firstRechargeBonusState === 'pending')" class="aito-wallet__notice row items-center no-wrap" role="status">
        <q-icon name="mdi-gift-outline" size="20px" class="q-mr-sm" />
        <span class="col">{{ status.firstRechargeEligible ? 'Ganhe mais 25.000 AitoTokens na primeira recarga confirmada.' : 'Seu bônus de 25.000 AitoTokens da primeira recarga está reservado e será creditado automaticamente.' }}</span>
        <q-btn flat round dense icon="mdi-close" aria-label="Fechar aviso do bônus" @click="promotionDismissed = true" />
      </div>
      <section v-if="adminMode" class="aito-wallet__summary" aria-label="Saldo da plataforma">
        <div><strong>Saldo da plataforma</strong><span>Uso administrativo cobrado pelo custo do provedor.</span></div>
        <router-link class="aito-wallet__action" to="/admin"><q-icon name="mdi-shield-account-outline" size="18px" /> Aito Admin</router-link>
      </section>
      <template v-else>
      <label v-if="wallets.length > 1" class="aito-wallet__chooser">Carteira
        <select :value="walletId" :disabled="walletLoading || checkoutBusy || couponBusy" @change="state.selectWallet($event.target.value)">
          <option v-for="wallet in wallets" :key="wallet.id" :value="wallet.id">{{ wallet.label }}</option>
        </select>
      </label>
      <p v-if="status?.reconcilingUsdCents > 0" class="aito-wallet__notice" role="status">{{ usd(status.reconcilingUsdCents) }} em conciliação</p>
      <section class="aito-wallet__section" aria-labelledby="aito-wallet-recharge">
        <h3 id="aito-wallet-recharge">Recarregar</h3>
        <div v-if="status?.checkoutConfigured === false" class="aito-wallet__notice">{{ status.checkoutState === 'missing_exchange_rate' ? 'A recarga aguarda uma cotação atualizada.' : 'A recarga aguarda a configuração da InfinitePay.' }}</div>
        <div class="aito-wallet__plans" role="group" aria-label="Pacotes de recarga">
          <button v-for="plan in plans" :key="plan.usdCents" type="button" :class="`aito-wallet__plan--${plan.display.tone}`"
            :aria-pressed="selected?.usdCents === plan.usdCents" :disabled="status?.checkoutConfigured === false || checkoutBusy || couponBusy" @click="selectedAmount = plan.usdCents">
            <span class="aito-wallet__usage"><span>{{ plan.display.usage }}</span><q-icon :name="selected?.usdCents === plan.usdCents ? 'mdi-check-circle' : 'mdi-circle-outline'" aria-hidden="true" /></span>
            <strong v-if="plan.display.totalTokens" class="aito-wallet__plan-total">{{ aitoTokens(plan.display.totalTokens) }}<small>AitoTokens no total</small></strong>
            <span class="aito-wallet__plan-price"><small>Total a pagar</small>{{ brl(plan.brlCents) }}</span>
            <span v-if="plan.display.bonusTokens" class="aito-wallet__bonus">{{ aitoTokens(plan.display.bonusTokens) }} de bônus incluídos</span>
            <small>{{ usd(plan.usdCents) }}</small>
          </button>
        </div>
        <div v-if="selected && state.signedIn.value" class="aito-wallet__coupon">
          <strong><q-icon name="mdi-ticket-percent-outline" size="20px" /> Cupom de afiliado</strong>
          <form class="aito-wallet__coupon-form" @submit.prevent="validateCoupon">
            <input v-model.trim="couponDraft" type="text" maxlength="32" placeholder="Código do cupom" aria-label="Código do cupom" autocomplete="off" :disabled="checkoutBusy || couponBusy" @input="editCoupon" />
            <button type="submit" :disabled="!normalizedCoupon || couponBusy || checkoutBusy">Aplicar</button>
          </form>
          <p v-if="couponError" class="aito-wallet__notice aito-wallet__notice--error" role="alert">{{ couponError }}</p>
          <p v-if="effectiveQuote" class="aito-wallet__notice" role="status">Cupom {{ effectiveQuote.couponCode }} aplicado.</p>
          <p v-if="couponMessage" role="status">{{ couponMessage }}</p>
          <div class="aito-wallet__coupon-options">
            <button v-if="effectiveQuote && couponSaved !== effectiveQuote.couponCode" type="button" :disabled="couponBusy || checkoutBusy" @click="saveCoupon(effectiveQuote.couponCode)">Salvar para próximas recargas</button>
            <span v-if="couponSaved && couponSaved === normalizedCoupon"><q-icon name="mdi-check-circle-outline" /> Salvo na conta</span>
            <button v-if="couponDraft || couponSaved" type="button" :disabled="checkoutBusy || couponBusy" @click="removeCoupon">Remover cupom</button>
          </div>
        </div>
        <div v-if="pending" ref="pendingPanel" class="aito-wallet__pending">
          <div><strong>Checkout de {{ usd(pending.usdCents) }}</strong><span>{{ brl(pending.brlCents) }} neste pedido. O saldo aparece após a confirmação.</span></div>
          <div><a class="aito-wallet__action" :href="pending.url" target="_blank" rel="noopener noreferrer">Abrir InfinitePay <q-icon name="mdi-arrow-top-right" size="17px" /></a><button type="button" :disabled="Boolean(paymentBusy)" @click="state.checkPayment(pending)">{{ paymentBusy ? 'Verificando…' : 'Já paguei' }}</button></div>
        </div>
      </section>
      </template>
      </div>
      <footer v-if="!adminMode && selected" class="aito-wallet__checkout">
        <div class="aito-wallet__total" aria-live="polite"><span>Total <q-badge v-if="effectiveQuote?.discountCents > 0" class="aito-wallet__discount">5% off</q-badge></span><div><s v-if="effectiveQuote?.discountCents > 0">{{ brl(effectiveQuote.originalBrlCents) }}</s> <strong>{{ brl(checkoutTotal) }}</strong></div></div>
        <button type="button" class="aito-wallet__action" :aria-busy="checkoutBusy || loadingCouponPreference" :disabled="checkoutBusy || loadingCouponPreference || couponBusy || couponNeedsValidation || walletLoading || status?.checkoutConfigured === false" @click="createCheckout"><q-spinner v-if="checkoutBusy || loadingCouponPreference" size="18px" /><q-icon v-else name="mdi-credit-card-outline" size="19px" />{{ checkoutBusy ? 'Preparando…' : loadingCouponPreference ? 'Verificando cupom…' : 'Gerar pagamento' }}</button>
      </footer>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.aito-wallet { width: min(630px, calc(100vw - 2rem)); max-width: 100% !important; max-height: calc(100dvh - 2rem); padding: 17px; overflow: auto; border: 1px solid var(--aito-ai-line); border-radius: 17px; color: var(--aito-ai-text); background: var(--aito-ai-surface); font-family: var(--aito-ai-font); }
.aito-wallet button, .aito-wallet select { font: inherit; }
.aito-wallet button:focus-visible, .aito-wallet a:focus-visible { outline: 2px solid var(--aito-ai-accent); outline-offset: 2px; }
.aito-wallet__header { display: flex; align-items: center; gap: 8px; }
.aito-wallet__header h2 { flex: 1; margin: 0; font-size: 1.23rem; font-weight: 750; line-height: 1.2; }
.aito-wallet__icon { display: grid; width: 34px; height: 34px; padding: 0; place-items: center; border: 0; border-radius: 8px; color: var(--aito-ai-muted); background: transparent; cursor: pointer; }
.aito-wallet__icon:hover { color: var(--aito-ai-text); background: var(--aito-ai-raised); }
.aito-wallet__summary { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 8px; margin-top: 9px; padding: 8px 10px; border: 1px solid var(--aito-ai-gold-line); border-radius: 10px; background: var(--aito-ai-gold-soft); }
.aito-wallet__summary > div, .aito-wallet__chooser { display: grid; gap: 4px; color: var(--aito-ai-muted); font-size: .77rem; }
.aito-wallet__summary strong { color: var(--aito-ai-gold); font-size: 1.12rem; line-height: 1.2; }
.aito-wallet__chooser { margin-top: 12px; }
.aito-wallet__chooser select { max-width: 100%; min-height: 40px; padding: 4px 8px; border: 1px solid var(--aito-ai-line); border-radius: 7px; color: var(--aito-ai-text); background: var(--aito-ai-raised); }
.aito-wallet__section { margin-top: 13px; }
.aito-wallet__section h3 { margin: 0 0 7px; color: var(--aito-ai-text); font-size: .94rem; font-weight: 720; line-height: 1.25; }
.aito-wallet__section p { margin: 0; color: var(--aito-ai-muted); font-size: .8rem; }
.aito-wallet__plans { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.aito-wallet__plans button { display: grid; gap: 4px; min-width: 0; padding: 9px 6px; border: 1px solid var(--aito-ai-line); border-radius: 8px; color: var(--aito-ai-text); background: var(--aito-ai-panel); text-align: left; cursor: pointer; }
.aito-wallet__plans button[aria-pressed=true] { border-color: var(--aito-ai-gold); background: var(--aito-ai-gold-soft); }
.aito-wallet__plans strong { display: flex; justify-content: space-between; align-items: center; gap: 3px; color: var(--aito-ai-gold); font-size: .91rem; }
.aito-wallet__plans button { --package-tone: #bc8a39; border-top: 3px solid var(--package-tone); }
.aito-wallet__plans .aito-wallet__plan--jade { --package-tone: #45a68d; }
.aito-wallet__plans .aito-wallet__plan--lavender { --package-tone: #9e7ccc; }
.aito-wallet__plans .aito-wallet__plan--azure { --package-tone: #5497c8; }
.aito-wallet__plans .aito-wallet__plan--rose { --package-tone: #cc748d; }
.aito-wallet__plans .aito-wallet__plan--amber { --package-tone: #cf912c; }
html[data-aito-ia-theme='dark'] .aito-wallet__plans button { --package-tone: var(--aito-ai-line); }
.aito-wallet__usage { display: flex; justify-content: space-between; align-items: center; gap: 4px; }
.aito-wallet__usage span { padding: 2px 5px; background: color-mix(in srgb, var(--package-tone) 22%, var(--aito-ai-panel)); border-radius: 5px; font-weight: 700; }
.aito-wallet__usage .q-icon { color: var(--aito-ai-gold); }
.aito-wallet__plans .aito-wallet__plan-total { display: grid; gap: 0; color: var(--aito-ai-text); font-size: clamp(1.12rem, 3.5vw, 1.5rem); line-height: 1.2; letter-spacing: -.035em; }
.aito-wallet__plans .aito-wallet__plan-price { display: grid; gap: 0; color: var(--aito-ai-gold); font-size: 1.05rem; font-weight: 750; }
.aito-wallet__plans .aito-wallet__plan-total small,.aito-wallet__plans .aito-wallet__plan-price small { letter-spacing: normal; font-size: .69rem; font-weight: 550; }
.aito-wallet__plans .aito-wallet__bonus { width: fit-content; padding: 2px 5px; border-radius: 5px; color: var(--aito-ai-on-accent); background: var(--aito-ai-gold-gradient); font-size: .66rem; font-weight: 750; }
.aito-wallet__plans span { font-size: .8rem; }
.aito-wallet__plans small { color: var(--aito-ai-muted); font-size: .64rem; overflow-wrap: anywhere; }
.aito-wallet__checkout { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 8px 0; color: var(--aito-ai-muted); font-size: .77rem; }
.aito-wallet__checkout strong { color: var(--aito-ai-gold); font-size: 1rem; margin-left: 4px; }
.aito-wallet__checkout .aito-wallet__action { min-height: 42px; padding-inline: 13px; }
.aito-wallet__coupon { display: grid; gap: 7px; margin-top: 12px; padding: 12px; border: 1px solid var(--aito-ai-line); border-radius: 12px; background: var(--aito-ai-panel); }
.aito-wallet__coupon > strong { display: flex; gap: 7px; align-items: center; color: var(--aito-ai-accent); }
.aito-wallet__coupon > span, .aito-wallet__coupon p { font-size: .78rem; color: var(--aito-ai-muted); }
.aito-wallet__coupon .aito-wallet__notice--error { color: var(--aito-ai-error); }
.aito-wallet__coupon-form { display: flex; gap: 7px; }
.aito-wallet__coupon-form input { flex: 1; min-width: 0; border: 1px solid var(--aito-ai-line); border-radius: 9px; padding: 10px; color: var(--aito-ai-text); background: var(--aito-ai-bg); text-transform: uppercase; }
.aito-wallet__coupon-form button, .aito-wallet__coupon-options button { border: 1px solid var(--aito-ai-line); border-radius: 9px; color: var(--aito-ai-accent); background: var(--aito-ai-raised); padding: 7px 10px; cursor: pointer; font-weight: 650; }
.aito-wallet__coupon-options { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: .76rem; color: var(--aito-ai-accent); }
.aito-wallet__action { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-height: 35px; padding: 5px 9px; border: 0; border-radius: 7px; color: var(--aito-ai-ink); background: var(--aito-ai-gold-gradient); font-size: .78rem !important; font-weight: 720 !important; cursor: pointer; text-decoration: none; }
.aito-wallet__pending { display: grid; gap: 6px; padding: 9px; border: 1px solid var(--aito-ai-gold-line); border-radius: 8px; background: var(--aito-ai-gold-soft); font-size: .77rem; }
.aito-wallet__pending > div { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
.aito-wallet__pending span { color: var(--aito-ai-muted); }
.aito-wallet__pending button:not(.aito-wallet__action), .aito-wallet__history button, .aito-wallet__pager button { padding: 4px 5px; border: 0; color: var(--aito-ai-accent); background: transparent; font-size: .74rem; cursor: pointer; text-decoration: underline; }
.aito-wallet button:disabled { opacity: .55; cursor: default; }
.aito-wallet__history { margin: 0; padding: 0; list-style: none; }
.aito-wallet__history li { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; padding: 6px 0; border-top: 1px solid var(--aito-ai-line); font-size: .74rem; }
.aito-wallet__history li > div { display: grid; flex: 1; gap: 2px; }
.aito-wallet__history small { color: var(--aito-ai-muted); }
.aito-wallet__history a { color: var(--aito-ai-accent); }
.aito-wallet__notice { margin-top: 7px; padding: 6px 9px; border-radius: 6px; color: var(--aito-ai-gold); background: var(--aito-ai-gold-soft); font-size: .75rem; }
.aito-wallet__notice--error { color: var(--aito-ai-error); background: var(--aito-ai-error-soft); }
.aito-wallet__pager { display: flex; gap: 9px; justify-content: flex-end; }
.aito-wallet { display: flex; flex-direction: column; padding: 0; overflow: hidden !important; background: var(--aito-ai-surface); background-image: radial-gradient(ellipse at 0 0, var(--aito-ai-accent-soft), transparent 75%); box-shadow: 0 22px 70px var(--aito-ai-shadow), inset 0 1px 1px #ffffff70; backdrop-filter: blur(22px); border-radius: 24px; }
.aito-wallet__header { flex: none; padding: 16px 18px; border-bottom: 1px solid var(--aito-ai-line); }
.aito-wallet__body { min-height: 0; flex: 1 1 auto; overflow-y: auto; overscroll-behavior: contain; padding: 0 16px 18px; }
.aito-wallet__plans { gap: 9px; }
.aito-wallet__plans button, .aito-wallet__plans button:is([class*='--']) { --package-tone: var(--aito-ai-accent-strong); border-radius: 14px; padding: 11px 9px; background: linear-gradient(145deg, var(--aito-ai-panel), var(--aito-ai-accent-soft)); box-shadow: inset 0 1px 1px #ffffff50, 0 4px 10px var(--aito-ai-shadow); }
.aito-wallet__plans button:nth-child(even) { --package-tone: var(--aito-ai-purple); background: linear-gradient(145deg, var(--aito-ai-panel), var(--aito-ai-purple-soft)); }
.aito-wallet__plans button[aria-pressed=true] { border-color: var(--aito-ai-accent-strong); box-shadow: inset 0 0 0 1px var(--aito-ai-accent-strong), 0 4px 12px var(--aito-ai-shadow); background: linear-gradient(145deg, var(--aito-ai-panel), var(--aito-ai-accent-soft)); }
.aito-wallet__plans strong, .aito-wallet__usage .q-icon, .aito-wallet__plans .aito-wallet__plan-price, .aito-wallet__summary strong { color: var(--aito-ai-accent); }
.aito-wallet__plans .aito-wallet__bonus, .aito-wallet__action { background: var(--aito-ai-gradient); color: var(--aito-ai-on-accent); border-radius: 12px; box-shadow: inset 0 1px 1px #ffffff70, 0 4px 9px var(--aito-ai-shadow); }
.aito-wallet__summary, .aito-wallet__pending { border-color: var(--aito-ai-line); background: var(--aito-ai-accent-soft); }
.aito-wallet__notice:not(.aito-wallet__notice--error) { color: var(--aito-ai-accent); background: var(--aito-ai-accent-soft); }
.aito-wallet__checkout { flex: none; margin: 0; padding: 12px 16px max(12px, env(safe-area-inset-bottom)); border-top: 1px solid var(--aito-ai-line); background: linear-gradient(130deg, var(--aito-ai-panel), var(--aito-ai-accent-soft)); box-shadow: 0 -5px 20px var(--aito-ai-shadow); }
.aito-wallet__total { display: grid; gap: 2px; }
.aito-wallet__total > span { display: flex; align-items: center; gap: 6px; }
.aito-wallet__total strong { color: var(--aito-ai-accent); font-size: clamp(1rem, 4vw, 1.3rem); white-space: nowrap; }
.aito-wallet__total s { font-size: .75rem; white-space: nowrap; }
.aito-wallet__discount { background: var(--aito-ai-purple-soft); color: var(--aito-ai-purple); border: 1px solid var(--aito-ai-purple-line); font-weight: 750; }
.aito-wallet__checkout .aito-wallet__action { flex: none; min-height: 46px; padding: 8px 12px; }
@media (max-width: 599px) { .aito-wallet { width: 100vw; height: 100dvh; max-height: 100dvh !important; border-radius: 0; border: 0; } .aito-wallet__header { padding: max(12px, env(safe-area-inset-top)) 12px 12px; } .aito-wallet__body { padding-inline: 12px; } .aito-wallet__plans { grid-template-columns: repeat(2, minmax(0, 1fr)); } .aito-wallet__checkout { padding-inline: 12px; } }
</style>
