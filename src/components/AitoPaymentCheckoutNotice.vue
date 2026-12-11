<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { fabInstagram } from '@quasar/extras/fontawesome-v6'
import { navigateToPaymentCheckout } from '../services/paymentCheckoutNotice.js'
import portraitRetro from '../assets/payment-notice/samuel-1.webp'
import portraitIllustrated from '../assets/payment-notice/samuel-2.webp'
import portraitFigure from '../assets/payment-notice/samuel-3.webp'
import portraitStudio from '../assets/payment-notice/samuel-4.webp'
import portraitCaricature from '../assets/payment-notice/samuel-5.webp'

const props = defineProps({ checkout: { type: Object, required: true } })
const emit = defineEmits(['dismiss'])
const portraits = [portraitRetro, portraitIllustrated, portraitFigure, portraitStudio, portraitCaricature]
const avatar = ref(0)
const pending = ref(true)
let avatarTimer
let navigationTimer

function stopNavigation() {
  pending.value = false
  clearTimeout(navigationTimer)
}

function start() {
  avatarTimer = setInterval(() => { avatar.value = (avatar.value + 1) % portraits.length }, 2000)
  if (!pending.value) return
  navigationTimer = setTimeout(() => {
    pending.value = false
    navigateToPaymentCheckout(props.checkout.url)
  }, 6000)
}

function dismiss() {
  stopNavigation()
  emit('dismiss', props.checkout.id)
}

onBeforeUnmount(() => {
  clearInterval(avatarTimer)
  clearTimeout(navigationTimer)
})
</script>

<template>
  <q-dialog :model-value="true" aria-labelledby="aito-payment-title" @show="start"
    @update:model-value="value => { if (!value) dismiss() }">
    <q-card class="payment-notice">
      <div class="payment-notice__content">
        <header class="payment-notice__header">
          <span><q-icon name="mdi-shield-lock-outline" size="19px" /> InfinitePay</span>
          <q-btn flat round dense icon="mdi-close" aria-label="Fechar aviso de pagamento" @click="dismiss" />
        </header>
        <div class="payment-notice__avatar" role="img" aria-label="Avatar ilustrado de Samuel Victor">
          <img v-for="(portrait, index) in portraits" :key="portrait" :src="portrait" :class="{ 'is-visible': avatar === index }"
            alt="" width="132" height="132" decoding="async" />
        </div>
        <h2 id="aito-payment-title">Seu checkout está pronto</h2>
        <p>O pagamento pode aparecer em nome de <strong>Samuel Victor</strong>, responsável pela Aito.</p>
        <div class="payment-notice__identity">
          <small>CNPJ</small>
          <span>59.905.708 SAMUEL VICTOR OLIVEIRA LIMA</span>
        </div>
        <div class="payment-notice__contacts">
          <a href="mailto:samuelvictor@aitosoftwares.com" @click="stopNavigation"><q-icon name="mdi-email-outline" aria-hidden="true" /> samuelvictor@aitosoftwares.com</a>
          <a href="https://www.instagram.com/samuelvictorol" target="_blank" rel="noopener noreferrer" @click="stopNavigation"><q-icon :name="fabInstagram" aria-hidden="true" /> @samuelvictorol</a>
        </div>
        <p class="payment-notice__status" role="status">
          <q-spinner v-if="pending" size="16px" />
          {{ pending ? 'Em instantes, você será redirecionado ao ambiente seguro de pagamento da InfinitePay.' : 'Você pode acessar o ambiente seguro da InfinitePay pelo botão abaixo.' }}
        </p>
      </div>
      <footer class="payment-notice__footer">
        <span>Não abriu automaticamente?</span>
        <q-btn :href="checkout.url" target="_blank" rel="noopener noreferrer" unelevated no-caps label="Abrir em nova guia"
          icon-right="mdi-open-in-new" @click="stopNavigation" />
      </footer>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.payment-notice {
  --notice-ink: #17362c;
  --notice-surface: #f6fbf8;
  --notice-muted: #436157;
  --notice-line: #bbd9cc;
  display: flex;
  flex-direction: column;
  width: min(510px, 100%);
  max-height: calc(100dvh - 36px);
  overflow: hidden;
  border-radius: 23px;
  background: var(--notice-surface);
  color: var(--notice-ink);
}
.payment-notice__content {
  min-height: 0;
  overflow: auto;
  padding: clamp(16px, 4vw, 24px);
  text-align: center;
  background: radial-gradient(ellipse at 50% 0%, #c5efdb 0%, transparent 62%), var(--notice-surface);
}
.payment-notice__header, .payment-notice__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.payment-notice__header span {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #185a43;
  font-size: .88rem;
  font-weight: 750;
}
.payment-notice__avatar {
  position: relative;
  width: clamp(90px, 18vh, 132px);
  aspect-ratio: 1;
  margin: 3px auto 14px;
  overflow: hidden;
  border: 3px solid white;
  border-radius: 50%;
  background: #c0e1a6;
  box-shadow: 0 6px 21px #0a40262a;
}
.payment-notice__avatar img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 220ms ease;
}
.payment-notice__avatar .is-visible { opacity: 1; z-index: 1; }
.payment-notice h2 {
  margin: 0;
  font-size: clamp(1.35rem, 5.7vw, 1.9rem);
  font-weight: 780;
  line-height: 1.15;
}
.payment-notice p { margin: 8px auto 0; max-width: 33ch; line-height: 1.45; color: var(--notice-muted); }
.payment-notice__identity {
  display: grid;
  gap: 1px;
  margin: 13px auto;
  padding: 8px 10px;
  border: 1px solid var(--notice-line);
  border-radius: 12px;
  background: #ffffff76;
  font-size: .80rem;
  font-weight: 650;
}
.payment-notice__identity small { color: var(--notice-muted); font-size: .72rem; }
.payment-notice__contacts { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 14px; }
.payment-notice__contacts a {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  padding-block: 5px;
  color: #07553e;
  font-size: .88rem;
  font-weight: 730;
  overflow-wrap: anywhere;
}
.payment-notice__contacts .q-icon { flex: none; }
.payment-notice .payment-notice__status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 13px;
  font-size: .83rem;
}
.payment-notice__status .q-spinner { flex: none; }
.payment-notice__footer {
  flex: none;
  flex-wrap: wrap;
  border-top: 1px solid var(--notice-line);
  padding: 11px clamp(14px, 4vw, 22px) max(11px, env(safe-area-inset-bottom));
  background: var(--notice-surface);
}
.payment-notice__footer span { color: var(--notice-muted); font-size: .83rem; }
.payment-notice__footer .q-btn { min-height: 42px; border-radius: 11px; background: #155441; color: white; font-weight: 700; }
@media (max-width: 430px) {
  .payment-notice__footer { display: grid; justify-content: stretch; text-align: center; }
}
@media (prefers-reduced-motion: reduce) {
  .payment-notice__avatar img { transition: none; }
}
</style>
