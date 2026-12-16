<script setup>
import { computed, onMounted, ref } from 'vue'
import { api } from 'boot/axios'

const props = defineProps({ slug: { type: String, required: true } })
const channels = {
  whatsapp_cloud: 'WhatsApp · API oficial',
  whatsapp_web: 'WhatsApp Web',
  telegram: 'Telegram',
  email: 'E-mail',
}
const prefix = '/desktop-public/' + props.slug + '/api/my-profile'
const kind = ref('email')
const identifier = ref('')
const busy = ref(false)
const error = ref('')
const status = ref('')
const whatsapp = ref('')
const authorized = ref([])
const selected = ref('')
let session = ''
const signedIn = ref(false)
const available = computed(() => authorized.value.filter(item => item.authorized && channels[item.channel]))

function safeWhatsappUrl(value) {
  try {
    const url = new URL(value)
    const message = url.searchParams.get('text') || ''
    if (url.origin === 'https://wa.me' && !url.username && !url.password && !url.hash
      && /^\/[1-9]\d{7,14}$/.test(url.pathname) && /^\/login(?:\s|$)/i.test(message)) return url.href
  } catch { /* A phone request may have no WhatsApp link. */ }
  return ''
}

async function post(action, input, token) {
  const response = await api.post(prefix + action, input, {
    withCredentials: false,
    headers: token ? { Authorization: 'Bearer ' + token } : {},
    timeout: 25000,
  })
  return response.data?.data
}

async function requestAccess() {
  if (!identifier.value.trim() || busy.value) return
  busy.value = true
  error.value = ''
  status.value = ''
  whatsapp.value = ''
  try {
    const data = await post('/request-login', { identifierType: kind.value, identifier: identifier.value.trim() })
    whatsapp.value = safeWhatsappUrl(data?.whatsappUrl)
    if (whatsapp.value) status.value = 'Envie a mensagem pronta no WhatsApp para receber seu link.'
    else if (data?.deliveryChannel === 'email') status.value = 'Abra o link enviado ao e-mail cadastrado.'
    else error.value = 'Não foi possível emitir o link. Confira os dados e tente novamente.'
  } catch {
    error.value = 'Não foi possível emitir o link. Confira os dados e tente novamente.'
  } finally {
    busy.value = false
  }
}

async function revoke() {
  if (!selected.value || !session || busy.value) return
  busy.value = true
  error.value = ''
  try {
    const channel = selected.value
    const data = await post('/consents/revoke', { channel, confirmed: true }, session)
    authorized.value = data?.permissions || []
    status.value = 'Permissão revogada em ' + channels[channel] + '.'
    selected.value = ''
  } catch (cause) {
    if (cause.response?.status === 401) {
      session = ''
      signedIn.value = false
      authorized.value = []
      selected.value = ''
    }
    error.value = 'Não foi possível revogar agora. Tente novamente ou solicite outro link.'
  } finally {
    busy.value = false
  }
}

onMounted(async () => {
  const token = new URLSearchParams(window.location.hash.slice(1)).get('acesso')
  if (!token) return
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
    error.value = 'Link inválido. Solicite outro para continuar.'
    return
  }
  busy.value = true
  try {
    const response = await post('/exchange-link', { token })
    if (typeof response?.accessToken !== 'string' || !response.accessToken) throw new Error('Link inválido.')
    session = response.accessToken
    authorized.value = response.permissions || []
    signedIn.value = true
  } catch {
    error.value = 'O link expirou ou já foi usado. Solicite outro para continuar.'
  } finally {
    busy.value = false
  }
})
</script>

<template>
  <section class="revocation" aria-labelledby="revoke-title">
    <span class="revocation-icon"><q-icon name="mdi-bell-off-outline" size="30px" /></span>
    <h1 id="revoke-title">Revogar permissões</h1>
    <p>Escolha em quais canais deseja parar de receber notificações desta operação.</p>
    <p v-if="error" class="text-negative" role="alert">{{ error }}</p>
    <p v-if="status" role="status">{{ status }}</p>
    <q-btn v-if="whatsapp" outline no-caps color="teal-9" icon="mdi-whatsapp" label="Continuar no WhatsApp"
      :href="whatsapp" target="_blank" rel="noopener noreferrer" />

    <q-form v-if="!signedIn && !whatsapp" class="revocation-form" @submit="requestAccess">
      <q-select v-model="kind" outlined emit-value map-options label="Receber link por"
        :options="[{ label: 'E-mail', value: 'email' }, { label: 'WhatsApp', value: 'phone' }]" @update:model-value="identifier = ''" />
      <q-input v-model="identifier" outlined :type="kind === 'email' ? 'email' : 'tel'" :label="kind === 'email' ? 'Seu e-mail cadastrado' : 'Seu telefone com DDD'"
        maxlength="254" required />
      <q-btn type="submit" unelevated no-caps color="teal-9" label="Solicitar link" :loading="busy" />
    </q-form>

    <q-list v-else-if="available.length" separator class="q-mt-md">
      <q-item v-for="item in available" :key="item.channel" class="q-px-none">
        <q-item-section>{{ channels[item.channel] }}</q-item-section>
        <q-item-section side><q-btn outline dense no-caps label="Revogar" color="negative" @click="selected = item.channel" /></q-item-section>
      </q-item>
    </q-list>
    <p v-else-if="signedIn" role="status">Nenhuma permissão ativa para revogar.</p>

    <q-dialog :model-value="Boolean(selected)" :persistent="busy" @update:model-value="value => { if (!value) selected = '' }">
      <q-card>
        <q-card-section><strong>Parar notificações em {{ channels[selected] }}?</strong></q-card-section>
        <q-card-actions align="right">
          <q-btn flat no-caps label="Cancelar" :disable="busy" @click="selected = ''" />
          <q-btn unelevated no-caps label="Confirmar revogação" color="negative" :loading="busy" @click="revoke" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </section>
</template>

<style scoped>
.revocation { width: min(calc(100% - 32px), 520px); margin: min(10vh, 80px) auto; border: 1px solid #cde8df; border-radius: 24px; background: #fff; padding: clamp(20px, 6vw, 40px); color: #103831; }
.revocation h1 { font-size: clamp(27px, 6vw, 40px); line-height: 1.15; font-weight: 800; margin: 12px 0; }
.revocation-icon { display: inline-grid; place-items: center; width: 55px; height: 55px; border-radius: 16px; color: #096858; background: #def6ef; }
.revocation-form { display: grid; gap: 12px; margin-top: 20px; }
</style>
