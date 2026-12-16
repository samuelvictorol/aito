<template>
  <AitoIAMaintenance v-if="maintenance || checkingAvailability" :area="maintenance" :checking="checkingAvailability" @retry="refreshAvailability" />
  <router-view v-else v-slot="{ Component }">
    <component :is="Component">
      <template v-if="canPromoteInstall && inlineInstall" #install-aitoia>
        <div class="aito-install-button aito-install-button--inline"><button type="button" class="aito-install-action" @click="installOpen = true"><q-icon name="mdi-download-box-outline" size="18px" /> Instalar Aito IA</button><button type="button" class="aito-install-close" aria-label="Ocultar botão Instalar Aito IA" @click="installDismissed = true"><q-icon name="mdi-close" size="16px" /></button></div>
      </template>
    </component>
  </router-view>
  <footer v-if="showPublicFooter" class="public-social-footer">
    <AitoSocialLinks />
    <button v-if="adPreferencesAvailable" type="button" class="public-social-footer__preferences" @click="adPreferencesOpen = true">Preferências de publicidade</button>
  </footer>
  <aside v-if="adPreferencesAvailable && (adPreferencesOpen || (!adConsent && adPage && !screenLoading && route.name !== 'aito-home'))"
    class="ad-preferences" aria-labelledby="ad-preferences-title">
    <div>
      <strong id="ad-preferences-title">Medição de anúncios</strong>
      <p>Com sua permissão, a Aito compartilha visitas, identificadores de anúncios e eventos de checkout com o TikTok para medir campanhas.</p>
      <RouterLink to="/politica-privacidade">Política de privacidade</RouterLink>
    </div>
    <div class="ad-preferences__actions">
      <q-btn outline no-caps label="Recusar" @click="chooseAdConsent('rejected')" />
      <q-btn outline no-caps label="Permitir" @click="chooseAdConsent('accepted')" />
    </div>
  </aside>
  <CosmicScene v-if="screenLoading"/>
  <AitoInstallDialog v-if="canPromoteInstall || installOpen" v-model="installOpen" :platform="platform" :native-prompt="!!installEvent" :installing="installing" @install="installAitoIA" />
  <AitoGuestRecharge :enabled="!affiliateWorkspace && Boolean(route.name) && !screenLoading && !maintenance && !checkingAvailability" />
  <AitoPaymentCheckoutNotice v-if="paymentCheckout" :key="paymentCheckout.id" :checkout="paymentCheckout" @dismiss="closePaymentCheckout" />
  <AdminProviderAlert v-if="route.meta.requiresAuth === 'admin'" />
  <AitoSupportShortcut v-if="showSupportShortcut" :signed-in="customerSession" />
  <div v-if="canPromoteInstall && !inlineInstall" ref="floatingInstall" class="aito-install-button" :class="{ 'aito-install-button--workspace': route.name?.startsWith('aito-ia'), 'aito-install-button--video': route.name === 'aito-ia-video-studio' }" :style="installPosition ? { left: `${installPosition.x}px`, top: `${installPosition.y}px`, right: 'auto' } : undefined">
    <button type="button" class="aito-install-grip" aria-label="Mover botão Instalar Aito IA" @pointerdown="startInstallDrag" @pointermove="moveInstallDrag" @pointerup="endInstallDrag" @pointercancel="endInstallDrag" @lostpointercapture="endInstallDrag" @keydown="moveInstallWithKeyboard"><q-icon name="mdi-drag-vertical" size="18px" /></button>
    <button type="button" class="aito-install-action" @click="installOpen = true"><q-icon name="mdi-download-box-outline" size="18px" /> Instalar Aito IA</button><button type="button" class="aito-install-close" aria-label="Ocultar botão Instalar Aito IA" @click="installDismissed = true"><q-icon name="mdi-close" size="16px" /></button>
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useMeta, useQuasar } from 'quasar'
import AitoSocialLinks from './components/AitoSocialLinks.vue'
import CosmicScene from './components/CosmicScene.vue'
import {screenLoading} from './services/screen-loading'
import { installPlatform, isInstalledAito, offersAitoInstall } from './services/aitoInstall'
import { siteManifest } from './services/siteManifest'
import { landingEdgeActionsVisible } from './composables/useLandingFloatingActions'
import AitoIAMaintenance from './components/AitoIAMaintenance.vue'
import { useAitoAvailabilityBoundary } from './composables/useAitoAvailability'
import { installAitoIATheme } from './composables/useAitoIATheme'
import './css/aitoia-theme.css'
import './css/liquid-glass.css'
import './css/liquid-glass-public.css'
import { applyLiquidGlassScope } from './services/liquidGlassScope'
import { useRoute, useRouter } from 'vue-router'
import { publicPageSeo } from './data/publicPagesSeo'
import { closePaymentCheckout, paymentCheckout } from './services/paymentCheckoutNotice'
import { tiktokPublicLanding, tiktokMeasurementHost, tiktokPixel } from './services/tiktokPixel'

