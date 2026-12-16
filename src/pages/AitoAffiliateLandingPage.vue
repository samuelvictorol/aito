<script setup>
import { onMounted, ref } from 'vue'
import { api } from 'boot/axios'
import LandingVideoMonitor from 'components/landing3d/LandingVideoMonitor.vue'

const campaign = ref(null)
onMounted(async () => {
  try { campaign.value = (await api.get('/public/affiliate-campaign')).data.data }
  catch { /* Keep the public description conditional when the campaign cannot be consulted. */ }
})
const date = value => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date(value))
const whatsapp = 'https://wa.me/5561982637685?text=' + encodeURIComponent('Olá, equipe AitoSoftwares! Tenho interesse no programa de afiliados AitoTokens e gostaria de conhecer as condições.')
const instagram = 'https://www.instagram.com/aitosoftwares/'
const steps = [
  { icon: 'mdi-account-check-outline', title: 'Fale com a equipe', text: 'Conte sobre seu conteúdo, seu público e como pretende divulgar a AitoSoftwares. A equipe avalia e cadastra o seu acesso.' },
  { icon: 'mdi-ticket-percent-outline', title: 'Compartilhe seu cupom', text: 'Seu público pode salvar o cupom e obter 5% de desconto em recargas elegíveis de AitoTokens, sem reduzir a quantidade de créditos do pacote.' },
  { icon: 'mdi-chart-timeline-variant', title: 'Acompanhe seus resultados', text: 'Veja suas indicações, recargas confirmadas, comissões e saldo disponível no seu painel de afiliado.' },
]
const faq = [
  { question: 'Posso criar minha própria conta de afiliado?', answer: 'Não. A participação é por aprovação da equipe AitoSoftwares. Depois do cadastro, você entra no painel usando a conta Gmail previamente informada à equipe. Não há senha ou código adicional da Aito.' },
  { question: 'Como funciona a primeira comissão?', answer: 'Durante a campanha de aquisição ativa, a primeira recarga elegível com cupom por cliente pode gerar até 30% do valor pago, respeitando o teto de comissão e o orçamento da campanha. Trocar de cupom não reinicia o benefício.' },
  { question: 'O que acontece nas recargas seguintes?', answer: 'O cliente pode continuar usando um cupom elegível para economizar 5%. A comissão recorrente é de até 1% do valor pago, condicionada à margem mínima da operação.' },
  { question: 'Quando posso solicitar o saque?', answer: 'Somente comissões sobre pagamentos confirmados e liberados após o prazo de segurança de 30 dias são elegíveis. O saque mínimo é de R$ 50,00. Cancelamentos e estornos podem ajustar o saldo.' },
  { question: 'O cupom vale para todos os produtos?', answer: 'Este programa é exclusivo para recargas de AitoTokens feitas na conta do cliente. Não se aplica à compra de licenças ou cursos.' },
]
</script>

