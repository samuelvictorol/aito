<script setup>
import { computed, ref } from 'vue'
import LandingVideoMonitor from './landing3d/LandingVideoMonitor.vue'
import MultichannelBenefits from './MultichannelBenefits.vue'
import SolutionChatSimulator from './SolutionChatSimulator.vue'
import { desktopSolutions } from 'src/data/desktopSolutions'
import { desktopSolutionVideos } from 'src/data/landingHeroVideo'
import { getSimulatorFlow } from 'src/data/solutionSimulator'

const channel = ref('whatsapp')
const telegramScenario = ref('support')
const telegram = computed(() => channel.value === 'telegram')
const telegramFlow = computed(() => getSimulatorFlow(telegramScenario.value, 'telegram'))
const channels = [
  { id: 'whatsapp', label: 'WhatsApp Web', icon: 'mdi-whatsapp' },
  { id: 'telegram', label: 'Telegram', icon: 'mdi-send-outline' },
]
const whatsappModule = {
  id: 'chatbots', tone: 'green', name: 'WHATSAPP WEB E CHATBOTS', icon: 'mdi-whatsapp', ...desktopSolutions.bot,
  video: desktopSolutionVideos.botBuilder, videoSlot: 'desktop-botbuilder',
  videoTitle: 'Conheça o WhatsApp Bot Builder', videoIntro: 'Do primeiro card à conversa pronta.',
}
const telegramModule = {
  id: 'chatbots', tone: 'telegram', name: 'TELEGRAM E CHATBOTS', icon: 'mdi-send-outline', ...desktopSolutions.telegram,
}

const modules = computed(() => [
  telegram.value ? telegramModule : whatsappModule,
  { id: 'notificacoes', tone: 'blue', name: 'CAMPANHAS E NOTIFICAÇÕES', icon: 'mdi-bullhorn-outline', ...desktopSolutions.notifications,
    video: desktopSolutionVideos.notifications, videoSlot: 'desktop-notifications', videoTitle: 'Notificações com a API oficial', videoIntro: 'Da preparação à entrega em cada canal.' },
  { id: 'agentes', tone: 'gold', name: 'AITO IA', icon: 'mdi-auto-fix', ...desktopSolutions.agent },
])

function selectChannel(value) {
  if (value === channel.value) return
  telegramScenario.value = 'support'
  channel.value = value
}

const actionPreview = [
  { icon: 'mdi-message-text-outline', text: 'Você descreve a tarefa' },
  { icon: 'mdi-playlist-check', text: 'O agente prepara as ações' },
  { icon: 'mdi-check-decagram-outline', text: 'Sua equipe revisa e autoriza' },
]
</script>

