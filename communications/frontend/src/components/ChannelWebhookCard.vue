<script setup>
import { computed, onMounted, ref } from 'vue'
import { copyToClipboard, useQuasar } from 'quasar'
import { http, errorMessage } from '../services/http.js'
import { inPrototype } from '../services/prototype-runtime.js'
import { getStoredUser } from '../services/tokens.js'

const props = defineProps({ channel: { type: String, required: true } })
const $q = useQuasar()
const telegram = props.channel === 'telegram'
const demo = inPrototype()
const admin = getStoredUser()?.role === 'admin'
const desktop = Boolean(window.desktopData)
const status = ref(null)
const busy = ref(false)
const problem = ref('')
const external = ref(false)
const destination = ref('')
const secret = ref('')
const url = computed(() => {
  if (demo) return 'https://exemplo.com/webhooks/' + props.channel
  if (!desktop) return 'https://api.aitosoftwares.com/comunicacao/api/webhooks/' + (telegram ? 'telegram' : 'whatsapp-cloud')
  if (status.value?.channels) return status.value.channels[props.channel]
  return telegram ? null : status.value?.url
})
async function refresh() {
  if (!admin || demo || !desktop) return
  problem.value = ''
  try { status.value = (await http.get('/desktop-webhook')).data.data }
  catch (error) { problem.value = errorMessage(error, 'Falha ao consultar a instalação.') }
}
onMounted(refresh)
async function copy() {
  try {
    await copyToClipboard(url.value)
    $q.notify({ type: 'positive', message: 'Endereço copiado.' })
  } catch { $q.notify({ type: 'warning', message: 'Selecione o endereço e copie manualmente.' }) }
}
function confirmLink(outside) {
  if (demo || !admin || busy.value) return
  const target = destination.value.trim()
  $q.dialog({
    title: outside ? 'Enviar os eventos a outro serviço?' : 'Vincular o bot à Aito?',
    message: outside
      ? 'O Telegram passará a enviar as mensagens diretamente ao destino informado. O bot local deixará de recebê-las.'
      : 'O Telegram aceita um destino por bot. O novo vínculo substitui o endereço anterior.',
    ok: { label: 'Vincular', noCaps: true }, cancel: { label: 'Cancelar', flat: true, noCaps: true },
  }).onOk(async () => {
    busy.value = true
    problem.value = ''
    try {
      const path = desktop && !outside ? '/desktop-webhook/telegram' : '/telegram/webhook/register'
      const result = await http.post(path, outside ? { url: target, externalSecret: secret.value } : {})
      if (!result.data.data?.registered) throw new Error()
      await refresh()
      external.value = false
      destination.value = ''
      $q.notify({ type: 'positive', message: outside ? 'Webhook externo registrado no Telegram.' : 'Telegram vinculado à Aito.' })
    } catch (error) { problem.value = errorMessage(error, 'Confira o token do bot e o endereço de destino.') }
    finally { secret.value = ''; busy.value = false }
  })
}
</script>

<template>
  <section v-if="demo || admin" class="channel-hook q-mb-md" :class="{ 'channel-hook--cloud': !telegram }">
    <div class="row items-center q-gutter-sm">
      <q-icon :name="telegram ? 'send' : 'webhook'" size="22px"/>
      <strong>Webhook Aito · {{ telegram ? 'Telegram' : 'WhatsApp Cloud' }}</strong>
      <q-space/>
      <template v-if="desktop && !demo">
        <span>{{ status?.connected ? 'Desktop conectado' : 'Aguardando conexão' }}</span>
        <q-btn flat round dense icon="refresh" aria-label="Atualizar conexão" @click="refresh"/>
      </template>
    </div>
    <p v-if="demo">Simulação sem conexão com serviços externos.</p>
    <p v-else-if="telegram">Salve o token do bot e vincule-o para receber conversas e executar seus fluxos.</p>
    <p v-else>Cadastre o endereço na Meta com o mesmo token de verificação do canal. Configure o App Secret para validar as entregas.</p>
    <div v-if="url" class="channel-hook__url">
      <code>{{ url }}</code>
      <q-btn flat round dense icon="content_copy" aria-label="Copiar URL" :disable="demo" @click="copy"/>
    </div>
    <p v-if="desktop && !demo">Cada conta tem um endereço por canal. Mantenha o computador conectado.
      <a href="https://aitoia.app/apps?tab=webhooks" target="_blank" rel="noopener noreferrer">Gerenciar vínculos</a>
    </p>
    <div v-if="telegram" class="row q-gutter-sm q-mt-xs">
      <q-btn unelevated no-caps color="blue-8" icon="link" label="Vincular à Aito" :loading="busy" :disable="demo || (desktop && !status?.connected)" @click="confirmLink(false)"/>
      <q-btn outline no-caps icon="open_in_new" label="Usar webhook externo" :disable="demo || busy" @click="external = !external; secret = ''"/>
    </div>
    <q-form v-if="external" class="channel-hook__external" @submit="confirmLink(true)">
      <q-input v-model.trim="destination" type="url" maxlength="2048" outlined dense label="URL HTTPS do serviço" required/>
      <q-input v-model="secret" type="password" autocomplete="new-password" maxlength="256" outlined dense label="Segredo exclusivo do serviço" hint="24 a 256 letras, números, hífen ou sublinhado" required/>
      <q-btn outline no-caps label="Vincular destino" type="submit" :loading="busy" :disable="!/^https:\/\//.test(destination) || !/^[a-zA-Z0-9_-]{24,256}$/.test(secret)"/>
    </q-form>
    <p v-if="problem" role="alert" class="text-negative">{{ problem }}</p>
  </section>
</template>

<style scoped>
.channel-hook{--accent:#10669b;min-width:0;max-width:100%;border:1px solid color-mix(in srgb,var(--accent) 22%,transparent);border-radius:18px;background:color-mix(in srgb,var(--accent) 5%,white);color:var(--accent);padding:clamp(14px,2vw,22px)}
.channel-hook--cloud{--accent:#6634a7}
.channel-hook p{font-size:14px;margin:8px 0;color:#374659}
.channel-hook a{color:var(--accent);font-weight:600}
.channel-hook__url{display:flex;gap:12px;align-items:center;justify-content:space-between;border-radius:12px;padding:8px 12px;background:#fff}
.channel-hook__url code{overflow-wrap:anywhere;min-width:0}
.channel-hook__external{display:grid;align-items:start;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:16px;margin-top:16px}
</style>
