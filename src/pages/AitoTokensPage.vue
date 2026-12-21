<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { usePublicAccount } from 'src/composables/usePublicAccount'
import { api } from 'boot/axios'
import AuthDialog from 'components/AuthDialog.vue'
import AitoIAWallet from 'components/AitoIAWallet.vue'
import AitoModelPricing from 'components/AitoModelPricing.vue'
import LandingVideoMonitor from 'components/landing3d/LandingVideoMonitor.vue'
import { aitoTokens, brl, usd, useAitoIA } from 'src/composables/useAitoIA'
import { aitoTokenPackagePresentation } from 'src/services/aitoTokenPackagePresentation'
import { vViewPlans } from 'src/directives/viewPlans'
import { publicPages } from 'src/data/publicPagesSeo'
import 'src/css/aitoia-theme.css'

const contact = 'https://wa.me/5561982637685?text=Ol%C3%A1%21%20Quero%20conectar%20meu%20projeto%20ao%20AitoTokens.'

const route = useRoute()
const accountPath = usePublicAccount()
const wallet = useAitoIA({ chatHistory: false })
const offers = ref(null)
const offerError = ref(false)
const authOpen = ref(false)
const walletOpen = ref(false)
const requestedPackage = ref(null)
const packAmounts = [500, 1000, 1500, 2500, 5000, 10000]
const packs = computed(() => (offers.value?.plans || packAmounts.map(usdCents => ({ usdCents })))
  .map(pack => ({ ...pack, ...aitoTokenPackagePresentation(pack) })))
const checkoutPack = computed(() => packs.value.find(pack => pack.usdCents === requestedPackage.value) || packs.value[0])
const linkedCoupon = computed(() => typeof route.query.cupom === 'string' ? route.query.cupom.trim().slice(0, 32) : '')
const returnPath = computed(() => {
  const query = new URLSearchParams()
  if (requestedPackage.value) query.set('pacote', requestedPackage.value)
  if (linkedCoupon.value) query.set('cupom', linkedCoupon.value)
  return '/aitotokens' + (query.size ? '?' + query : '')
})

async function loadOffers() {
  offerError.value = false
  try { offers.value = (await api.get('/aitoia/packages')).data.data }
  catch { offerError.value = true }
}

function openWallet() {
  walletOpen.value = true
  wallet.refreshStatus()
}

function buy(pack) {
  requestedPackage.value = pack.usdCents
  if (wallet.signedIn.value) openWallet()
  else authOpen.value = true
}

async function authenticated() {
  await wallet.syncSession()
  if (wallet.signedIn.value) openWallet()
}

onMounted(() => {
  loadOffers()
  const selected = Number(route.query.pacote)
  if (!packAmounts.includes(selected)) return
  requestedPackage.value = selected
  let opened = false
  watch(wallet.accountId, id => {
    if (!id || opened) return
    opened = true
    openWallet()
  }, { immediate: true })
})
const steps = [
  { icon: 'mdi-wallet-outline', title: 'Escolha sua recarga', text: 'Compare os pacotes pelo total de AitoTokens e pelo preço em reais. O total já inclui o bônus indicado no card.' },
  { icon: 'mdi-check-circle-outline', title: 'Confira o crédito', text: 'Após a confirmação do pagamento pela InfinitePay, abra a carteira para ver o saldo atualizado e o registro da recarga.' },
  { icon: 'mdi-movie-open-outline', title: 'Use na sua próxima criação', text: 'Faça uma pergunta no Chat, gere uma peça no Estúdio de Marketing ou consulte o custo de uma cena no Estúdio de Vídeo.' },
]
const questions = publicPages['/aitotokens'].faq

</script>

