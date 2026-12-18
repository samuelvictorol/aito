<template>
  <section class="inspector">
    <header>
      <q-icon :name="kind.icon" :style="{ color: kind.color }" size="23px" />
      <strong>{{ kind.name }}</strong>
      <q-btn flat dense round icon="close" aria-label="Fechar edição" @click="emit('close')" />
    </header>
    <div class="fields">
      <div v-if="notes.length" class="notice error"><div v-for="note in notes" :key="note.message">{{ note.message }}</div></div>
      <q-btn class="ai" no-caps flat icon="auto_awesome" :label="notes.length ? 'Corrigir com IA' : 'Melhorar com Aito IA'" @click="emit('help')" />
      <template v-if="node.type === 'start'">
        <div class="notice">Envie este comando no chat privado do bot para iniciar a conversa.</div>
        <q-input v-model.trim="flow.command" outlined dense label="Comando" prefix="/" maxlength="32" hint="Use letras minúsculas, números e _" />
        <q-btn outline no-caps icon="settings" label="Conexão e credenciais" @click="emit('settings')" />
      </template>
      <q-input v-else v-model="node.label" outlined dense :label="node.type === 'payment' ? 'Título da cobrança' : 'Nome do bloco (opcional)'"
        :maxlength="node.type === 'payment' ? 32 : 64" :placeholder="kind.name" />
      <template v-if="node.type === 'media'">
        <q-select v-model="node.media" outlined dense emit-value map-options label="Formato" :options="options(media)" />
        <q-input v-model.trim="node.url" outlined dense maxlength="2048" label="URL pública HTTPS" placeholder="https://..." />
      </template>
      <template v-if="node.type === 'contact'">
        <small>Envie um contato que as pessoas possam salvar no telefone. Para pedir o contato do cliente, use um bloco de pergunta.</small>
        <q-input v-model="node.firstName" outlined dense maxlength="64" label="Nome da pessoa ou empresa" />
        <q-input v-model="node.lastName" outlined dense maxlength="64" label="Sobrenome (opcional)" />
        <q-input v-model="node.phone" outlined dense type="tel" maxlength="32" label="Telefone com DDI e DDD" placeholder="+55 …" />
      </template>
      <template v-if="node.type === 'location'">
        <small>Copie as coordenadas do seu endereço no mapa e confira o sinal de cada número. Para solicitar a localização do cliente, use uma pergunta.</small>
        <q-input :model-value="node.latitude" outlined dense type="number" min="-90" max="90" step="any"
          label="Latitude" hint="De −90 a 90" @update:model-value="node.latitude = coordinate($event)" />
        <q-input :model-value="node.longitude" outlined dense type="number" min="-180" max="180" step="any"
          label="Longitude" hint="De −180 a 180" @update:model-value="node.longitude = coordinate($event)" />
      </template>
      <template v-if="!['api', 'condition', 'start', 'location', 'contact'].includes(node.type)">
        <q-input v-model="node.text" outlined type="textarea" rows="3" autogrow :label="textLabel" :maxlength="textLimit" />
        <div class="variables">
          <span>Inserir variável</span>
          <button v-for="v in variables" :key="v" type="button" @click="insertVariable(v)" v-text="'{{' + v + '}}'"></button>
        </div>
      </template>

      <template v-if="node.type === 'menu'">
        <strong>Mostrar os botões</strong>
        <q-btn-toggle v-model="node.keyboard" unelevated no-caps spread toggle-color="blue-8" color="blue-grey-1" text-color="blue-grey-9"
          :options="[{ label: 'Na mensagem', value: 'inline' }, { label: 'No teclado', value: 'reply', disable: inlineOnly }]" />
        <small v-if="inlineOnly">Links e ações de copiar precisam ficar na mensagem.</small>
        <small v-else-if="node.keyboard === 'reply'">O usuário pode recolher e reabrir o teclado. Use em uma conversa privada.</small>
        <small>Escolha a mesma linha para exibir botões lado a lado.</small>
        <div v-for="(button, i) in node.buttons" :key="i" class="button-fields">
          <div class="line">
            <strong>Botão {{ i + 1 }}</strong>
            <q-btn flat dense round icon="arrow_upward" :disable="!i" aria-label="Mover para cima" @click="moveButton(i, -1)" />
            <q-btn flat dense round icon="arrow_downward" :disable="i === node.buttons.length - 1" aria-label="Mover para baixo" @click="moveButton(i, 1)" />
            <q-btn flat dense round color="negative" icon="delete_outline" aria-label="Excluir botão" @click="node.buttons.splice(i, 1)" />
          </div>
          <div class="line">
            <q-input v-model="button.label" outlined dense label="Texto do botão" maxlength="64" />
            <q-select v-model="button.row" class="row-field" outlined dense label="Linha" :options="[1,2,3,4,5,6,7,8]" />
          </div>
          <q-select :model-value="button.action" outlined dense emit-value map-options label="Ao tocar" :options="buttonActions"
            @update:model-value="changeAction(button, $event)" />
          <q-input v-if="button.action === 'copy'" v-model="button.value" outlined dense label="Texto para copiar" maxlength="256" />
          <div v-else-if="button.action === 'goto'" class="line">
            <q-select v-model="button.next" outlined dense clearable emit-value map-options label="Bloco de destino" :options="targets" />
            <q-btn v-if="!button.next" round flat icon="add" aria-label="Criar destino" @click="emit('add', node.id, 'button-' + i)" />
          </div>
          <q-input v-else v-model.trim="button.url" outlined dense label="URL HTTPS" maxlength="2048" placeholder="https://..." />
        </div>
        <q-btn v-if="node.buttons.length < 8" no-caps outline icon="add"
          :label="'Adicionar botão · ' + node.buttons.length + '/8'" @click="node.buttons.push({ label: '', action: 'goto', row: node.buttons.length + 1 })" />
      </template>
      <template v-if="node.type === 'input'">
        <q-select v-model="node.input" outlined dense emit-value map-options label="Resposta esperada" :options="options(inputs)" />
        <small v-if="['contact', 'location'].includes(node.input)">O Telegram vai pedir permissão ao usuário pelo teclado no chat privado.</small>
      </template>
      <template v-if="node.type === 'condition'">
        <q-select v-model="node.variable" outlined dense label="Verificar variável" :options="variables" />
        <q-select v-model="node.operator" outlined dense emit-value map-options label="Condição" :options="options(operators)" />
        <q-input v-if="node.operator !== 'exists'" v-model="node.value" outlined dense label="Comparar com" maxlength="256" />
      </template>
      <template v-if="node.type === 'api'">
        <div class="notice">Os testes usam dados simulados. A chamada real só acontece no bot publicado.</div>
        <q-select v-model="node.method" outlined dense label="Método HTTP" :options="['GET', 'POST']" />
        <q-input v-model.trim="node.url" outlined dense label="URL pública HTTPS" maxlength="2048" placeholder="https://api.exemplo.com/pedidos" />
        <q-input v-if="node.method === 'POST'" v-model="node.body" outlined dense type="textarea" rows="3" label="Corpo JSON" maxlength="4096" :placeholder="bodyExample" />
        <small>Use variáveis como <span v-pre>{{nome}}</span> para enviar os dados. Guarde chaves de acesso somente em Credenciais.</small>
        <q-toggle v-model="node.auth" dense color="blue-8" label="Usar token Bearer" />
        <q-btn v-if="node.auth" flat no-caps color="blue-9" icon="key" :label="status.apiOrigin || 'Configurar credenciais'" @click="emit('settings')" />
        <q-input v-model.trim="node.path" outlined dense label="Campo da resposta" maxlength="128" placeholder="data.name" />
        <q-input v-model="node.mock" outlined dense autogrow label="Resposta de teste" maxlength="1024" placeholder="Em transporte" />
      </template>
      <q-input v-if="['input','api'].includes(node.type)" v-model.trim="node.variable" outlined dense label="Salvar na variável" maxlength="32" hint="Sem espaços e sem chaves. Exemplo: pedido" />
      <template v-if="node.type === 'payment'">
        <q-select v-model="node.currency" outlined dense emit-value map-options label="Moeda"
          :options="options({ XTR: 'Estrelas do Telegram', BRL: 'Real brasileiro' })" />
        <q-input :model-value="node.amount" outlined dense type="number" min="1" max="99999999" step="1" :label="node.currency === 'XTR' ? 'Número de Estrelas' : 'Valor em centavos'" @update:model-value="node.amount = Number($event)" />
        <div class="notice">
          <strong>{{ amountText(node) }}</strong>
          <p>Para produtos e serviços digitais, use Estrelas. Use reais para produtos físicos com um provedor configurado.</p>
          <a href="https://core.telegram.org/bots/payments" target="_blank" rel="noopener noreferrer">Guia de pagamentos do Telegram ↗</a>
        </div>
        <q-btn v-if="node.currency === 'BRL'" no-caps outline icon="key" :label="status.hasProviderToken ? 'Provedor configurado' : 'Configurar provedor'" @click="emit('settings')" />
        <small>O usuário pode enviar “cancelar” para seguir pela saída de falha ou /paysupport para pedir suporte.</small>
      </template>
      <template v-if="node.type !== 'menu' && ports.length">
        <strong>Próximos passos</strong>
        <div v-for="port in ports" :key="port.id" class="line">
          <q-select :model-value="port.target" :options="targets" :label="port.name" outlined clearable dense emit-value map-options
            @update:model-value="link(node, port.id, $event)" />
          <q-btn v-if="!port.target" round flat icon="add" aria-label="Criar próximo bloco" @click="emit('add', node.id, port.id)" />
        </div>
      </template>
    </div>
    <footer>
      <template v-if="node.type !== 'start'">
        <q-btn round flat icon="content_copy" aria-label="Duplicar bloco" @click="emit('duplicate')"><q-tooltip>Duplicar</q-tooltip></q-btn>
        <q-btn round flat color="negative" icon="delete_outline" aria-label="Excluir bloco" @click="emit('remove')"><q-tooltip>Excluir</q-tooltip></q-btn>
      </template>
      <q-btn no-caps unelevated color="blue-8" icon="done" label="Concluir" @click="emit('close')" />
    </footer>
  </section>