<template>
  <section v-for="item in modules" :id="item.id" :key="item.id" class="desktop-module"
    :class="`desktop-module--${item.tone}`" :aria-labelledby="`${item.id}-title`">
    <div class="desktop-module__heading">
      <div v-if="item.id === 'chatbots'" class="desktop-module__channels" role="group" aria-label="Canal de chatbot">
        <button v-for="option in channels" :key="option.id" type="button" :aria-pressed="channel === option.id"
          @click="selectChannel(option.id)"><q-icon :name="option.icon" aria-hidden="true" />{{ option.label }}</button>
      </div>
      <span class="desktop-module__kicker"><q-icon :name="item.icon" aria-hidden="true" />{{ item.name }}</span>
      <h2 :id="`${item.id}-title`">{{ item.title }}</h2>
      <p>{{ item.summary }}</p>
      <a v-if="item.id === 'chatbots'" href="#simulador-chatbot" class="desktop-module__try-link">
        <q-icon name="mdi-gesture-tap" aria-hidden="true" /> Testar o bot <q-icon name="mdi-arrow-down" aria-hidden="true" />
      </a>
    </div>

    <div class="desktop-module__grid">
      <div class="desktop-module__features" :aria-label="`Recursos de ${item.name}`">
        <details v-for="(feature, index) in item.features" :key="feature.title" :open="index === 0">
          <summary><q-icon :name="feature.icon" aria-hidden="true" />{{ feature.title }}<q-icon name="mdi-chevron-down" class="desktop-module__chevron" aria-hidden="true" /></summary>
          <p>{{ feature.text }}</p>
        </details>
      </div>
      <LandingVideoMonitor v-if="item.video" :video="item.video" :video-slot="item.videoSlot" :title="item.videoTitle" :headline="item.videoTitle"
        eyebrow="DEMONSTRAÇÃO DO MÓDULO" :description="item.videoIntro" />
      <div v-else-if="item.id === 'chatbots'" class="desktop-module__preview telegram-builder" aria-labelledby="telegram-builder-title">
        <header class="desktop-module__preview-top">
          <img src="/brands/telegram.svg" alt="" width="32" height="32" loading="lazy" />
          <div><strong id="telegram-builder-title">Telegram Bot Builder</strong><small>{{ telegramFlow.business }}</small></div>
        </header>
        <div class="telegram-builder__start"><q-icon name="mdi-play-circle-outline" aria-hidden="true" /><code>/start</code><span>Menu principal</span></div>
        <div :key="telegramScenario" class="telegram-builder__menus">
          <details v-for="([label, target], index) in telegramFlow.nodes.start.options" :key="target" :open="index === 0">
            <summary><q-icon name="mdi-source-branch" aria-hidden="true" />{{ label }}<q-icon name="mdi-chevron-down" class="desktop-module__chevron" aria-hidden="true" /></summary>
            <ul v-if="telegramFlow.nodes[target].options">
              <li v-for="([option]) in telegramFlow.nodes[target].options" :key="option">{{ option }}</li>
            </ul>
            <p v-else>{{ telegramFlow.nodes[target].text }}</p>
          </details>
        </div>
      </div>
      <div v-else class="desktop-module__preview" aria-label="Exemplo de fluxo de trabalho da Aito IA">
        <div class="desktop-module__preview-top"><img src="/ia.gif" alt="" width="48" height="48" loading="lazy" /> <strong>Aito IA</strong><span>EXEMPLO</span></div>
        <p class="desktop-module__prompt">“Prepare um lembrete pelo WhatsApp oficial, Telegram e Gmail para a equipe revisar.”</p>
        <ol><li v-for="step in actionPreview" :key="step.text"><q-icon :name="step.icon" aria-hidden="true" />{{ step.text }}</li></ol>
      </div>
    </div>

    <template v-if="item.id === 'notificacoes'">
      <MultichannelBenefits />
      <p class="desktop-module__boundary"><q-icon name="mdi-shield-check-outline" aria-hidden="true" />
        Os envios oficiais seguem as permissões, os modelos e os limites da sua conta Meta.
        <a href="https://business.whatsapp.com/policy" target="_blank" rel="noopener noreferrer">Políticas do WhatsApp</a>
      </p>
    </template>

    <template v-else-if="item.id === 'chatbots'">
      <div id="simulador-chatbot" class="desktop-module__simulator">
        <div>
          <span class="desktop-module__kicker"><q-icon name="mdi-gesture-tap" aria-hidden="true" /> TESTE INTERATIVO</span>
          <h3>{{ telegram ? 'Explore os menus do bot no Telegram.' : 'Esse bot responde a você.' }}</h3>
          <p>{{ telegram ? 'Escolha um cenário e percorra os submenus. Digite /start ou use o botão de menu para voltar ao início.' : 'Escolha um cenário no celular e toque em uma resposta. Veja a conversa avançar até um agendamento, um pagamento ou um pedido.' }}</p>
          <span class="desktop-module__simulator-note"><q-icon name="mdi-lock-outline" aria-hidden="true" /> Cenários fictícios, sem conectar sua conta.</span>
        </div>
        <div class="interactive-demo">
          <div class="interactive-demo__invite"><q-icon :name="telegram ? 'mdi-send-outline' : 'mdi-cellphone-play'" aria-hidden="true" /><strong>Escolha um cenário para começar</strong></div>
          <SolutionChatSimulator :key="channel" :channel="channel" @scenario="value => { if (telegram) telegramScenario = value }" />
        </div>
      </div>
      <p v-if="telegram" class="desktop-module__boundary"><q-icon name="mdi-send-outline" aria-hidden="true" /> No Telegram, o visitante inicia a conversa com o bot antes de receber atendimento no privado.</p>
      <p v-else class="desktop-module__boundary"><q-icon name="mdi-qrcode" aria-hidden="true" /> O QR Code conecta uma sessão do WhatsApp Web, uma modalidade não oficial. Use a API oficial para notificações em escala.</p>
    </template>

    <p v-else class="desktop-module__boundary"><img src="/aitotokens.svg" alt="" width="28" height="28" loading="lazy" /> AitoTokens acompanham o uso da Aito IA por licença. Consulte o saldo e o histórico de recargas na sua conta.</p>
  </section>