const $q = useQuasar()
const router = useRouter()
const route = useRoute()
if (typeof document !== 'undefined') {
  document.head.querySelectorAll('[data-public-seo]').forEach(element => element.remove())
}
useMeta(() => publicPageSeo(route.path))
installAitoIATheme(route)
watch(() => [route.path, route.name], () => {
  if (typeof document !== 'undefined') applyLiquidGlassScope(document.documentElement, route)
}, { immediate: true, flush: 'sync' })
const { maintenance, checkingAvailability, refreshAvailability } = useAitoAvailabilityBoundary(route, router)
const showPublicFooter = computed(() => route.matched.length > 0 && !screenLoading.value &&
  !maintenance.value && !checkingAvailability.value && !route.meta.requiresAuth &&
  !/^\/(admin|auth|app)(\/|$)/.test(route.path))
const adConsent = ref(tiktokPixel.consent())
const adPreferencesOpen = ref(false)
const adPage = computed(() => typeof window !== 'undefined' && Boolean(tiktokPublicLanding(new URL(route.fullPath, window.location.href).href)))
const adPreferencesAvailable = computed(() => showPublicFooter.value && typeof window !== 'undefined' &&
  tiktokMeasurementHost(window.location.href) && (adPage.value || route.name === 'privacy-policy'))
const unbindAdNavigation = router.beforeEach(to => tiktokPixel.pauseBeforeNavigation(to.fullPath))
function chooseAdConsent(value) {
  tiktokPixel.setConsent(value)
  adConsent.value = value
  adPreferencesOpen.value = false
}
function refreshAdConsent() { adConsent.value = tiktokPixel.syncConsent() }
watch(() => route.fullPath, () => tiktokPixel.trackPage(), { immediate: true, flush: 'post' })
const AitoInstallDialog = defineAsyncComponent(() => import('./components/AitoInstallDialog.vue'))
const AitoGuestRecharge = defineAsyncComponent(() => import('./components/AitoGuestRecharge.vue'))
const AitoPaymentCheckoutNotice = defineAsyncComponent(() => import('./components/AitoPaymentCheckoutNotice.vue'))
watch(() => route.fullPath, () => closePaymentCheckout(paymentCheckout.value?.id))
const AdminProviderAlert = defineAsyncComponent(() => import('./components/AdminProviderAlert.vue'))
const AitoSupportShortcut = defineAsyncComponent(() => import('./components/AitoSupportShortcut.vue'))
const installEvent = shallowRef(null)
const installOpen = ref(false)
const installDismissed = ref(false)
const floatingInstall = ref(null), installPosition = ref(null)
let installDrag = null
function placeInstall(x, y) {
  const box = floatingInstall.value?.getBoundingClientRect()
  if (!box) return
  installPosition.value = { x: Math.max(4, Math.min(x, innerWidth - box.width - 4)), y: Math.max(4, Math.min(y, innerHeight - box.height - 4)) }
}
function startInstallDrag(event) {
  if (!event.isPrimary || event.button !== 0) return
  const box = floatingInstall.value?.getBoundingClientRect()
  if (!box) return
  installDrag = { id: event.pointerId, x: event.clientX - box.left, y: event.clientY - box.top }
  event.currentTarget.setPointerCapture(event.pointerId)
}
function moveInstallDrag(event) {
  if (installDrag?.id === event.pointerId) placeInstall(event.clientX - installDrag.x, event.clientY - installDrag.y)
}
function endInstallDrag(event) { if (installDrag?.id === event.pointerId) installDrag = null }
function moveInstallWithKeyboard(event) {
  const directions = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }
  const delta = directions[event.key], box = floatingInstall.value?.getBoundingClientRect()
  if (!delta || !box) return
  event.preventDefault(); placeInstall(box.left + delta[0], box.top + delta[1])
}
function clampInstallPosition() { if (installPosition.value) placeInstall(installPosition.value.x, installPosition.value.y) }
const installing = ref(false)
const installed = ref(typeof window !== 'undefined' && isInstalledAito(window))
const platform = typeof navigator === 'undefined' ? 'desktop' : installPlatform(navigator)
const inlineInstall = computed(() => route.name === 'landing-3d' || route.name === 'bio-links')
const isAitoManifest = computed(() => siteManifest(route).url === '/aitoia.webmanifest')
const hasInstallShortcut = computed(() => route.name === 'landing-3d' || offersAitoInstall(route) ||
  (!['aito-ia-gifs', 'aito-home'].includes(route.name) && Boolean(installEvent.value)))
const floatingActionsAllowed = computed(() => route.name !== 'landing-3d' || landingEdgeActionsVisible.value)
const canPromoteInstall = computed(() => floatingActionsAllowed.value && !installDismissed.value && isAitoManifest.value && !installed.value && !screenLoading.value && !maintenance.value && !checkingAvailability.value && hasInstallShortcut.value)
const customerSession = ref(false)
const affiliateWorkspace = computed(() => /^\/affiliate(?:\/|$)/.test(route.path))
const showSupportShortcut = computed(() => !screenLoading.value &&
  ['user-app', 'aito-help', 'aito-help-guide'].includes(route.name))