<template>
  <main class="affiliate-landing">
    <header class="affiliate-landing__nav">
      <router-link to="/links" class="affiliate-landing__brand"><img src="/aito-logo-restored.png" alt="" width="37" height="37" /><strong>AitoSoftwares</strong></router-link>
      <nav aria-label="Navegação de afiliados"><a href="#como-funciona">Como funciona</a><router-link to="/aitotokens">AitoTokens</router-link><router-link class="affiliate-landing__login" to="/affiliate/login"><q-icon name="mdi-login" /> Já sou afiliado</router-link></nav>
    </header>
    <section id="apresentacao" class="affiliate-landing__hero">
      <div class="affiliate-landing__intro">
        <span class="affiliate-landing__eyebrow"><q-icon name="mdi-account-star-outline" /> AITO AFILIADOS · CAMPANHA DE AQUISIÇÃO</span>
        <h1>Transforme suas indicações em <em>novas oportunidades.</em></h1>
        <p>Apresente o universo Aito IA ao seu público. Compartilhe um cupom de AitoTokens, ofereça economia e acompanhe os resultados de quem começa a criar com a gente.</p>
        <div class="affiliate-landing__actions">
          <a class="affiliate-landing__primary" :href="whatsapp" target="_blank" rel="noopener noreferrer"><q-icon name="mdi-whatsapp" size="23px" /> Quero ser afiliado</a>
          <a class="affiliate-landing__secondary" :href="instagram" target="_blank" rel="noopener noreferrer"><q-icon name="mdi-instagram" size="21px" /> Instagram</a>
        </div>
        <small>Participação mediante aprovação da equipe. Sem cadastro automático.</small>
        <small v-if="campaign" class="affiliate-landing__campaign" role="status">{{ campaign.active ? 'Campanha de aquisição vigente' + (campaign.endsAt ? ' até ' + date(campaign.endsAt) : '') + '.' : 'Consulte a equipe sobre a próxima janela da campanha de aquisição.' }}</small>
      </div>
      <div class="affiliate-landing__monitor">
        <LandingVideoMonitor :video="null" video-slot="affiliate-presentation" title="Conheça o programa de afiliados AitoTokens" eyebrow="AITO AFILIADOS" headline="Indique. Compartilhe. Cresça." description="Conheça nossa campanha de aquisição de clientes." />
      </div>
    </section>
    <section class="affiliate-landing__numbers" aria-label="Condições da campanha">
      <article><q-icon name="mdi-rocket-launch-outline" /><span>Primeira recarga elegível</span><strong>Até 30%</strong><p>Comissão de aquisição durante a campanha ativa, limitada pelo teto e pelo orçamento.</p></article>
      <article><q-icon name="mdi-sync" /><span>Recargas seguintes</span><strong>Até 1%</strong><p>Comissão recorrente sobre recargas elegíveis, condicionada à margem mínima.</p></article>
      <article><q-icon name="mdi-ticket-percent-outline" /><span>Benefício para o público</span><strong>5%</strong><p>Desconto em recargas elegíveis com cupom, mantendo a quantidade de AitoTokens.</p></article>
    </section>
    <section id="como-funciona" class="affiliate-landing__section">
      <span class="affiliate-landing__eyebrow">SIMPLIFICADO PARA CRIADORES</span><h2>Da indicação ao resultado.</h2>
      <div class="affiliate-landing__steps"><article v-for="(step, index) in steps" :key="step.title"><span>0{{ index + 1 }}</span><q-icon :name="step.icon" /><h3>{{ step.title }}</h3><p>{{ step.text }}</p></article></div>
    </section>
    <section class="affiliate-landing__section affiliate-landing__products">
      <div><span class="affiliate-landing__eyebrow">UM ECOSSISTEMA DE IA</span><h2>Seu público escolhe como criar.</h2><p>Os AitoTokens são usados no Chat IA, Estúdio de Vídeo, Estúdio de Marketing, AitoCodex e outras ferramentas compatíveis.</p><router-link class="affiliate-landing__secondary" to="/aitotokens">Conhecer os AitoTokens <q-icon name="mdi-arrow-top-right" /></router-link></div>
      <div class="affiliate-landing__product-links"><router-link :to="{ name: 'aito-ia-video-studio' }"><q-icon name="mdi-movie-open-play-outline" /> Estúdio de Vídeo</router-link><router-link to="/chat"><q-icon name="mdi-message-text-outline" /> Chat IA</router-link><router-link to="/marketing-studio"><q-icon name="mdi-image-multiple-outline" /> Estúdio de Marketing</router-link><router-link to="/aito-codex"><q-icon name="mdi-console" /> AitoCodex</router-link></div>
    </section>
    <section class="affiliate-landing__section affiliate-landing__faq"><h2>Dúvidas frequentes</h2><details v-for="item in faq" :key="item.question"><summary>{{ item.question }}</summary><p>{{ item.answer }}</p></details></section>
    <section class="affiliate-landing__closing"><h2>Vamos conversar sobre sua parceria?</h2><p>Entre em contato pelo WhatsApp ou Instagram oficial da AitoSoftwares.</p><div class="affiliate-landing__actions"><a class="affiliate-landing__primary" :href="whatsapp" target="_blank" rel="noopener noreferrer"><q-icon name="mdi-whatsapp" /> Falar com a equipe</a><a class="affiliate-landing__secondary" :href="instagram" target="_blank" rel="noopener noreferrer"><q-icon name="mdi-instagram" /> Instagram</a></div></section>
    <footer class="affiliate-landing__footer"><router-link to="/links">AitoSoftwares</router-link><router-link to="/politica-privacidade">Privacidade</router-link><router-link to="/termos-servico">Termos de serviço</router-link><router-link to="/affiliate/login">Área do afiliado</router-link></footer>
  </main>
