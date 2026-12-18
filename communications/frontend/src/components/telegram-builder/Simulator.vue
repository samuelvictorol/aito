<template>
  <section class="simulator">
    <header>
      <q-avatar color="blue-8" text-color="white" size="35px" icon="smart_toy" />
      <div class="title"><strong>Simulador</strong><span class="ellipsis">{{ draft.name }}</span></div>
      <q-btn round flat dense icon="restart_alt" aria-label="Recomeçar" :disable="busy" @click="run()"><q-tooltip>Recomeçar</q-tooltip></q-btn>
      <q-btn round flat dense icon="more_vert" aria-label="Opções de simulação">
        <q-menu>
          <q-list style="min-width:220px; max-width:280px">
            <q-item v-if="current" v-close-popup clickable @click="emit('inspect', current.id)">
              <q-item-section avatar><q-icon name="edit" /></q-item-section><q-item-section>Editar bloco atual</q-item-section>
            </q-item>
            <q-item v-if="draft.nodes.some(n => n.type === 'api')">
              <q-toggle :model-value="apiError" label="Simular falha nas APIs" :disable="busy" @update:model-value="toggleApi" />
            </q-item>
            <q-item-label header>Variáveis de teste</q-item-label>
            <q-item v-for="(value, key) in result?.variables" :key="key">
              <q-item-section style="overflow-wrap:anywhere"><b>{{ key }}</b>{{ value }}</q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
      <q-btn round flat dense icon="close" aria-label="Fechar simulador" @click="emit('close')" />
    </header>
    <div v-if="busy" class="loading"><q-linear-progress indeterminate color="blue-8" /></div>
    <div ref="conversation" class="thread">
      <div class="demo"><q-icon name="science" /> Teste sem envios ou cobranças reais</div>
      <div v-if="apiError" class="demo">Falha de API simulada</div>
      <div class="mine bubble">/{{ draft.command }}</div>
      <div v-for="(message, i) in messages" :key="i" class="turn" :class="{ user: message.user }">
        <div class="bubble" :class="{ mine: message.user }">
          <template v-if="message.url">
            <div class="media"><q-icon name="attachment" size="24px" />{{ media[message.media || message.type] || 'Anexo' }}</div>
            <div class="url ellipsis">{{ message.url }}</div>
          </template>
          <q-icon v-if="message.type === 'contact' || message.type === 'location'" :name="blocks[message.type].icon" color="blue-8" size="22px" />
          <b v-if="message.type === 'payment'">{{ message.label || draft.nodes.find(n => n.id === message.nodeId)?.label }}</b>
          <div>{{ message.text }}</div>
          <strong v-if="message.currency">{{ amountText(message) }}</strong>
        </div>
        <div v-if="message.buttons?.length && message.keyboard !== 'reply'" class="inline-choices">
          <div v-for="(row, r) in buttonRows(message.buttons)" :key="r" class="choices">
            <button v-for="b in row" :key="b.index" type="button" :disabled="busy || i !== messages.length - 1 || result.waiting !== 'menu'" @click="choose(b)">
              {{ b.label }} <q-icon v-if="b.action !== 'goto'" :name="b.action === 'copy' ? 'content_copy' : 'north_east'" />
            </button>
          </div>
        </div>
      </div>
      <div v-if="preview" class="preview"><q-btn flat dense round icon="close" size="sm" aria-label="Fechar prévia" @click="preview = ''" /> {{ preview }}</div>
      <div v-if="error" class="error">{{ error }}</div>
    </div>
    <footer>
      <template v-if="hasIssues">
        <span>{{ result.issues[0].message }}</span>
        <q-btn no-caps flat color="blue-9" label="Revisar fluxo" icon="build" @click="emit('issues')" />
      </template>
      <q-btn v-else-if="error || events.length >= 60 || result?.waiting === 'end'" no-caps unelevated color="blue-8" icon="replay"
        :label="events.length >= 60 ? 'Limite de 60 respostas · Reiniciar' : 'Reiniciar conversa'" :disable="busy" @click="run()" />
      <template v-else-if="result?.waiting === 'payment'">
        <q-btn no-caps unelevated color="blue-8" icon="payments" :disable="busy" label="Simular pagamento" @click="send('payment', 'paid')" />
        <q-btn no-caps flat :disable="busy" label="Simular cancelamento" @click="send('payment', 'failed')" />
      </template>
      <template v-else-if="result?.waiting === 'menu'">
        <button v-if="last.keyboard === 'reply'" type="button" class="toggle-keyboard" :aria-expanded="keyboard" @click="keyboard = !keyboard">
          <q-icon :name="keyboard ? 'keyboard_hide' : 'keyboard'" size="20px" />{{ keyboard ? 'Recolher teclado' : 'Mostrar teclado' }}
        </button>
        <small v-else>Toque em uma opção da mensagem.</small>
        <div v-if="last.keyboard === 'reply' && keyboard" class="keyboard">
          <div v-for="(row, r) in buttonRows(last.buttons || [])" :key="r" class="choices">
            <button v-for="b in row" :key="b.index" type="button" :disabled="busy" @click="choose(b)">{{ b.label }}</button>
          </div>
        </div>
      </template>
      <template v-else-if="result?.waiting === 'input' && current">
        <q-btn v-if="['contact','location'].includes(current.input)" unelevated no-caps color="blue-8" :disable="busy"
          :icon="current.input === 'contact' ? 'contact_phone' : 'place'" :label="inputs[current.input] + ' de teste'" @click="send(current.input)" />
        <form v-else @submit.prevent="send('text', reply.trim())">
          <q-input v-model="reply" dense rounded standout="bg-blue-1 text-blue-grey-10" :placeholder="inputs[current.input]" maxlength="1024" />
          <q-btn type="submit" unelevated round icon="send" aria-label="Enviar" color="blue-8" :disable="busy || !reply.trim()" />
        </form>
      </template>
      <small v-else>Iniciando conversa…</small>
    </footer>
  </section>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { http, unwrap, errorMessage } from '../../services/http.js'