function refreshCustomerSession() {
  if (typeof window === 'undefined') return
  try { customerSession.value = Boolean(localStorage.getItem('aito_user_token') && !localStorage.getItem('aito_admin_token')) }
  catch { customerSession.value = false }
}

function captureInstall(event) {
  if (document.querySelector('link[rel="manifest"]')?.getAttribute('href') !== '/aitoia.webmanifest') return
  event.preventDefault()
  installEvent.value = event
}
function markInstalled() {
  if (!isAitoManifest.value) return
  installed.value = true
  installEvent.value = null
  installOpen.value = false
}
async function installAitoIA() {
  const prompt = installEvent.value
  if (!prompt || !isAitoManifest.value || installing.value) return
  installing.value = true
  installEvent.value = null
  try {
    const choice = await prompt.prompt() || await prompt.userChoice
    if (choice?.outcome === 'accepted') markInstalled()
  } catch { /* The dialog switches to browser-specific instructions. */ }
  finally { installing.value = false }
}

watch(() => route.fullPath, () => { installOpen.value = false })
watch(() => route.fullPath, refreshCustomerSession, { immediate: true })
watch(isAitoManifest, active => { if (!active) installEvent.value = null })
function handleSessionExpired(event) {
  refreshCustomerSession()
  const loginPath = event.detail?.loginPath || '/chat?auth=login'
  $q.notify({
    type: 'warning',
    position: 'top',
    icon: 'mdi-login',
    timeout: 10000,
    message: 'Sua sessão expirou. Faça login novamente.',
    actions: [{ label: 'Fazer login', color: 'white', icon: 'mdi-login', handler: () => router.push(loginPath) }],
  })
}

if (typeof window !== 'undefined') {
  window.addEventListener('aito:session-expired', handleSessionExpired)
  window.addEventListener('aito:session-changed', refreshCustomerSession)
  window.addEventListener('storage', refreshCustomerSession)
  window.addEventListener('storage', refreshAdConsent)
  window.addEventListener('beforeinstallprompt', captureInstall)
  window.addEventListener('appinstalled', markInstalled)
  window.addEventListener('resize', clampInstallPosition)
}
onBeforeUnmount(() => {
  unbindAdNavigation()
  if (typeof document !== 'undefined') applyLiquidGlassScope(document.documentElement, null)
  window.removeEventListener('aito:session-expired', handleSessionExpired)
  window.removeEventListener('aito:session-changed', refreshCustomerSession)
  window.removeEventListener('storage', refreshCustomerSession)
  window.removeEventListener('storage', refreshAdConsent)
  window.removeEventListener('beforeinstallprompt', captureInstall)
  window.removeEventListener('appinstalled', markInstalled)
  window.removeEventListener('resize', clampInstallPosition)
})
</script>

<style scoped>
.aito-install-button { position: fixed; top: calc(72px + env(safe-area-inset-top)); right: max(12px, env(safe-area-inset-right)); z-index: 40; display: flex; align-items: stretch; border: 1px solid #5ead9e; border-radius: .55rem; background: #0c2a28; color: #c0fcf0; cursor: pointer; font: inherit; font-size: .75rem; }
.aito-install-button--video { z-index: 30; } /* Keep both sticky studio toolbars clickable while scrolling. */
.aito-install-grip { display:flex; align-items:center; justify-content:center; padding:0 3px; border:0; border-right:1px solid currentColor; background:transparent; color:inherit; touch-action:none; cursor:grab; }
.aito-install-grip:active { cursor:grabbing; }
.aito-install-action, .aito-install-close { display: flex; align-items: center; gap: .4rem; border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; }
.aito-install-action { padding: .45rem .65rem; }
.aito-install-close { padding: 0 .45rem; border-left: 1px solid #5ead9e; }
.aito-install-button--inline { position: static; pointer-events: auto; }
html[data-aito-ia-theme='light'] .aito-install-button { background: var(--aito-ai-panel); color: var(--aito-ai-accent); border-color: var(--aito-ai-line); }
html[data-aito-ia-theme='light'] .aito-install-close { border-color: var(--aito-ai-line); }
@media (max-width: 670px) {
  .aito-install-button--workspace { top: calc(105px + env(safe-area-inset-top)); }
}
</style>

<style scoped>
.public-social-footer { padding:16px; background:#151719; color:#fafafa; }
.public-social-footer__preferences { display:block; margin:8px auto 0; padding:6px 12px; border:0; background:transparent; color:inherit; font:inherit; font-size:.8rem; text-decoration:underline; cursor:pointer; }
.ad-preferences { position:fixed; z-index:600; inset:auto auto calc(68px + env(safe-area-inset-bottom)) 12px; display:grid; gap:12px; width:min(420px, calc(100vw - 24px)); padding:14px; border:1px solid #52625e; border-radius:12px; background:#172321; color:#fff; box-shadow:0 8px 30px #0004; }
.ad-preferences p { margin:4px 0; font-size:.83rem; line-height:1.45; }
.ad-preferences a { color:#c7efe5; font-size:.8rem; }
.ad-preferences__actions { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:8px; }
:global(body:has(.video-studio__composer) .public-social-footer) { padding-bottom:calc(85px + env(safe-area-inset-bottom)); }
</style>
