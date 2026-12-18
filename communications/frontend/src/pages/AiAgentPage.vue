<script setup>
import { fabMeta } from '@quasar/extras/fontawesome-v6'
import { onMounted, ref } from 'vue'
import AssistantSettingsDialog from '../components/AssistantSettingsDialog.vue'
import { assistantApi } from '../services/admin-assistant.js'
import { CHATBOT_STUDIO, NOTIFICATION_STUDIO, usesCommunicationStudios } from '../services/communication-studios.js'
import { inPrototype } from '../services/prototype-runtime.js'

const centralized = usesCommunicationStudios()
const prefix = inPrototype() ? '/prototype' : ''
const settings = ref(false)
const canConfigure = ref(false)
const managed = ref(false)

onMounted(() => {
  if (centralized) return
  assistantApi.config().then(value => {
    canConfigure.value = Boolean(value?.canConfigure)
    managed.value = Boolean(value?.managed)
  }).catch(() => {})
})
const workspaces = [
  {
    name: 'ai-campaigns', icon: fabMeta, marker: '01 · Campanhas',
    title: 'Disparo em Massa',
    description: 'Planeje com o agente, refine os templates e confira a prévia de cada canal antes de enfileirar.',
    badges: ['E-mail', 'Telegram', 'WhatsApp API oficial'],
    steps: ['Definir o público e o conteúdo', 'Revisar por canal', 'Acompanhar as entregas'],
  },
  {
    name: 'ai-chatbot', icon: 'qr_code_2', marker: '02 · Atendimento',
    title: 'Criar ChatBot',
    description: 'Desenhe o atendimento com o agente, revise as conexões no mapa e teste a conversa no simulador.',
    badges: ['WhatsApp QR Code', 'IA'],
    steps: ['Abrir ou criar um fluxo', 'Ajustar nós e condições', 'Simular a conversa'],
  },
]
const studioCards = [
  {
    tone: 'chatbot', icon: 'mdi-whatsapp', title: 'Estúdio de chatbot', connection: 'WhatsApp Web · QR Code',
    description: 'Conecte seu aparelho, monte o atendimento e acompanhe as conversas. Desenhe o fluxo manualmente ou comece com uma proposta da Aito IA.',
    label: 'Abrir estúdio de chatbot', path: CHATBOT_STUDIO + (prefix ? '?tab=flows&flow=demo-flow' : ''),
  },
  {
    tone: 'notification', icon: 'cloud_sync', title: 'Estúdio de notificações', connection: 'WhatsApp API oficial',
    description: 'Prepare disparos e agendamentos com modelos aprovados. Monte a campanha manualmente ou com a Aito IA e acompanhe conversas e entregas.',
    label: 'Abrir estúdio de notificações', path: NOTIFICATION_STUDIO,
  },
]
if (!prefix) {
  const telegramDescription = 'Crie menus, colete respostas e receba pagamentos. Peça um fluxo à Aito IA e teste cada caminho antes de publicar.'
  studioCards.push({
    tone: 'telegram', icon: 'bi-telegram', title: 'Telegram Bot Builder', connection: 'Telegram · Bot API',
    description: telegramDescription,
    label: 'Criar bot do Telegram', path: '/agent-ai/telegram',
  })
  workspaces.push({
    name: 'ai-telegram', icon: 'bi-telegram', marker: '03 · Telegram',
    title: 'Telegram Bot Builder', description: telegramDescription,
    badges: ['Bot API', 'Menus', 'Pagamentos'],
    steps: ['Desenhar com a Aito IA', 'Simular a conversa', 'Publicar o bot'],
  })
}
</script>

