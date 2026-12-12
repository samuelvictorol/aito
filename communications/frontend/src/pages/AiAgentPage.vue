<script setup>
import { fabMeta } from '@quasar/extras/fontawesome-v6'
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import AssistantSettingsDialog from '../components/AssistantSettingsDialog.vue'
import { assistantApi } from '../services/admin-assistant.js'
import { isAitoZapAdminPreview } from '../services/embedded-host.js'
import { youtubeEmbedUrl, youtubeWatchUrl } from '../services/help-guides.js'

const aitozapPreview = isAitoZapAdminPreview()
const openAssistant = inject('aito-assistant:open')
const settings = ref(false)
const canConfigure = ref(false)
const managed = ref(false)
const video = ref('')
const embedUrl = computed(() => youtubeEmbedUrl(video.value))
const watchUrl = computed(() => youtubeWatchUrl(video.value))
const request = new AbortController()

async function loadVideo() {
  const origin = import.meta.env.VITE_AITO_PLATFORM_API_URL || import.meta.env.VITE_SOCKET_URL || 'https://api.aitosoftwares.com'
  try {
    const response = await fetch(new URL('/public/landing-videos', origin), {
      credentials: 'omit', signal: request.signal, headers: { Accept: 'application/json' },
    })
    if (!response.ok) return
    const videos = (await response.json())?.data?.videos
    video.value = youtubeWatchUrl(videos?.['aitozap-home'])
  } catch { /* The workspace remains usable if the optional video is unavailable. */ }
}

onMounted(() => {
  assistantApi.config().then(value => {
    canConfigure.value = Boolean(value?.canConfigure)
    managed.value = Boolean(value?.managed)
  }).catch(() => {})
  if (aitozapPreview) void loadVideo()
})
onBeforeUnmount(() => request.abort())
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
const zapWorkspaces = [
  { name: 'ai-campaigns', icon: fabMeta, title: 'Planejar campanha', description: 'Prepare uma campanha, revise o público e confira o conteúdo de cada canal antes de enviar.' },
  { name: 'whatsapp-web', icon: 'forum', title: 'Atender conversas', description: 'Acompanhe as mensagens do WhatsApp e continue o atendimento com sua equipe.' },
  { name: 'whatsapp-web-connection', icon: 'qr_code_2', title: 'Conferir conexão', description: 'Verifique se o aparelho está conectado e se os fluxos estão prontos para responder.' },
]
</script>