</template>

<script setup>
import { computed, toRefs } from 'vue'
import { actions, amountText, blocks, inputs, link, media, operators, options, outputs, summary } from './flow.js'

const props = defineProps({ node: Object, flow: Object, notes: Array, status: Object })
const emit = defineEmits(['close','settings','duplicate','remove','help','add'])
const { node, flow } = toRefs(props)
const bodyExample = '{"cliente": "{{nome}}"}'
const coordinate = value => value === '' || value == null ? null : Number(value)
const inlineOnly = computed(() => node.value.buttons.some(b => ['url','copy'].includes(b.action)))
const buttonActions = computed(() => options(actions).filter(o => node.value.keyboard !== 'reply' || ['goto','web_app'].includes(o.value)))
const variables = computed(() => [...new Set(['nome', 'usuario', 'chat_id', ...flow.value.nodes.filter(n => ['input','api'].includes(n.type) && n.variable).map(n => n.variable)])])
const kind = computed(() => blocks[node.value.type])
const ports = computed(() => outputs(node.value))
const textLabel = computed(() => ({ media: 'Legenda (opcional)', input: 'Pergunta', menu: 'Convite para escolher', payment: 'Descrição', end: 'Despedida (opcional)' }[node.value.type] || 'Texto da mensagem'))
const textLimit = computed(() => ({ media: 1024, payment: 255 }[node.value.type] || 4096))
const targets = computed(() => flow.value.nodes.flatMap((n, i) => n.type === 'start' || n.id === node.value.id ? []
  : [{ label: (i + 1) + '. ' + (n.label || blocks[n.type].name + ' · ' + summary(n).slice(0, 25)), value: n.id }]))