<template>
  <main class="tokens-landing">
    <header class="tokens-landing__nav">
      <router-link to="/links" class="tokens-landing__brand" aria-label="Página inicial da AitoSoftwares">
        <img src="/aito-logo-restored.png" alt="" width="34" height="34" />
        <strong>AitoSoftwares</strong>
      </router-link>
      <a href="#pacotes">Pacotes</a>
      <a href="#precos-modelos">Preços dos modelos</a>
      <router-link :to="accountPath || '/app'">{{ accountPath ? 'Minha conta' : 'Área do cliente' }} <q-icon name="mdi-arrow-top-right" /></router-link>
    </header>

    <section id="apresentacao" class="tokens-landing__hero" aria-labelledby="aitotokens-title">
      <div class="tokens-landing__intro">
        <p class="tokens-landing__tag">Créditos de IA</p>
        <h1 id="aitotokens-title">Aito<span>Tokens</span></h1>
        <p class="tokens-landing__lead">Um saldo pré-pago para conversar, criar imagens e produzir vídeos com IA.</p>
        <p>Use AitoTokens no Chat IA, no AitoCodex para programar com o Codex sem assinatura, nos estúdios de Vídeo e Marketing e nos agentes de IA das Soluções para WhatsApp Desktop. Recarregue em reais conforme o uso.</p>
        <div class="tokens-landing__actions">
          <a class="tokens-landing__button" href="#pacotes">Ver pacotes <q-icon name="mdi-arrow-down" /></a>
          <router-link class="tokens-landing__link" to="/chat">Abrir Chat IA <q-icon name="mdi-message-text-outline" /></router-link>
          <router-link class="tokens-landing__link" :to="{ name: 'aito-ia-video-studio' }">Estúdio de vídeo <q-icon name="mdi-movie-open-play-outline" /></router-link>
          <router-link class="tokens-landing__link" to="/marketing-studio">Estúdio de Marketing <q-icon name="mdi-image-multiple-outline" /></router-link>
          <router-link class="tokens-landing__link" to="/afiliados">Programa de afiliados <q-icon name="mdi-account-star-outline" /></router-link>
          <a class="tokens-landing__link" :href="contact" target="_blank" rel="noopener noreferrer">Conectar meu projeto <q-icon name="mdi-arrow-top-right" /></a>
        </div>
      </div>
      <figure class="tokens-landing__visual">
        <LandingVideoMonitor :video="null" video-slot="aitotokens-presentation" title="Apresentação dos AitoTokens" eyebrow="AITOTOKENS" headline="Um saldo para criar com IA." description="Converse, crie imagens e produza vídeos." />
        <figcaption><q-icon name="mdi-swap-horizontal" /> Saldo em dólares · recarga em reais</figcaption>
      </figure>
    </section>

    <section id="pacotes" class="tokens-landing__section tokens-landing__packs" aria-labelledby="tokens-pack-title">
      <div>
        <h2 id="tokens-pack-title">Pacotes de recarga</h2>
        <p><strong>Primeira recarga?</strong> Receba 25.000 AitoTokens extras na primeira recarga elegível confirmada, além do bônus indicado no pacote.</p>
        <p v-if="offerError" role="status">Não foi possível consultar a cotação. <button class="tokens-landing__retry" type="button" @click="loadOffers">Tentar novamente</button></p>
        <p v-else-if="offers?.checkoutConfigured === false" role="status">O checkout de recargas está temporariamente indisponível.</p>
      </div>
      <ul v-view-plans="offers?.plans?.length && !authOpen && !walletOpen" class="tokens-landing__pack-grid" aria-describedby="tokens-pack-title">
        <li v-for="pack in packs" :key="pack.usdCents" :class="[`tokens-landing__pack--${pack.tone}`, { 'is-selected': checkoutPack?.usdCents === pack.usdCents }]">
          <span class="tokens-landing__usage">{{ pack.usage }}</span>
          <template v-if="pack.totalTokens">
            <p class="tokens-landing__amount"><strong>{{ aitoTokens(pack.totalTokens) }}</strong> AitoTokens no total</p>
            <span v-if="pack.bonusTokens" class="tokens-landing__bonus"><q-icon name="mdi-gift-outline" aria-hidden="true" /> {{ aitoTokens(pack.bonusTokens) }} de bônus incluídos</span>
          </template>
          <p v-else class="tokens-landing__total">{{ offerError ? 'Total de créditos indisponível' : 'Consultando total de créditos…' }}</p>
          <p v-if="Number.isFinite(pack.brlCents)" class="tokens-landing__price"><small>Total a pagar</small>{{ brl(pack.brlCents) }}</p>
          <small class="tokens-landing__dollar">{{ usd(pack.usdCents) }} de recarga</small>
          <button type="button" class="tokens-landing__buy" :aria-pressed="checkoutPack?.usdCents === pack.usdCents" @click="requestedPackage = pack.usdCents">{{ checkoutPack?.usdCents === pack.usdCents ? 'Selecionado' : 'Selecionar pacote' }} <q-icon :name="checkoutPack?.usdCents === pack.usdCents ? 'mdi-check-circle' : 'mdi-circle-outline'" /></button>
        </li>
      </ul>
    </section>

    <AitoModelPricing class="tokens-landing__section" />
    <section class="tokens-landing__section" aria-labelledby="tokens-flow-title">
      <h2 id="tokens-flow-title">Como funciona</h2>
      <div class="tokens-landing__steps">
        <article v-for="step in steps" :key="step.title" class="tokens-landing__card">
          <q-icon :name="step.icon" class="tokens-landing__icon" aria-hidden="true" />
          <h3>{{ step.title }}</h3>
          <p>{{ step.text }}</p>
        </article>
      </div>
    </section>

    <section class="tokens-landing__section tokens-landing__faq" aria-labelledby="tokens-faq-title">
      <h2 id="tokens-faq-title">Dúvidas frequentes</h2>
      <div>
        <details v-for="{ question, answer } in questions" :key="question">
          <summary>{{ question }}</summary>
          <p>{{ answer }}</p>
        </details>
      </div>
    </section>
    <footer class="tokens-landing__footer">
      <router-link to="/links">AitoSoftwares</router-link>
      <router-link to="/politica-privacidade">Privacidade</router-link>
      <router-link to="/termos-servico">Termos de serviço</router-link>
    </footer>
    <aside v-if="checkoutPack && !authOpen && !walletOpen" class="tokens-landing__checkout" aria-label="Checkout da recarga">
      <div aria-live="polite"><strong>{{ checkoutPack.usage }} <template v-if="Number.isFinite(checkoutPack.brlCents)">· {{ brl(checkoutPack.brlCents) }}</template></strong><small v-if="linkedCoupon">Cupom no checkout: {{ linkedCoupon }}</small></div>
      <button type="button" :disabled="offers?.checkoutConfigured === false" @click="buy(checkoutPack)"><q-icon name="mdi-credit-card-outline" /> Ir ao checkout</button>
    </aside>
    <AuthDialog v-if="authOpen" v-model="authOpen" initial-mode="login" :return-path="returnPath" :show-project-login="false" @authenticated="authenticated" />
    <AitoIAWallet v-if="walletOpen" v-model="walletOpen" :state="wallet" :initial-package="requestedPackage" />
  </main>
