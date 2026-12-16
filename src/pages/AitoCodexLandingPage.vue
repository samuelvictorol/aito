<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import AitoCodexInstallDialog from 'components/AitoCodexInstallDialog.vue'
import AitoCodexDownloads from 'components/AitoCodexDownloads.vue'
import AitoCodexInstallVideo from 'components/AitoCodexInstallVideo.vue'
import { usePublicAccount } from 'src/composables/usePublicAccount'
import { api } from 'boot/axios'
import { codexProductPath } from 'src/services/aitoCodexInstall'
import { publicPages } from 'src/data/publicPagesSeo'

const product = publicPages[codexProductPath]
const accountPath = usePublicAccount()
const guide = ref(false)
const entryPrice = ref('')
const offersRequest = new AbortController()
const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const registration = { name: 'aito-ia', query: { auth: 'register' } }
onMounted(async () => {
  try {
    const { data } = await api.get('/aitoia/packages', { signal: offersRequest.signal })
    const plan = data?.data?.plans?.find(item => item.usdCents === 500)
    if (data?.data?.checkoutConfigured && Number.isFinite(plan?.brlCents) && plan.brlCents > 0) {
      entryPrice.value = reais.format(plan.brlCents / 100)
    }
  } catch { /* The USD package is still the price reference. */ }
})
onBeforeUnmount(() => offersRequest.abort())
const actions = [
  { icon: 'mdi-wallet-outline', title: 'Ver saldo e consumo', prompt: '@AitoIA consulte meu saldo', text: 'Confira seus créditos em dólar, real e AitoTokens.' },
  { icon: 'mdi-key-variant', title: 'Trocar a AitoKey', prompt: 'Configurar AitoKey', text: 'Se regenerar a chave no painel, abra esse atalho na Área de Trabalho e salve a nova chave na janela protegida.' },
  { icon: 'mdi-tune-variant', title: 'Escolher modelo e esforço', prompt: 'Seletor de modelos do Codex', text: 'Ajuste o modelo GPT e o nível de esforço conforme as opções disponíveis no app.' },
  { icon: 'mdi-update', title: 'Atualizar o plugin', prompt: '@AitoIA abra o atualizador', text: 'Confira a nova versão e confirme o download. A AitoKey continua salva no Windows.' },
]

</script>

<template>
  <main class="codex-landing">
    <header class="codex-top">
      <router-link to="/links" class="codex-brand"><img src="/aito-logo-restored.png" alt="" width="34" height="34" /> AitoSoftwares</router-link>
      <router-link :to="accountPath || registration" class="codex-account">{{ accountPath ? 'Minha conta' : 'Criar conta' }} <q-icon name="mdi-arrow-top-right" /></router-link>
    </header>
    <section id="demonstracao" class="codex-hero">
      <div class="codex-copy">
        <div class="codex-identity"><img src="/codex-app-icon.png" alt="" width="25" height="25" /> Aito Codex</div>
        <h1>{{ product.heading }}</h1>
        <p>{{ product.intro }}</p>
        <AitoCodexDownloads />
        <q-btn flat dense no-caps icon="mdi-help-circle-outline" label="Como instalar" @click="guide = true" />
        <p v-if="!accountPath" class="codex-welcome"><router-link :to="registration">Ganhe 25.000 AitoTokens ao se cadastrar com o Google</router-link> e mais 25.000 na primeira recarga confirmada.</p>
        <p class="codex-price">Recargas a partir de <strong>{{ entryPrice || 'US$ 5,00' }}</strong><template v-if="entryPrice"> (US$ 5,00)</template>. <router-link to="/aitotokens">Ver pacotes</router-link></p>
      </div>
      <AitoCodexInstallVideo class="codex-hero__monitor" />
    </section>
    <section id="instalacao" class="codex-setup" aria-labelledby="codex-setup-title">
      <h2 id="codex-setup-title">Da instalação à primeira tarefa</h2>
      <div class="codex-install-steps">
        <ol><li v-for="step in product.features" :key="step.title"><q-icon :name="step.icon" size="26px" /><strong>{{ step.title }}</strong><p>{{ step.text }}</p></li></ol>
        <AitoCodexInstallVideo tutorial class="codex-setup__tutorial" />
      </div>
      <h2 class="codex-actions-title">Atalhos no Codex</h2>
      <ul class="codex-command-list"><li v-for="action in actions" :key="action.title"><q-icon :name="action.icon" size="24px" /><strong>{{ action.title }}</strong><code>{{ action.prompt }}</code><p>{{ action.text }}</p></li></ul>
      <h2 class="codex-actions-title">Dúvidas sobre o AitoCodex</h2>
      <details v-for="item in product.faq" :key="item.question" class="codex-question">
        <summary>{{ item.question }}</summary>
        <p>{{ item.answer }}</p>
      </details>
      <div class="codex-wallet"><img src="/aitotokens.svg" alt="" width="44" height="44" /><div><strong>Recarregue quando precisar</strong><p>A AitoKey usa o saldo da carteira que você escolheu no painel.</p></div><router-link to="/aitotokens">Ver recargas <q-icon name="mdi-arrow-top-right" /></router-link></div>
      <nav class="codex-related" aria-label="Outros produtos que usam AitoTokens"><router-link to="/chat">Chat Aito IA</router-link><router-link :to="{ name: 'aito-ia-video-studio' }">Estúdio de Vídeo</router-link></nav>
    </section>
    <AitoCodexInstallDialog v-model="guide" />
  </main>
</template>

