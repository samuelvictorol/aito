<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { AITO_INSTALL_PATH } from 'src/services/aitoInstall'
import { useAitoIATheme } from 'src/composables/useAitoIATheme'

const open = defineModel({ type: Boolean, required: true })
const props = defineProps({ platform: { type: String, required: true }, nativePrompt: Boolean, installing: Boolean })
const emit = defineEmits(['install'])
const route = useRoute()
const { isDark } = useAitoIATheme()
const onInstallPage = computed(() => route.path === AITO_INSTALL_PATH)
const canInstall = computed(() => props.platform !== 'ios' && (props.nativePrompt || props.installing))
const deviceIcon = computed(() => ({ ios: 'mdi-apple', android: 'mdi-android', desktop: 'mdi-monitor' })[props.platform])
const iosSteps = [
  { title: 'Abra no Safari', instruction: 'Abra a Aito IA no Safari. Toque no menu da página (ícone à esquerda da barra de endereço), ou diretamente no botão Compartilhar, dependendo do layout do Safari.', image: '/install-ios/passo-1.webp', alt: 'Tela Aito IA no Safari, com o botão de menu circulado em azul junto à barra de endereço.' },
  { title: 'Compartilhe a página', instruction: 'No menu do Safari, toque em Compartilhar.', image: '/install-ios/passo-2.webp', alt: 'Menu da página do Safari com Compartilhar destacado em azul.' },
  { title: 'Adicione à Tela de Início', instruction: 'Role a lista de opções e toque em Adicionar à Tela de Início. Se disponível, ative Abrir como App Web e toque em Adicionar.', image: '/install-ios/passo-3.webp', alt: 'Menu de compartilhamento do iOS com Adicionar à Tela de Início destacado em azul.' },
  { title: 'Pronto! Abra a Aito IA', instruction: 'O ícone da Aito IA aparece junto aos demais aplicativos na Tela de Início do iPhone.', image: '/install-ios/passo-4.webp', alt: 'Tela de Início do iPhone mostrando o aplicativo Aito IA instalado.' },
]
const iosStepIndex = ref(0)
const iosStep = computed(() => iosSteps[iosStepIndex.value])
const expandedScreenshot = ref(false)
watch(open, value => {
  if (value) iosStepIndex.value = 0
  else expandedScreenshot.value = false
})
function changeStep(offset) { iosStepIndex.value = Math.max(0, Math.min(iosSteps.length - 1, iosStepIndex.value + offset)) }
</script>

