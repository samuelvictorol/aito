<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { api } from 'boot/axios'
import { beginGoogleLogin } from 'src/services/google-login'
import { desktopActivationSessionKey } from 'src/services/googleAuthSession'

const route = useRoute()
const activation = computed(() => {
  const value = route.query.activation
  return typeof value === 'string' && /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(value) ? value : ''
})
const code = ref('')
const sending = ref(false)
const approved = ref(false)
const needsLogin = ref(false)
const error = ref('')
const signedIn = computed(() => {
  if (needsLogin.value || route.query.google !== '1') return false
  try { return Boolean(sessionStorage.getItem(desktopActivationSessionKey(activation.value))) } catch { return false }
})

function signIn() {
  if (!activation.value) return
  try { sessionStorage.removeItem(desktopActivationSessionKey(activation.value)) } catch { /* Login reports unavailable storage. */ }
  const query = new URLSearchParams({ activation: activation.value, google: '1' })
  return beginGoogleLogin('/produto/ativar-aitozap?' + query)
}

async function authorize() {
  if (sending.value || !activation.value || !signedIn.value) return
  sending.value = true
  error.value = ''
  try {
    const key = desktopActivationSessionKey(activation.value)
    const token = sessionStorage.getItem(key)
    await api.post('/products/aitonotify/desktop-activation/approve', {
      activationId: activation.value,
      userCode: code.value.trim(),
    }, { headers: { Authorization: 'Bearer ' + token }, timeout: 15000 })
    approved.value = true
    sessionStorage.removeItem(key)
  } catch (cause) {
    needsLogin.value = cause.response?.status === 401 || cause.response?.data?.code === 'AITO_GOOGLE_REAUTH_REQUIRED'
    error.value = cause.response?.data?.message || 'Não foi possível autorizar agora. Tente novamente.'
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <main class="desktop-activation">
    <section class="activation-card" aria-labelledby="activation-title">
      <span class="activation-icon"><q-icon name="mdi-laptop-check" size="32px" /></span>
      <h1 id="activation-title">Ative o AitoZap</h1>
      <div v-if="!activation" role="alert">
        Abra a opção «Entrar com Google» no AitoZap para gerar um novo link.
      </div>
      <div v-else-if="approved" class="activation-success" role="status">
        <strong>Dispositivo autorizado</strong>
        <p>Volte ao AitoZap para continuar a instalação. Você pode fechar esta aba.</p>
      </div>
      <template v-else>
        <p>Use o Google da conta que tem a sua licença do AitoZap Desktop.</p>
        <p v-if="error" class="activation-error" role="alert">{{ error }}</p>
        <q-btn v-if="!signedIn" unelevated no-caps color="teal-9" icon="mdi-google" label="Entrar com Google" @click="signIn" />
        <q-form v-else class="activation-form" @submit="authorize">
          <q-input v-model="code" outlined label="Código exibido no AitoZap" maxlength="9" autocomplete="off"
            autocapitalize="characters" :spellcheck="false" hint="Informe o código do dispositivo que está com você." />
          <q-btn type="submit" unelevated no-caps color="teal-9" icon-right="mdi-arrow-right" label="Autorizar dispositivo"
            :disable="code.trim().length < 8" :loading="sending" />
          <q-btn flat no-caps color="teal-9" label="Trocar conta Google" :disable="sending" @click="signIn" />
        </q-form>
      </template>
    </section>
  </main>
</template>

<style scoped>
.desktop-activation {
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 24px;
  color: #103831;
  background: radial-gradient(ellipse at top, #c4f3e5, transparent 65%), #f1fbf8;
}
.activation-card {
  width: min(100%, 500px);
  background: #fff;
  border: 1px solid #cce9e0;
  border-radius: 28px;
  padding: clamp(22px, 6vw, 44px);
  box-shadow: 0 24px 80px #123d3020;
}
.activation-icon {
  display: inline-grid;
  place-items: center;
  width: 60px;
  height: 60px;
  color: #086652;
  background: #ddf8ef;
  border-radius: 17px;
}
.activation-card h1 { margin: 12px 0 8px; font-size: clamp(30px, 7vw, 44px); line-height: 1.1; font-weight: 800; }
.activation-card p { margin: 10px 0 20px; }
.activation-form { display: grid; gap: 10px; }
.activation-error { color: #9f2029; }
.activation-success { margin-top: 18px; }
</style>