</template>

<style scoped>
.tokens-landing {
  --gold: #125b4c;
  --ink: #112f2a;
  --muted: #4c6863;
  --line: #b8d8d0;
  --button: linear-gradient(120deg, #c3f3e3, #7ad9bc);
  min-height: 100svh;
  color: var(--ink);
  background: radial-gradient(ellipse at 88% 3%, #d5c6f2 0%, transparent 27rem), linear-gradient(180deg, #ddf7ef, #f7fdfb 42%, #e3f6f0);
  color-scheme: light;
}
.tokens-landing a { color: inherit; }
.tokens-landing__nav, .tokens-landing__hero, .tokens-landing__section, .tokens-landing__footer { width: min(1130px, calc(100% - 3rem)); margin-inline: auto; }
.tokens-landing__nav, .tokens-landing__footer { display: flex; align-items: center; gap: clamp(.75rem, 3vw, 2rem); font-size: .9rem; }
.tokens-landing__nav { min-height: 70px; border-bottom: 1px solid var(--line); }
.tokens-landing__nav a, .tokens-landing__footer a { text-decoration: none; }
.tokens-landing__brand { display: inline-flex; align-items: center; gap: .5rem; margin-right: auto; }
.tokens-landing__brand img { object-fit: contain; }
.tokens-landing__nav a:hover, .tokens-landing__footer a:hover { color: var(--gold); text-decoration: underline; }
.tokens-landing__hero { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); grid-template-areas: "intro video"; align-items: center; gap: clamp(1.5rem, 5vw, 4rem); padding-block: clamp(2rem, 6vw, 5rem); }
.tokens-landing__intro { grid-area: intro; position: relative; z-index: 1; }
.tokens-landing__intro .tokens-landing__tag { color: var(--gold); font-size: .78rem; font-weight: 800; text-transform: uppercase; letter-spacing: .12em; }
.tokens-landing h1 { margin: .25rem 0 .8rem; font-family: 'Instrument Sans', 'Inter', system-ui, sans-serif; font-size: clamp(3.3rem, 9vw, 7.5rem); font-weight: 750; line-height: .95; letter-spacing: -.09em; }
.tokens-landing h1 span { color: var(--gold); }
.tokens-landing p { color: var(--muted); line-height: 1.6; }
.tokens-landing__intro .tokens-landing__lead { margin: 0 0 .5rem; color: var(--ink); font-size: clamp(1.3rem, 3vw, 2rem); font-weight: 650; line-height: 1.3; }
.tokens-landing__intro > p:not(.tokens-landing__tag) { max-width: 33rem; }
.tokens-landing__actions { display: flex; flex-wrap: wrap; align-items: center; gap: .7rem 1.3rem; margin-top: 1.5rem; }
.tokens-landing__button, .tokens-landing__link { display: inline-flex; align-items: center; justify-content: center; gap: .5rem; min-height: 46px; font-weight: 720; }
.tokens-landing__actions .tokens-landing__button { padding: .65rem 1rem; border: 1px solid #92cbbd; border-radius: 1rem; color: var(--ink); background: var(--button); text-decoration: none; }
.tokens-landing__actions .tokens-landing__button:hover { background: #9ce8d2; }
.tokens-landing__visual { grid-area: video; display: grid; gap: 1.1rem; place-items: center; margin: 0; padding: 1rem 0 0; background: radial-gradient(ellipse at 50% 45%, #b1eaddaa, transparent 72%); }
.tokens-landing__visual :deep(.video-monitor) { filter: drop-shadow(0 20px 25px #125b4c26); }
.tokens-landing__visual figcaption { position: relative; padding: .55rem .9rem; border: 1px solid var(--line); border-radius: 2rem; background: #e1f6ef; color: var(--gold); text-align: center; font-size: .85rem; }
.tokens-landing__section { padding-block: clamp(2rem, 6vw, 4rem); border-top: 1px solid var(--line); }
.tokens-landing h2 { margin: 0 0 1rem; font-size: clamp(1.65rem, 4vw, 2.8rem); font-weight: 700; line-height: 1.15; letter-spacing: -.035em; }
.tokens-landing__steps, .tokens-landing__pack-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }
.tokens-landing__card, .tokens-landing__pack-grid li { padding: clamp(1rem, 2.1vw, 1.5rem); border: 1px solid var(--line); border-radius: 1rem; background: #fff; }
.tokens-landing__card h3 { margin: .7rem 0 .35rem; font-size: 1.12rem; font-weight: 730; line-height: 1.25; }
.tokens-landing__card p { margin: 0; }
.tokens-landing__icon { color: var(--gold); font-size: 1.75rem; }
.tokens-landing__pack-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); list-style: none; margin: 1.4rem 0 0; padding: 0; }
.tokens-landing__pack-grid li {
  --pack-tint: #fcf0d7;
  --pack-stroke: #dfc99c;
  --pack-ink: #644417;
  display: grid;
  align-content: start;
  justify-items: start;
  grid-template-rows: min-content min-content min-content 1fr min-content min-content min-content;
  border-color: var(--pack-stroke);
  background: linear-gradient(145deg, var(--pack-tint), #fff 68%);
  box-shadow: 0 10px 24px #6b4b1910;
}
.tokens-landing__pack-grid .tokens-landing__pack--jade { --pack-tint: #e6f4e9; --pack-stroke: #b7d4bf; --pack-ink: #285338; }
.tokens-landing__pack-grid .tokens-landing__pack--lavender { --pack-tint: #f0eafd; --pack-stroke: #d3c5e8; --pack-ink: #4c396d; }
.tokens-landing__pack-grid .tokens-landing__pack--azure { --pack-tint: #e8f2fa; --pack-stroke: #b8cfe0; --pack-ink: #2d506e; }
.tokens-landing__pack-grid .tokens-landing__pack--rose { --pack-tint: #fbeceb; --pack-stroke: #e7c6c1; --pack-ink: #733d37; }
.tokens-landing__pack-grid .tokens-landing__pack--amber { --pack-tint: #e1f6ef; --pack-stroke: #92cbbd; --pack-ink: #125b4c; }
.tokens-landing__pack-grid > li[class] { --pack-tint: #e1f6ef; --pack-stroke: #92cbbd; --pack-ink: #125b4c; border-radius: 22px; background: linear-gradient(145deg, #ffffffee, var(--pack-tint)); box-shadow: inset 0 1px 1px #fff, 0 10px 24px #125b4c16; }
.tokens-landing__pack-grid > li:nth-child(even) { --pack-tint: #eee6fa; --pack-stroke: #cbb3e8; --pack-ink: #55357b; }
.tokens-landing__usage, .tokens-landing__bonus { display: inline-flex; align-items: center; gap: .35rem; width: fit-content; padding: .28rem .63rem; border-radius: 1rem; font-weight: 700; font-size: .79rem; line-height: 1.35; }
.tokens-landing__usage { margin-bottom: .75rem; border: 1px solid var(--pack-stroke); color: var(--pack-ink); background: var(--pack-tint); }
.tokens-landing__bonus { color: #154432; background: linear-gradient(120deg, #e5f6df, #c6ebd6); }
.tokens-landing__pack-grid .tokens-landing__amount { margin: 0 0 .6rem; font-size: 1rem; font-weight: 650; line-height: 1.25; color: var(--pack-ink); }
.tokens-landing__amount strong { display: block; color: var(--ink); font-size: clamp(1.95rem, 4vw, 3.2rem); font-weight: 800; line-height: 1.04; letter-spacing: -.06em; font-variant-numeric: tabular-nums; }
.tokens-landing__pack-grid .tokens-landing__total { margin: .42rem 0 .75rem; font-size: .86rem; }
.tokens-landing__pack-grid .tokens-landing__price { margin: .15rem 0 0; padding-top: .65rem; border-top: 1px solid var(--pack-stroke); color: var(--ink); font-size: clamp(1.4rem, 2.6vw, 1.9rem); font-weight: 750; line-height: 1.2; }
.tokens-landing__price small { display: block; margin-bottom: .2rem; color: var(--pack-ink); font-size: .76rem; font-weight: 600; }
.tokens-landing__dollar { margin-top: .2rem; color: var(--muted); font-size: .8rem; }
.tokens-landing__buy { display: flex; align-items: center; justify-content: space-between; gap: .3rem; width: 100%; min-height: 44px; margin-top: .8rem; padding: .55rem .75rem; border: 1px solid var(--pack-stroke); border-radius: .65rem; color: var(--pack-ink); background: var(--pack-tint); font: inherit; font-size: .86rem; font-weight: 750; cursor: pointer; }
.tokens-landing__buy:hover { border-color: var(--pack-ink); }
.tokens-landing__retry { color: var(--gold); background: transparent; border: 0; font: inherit; text-decoration: underline; cursor: pointer; }
.tokens-landing__faq { display: grid; grid-template-columns: 1fr 2fr; gap: 1.2rem; }
.tokens-landing details { padding: .85rem 0; border-bottom: 1px solid var(--line); }
.tokens-landing summary { cursor: pointer; font-weight: 680; line-height: 1.45; }
.tokens-landing details p { margin: .5rem 0 0; }
.tokens-landing__footer { padding-block: 1.2rem; color: var(--muted); border-top: 1px solid var(--line); flex-wrap: wrap; }
.tokens-landing :is(a, button, summary):focus-visible { outline: 2px solid var(--gold); outline-offset: 4px; }
@media (max-width: 720px) {
  .tokens-landing__hero { min-height: 0; grid-template-columns: minmax(0, 1fr); grid-template-areas: "video" "intro"; gap: 1rem; }
  .tokens-landing__steps, .tokens-landing__faq { grid-template-columns: 1fr; }
  .tokens-landing__pack-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 480px) {
  .tokens-landing__pack-grid { grid-template-columns: minmax(0, 1fr); }
  .tokens-landing__nav, .tokens-landing__hero, .tokens-landing__section, .tokens-landing__footer { width: calc(100% - 1.8rem); }
  .tokens-landing__nav { gap: .55rem; font-size: .8rem; }
}
.tokens-landing { padding-bottom:calc(90px + env(safe-area-inset-bottom, 0px)); }
.tokens-landing__pack-grid > li.is-selected { outline:2px solid var(--gold); }
.tokens-landing__faq > div { display:grid; gap:.65rem; }
.tokens-landing__faq details { padding:0 1rem; border:1px solid var(--line); border-radius:14px; background:#ffffffbf; }
.tokens-landing__faq summary { padding:1rem 0; }
.tokens-landing__faq details p { max-width:68ch; margin:0 0 1.1rem; }
.tokens-landing__checkout { position:fixed; z-index:20; bottom:calc(.55rem + env(safe-area-inset-bottom, 0px)); left:50%; transform:translateX(-50%); width:min(680px,calc(100% - 1.2rem)); display:flex; align-items:center; justify-content:space-between; gap:.6rem; padding:.55rem .75rem; border:1px solid #a4d8c9; border-radius:18px; background:#effbf6f5; box-shadow:0 5px 24px #153e3638; }
.tokens-landing__checkout div { display:grid; min-width:0; }
.tokens-landing__checkout small { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.tokens-landing__checkout button { flex:none; display:flex; gap:.45rem; align-items:center; min-height:44px; border:0; border-radius:12px; padding:.65rem .9rem; background:#125b4c; color:white; cursor:pointer; font-weight:700; }
.tokens-landing__checkout button:disabled { opacity:.55; }
</style>