<template>
  <q-dialog v-model="open" aria-labelledby="aito-install-title">
    <q-card :dark="isDark" class="install-card" :class="{ 'install-card--ios': platform === 'ios' }">
      <div class="install-card__content">
        <header class="install-card__header">
          <img src="/icons/aitoia-180.png" alt="" width="52" height="52" />
          <q-btn v-close-popup flat round icon="mdi-close" aria-label="Fechar instalação" />
        </header>
        <h2 id="aito-install-title">Instale o Aito IA</h2>

        <div v-if="!canInstall" class="install-card__guide">
          <!-- Safari icon: Apple's iPhone User Guide (Adicionar um site à Tela de Início). -->
          <img v-if="platform === 'ios'" class="install-card__safari" src="/install-ios/safari.png" width="44" height="44" alt="Safari" />
          <q-icon v-else :name="deviceIcon" size="22px" />
          <div>
            <strong>{{ platform === 'ios' ? 'No iPhone ou iPad' : platform === 'android' ? 'No Chrome para Android' : 'No computador' }}</strong>
            <div v-if="platform === 'ios'" class="install-card__ios-intro">Use o navegador Safari e siga os quatro passos ilustrados abaixo.</div>
            <ol v-else-if="platform === 'android'">
              <li>Abra o Aito IA no Chrome e toque em <b>⋮</b>.</li>
              <li>Toque em <b>Adicionar à tela inicial</b> ou <b>Instalar app</b> e confirme.</li>
            </ol>
            <ol v-else>
              <li>Abra o Aito IA no Chrome ou Edge.</li>
              <li>Use o ícone de instalação na barra de endereço ou procure <b>Instalar página como app</b> no menu do navegador.</li>
            </ol>
          </div>
        </div>

        <section v-if="platform === 'ios'" class="install-card__steps" aria-label="Passo a passo da instalação no iOS">
          <div class="install-card__progress" role="group" aria-label="Escolher passo">
            <button v-for="(step, index) in iosSteps" :key="step.title" type="button" :aria-label="'Passo ' + (index + 1) + ': ' + step.title" :aria-pressed="iosStepIndex === index" @click="iosStepIndex = index">{{ index + 1 }}</button>
          </div>
          <div class="install-card__step" aria-live="polite">
            <strong>{{ iosStepIndex + 1 }}. {{ iosStep.title }}</strong>
            <p>{{ iosStep.instruction }}</p>
            <button class="install-card__screenshot" type="button" :aria-label="'Ampliar imagem: ' + iosStep.title" @click="expandedScreenshot = true">
              <img :key="iosStep.image" :src="iosStep.image" :alt="iosStep.alt" decoding="async" />
              <span><q-icon name="mdi-arrow-expand" /> Ampliar imagem</span>
            </button>
          </div>
        </section>
      </div>

      <footer class="install-card__footer">
        <div v-if="platform === 'ios'" class="install-card__step-nav" role="group" aria-label="Navegar pelos passos">
          <q-btn flat dense no-caps icon="mdi-chevron-left" label="Anterior" :disable="iosStepIndex === 0" @click="changeStep(-1)" />
          <span>{{ iosStepIndex + 1 }} de {{ iosSteps.length }}</span>
          <q-btn flat dense no-caps icon-right="mdi-chevron-right" label="Próximo" :disable="iosStepIndex === iosSteps.length - 1" @click="changeStep(1)" />
        </div>

        <q-btn v-if="canInstall" unelevated no-caps class="install-card__action" icon="mdi-download-box-outline"
          label="Instalar Aito IA" :loading="installing" @click="emit('install')" />
        <q-btn v-else-if="!onInstallPage" v-close-popup unelevated no-caps class="install-card__action"
          :to="AITO_INSTALL_PATH" icon="mdi-arrow-right" label="Abrir Aito IA" />
        <q-btn v-else v-close-popup unelevated no-caps class="install-card__action" label="Entendi" />
      </footer>
    </q-card>
  </q-dialog>
  <q-dialog v-model="expandedScreenshot" maximized transition-show="fade" transition-hide="fade">
    <q-card class="install-card__full-image">
      <header><strong>{{ iosStep.title }}</strong><q-btn v-close-popup flat round icon="mdi-close" aria-label="Fechar imagem ampliada" /></header>
      <div><img :src="iosStep.image" :alt="iosStep.alt" /></div>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.install-card { --install-card-padding: clamp(18px, 5vw, 28px); width: min(440px, 100%); padding: var(--install-card-padding); border: 1px solid #519d8f80; border-radius: 20px; background: radial-gradient(ellipse at top left, #1b5249, transparent 68%), #091c1b; color: #effcf8; }
.install-card__header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.install-card__header img { border-radius: 13px; }
.install-card h2 { margin: 16px 0 14px; font-size: clamp(1.45rem, 5vw, 1.9rem); font-weight: 750; line-height: 1.15; }
.install-card p { margin: 0 0 18px; color: #c3dbd4; }
.install-card__guide { display: grid; grid-template-columns: auto 1fr; gap: 12px; padding: 14px; margin-bottom: 16px; background: #173a36; border-radius: 12px; }
.install-card__guide > .q-icon { color: #99f1dd; }
.install-card--ios { display: grid; grid-template-rows: minmax(0, 1fr) auto; width: min(510px, 100%); max-width: calc(100vw - 24px); max-height: calc(100dvh - 48px); padding: 0; overflow: hidden; }
.install-card--ios .install-card__content { min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: var(--install-card-padding) var(--install-card-padding) 0; }
.install-card--ios .install-card__footer {
  display: grid; gap: 6px; padding: 8px var(--install-card-padding) max(12px, env(safe-area-inset-bottom));
  border-top: 1px solid #519d8f65;
}
.install-card__step-nav .q-btn { min-height: 36px; }
.install-card__safari { border-radius: 10px; object-fit: contain; align-self: center; }
.install-card__ios-intro { color: #d5e9e3; margin-top: 3px; font-size: .88rem; line-height: 1.4; }
.install-card__steps { display: grid; gap: 8px; margin-bottom: 14px; }
.install-card__progress { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.install-card__progress button { min-height: 32px; border: 1px solid #519d8f80; background: transparent; color: inherit; border-radius: 10px; font-weight: 750; cursor: pointer; }
.install-card__progress button[aria-pressed="true"] { background: #a7efde; color: #102e28; border-color: #a7efde; }
.install-card__step { min-width: 0; padding: 10px; border: 1px solid #519d8f65; border-radius: 12px; background: #14302e; }
.install-card__step strong { display: block; margin-bottom: 5px; }
.install-card__step p { line-height: 1.4; margin: 0 0 9px; font-size: .85rem; }
.install-card__screenshot { display: grid; width: 100%; border: 0; gap: 6px; padding: 0; background: transparent; color: inherit; text-align: center; cursor: zoom-in; font: inherit; }
.install-card__screenshot img { display: block; width: 100%; max-height: min(40dvh, 380px); object-fit: contain; border-radius: 8px; }
.install-card__screenshot span { font-size: .75rem; opacity: .8; }
.install-card__step-nav { display: flex; align-items: center; justify-content: space-between; gap: 4px; font-size: .78rem; color: inherit; }
.install-card__full-image { display: grid; grid-template-rows: auto minmax(0,1fr); background: #0d1111; color: #f2ffff; height: 100dvh; }
.install-card__full-image header { display: flex; align-items: center; justify-content: space-between; padding: 12px max(14px, env(safe-area-inset-right)) 12px max(14px, env(safe-area-inset-left)); }
.install-card__full-image > div { min-height: 0; padding: 0 8px 12px; }
.install-card__full-image img { width: 100%; height: 100%; object-fit: contain; }
.install-card__guide ol { padding-inline-start: 19px; margin: 6px 0 0; color: #d5e9e3; }
.install-card__guide li + li { margin-top: 4px; }
.install-card__action { min-height: 44px; width: 100%; background: #a7efde; color: #102e28; font-weight: 700; }
html[data-aito-ia-theme='light'] .install-card { background: var(--aito-ai-glow), var(--aito-ai-panel); border-color: var(--aito-ai-line); color: var(--aito-ai-text); }
html[data-aito-ia-theme='light'] .install-card :is(p, ol) { color: var(--aito-ai-muted); }
html[data-aito-ia-theme='light'] .install-card__guide { background: var(--aito-ai-accent-soft); }
html[data-aito-ia-theme='light'] .install-card__guide > .q-icon { color: var(--aito-ai-accent); }
html[data-aito-ia-theme='light'] .install-card__ios-intro { color: var(--aito-ai-muted); }
html[data-aito-ia-theme='light'] .install-card__step { background: var(--aito-ai-panel); border-color: var(--aito-ai-line); }
html[data-aito-ia-theme='light'] .install-card__progress button[aria-pressed="true"] { background: var(--aito-ai-accent); color: #fff; }
html[data-aito-ia-theme='light'] .install-card__action { background: var(--aito-ai-gradient); color: var(--aito-ai-on-accent); }
@media (max-width: 520px) {
  .install-card--ios { --install-card-padding: 14px; }
  .install-card--ios .install-card__header img { width: 44px; height: 44px; }
  .install-card--ios h2 { margin-top: 10px; }
  .install-card--ios .install-card__guide { padding: 10px; margin-bottom: 10px; }
  .install-card__steps { gap: 6px; margin-bottom: 8px; }
  .install-card__screenshot img { max-height: min(29dvh, 300px); }
}
</style>