</template>

<style scoped>
.affiliate-landing { --ink: #123329; --muted: #416557; --line: #b6dfd2; min-height: 100dvh; color: var(--ink); background: radial-gradient(ellipse at 86% 6%, #a4f0d5 0, transparent 34%), radial-gradient(ellipse at 8% 45%, #e1f6f0, transparent 55%), #f5fbf8; font-family: system-ui, sans-serif; }
.affiliate-landing__nav { display: flex; align-items: center; justify-content: space-between; gap: 15px; max-width: 1340px; margin: 0 auto; padding: 20px clamp(16px,4vw,48px); }
.affiliate-landing__brand, .affiliate-landing__nav nav { display: flex; align-items: center; gap: 13px; flex-wrap: wrap; }
.affiliate-landing__brand, .affiliate-landing__nav a { color: var(--ink); text-decoration: none; font-weight: 650; }
.affiliate-landing__nav nav { justify-content: flex-end; gap: 22px; font-size: .88rem; }
.affiliate-landing__login { padding: 9px 16px; border: 1px solid var(--line); border-radius: 99px; background: #ffffffbd; }
.affiliate-landing__hero { display: grid; grid-template-columns: minmax(0,1.05fr) minmax(0,1fr); align-items: center; gap: clamp(28px,6vw,88px); max-width: 1260px; padding: clamp(26px,6vw,95px) clamp(19px,4vw,56px); margin: auto; }
.affiliate-landing__eyebrow { display: inline-flex; align-items: center; gap: 6px; font-size: .72rem; letter-spacing: .1em; font-weight: 800; color: #08755d; }
.affiliate-landing h1, .affiliate-landing h2, .affiliate-landing h3 { letter-spacing: -.045em; font-weight: 780; }
.affiliate-landing h1 { font-size: clamp(2.7rem, 5.1vw, 5.1rem); line-height: 1.04; margin: 18px 0; }
.affiliate-landing h1 em { color: #00876c; font-style: normal; }
.affiliate-landing__intro p, .affiliate-landing__section p, .affiliate-landing__closing p { color: var(--muted); line-height: 1.65; font-size: 1.05rem; }
.affiliate-landing__intro small { color: var(--muted); display: block; margin-top: 14px; }
.affiliate-landing__campaign { font-weight: 700; }
.affiliate-landing__actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 22px; }
.affiliate-landing__primary, .affiliate-landing__secondary { display: inline-flex; gap: 9px; align-items: center; justify-content: center; text-decoration: none; border-radius: 14px; padding: 14px 20px; font-weight: 750; }
.affiliate-landing__primary { color: #fff; background: linear-gradient(145deg,#0b806c,#025644); box-shadow: 0 7px 22px #036f4d38; }
.affiliate-landing__secondary { color: #115648; border: 1px solid var(--line); background: #fff9; box-shadow: inset 0 1px #fff; }
.affiliate-landing__numbers, .affiliate-landing__steps { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 15px; }
.affiliate-landing__numbers { max-width: 1148px; margin: 0 auto 50px; padding: 0 18px; }
.affiliate-landing__numbers article, .affiliate-landing__steps article, .affiliate-landing__products, .affiliate-landing__faq details { border: 1px solid var(--line); border-radius: 22px; background: #ffffffb5; box-shadow: inset 0 1px 1px #fff, 0 9px 25px #145b4111; }
.affiliate-landing__numbers article { display: flex; flex-direction: column; padding: 23px; gap: 7px; }
.affiliate-landing__numbers article .q-icon, .affiliate-landing__steps article .q-icon { font-size: 28px; color: #07836a; }
.affiliate-landing__numbers article span { font-size: .85rem; font-weight: 700; color: var(--muted); }
.affiliate-landing__numbers article strong { font-size: clamp(2.2rem, 4vw, 3.5rem); letter-spacing: -.035em; line-height: 1.2; color: #08755d; }
.affiliate-landing__numbers article p { margin: 0; color: var(--muted); line-height: 1.5; }
.affiliate-landing__section { max-width: 1148px; margin: 0 auto 54px; padding: 0 18px; }
.affiliate-landing h2 { margin: 9px 0 22px; font-size: clamp(1.9rem,3.5vw,3rem); line-height: 1.1; }
.affiliate-landing__steps article { display: grid; gap: 8px; padding: 24px; }
.affiliate-landing__steps article > span { color: #00785f; font-weight: 850; }
.affiliate-landing__steps article h3 { font-size: 1.33rem; margin: 0; }
.affiliate-landing__steps article p { font-size: .95rem; margin: 0; }
.affiliate-landing__products { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; padding: clamp(18px,4vw,40px); margin-inline: auto; }
.affiliate-landing__product-links { display: grid; gap: 12px; align-content: center; }
.affiliate-landing__product-links a { display: flex; align-items: center; gap: 10px; padding: 14px 17px; border-radius: 12px; border: 1px solid var(--line); color: var(--ink); text-decoration: none; font-weight: 700; background: #f0fbf6; }
.affiliate-landing__product-links .q-icon { color: #07836a; font-size: 23px; }
.affiliate-landing__faq { max-width: 850px; }
.affiliate-landing__faq details { margin: 10px 0; padding: 16px; }
.affiliate-landing__faq summary { font-weight: 720; cursor: pointer; }
.affiliate-landing__faq details p { margin: 12px 0 0; font-size: .96rem; }
.affiliate-landing__closing { background: #103b31; color: #fff; text-align: center; padding: clamp(30px,5vw,66px) 18px; }
.affiliate-landing__closing p { color: #c7e9dc; }
.affiliate-landing__closing .affiliate-landing__actions { justify-content: center; }
.affiliate-landing__closing .affiliate-landing__primary { background: #c2f7dd; color: #103b31; }
.affiliate-landing__closing .affiliate-landing__secondary { background: #ffffff12; color: #fff; }
.affiliate-landing__footer { display: flex; flex-wrap: wrap; justify-content: center; gap: 18px; padding: 22px; }
.affiliate-landing__footer a { color: #2b6b52; font-size: .85rem; }
@media(max-width: 850px) { .affiliate-landing__hero, .affiliate-landing__products { grid-template-columns: 1fr; } .affiliate-landing__monitor { order: -1; max-width: 620px; margin: auto; width: 100%; } .affiliate-landing__nav nav a:not(.affiliate-landing__login) { display: none; } .affiliate-landing__numbers, .affiliate-landing__steps { grid-template-columns: 1fr; } .affiliate-landing__products { margin-inline: 18px; } }
@media(max-width: 420px) { .affiliate-landing__brand { gap: 5px; font-size: .8rem; } .affiliate-landing__nav { padding: 12px; } .affiliate-landing__login { font-size: .72rem; padding: 8px 10px; } .affiliate-landing__primary, .affiliate-landing__secondary { width: 100%; } }
</style>