<template>
  <q-page v-if="centralized" padding class="agent-home studio-portal">
    <h1 class="sr-only">Aito IA · Comunicação</h1>
    <div class="studio-portal__grid">
      <article v-for="card in studioCards" :key="card.tone" class="studio-portal__card" :class="'studio-portal__card--' + card.tone">
        <q-icon class="studio-portal__motif" :name="card.icon" aria-hidden="true" />
        <div class="studio-portal__connection"><q-icon :name="card.icon" size="18px" />{{ card.connection }}</div>
        <h2>{{ card.title }}</h2>
        <p>{{ card.description }}</p>
        <q-btn unelevated no-caps icon-right="arrow_forward" :label="card.label" :to="prefix + card.path" />
      </article>
    </div>
    <q-btn outline no-caps icon="settings" label="Configurações" :to="prefix + '/settings'" />
  </q-page>
  <q-page v-else padding class="agent-home">
    <section id="apresentacao" class="agent-intro">
      <div class="agent-intro__copy">
        <div class="agent-intro__label"><q-icon name="auto_awesome" /> Aito I.A</div>
        <h1>Aito IA</h1>
        <div class="agent-intro__settings">
          <q-btn v-if="canConfigure" outline no-caps icon="tune" label="Configurar OpenAI" @click="settings = true" />
          <q-btn v-else-if="managed" outline no-caps icon="auto_awesome" label="AitoTokens" to="/aitotokens" />
          <q-btn outline no-caps icon="settings" label="Configurações" :to="{ name: 'home' }" />
        </div>
      </div>
      <div class="agent-intro__graphic" aria-hidden="true"><q-icon name="auto_awesome" /></div>
    </section>
    <div class="agent-workspaces">
      <article v-for="item in workspaces" :key="item.name" class="agent-workspace">
        <span class="agent-workspace__icon"><q-icon :name="item.icon" /></span>
        <span class="agent-workspace__marker">{{ item.marker }}</span>
        <h2>{{ item.title }}</h2>
        <div class="agent-workspace__badges"><q-badge v-for="badge in item.badges" :key="badge" :label="badge" /></div>
        <p>{{ item.description }}</p>
        <ul><li v-for="step in item.steps" :key="step"><q-icon name="check" />{{ step }}</li></ul>
        <q-btn unelevated no-caps :label="item.title" icon-right="arrow_forward" :to="{ name: item.name }" />
      </article>
    </div>
    <AssistantSettingsDialog v-if="canConfigure" v-model="settings" />
  </q-page>
</template>