<template>
  <q-page padding class="agent-home" :class="{ 'agent-home--aitozap': aitozapPreview }">
    <section id="apresentacao" class="agent-intro" :class="{ 'agent-intro--video': embedUrl }">
      <div class="agent-intro__copy">
        <div class="agent-intro__label"><q-icon name="auto_awesome" /> {{ aitozapPreview ? 'AitoZap' : 'Aito I.A' }}</div>
        <h1>Aito IA</h1>
        <p v-if="aitozapPreview">Crie um chatbot para o seu WhatsApp, organize o atendimento e prepare campanhas com a ajuda da IA.</p>
        <div v-if="aitozapPreview" class="agent-intro__actions">
          <q-btn class="agent-intro__primary" unelevated no-caps icon="account_tree" label="Criar chatbot" :to="{ name: 'ai-chatbot' }" />
          <q-btn outline no-caps icon="forum" label="Falar com a Aito IA" @click="openAssistant?.()" />
        </div>
        <div class="agent-intro__settings">
          <q-btn v-if="canConfigure" outline no-caps icon="tune" label="Configurar OpenAI" @click="settings = true" />
          <q-btn v-else-if="managed" outline no-caps icon="auto_awesome" label="AitoTokens" to="/aitotokens" />
          <q-btn outline no-caps icon="settings" label="Configurações" :to="{ name: aitozapPreview ? 'settings' : 'home' }" />
        </div>
      </div>
      <figure v-if="embedUrl" class="agent-monitor">
        <div class="agent-monitor__frame">
          <iframe :src="embedUrl" title="Apresentação do AitoZap" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen />
        </div>
        <div class="agent-monitor__stand" aria-hidden="true" />
        <figcaption><a :href="watchUrl" target="_blank" rel="noopener noreferrer">Abrir no YouTube <q-icon name="open_in_new" /></a></figcaption>
      </figure>
      <div v-else class="agent-intro__graphic" aria-hidden="true"><q-icon name="auto_awesome" /></div>
    </section>
    <div v-if="aitozapPreview" class="agent-shortcuts" aria-label="Atalhos do AitoZap">
      <router-link v-for="item in zapWorkspaces" :key="item.name" :to="{ name: item.name }" class="agent-shortcut">
        <q-icon :name="item.icon" size="24px" />
        <div><strong>{{ item.title }}</strong><span>{{ item.description }}</span></div>
        <q-icon name="chevron_right" aria-hidden="true" />
      </router-link>
    </div>
    <div v-else class="agent-workspaces">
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
.agent-home{max-width:1280px;margin:auto;padding:clamp(14px,3vw,34px);color:#17372f}
.agent-intro{position:relative;isolation:isolate;overflow:hidden;padding:clamp(24px,5vw,54px);border-radius:24px;color:#f3fffa;background:radial-gradient(ellipse at right top,#1c856a,transparent 72%),#0a352f}
.agent-intro__label,.agent-workspace__marker{font-weight:700;letter-spacing:.12em;text-transform:uppercase;font-size:.72rem}
.agent-intro__label{display:flex;align-items:center;gap:8px;color:#b7f4dc}
.agent-intro h1{font-size:clamp(2.1rem,5vw,4.4rem);line-height:1.04;letter-spacing:-.055em;margin:14px 0;font-weight:800}
.agent-intro__actions,.agent-intro__settings{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}
.agent-intro__settings{margin-top:15px}
.agent-home--aitozap .agent-intro__settings .q-btn{min-height:34px;opacity:.86}
.agent-intro__copy p{font-size:clamp(.95rem,2vw,1.15rem);line-height:1.6;margin:0;max-width:43ch;color:#d4f3e8}
.agent-intro__primary{background:#a8f3d8;color:#123b30;font-weight:700}
.agent-intro--video{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);align-items:center;gap:clamp(18px,4vw,48px)}
.agent-monitor{min-width:0;width:100%;max-width:510px;justify-self:center;margin:0;text-align:center}
.agent-monitor__frame{padding:clamp(5px,1vw,10px);border:1px solid #6a9387;border-radius:clamp(9px,1.3vw,17px);background:linear-gradient(#2a403d,#0b1916);box-shadow:0 18px 34px #05181480}
.agent-monitor iframe{display:block;width:100%;aspect-ratio:16 / 9;border:0;border-radius:7px;background:#102421}
.agent-monitor__stand{width:25%;height:clamp(12px,2vw,24px);margin:auto;clip-path:polygon(35% 0,65% 0,72% 80%,100% 80%,100% 100%,0 100%,0 80%,28% 80%);background:#899f98}
.agent-monitor figcaption{margin-top:9px}
.agent-monitor a{color:#dcf5ec;font-size:.83rem;text-underline-offset:3px}
.agent-shortcuts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:18px}
.agent-shortcut{min-width:0;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:start;gap:11px;padding:clamp(13px,2vw,19px);border:1px solid #d4e9e1;border-radius:17px;background:#fbfffd;color:#17372f;text-decoration:none;box-shadow:0 6px 20px #16413509}
.agent-shortcut:hover{border-color:#75ba9f;background:#eaf8f1}
.agent-shortcut strong,.agent-shortcut span{display:block}
.agent-shortcut strong{font-weight:750}
.agent-shortcut span{margin-top:4px;font-size:.84rem;line-height:1.45;color:#49665e}
.agent-shortcut>.q-icon{color:#12745b}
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
@media(max-width:940px){.agent-shortcuts{grid-template-columns:1fr}.agent-intro--video{grid-template-columns:1fr}.agent-monitor{max-width:580px}}
@media(max-width:680px){.agent-workspaces{grid-template-columns:1fr}.agent-intro,.agent-workspace{border-radius:17px}}
</style>