<style scoped>
.codex-landing {
  min-height: 100vh;
  padding: 0 clamp(20px, 5vw, 85px) 5rem;
  color: #201c30;
  background: radial-gradient(ellipse at 82% 12%, #eee9ff 0%, transparent 34%), #fbfafc;
  font-family: 'DM Sans', Inter, system-ui, sans-serif;
}
.codex-top, .codex-hero, .codex-setup { width: min(1200px, 100%); margin-inline: auto; }
.codex-top { display: flex; justify-content: space-between; align-items: center; padding-block: 18px; border-bottom: 1px solid #dcd9e5; }
.codex-brand, .codex-account, .codex-identity, .codex-wallet { display: flex; align-items: center; gap: .6rem; }
.codex-brand, .codex-account { font-weight: 700; text-decoration: none; color: #30283f; }
.codex-account { border: 1px solid #d0c9e1; border-radius: 100px; padding: .6rem 1rem; background: #fff; }
.codex-account:hover { background: #ede8fa; }
.codex-hero, .codex-install-steps:has(.codex-setup__tutorial) { display: grid; grid-template-columns: minmax(0, .95fr) minmax(0, 1.1fr); grid-template-areas: "copy video"; align-items: center; gap: clamp(2rem, 5vw, 5rem); }
.codex-hero { padding-block: clamp(2rem, 8vw, 6.8rem); }
.codex-copy, .codex-install-steps > ol { grid-area: copy; }
.codex-identity { color: #513c78; font-weight: 750; }
.codex-hero h1 { max-width: 15ch; margin: .8rem 0 1.3rem; font-size: clamp(2.65rem, 5vw, 4.85rem); line-height: 1; letter-spacing: -.055em; font-weight: 750; }
.codex-copy p, .codex-setup p { color: #514d5c; line-height: 1.55; }
.codex-copy p { max-width: 44ch; margin: 0 0 1.35rem; font-size: 1.05rem; }
.codex-copy .q-btn { margin-top: .5rem; color: #513578; }
.codex-copy .codex-price { margin: .8rem 0 0; font-size: .9rem; }
.codex-copy .codex-welcome { margin: .8rem 0 0; font-size: .95rem; }
.codex-related { display: flex; gap: 1.2rem; flex-wrap: wrap; margin-top: 1.2rem; }
.codex-related a { color: #483371; text-underline-offset: .2em; }
.codex-copy a, .codex-wallet a { color: #483371; font-weight: 700; text-underline-offset: .18em; }
.codex-copy :deep(.codex-downloads__official) { border-color: #513380; background: #513380; color: white; }
.codex-copy :deep(.codex-downloads__official:hover) { background: #3b265b; }
.codex-copy :deep(.codex-downloads__setup) { border-color: #b6a4ca; background: #fff; color: #3d2d54; }
.codex-copy :deep(.codex-downloads__setup:hover) { background: #f0eaf8; }
.codex-hero__monitor, .codex-setup__tutorial { grid-area: video; min-width: 0; }
.codex-setup { padding-top: clamp(1.75rem, 4vw, 3.5rem); border-top: 1px solid #dcd9e5; }
.codex-setup h2 { margin: 0 0 1.2rem; font-size: clamp(1.6rem, 3.15vw, 2.6rem); line-height: 1.08; font-weight: 720; letter-spacing: -.04em; }
.codex-setup :is(ol, ul) { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; margin: 0; padding: 0; list-style: none; }
.codex-setup li, .codex-wallet { padding: clamp(1rem, 2vw, 1.6rem); border: 1px solid #e0dce6; border-radius: 15px; background: #fff; }
.codex-setup li { display: flex; flex-direction: column; align-items: flex-start; gap: .55rem; }
.codex-setup li .q-icon { margin-bottom: .25rem; color: #6a4794; }
.codex-setup p { margin: 0; font-size: .95rem; }
.codex-actions-title { padding-top: clamp(2.5rem, 5vw, 4.5rem); }
.codex-setup .codex-command-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.codex-command-list code { color: #593c7d; background: #f3eff8; border-radius: .3rem; padding: .15rem .4rem; overflow-wrap: anywhere; }
.codex-question { border-bottom: 1px solid #dcd9e5; }
.codex-question summary { padding: .9rem 0; cursor: pointer; font-weight: 650; }
.codex-question p { max-width: 72ch; padding-bottom: 1rem; }
.codex-wallet { margin-top: 2rem; gap: 1rem; background: #f6f2fc; }
.codex-wallet a { margin-left: auto; }
.codex-install-steps:has(.codex-setup__tutorial) > ol { grid-template-columns: minmax(0, 1fr); }
.codex-install-steps:has(.codex-setup__tutorial) li { display: grid; grid-template-columns: auto 1fr; gap: .3rem .8rem; }
.codex-install-steps:has(.codex-setup__tutorial) li p { grid-column: 2; }
.codex-landing :deep(:focus-visible) { outline: 3px solid #7657a2; outline-offset: 3px; }
@media (max-width: 800px) {
  .codex-hero, .codex-install-steps:has(.codex-setup__tutorial) { grid-template-columns: minmax(0, 1fr); grid-template-areas: "video" "copy"; gap: 1.5rem; }
  .codex-hero__monitor, .codex-setup__tutorial { width: min(100%, 34rem); justify-self: center; }
}
@media (max-width: 620px) {
  .codex-setup :is(ol, ul), .codex-setup .codex-command-list { grid-template-columns: minmax(0, 1fr); }
  .codex-wallet { flex-wrap: wrap; }
}
</style>