<style scoped>
.studio-portal{padding-top:clamp(22px,4vw,55px);text-align:center}
.studio-portal__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(12px,2vw,22px);margin-bottom:24px}
.studio-portal__card{--accent:#a0f6d9;--base:#06382e;--glow:#15745e;isolation:isolate;position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;min-height:clamp(290px,41vh,420px);gap:14px;overflow:hidden;padding:clamp(24px,4vw,50px);text-align:left;color:#f6fffc;border:1px solid color-mix(in srgb,var(--accent) 45%,var(--base));border-radius:25px;background:radial-gradient(ellipse at 90% 7%,var(--glow),transparent 72%),var(--base);box-shadow:inset 0 1px 0 #ffffff45,0 18px 35px #102b2920}
.studio-portal__card--telegram{--accent:#b8f4ff;--base:#142452;--glow:#037fa9}
@media(min-width:721px) and (max-width:1279px){
  .studio-portal__card--telegram{grid-column:1/-1;min-height:0}
  .studio-portal__card--telegram p{max-width:66ch}
}
@media(min-width:1280px){
  .studio-portal__grid:has(.studio-portal__card--telegram),.agent-workspaces:has(>:nth-child(3)){grid-template-columns:repeat(3,minmax(0,1fr))}
  .studio-portal__grid:has(.studio-portal__card--telegram) .studio-portal__card{padding:clamp(22px,2.4vw,38px)}
  .studio-portal__grid:has(.studio-portal__card--telegram) h2{font-size:clamp(1.75rem,2.3vw,2.6rem)}
}
.studio-portal__card--notification{--accent:#b9e7ff;--base:#0a2e55;--glow:#1b5b9e}
.studio-portal__motif{position:absolute;z-index:-1;right:-20px;bottom:-24px;font-size:clamp(135px,20vw,305px);transform:rotate(-9deg);color:var(--accent);opacity:.12}
.studio-portal__connection{display:inline-flex;gap:7px;align-items:center;padding:5px 10px;border:1px solid #ffffff50;border-radius:30px;background:#ffffff14;font-weight:650;font-size:.78rem}
.studio-portal__card h2{font-weight:800;letter-spacing:-.045em;font-size:clamp(1.7rem,3.5vw,3.15rem);line-height:1.08;margin:0}
.studio-portal__card p{max-width:43ch;margin:0 0 9px;font-size:clamp(.91rem,1.4vw,1.07rem);line-height:1.55;color:#f0fbff}
.studio-portal__card>.q-btn{margin-top:auto;background:var(--accent);color:var(--base);font-weight:750}
.studio-portal .sr-only{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden;white-space:nowrap}
@media(max-width:720px){.studio-portal__grid{grid-template-columns:1fr}.studio-portal__card{min-height:265px;border-radius:19px}}
.agent-home{max-width:1280px;margin:auto;padding:clamp(14px,3vw,34px);color:#17372f}
.agent-intro{position:relative;isolation:isolate;overflow:hidden;padding:clamp(24px,5vw,54px);border-radius:24px;color:#f3fffa;background:radial-gradient(ellipse at right top,#1c856a,transparent 72%),#0a352f}
.agent-intro__label,.agent-workspace__marker{font-weight:700;letter-spacing:.12em;text-transform:uppercase;font-size:.72rem}
.agent-intro__label{display:flex;align-items:center;gap:8px;color:#b7f4dc}
.agent-intro h1{font-size:clamp(2.1rem,5vw,4.4rem);line-height:1.04;letter-spacing:-.055em;margin:14px 0;font-weight:800}
.agent-intro__settings{display:flex;flex-wrap:wrap;gap:10px;margin-top:15px}
.agent-intro__graphic{z-index:-1;position:absolute;inset:auto 4% -26% auto;font-size:clamp(130px,32vw,340px);color:#b4ffe729;line-height:1;transform:rotate(-10deg)}
.agent-workspaces{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-top:20px}
.agent-workspace{--agent-accent:#145b9c;--agent-tint:#d9eeff;--agent-border:#c1def3;padding:clamp(20px,3vw,32px);border:1px solid var(--agent-border);border-radius:22px;background:linear-gradient(145deg,#faffff,var(--agent-tint));box-shadow:0 12px 30px #1f54440c;display:flex;align-items:flex-start;flex-direction:column}
.agent-workspace:nth-child(2){--agent-accent:#14664e;--agent-tint:#d9f5e7;--agent-border:#bae6d1}
.agent-workspace__icon{display:grid;place-items:center;width:50px;height:50px;font-size:25px;background:#ffffffaa;color:var(--agent-accent);border-radius:15px;margin-bottom:18px}
.agent-workspace__marker{color:#526d65}
.agent-workspace h2{font-size:clamp(1.35rem,3vw,2.1rem);line-height:1.15;font-weight:750;margin:8px 0 12px}
.agent-workspace__badges{display:flex;flex-wrap:wrap;gap:7px}
.agent-workspace__badges .q-badge{color:var(--agent-accent);background:#fff;border:1px solid var(--agent-border);font-weight:650}
.agent-workspace p{color:#526d65;line-height:1.6;margin:16px 0}
.agent-workspace ul{list-style:none;padding:0;margin:0 0 22px;display:grid;gap:8px;color:#38574d}
.agent-workspace li{display:flex;gap:8px;align-items:center}
.agent-workspace li .q-icon{color:var(--agent-accent)}
.agent-workspace>.q-btn{margin-top:auto;background:var(--agent-accent);color:#fff}
@media(max-width:680px){.agent-workspaces{grid-template-columns:1fr}.agent-intro,.agent-workspace{border-radius:17px}}
</style>