function insertVariable(name) {
  const text = (node.value.text || '') + '{{' + name + '}}'
  if (text.length <= textLimit.value) node.value.text = text
}
function changeAction(button, action) {
  button.action = action
  delete button.next
  delete button.value
  delete button.url
}
function moveButton(index, offset) {
  const buttons = node.value.buttons
  const to = index + offset
  const row = buttons[index].row
  buttons[index].row = buttons[to].row
  buttons[to].row = row
  buttons.splice(to, 0, buttons.splice(index, 1)[0])
}
</script>

<style scoped>
.inspector { display: flex; flex-direction: column; height: 100%; min-height: 0; }
header, footer, .line { display: flex; align-items: center; gap: 8px; }
header, footer { padding: 10px 14px; }
header { font-size: 16px; border-bottom: 1px solid #dce6f2; }
header strong, .line > strong, .line :deep(.q-field), footer .q-btn:last-child { flex: 1; min-width: 0; }
.line :deep(.row-field) { flex: 0 0 94px; }
.fields, .button-fields { display: flex; flex-direction: column; align-items: stretch; gap: 14px; }
.fields { padding: 14px 16px 24px; flex: 1; overflow: auto; overscroll-behavior: contain; }
.fields > * { flex-shrink: 0; }
.fields :deep(.q-field__native) { color: #25435e; }
.button-fields, .notice { padding: 12px; background: #f1f7fd; border-radius: 12px; font-size: 13px; }
.notice.error { background: #fff3e4; color: #924a10; }
.notice p { margin: 6px 0; }
.notice a { color: #115c99; }
.ai { background: #f0eeff; color: #563bb4; }
small, .variables { color: #54728a; font-size: 12px; }
.variables { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
.variables button { cursor: pointer; padding: 5px 8px; border-radius: 8px; border: none; background: #edf5ff; color: #165f9d; overflow-wrap: anywhere; }
footer { border-top: 1px solid #dce6f2; }
</style>