import { amountText, blocks, buttonRows, inputs, media } from './flow.js'

const props = defineProps({ draft: Object })
const emit = defineEmits(['close', 'inspect', 'issues', 'result'])
const conversation = ref(null)
const result = ref(null)
const events = ref([])
const error = ref('')
const busy = ref(false)
const reply = ref('')
const preview = ref('')
const keyboard = ref(true)
const apiError = ref(false)
const current = computed(() => props.draft.nodes.find(n => n.id === result.value?.current))
const messages = computed(() => result.value?.messages || [])
const last = computed(() => messages.value.at(-1) || {})
const hasIssues = computed(() => !!result.value?.issues?.length)
const controller = new AbortController()

function scroll() {
  nextTick(() => {
    if (conversation.value) conversation.value.scrollTop = conversation.value.scrollHeight
  })
}
function choose(b) {
  if (b.action === 'goto') return send('button', String(b.index))
  preview.value = b.action === 'copy' ? 'Texto que seria copiado • ' + b.value
    : (b.action === 'url' ? 'Link' : 'Mini App') + ' • ' + b.url
  scroll()
}
function toggleApi(value) {
  apiError.value = value
  run()
}
function send(type, value = '') {
  if (busy.value || events.value.length >= 60 || (type === 'text' && !value)) return
  run([...events.value, { type, value }])
}
async function run(sequence = []) {
  if (busy.value) return
  busy.value = true
  error.value = preview.value = ''
  try {
    const response = unwrap(await http.post('/telegram-builder/simulate', {
      draft: props.draft, events: sequence, simulateApiError: apiError.value,
    }, { signal: controller.signal }))
    if (controller.signal.aborted) return
    result.value = response
    events.value = sequence
    keyboard.value = true
    reply.value = ''
    emit('result', response)
  } catch (e) {
    if (!controller.signal.aborted) error.value = errorMessage(e, 'Não foi possível simular a conversa.')
  } finally {
    busy.value = false
    scroll()
  }
}
onMounted(() => run())
onBeforeUnmount(() => controller.abort())
</script>

<style scoped>
.simulator { height: 100%; display: flex; flex-direction: column; min-height: 0; background: #f9fcff; }
header, form, .choices { display: flex; align-items: center; gap: 7px; }
header { background: white; padding: 11px; color: #254868; gap: 4px; }
header .title { flex: 1; min-width: 0; margin-left: 5px; }
header span { display: block; font-size: 12px; color: #54728c; }
.loading { height: 0; z-index: 1; }
.thread { flex: 1; min-height: 80px; overflow: auto; overscroll-behavior: contain; padding: 14px; background-color: #dfeef5; background-image: radial-gradient(ellipse at top right, #ddf5ed, transparent 65%), radial-gradient(ellipse at bottom left,#c3dff8,transparent 70%); }
.demo { margin: 0 auto 13px; color: #38596f; font-size: 11.5px; font-weight: 600; text-align: center; background: #ffffffa8; padding: 4px 10px; max-width: fit-content; border-radius: 16px; }
.turn { display: flex; flex-direction: column; align-items: flex-start; margin-top: 9px; }
.turn.user { align-items: flex-end; }
.bubble, .preview, .error { overflow-wrap: anywhere; white-space: pre-wrap; padding: 10px 13px; line-height: 1.45; background: white; border-radius: 15px 15px 15px 3px; max-width: 91%; color: #1d3951; box-shadow: 0 1px 3px #2045601c; }
.mine { background: #e5ffce; margin-left: auto; width: fit-content; border-radius: 15px 15px 3px 15px; }
.inline-choices { width: 100%; }
.choices { align-items: stretch; gap: 4px; margin-top: 4px; }
.choices button, .toggle-keyboard { flex: 1; min-width: 0; cursor: pointer; border: none; border-radius: 8px; background: #3f7393; color: white; font-size: 13px; font-weight: 600; padding: 8px 4px; overflow-wrap: anywhere; }
.choices button:not(:disabled):hover { filter: brightness(1.12); }
.preview, .error { margin: 10px auto 0; border-radius: 10px; font-size: 13px; }
.error { background: #fff1df; color: #924a10; }
.url { max-width: 100%; color: #3c688a; font-size: 12px; }
.media { color: #236ea8; }
footer { display: grid; gap: 7px; padding: 11px; text-align: center; color: #456886; max-height: 46%; overflow: auto; }
.keyboard button { background: #dfecf7; color: #1d4e78; box-shadow: 0 1px 1px #15365032; }
.toggle-keyboard { background: none; color: #246b9f; }
.toggle-keyboard .q-icon { margin-right: 7px; }
form .q-field { flex: 1; }
</style>
