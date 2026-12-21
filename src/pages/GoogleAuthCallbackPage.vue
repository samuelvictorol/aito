<template>
  <q-layout view="lHh Lpr lFf" class="google-callback">
    <q-page-container>
      <q-page class="google-callback__page flex flex-center">
        <div class="google-callback__panel" role="status" aria-live="polite">
          <q-spinner-gears color="secondary" size="42px" />
          <strong>Concluindo seu acesso</strong>
          <span>{{ message }}</span>
        </div>
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import { useRouter } from 'vue-router'
import { api } from 'boot/axios'
import { takeGoogleLoginIntent } from 'src/services/google-login'
import { metaPixel } from 'src/services/metaPixel'
import { privateRegistrationAttribution, trackRegistration } from 'src/services/aitoiaMilestones'
import { desktopActivationId, desktopActivationSessionKey, googleFailurePath, googleSuccessPath, persistGoogleSession, takeGoogleExchange } from 'src/services/googleAuthSession'

const $q = useQuasar(), router = useRouter(), message = ref('Validando sua conta Google…')

onMounted(async () => {
  const params = new URLSearchParams(window.location.hash.slice(1))
  window.history.replaceState(window.history.state, '', '/auth/google/callback')
  let intent
  try {
    intent = takeGoogleLoginIntent(params.get('audience'))
    const { audience, target, matches } = intent
    const exchange = takeGoogleExchange(sessionStorage, params.get('code'))
    if (!matches || params.get('session') !== '1') throw new Error(params.get('error') || 'Inicie novamente o acesso com o Google.')
    const attribution = privateRegistrationAttribution(metaPixel, audience, target)
    const { data } = await api.post('/auth/google/session', {
      ...exchange, audience: audience === 'affiliate' ? 'affiliate' : 'user', ...attribution,
    })
    const activation = desktopActivationId(target)
    if (activation) {
      if (!data?.token || !['user', 'customer'].includes(data?.user?.role)) {
        throw new Error('Use a conta Google vinculada à sua licença do AitoZap.')
      }
      sessionStorage.setItem(desktopActivationSessionKey(activation), data.token)
      await router.replace(target)
      return
    }
    const role = persistGoogleSession(localStorage, data, audience)
    window.dispatchEvent(new Event('aito:session-changed'))
    message.value = 'Acesso confirmado. Redirecionando…'
    const failure = await router.replace(googleSuccessPath(role, target))
    if (!failure && !attribution.metaAttribution) void trackRegistration(metaPixel, role, data.registrationCompleted, window.location.href)
  } catch (error) {
    $q.notify({ type: 'negative', message: params.get('error') || error.response?.data?.message || error.message || 'Não foi possível concluir o acesso com o Google.' })
    await router.replace(googleFailurePath(intent?.audience, intent?.target))
  }
})
</script>

<style scoped>
.google-callback__page {
  min-height: 100vh;
  color: #effffb;
  background: radial-gradient(circle at 50% 20%, rgba(19, 188, 157, 0.18), transparent 25rem), #03090b;
}

.google-callback__panel {
  display: grid;
  width: min(90vw, 24rem);
  padding: 2rem;
  justify-items: center;
  gap: 0.8rem;
  border: 1px solid rgba(19, 188, 157, 0.3);
  border-radius: 1rem;
  background: rgba(4, 24, 25, 0.78);
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.36);
  text-align: center;
}

.google-callback__panel strong { font-size: 1.05rem; }
.google-callback__panel span { color: rgba(230, 255, 250, 0.68); font-size: 0.8rem; }
</style>
