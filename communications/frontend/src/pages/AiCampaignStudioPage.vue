<script setup>
import { fabMeta } from '@quasar/extras/fontawesome-v6'
import { computed, defineAsyncComponent, inject, nextTick, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import AdminAssistant from '../components/AdminAssistant.vue'
import NotificationsPage from './NotificationsPage.vue'
import NotificationSchedulesPage from './NotificationSchedulesPage.vue'
import TemplatesPage from './TemplatesPage.vue'
import { createAssistantSessionApi } from '../services/admin-assistant.js'
import { usesCommunicationStudios } from '../services/communication-studios.js'
import { inPrototype } from '../services/prototype-runtime.js'

const $q = useQuasar()
const assistant = createAssistantSessionApi('campaign')
const demo = inPrototype()
const centralized = usesCommunicationStudios()
const route = useRoute()
const router = useRouter()
const openDemoAssistant = inject('aito-prototype-assistant:open', null)
const officialTabs = { conversations: 'conversations', webhook: 'webhook', official: 'broadcast' }
const campaignTabs = ['compose', 'library', 'schedule', 'monitor']
const section = ref('compose')
const visited = ref(new Set(centralized ? [] : ['compose']))
const officialSection = ref('')
const WhatsAppCloudPage = defineAsyncComponent(() => import('./WhatsappCloudPage.vue'))
const composer = ref(null)
const library = ref(null)
const schedules = ref(null)
const conversation = ref(null)
const reference = ref(null)
const proposal = ref(null)
const generatedImages = ref([])
const channels = [
  { key: 'email', label: 'E-mail', icon: 'mail_outline', tone: 'blue' },
  { key: 'telegram', label: 'Telegram', icon: 'send_to_mobile', tone: 'indigo' },
  { key: 'whatsapp_cloud', label: 'WhatsApp API oficial', icon: 'cloud_done', tone: 'deep-purple' },
]
const proposalTitle = computed(() => {
  if (proposal.value?.kind === 'quick') return 'Mensagem para ' + (channels.find(item => item.key === proposal.value.channel)?.label || 'o canal selecionado')
  if (proposal.value?.kind === 'global') return 'Proposta de disparo multicanal'
  return 'Proposta de envio com template'
})
const contextText = computed(() => [
  centralized
    ? 'Estúdio de notificações. Canais para campanhas: e-mail, Telegram e WhatsApp API oficial. Abas: Montar disparo, Templates, Campanhas programadas, Conversas, Webhook, Envio direto e Monitor. Conversas, Webhook e Envio direto usam o número oficial da Meta. Conexão por QR Code fica no Estúdio de chatbot.'
    : 'Estúdio de disparos em massa. Canais do estúdio: e-mail, Telegram e WhatsApp API oficial.',
  'Use prepare_campaign_draft para propor alterações na prévia do compositor. Para criar ou clonar templates, mantenha a revisão de ações. Se o operador pedir uma imagem e a ferramenta estiver disponível, gere a imagem e indique como escolher o arquivo no campo de imagem de um template compatível.',
  'Compositor atual: ' + (composer.value?.studioContext || '{}'),
  reference.value ? 'Template selecionado como referência: ' + JSON.stringify(reference.value) : '',
].filter(Boolean).join('\n'))

function setSection(value) {
  visited.value.add(value)
  section.value = value
  if (Object.hasOwn(officialTabs, value)) officialSection.value = officialTabs[value]
}

async function showSection(value) {
  if (!centralized) { setSection(value); return }
  if (value === section.value) return
  const query = { ...route.query, tab: value }
  if (value !== 'conversations') delete query.chatId
  await router.push({ path: route.path, query })
}

watch(() => route.query.tab, value => {
  if (!centralized) return
  const valid = typeof value === 'string' && (campaignTabs.includes(value) || Object.hasOwn(officialTabs, value))
  setSection(valid ? value : 'compose')
}, { immediate: true })

function selectReference(template) {
  reference.value = template
  openAssistant()
}

function openAssistant() {
  if (demo) openDemoAssistant?.()
  else conversation.value?.show()
}

function receiveProposal(value) {
  proposal.value = value || null
}

function receiveFiles(files = []) {
  generatedImages.value = files.filter(file => ['image/png', 'image/jpeg'].includes(file.mimeType))
}

async function useProposal() {
  if (!proposal.value) return
  await showSection('compose')
  await nextTick()
  if (!composer.value || !proposal.value) return
  const message = await composer.value.applyCampaignDraft(proposal.value)
  if (message) {
    $q.notify({ type: 'warning', message })
    return
  }
  proposal.value = null
  $q.notify({ type: 'positive', message: 'Prévia atualizada. Revise os destinos e o conteúdo antes de enviar.' })
}

function refreshAfterAction() {
  composer.value?.refresh()
  library.value?.refresh()
  schedules.value?.refresh()
}
onBeforeRouteLeave(() => demo || window.confirm('Sair da tela de campanhas? As alterações ainda não salvas podem ser perdidas.'))
</script>

<template>
  <q-page class="page-container campaign-studio">
    <header class="studio-hero">
      <div class="studio-heading">
        <div class="studio-eyebrow"><q-icon :name="fabMeta" /> {{ centralized ? 'WhatsApp API oficial' : 'Estúdio de campanhas' }}</div>
        <h1>{{ centralized ? 'Estúdio de notificações' : 'Disparo em Massa' }}</h1>
        <p>{{ centralized ? 'Monte e programe disparos. Acompanhe as entregas, responda no número oficial e confira os eventos da Meta.' : 'Monte o conteúdo de cada canal, revise a campanha e acompanhe as entregas em um só lugar.' }}</p>
        <div class="studio-channels">
          <q-badge v-for="channel in channels" :key="channel.key" :color="channel.tone + '-9'">
            <q-icon :name="channel.icon" />{{ channel.label }}
          </q-badge>
        </div>
      </div>
      <div class="studio-actions">
        <q-btn v-if="centralized" unelevated color="deep-purple-9" no-caps icon="auto_awesome" label="Criar com a IA" @click="openAssistant" />
        <q-btn v-if="centralized" outline no-caps icon="monitor_heart" label="Monitor de disparos" @click="showSection('monitor')" />
        <q-btn v-else outline no-caps icon="monitor_heart" label="Monitor de disparos" to="/agent-ai/campaigns/logs" />
        <q-btn flat no-caps icon="arrow_back" label="Aito IA" :to="demo ? '/prototype' : '/agent-ai'" />
      </div>
    </header>

    <div class="studio-grid">
      <section class="studio-workspace" aria-label="Área de criação da campanha">
        <q-chip v-if="reference" removable icon="description" color="deep-purple-1" text-color="deep-purple-10" class="studio-reference" @remove="reference = null">
          {{ reference.name || 'Template selecionado' }}
        </q-chip>
        <q-tabs v-grab-scroll mobile-arrows
          :model-value="section"
          align="left" inline-label no-caps
          class="studio-tabs" active-color="deep-purple-9" indicator-color="deep-purple-8"
          @update:model-value="showSection"
        >
          <q-tab name="compose" icon="draw" label="Montar disparo" />
          <q-tab name="library" icon="dashboard_customize" label="Templates" />
          <q-tab name="schedule" icon="schedule_send" label="Campanhas programadas" />
          <template v-if="centralized">
            <q-tab name="conversations" icon="forum" label="Conversas" />
            <q-tab name="webhook" icon="webhook" label="Webhook" />
            <q-tab name="official" icon="cloud_upload" label="Envio direto" />
            <q-tab name="monitor" icon="monitor_heart" label="Monitor" />
          </template>
        </q-tabs>

        <q-banner v-if="proposal" rounded class="draft-proposal q-my-md" aria-live="polite">
          <template #avatar><q-icon name="auto_awesome" color="deep-purple-8" /></template>
          <strong>{{ proposalTitle }}</strong>
          <p v-if="proposal.subject">{{ proposal.subject }}</p>
          <p v-if="proposal.message" class="proposal-message">{{ proposal.message }}</p>
          <p v-else>Veja os canais e templates sugeridos na prévia.</p>
          <template #action>
            <q-btn flat no-caps label="Dispensar" @click="proposal = null" />
            <q-btn unelevated color="deep-purple-9" no-caps label="Aplicar à prévia" @click="useProposal" />
          </template>
        </q-banner>

        <div class="studio-panel">
          <NotificationsPage
            v-if="visited.has('compose')" v-show="section === 'compose'" ref="composer" mode="campaign"
            :generated-images="generatedImages" :download-generated="assistant.download"
          />
          <TemplatesPage
            v-if="visited.has('library')" v-show="section === 'library'" ref="library" embedded
            @assistant-reference="selectReference" @library-change="composer?.refresh()"
          />
          <NotificationSchedulesPage
            v-if="visited.has('schedule')" v-show="section === 'schedule'" ref="schedules" embedded
          />
          <WhatsAppCloudPage v-if="officialSection" v-show="Object.hasOwn(officialTabs, section)" :initial-tab="officialSection" studio />
          <NotificationsPage v-if="visited.has('monitor')" v-show="section === 'monitor'" mode="logs" />
        </div>
      </section>

    </div>
    <AdminAssistant v-if="!demo" ref="conversation" scope="campaign" :workspace-context="contextText"
      @action-applied="refreshAfterAction" @draft-updated="receiveProposal" @files-updated="receiveFiles" />
  </q-page>
</template>

<style scoped>
.campaign-studio { --q-primary: var(--cloud-accent); padding-bottom: 90px; background: linear-gradient(155deg,#fdfbff,#f3ebff); }
.studio-hero {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  padding: clamp(20px, 4vw, 42px);
  border-radius: 26px;
  color: var(--cloud-ink);
  border: 1px solid var(--cloud-line);
  background: radial-gradient(ellipse at top right, #d4b3ff, transparent 65%), linear-gradient(135deg, #fbf6ff, #e4cbff);
  box-shadow: 0 16px 34px #561a9e1c;
}
.studio-heading { min-width: 0; }
.studio-eyebrow { display:flex;align-items:center;gap:8px;color: var(--cloud-accent); text-transform: uppercase; letter-spacing: .14em; font-size: .74rem; font-weight: 800; }
.studio-eyebrow .q-icon { margin-right: 5px; font-size: 1.15rem; }
.studio-hero h1 { font-size: clamp(1.85rem, 5vw, 3rem); line-height: 1.1; margin: 10px 0; letter-spacing: -.045em; font-weight: 850; }
.studio-hero p { margin: 0 0 15px; max-width: 560px; color: #584475; }
.studio-channels, .studio-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-start; }
.studio-channels .q-badge { color: #fff; border: 1px solid #ffffff70; padding: 6px 10px; gap: 6px; }
.studio-actions { justify-content: flex-end; flex: 0 0 auto; }
.studio-grid { margin-top: 20px; }
.studio-workspace, .studio-panel { min-width: 0; }
.studio-tabs { background: var(--cloud-tint); border: 1px solid var(--cloud-line); border-radius: 16px; color: var(--cloud-ink); }
.studio-tabs :deep(.q-tab--active) { background: #dfcdff; }
.studio-panel { padding-top: 14px; }
.studio-reference { max-width: 100%; margin-bottom: 10px; }
.studio-reference :deep(.q-chip__content) { overflow: hidden; text-overflow: ellipsis; }
.draft-proposal { background: var(--cloud-tint); border: 1px solid var(--cloud-line); color: var(--cloud-ink); }
.draft-proposal p { margin: 4px 0 0; }
.proposal-message { white-space: pre-wrap; max-height: 180px; overflow: auto; overflow-wrap: anywhere; }
@media (max-width: 1120px) {
  .studio-hero { flex-wrap: wrap; }
  .studio-actions { justify-content: flex-start; }
}
@media (max-width: 520px) {
  .studio-hero { border-radius: 18px; }
  .studio-actions { flex: 1 1 100%; }
}
</style>