</template>

<style scoped>
.desktop-module {
  --module-text: #12364f;
  --module-muted: #33576d;
  --module-accent: #14669e;
  --module-line: #75b3d568;
  --module-tint: #cdeeff;
  --module-base: #f6fbff;
  color: var(--module-text);
  background: radial-gradient(ellipse at 90% 0%, var(--module-tint), transparent 66%), var(--module-base);
  min-height: calc(100svh - var(--nav-clearance, 102px));
  display: flex;
  flex-direction: column;
  justify-content: center;
  margin-inline: calc(-1 * var(--solutions-gutter, 18px));
  padding: clamp(44px, 7vw, 104px) var(--solutions-gutter, 18px);
  scroll-margin-top: var(--nav-clearance, 102px);
}
.desktop-module--green { --module-text: #143b30; --module-muted: #335e4f; --module-accent: #087452; --module-line: #7bc8a571; --module-tint: #b9efdb; --module-base: #f3fff8; }
.desktop-module--telegram { --module-text: #153951; --module-muted: #38596f; --module-accent: #175f8e; --module-line: #83b9d2a0; --module-tint: #b9e4fa; --module-base: #edf8ff; }
.desktop-module--gold { --module-text: #48300f; --module-muted: #654d26; --module-accent: #8b5912; --module-line: #d8b17175; --module-tint: #ffe3a8; --module-base: #fffdfa; }
.desktop-module__channels {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  width: fit-content;
  margin-bottom: 22px;
  padding: 5px;
  border: 1px solid var(--module-line);
  border-radius: 15px;
  background: #ffffffad;
}
.desktop-module__channels button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 9px 14px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--module-text);
  font: inherit;
  font-size: .85rem;
  font-weight: 700;
  cursor: pointer;
}
.desktop-module__channels button[aria-pressed="true"] { color: white; background: var(--module-accent); }
.desktop-module__channels button:focus-visible { outline: 2px solid var(--module-accent); outline-offset: 3px; }
.desktop-module__heading { max-width: 650px; margin-bottom: clamp(22px, 3.5vw, 40px); }
.desktop-module__kicker { display: inline-flex; align-items: center; gap: 8px; color: var(--module-accent); font-size: 11px; font-weight: 800; letter-spacing: .12em; }
.desktop-module__kicker .q-icon { font-size: 20px; }
.desktop-module h2 { margin: 12px 0; font-size: clamp(30px, 4vw, 53px); font-weight: 760; line-height: 1.1; letter-spacing: -.04em; }
.desktop-module p { margin: 0; color: var(--module-muted); line-height: 1.65; }
.desktop-module__grid { display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: clamp(20px, 4vw, 44px); }
.desktop-module__grid > * { min-width: 0; }
.desktop-module__features { display: grid; gap: 8px; }
.desktop-module details { border: 1px solid var(--module-line); border-radius: 13px; background: #ffffffd9; }
.desktop-module summary { display: grid; grid-template-columns: 22px minmax(0, 1fr) 18px; align-items: center; gap: 11px; padding: 14px; font-size: .89rem; font-weight: 750; cursor: pointer; list-style: none; }
.desktop-module summary::-webkit-details-marker { display: none; }
.desktop-module summary:focus-visible { outline: 2px solid var(--module-accent); outline-offset: 2px; border-radius: 12px; }
.desktop-module summary .q-icon { color: var(--module-accent); font-size: 19px; }
.desktop-module details[open] .desktop-module__chevron { transform: rotate(180deg); }
.desktop-module details p { padding: 0 14px 15px 47px; font-size: .8rem; }
.desktop-module :deep(.channel-benefits) { padding: 24px 0 0; margin-top: 30px; color: #12364f; border-top-color: var(--module-line); }
.desktop-module :deep(.channel-benefits > header) { margin-bottom: 16px; }
.desktop-module :deep(.channel-benefits h2) { font-size: clamp(23px, 3vw, 32px); margin: 9px 0; }
.desktop-module :deep(.channel-benefits__eyebrow),.desktop-module :deep(.channel-benefits h2 em) { color: #14669e; }
.desktop-module :deep(.channel-benefits p),.desktop-module :deep(.channel-benefits small) { color: #33576d !important; }
.desktop-module :deep(.channel-benefits__grid > article) { padding: 17px; border-color: var(--module-line) !important; background: #fff !important; }
.desktop-module :deep(.channel-benefits__grid .q-icon) { color: #14669e !important; }
.desktop-module :deep(.channel-benefits h3) { font-size: 17px; }
.desktop-module__boundary { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-top: 19px !important; font-size: .76rem; }
.desktop-module__boundary .q-icon { color: var(--module-accent); font-size: 19px; }
.desktop-module__boundary a { color: var(--module-accent) !important; font-weight: 750; text-decoration: underline; }
.desktop-module__try-link { display: inline-flex; align-items: center; gap: 10px; min-height: 48px; margin-top: 22px; padding: 12px 18px; border: 1px solid var(--module-line); border-radius: 12px; background: #ffffffbd; color: var(--module-accent) !important; font-size: .85rem; font-weight: 800; text-decoration: none; }
.desktop-module__try-link:hover { background: #fff; }
.desktop-module--telegram .desktop-module__simulator { background: #e3f2fc; }
.desktop-module--telegram .interactive-demo { border-color: #78b2d1; background: linear-gradient(135deg, #d9eefb, #fff); box-shadow: 0 16px 45px #155b8324; }
.desktop-module--telegram .interactive-demo__invite { color: var(--module-accent); }
.desktop-module__simulator { display: grid; grid-template-columns: 1fr minmax(260px, 365px); align-items: center; gap: clamp(16px, 5vw, 64px); margin-top: 32px; padding: clamp(15px, 4vw, 36px); border: 1px solid var(--module-line); border-radius: 21px; background: #dff6ec; scroll-margin-top: 102px; }
.desktop-module__simulator h3 { margin: 12px 0; font-size: clamp(23px, 3.6vw, 38px); line-height: 1.15; font-weight: 750; }
.desktop-module__simulator-note { display: inline-flex; align-items: center; gap: 6px; margin-top: 14px; font-size: .75rem; color: var(--module-muted); }
.desktop-module__preview { padding: clamp(14px, 3vw, 25px); border: 1px solid var(--module-line); border-radius: 18px; background: #fff; box-shadow: 0 14px 30px #71501013; }
.desktop-module__preview-top { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; margin-bottom: 10px; }
.desktop-module__preview-top span { margin-left: auto; color: var(--module-accent); font-size: 9px; font-weight: 800; letter-spacing: .1em; }
.desktop-module__preview .desktop-module__prompt { padding: 12px; background: #fff3d9; border-radius: 10px; font-size: .85rem; }
.desktop-module__preview ol { list-style: none; display: grid; gap: 10px; margin: 14px 0 0; padding: 0; }
.desktop-module__preview li { display: flex; align-items: center; gap: 9px; padding: 9px 0; font-size: .84rem; color: var(--module-muted); }
.desktop-module__preview li .q-icon { color: var(--module-accent); font-size: 21px; }
.telegram-builder { max-width: 100%; }
.telegram-builder__start { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin: 15px 0; padding: 12px; border-radius: 10px; background: #e5f4fd; color: var(--module-text); }
.telegram-builder__start .q-icon { color: var(--module-accent); font-size: 20px; }
.telegram-builder__start code { font-weight: 700; }
.telegram-builder header small { display: block; color: var(--module-muted); }
.telegram-builder__menus { display: grid; gap: 6px; padding-left: 12px; border-left: 2px solid var(--module-line); }
.telegram-builder__menus ul { display: grid; gap: 5px; margin: 0; padding: 0 12px 12px 46px; list-style: none; }
.telegram-builder__menus li { padding: 6px 9px; border-radius: 7px; background: #edf7fe; font-size: .78rem; }
@media (max-width: 760px) {
  .desktop-module__grid,.desktop-module__simulator { grid-template-columns: 1fr; }
  .desktop-module__simulator { scroll-margin-top: var(--nav-clearance, 124px); }
  .desktop-module__simulator .interactive-demo { width: min(100%, 365px); margin: auto; }
}
</style>
