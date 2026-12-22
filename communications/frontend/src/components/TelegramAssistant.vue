<script setup>
import { computed, ref, shallowRef } from 'vue'
import { uid } from 'quasar'
import AdminAssistant from './AdminAssistant.vue'
import { blocks, actions, media, inputs, operators } from './telegram-builder/flow.js'

const props = defineProps({
  active: { type: Boolean, default: true },
  draft: { type: Object, required: true },
  selectedId: { type: String, default: '' },
  issues: { type: Array, default: () => [] },
})
const emit = defineEmits(['apply'])
const chat = ref(null)
const review = shallowRef(null)
const base = shallowRef(null)
let revising = null

function workspace(previous) {
  // Bind each response to this particular drawing and tab, including unsaved changes.
  const draft = previous && previous.id === revising && previous.baseId === base.value?.id && !stale.value
    ? previous.draft : props.draft
  const baseId = uid()
  const context = JSON.stringify({ baseId, draft, selectedId: props.selectedId })
  if (context.length > 500000) throw new Error('Reduza o conteúdo dos blocos para enviar o fluxo à Aito IA.')
  base.value = { id: baseId, drawing: JSON.stringify(props.draft) }
  revising = null
  return context
}
const stale = computed(() => !base.value || base.value.drawing !== JSON.stringify(props.draft))
const fields = {
  label: 'Título', text: 'Mensagem', variable: 'Variável', next: 'Continuar', otherwise: 'Alternativa',
  keyboard: 'Menu', buttons: 'Botões', input: 'Resposta', operator: 'Comparação', value: 'Valor',
  firstName: 'Nome', lastName: 'Sobrenome', phone: 'Telefone', latitude: 'Latitude', longitude: 'Longitude',
  method: 'Método', url: 'Destino', body: 'Corpo da requisição', auth: 'Autenticação', path: 'Caminho',
  mock: 'Simulação', media: 'Mídia', amount: 'Preço', currency: 'Moeda', type: 'Bloco',
}
function format(field, n) {
  const value = n?.[field]
  if (value == null || value === '') return '—'
  if (field === 'buttons') return value.map(b => (b.row || 1) + ' · ' + b.label + ' → ' + actions[b.action] + ' ' + (b.next || b.url || b.value || '')).join('\n')
  if (field === 'amount') return n.currency === 'BRL' ? (value / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : value + ' ★'
  if (field === 'type') return blocks[value]?.name
  if (field === 'auth') return value ? 'Sim' : 'Não'
  return ({ input: inputs, media, operator: operators, keyboard: { reply: 'Teclado do chat', inline: 'Na mensagem' } })[field]?.[value] || String(value)
}
const changes = computed(() => {
  if (!review.value) return []
  const before = new Map(props.draft.nodes.map(n => [n.id, n]))
  const after = new Map(review.value.draft.nodes.map(n => [n.id, n]))
  return [...new Set([...before.keys(), ...after.keys()])].flatMap(id => {
    const a = before.get(id), b = after.get(id)
    const details = Object.entries(fields).map(([key, label]) => ({
      label, from: format(key, a), to: format(key, b),
    })).filter(d => d.from !== d.to)
    if (!details.length && a?.x === b?.x && a?.y === b?.y) return []
    const node = b || a
    return [{ id, block: blocks[node.type], details, action: !a ? 'Adicionar' : !b ? 'Remover' : details.length ? 'Editar' : 'Mover' }]
  })
})
function apply() {
  if (!review.value || stale.value || review.value.baseId !== base.value.id) return
  emit('apply', JSON.parse(JSON.stringify(review.value.draft)))
  base.value = null
  review.value = null
  chat.value?.minimize()
}
function revise() {
  revising = review.value.id
  review.value = null
  chat.value?.show('Revise a proposta anterior. Quero que ')
}
defineExpose({ show: prompt => chat.value?.show(prompt) })
</script>

<template>
  <AdminAssistant ref="chat" scope="telegram" manual-open :active="active" :workspace-context="workspace">
    <template #telegram-review="{ proposal }">
      <section v-if="base?.id === proposal.baseId" class="tg-proposal">
        <strong><q-icon name="account_tree" /> {{ proposal.draft.name }} · {{ proposal.draft.nodes.length }} blocos</strong>
        <p>{{ proposal.summary }}</p>
        <p v-if="issues.length">Confira se a proposta resolve as pendências indicadas no desenho.</p>
        <small v-if="stale">O desenho mudou desde a solicitação. Peça uma nova revisão à Aito IA.</small>
        <q-btn v-else color="primary" no-caps unelevated label="Revisar proposta" icon="difference" @click="review = proposal" />
      </section>
    </template>
  </AdminAssistant>
  <q-dialog :model-value="!!review" :maximized="$q.screen.lt.sm" @hide="review = null">
    <q-card v-if="review" class="tg-review">
      <q-card-section class="row items-center">
        <div class="col"><small>PROPOSTA DA AITO IA</small><h2>Revisar alterações</h2></div>
        <q-btn round flat icon="close" aria-label="Fechar revisão" v-close-popup />
      </q-card-section>
      <q-card-section class="scroll">
        <strong>{{ review.draft.name }} · /{{ review.draft.command }}</strong>
        <p>{{ review.summary }}</p>
        <p v-if="draft.name !== review.draft.name || draft.command !== review.draft.command">Antes · {{ draft.name }} · /{{ draft.command }}</p>
        <q-banner v-if="stale" dense class="bg-amber-2">O desenho mudou. Peça outra revisão antes de aplicar.</q-banner>
        <article v-for="change in changes" :key="change.id">
          <strong><q-icon :name="change.block.icon" :color="change.action === 'Remover' ? 'negative' : 'primary'" />
            {{ change.action }} · {{ change.block.name }}</strong> <small>{{ change.id }}</small>
          <div v-for="detail in change.details" :key="detail.label">
            <b>{{ detail.label }}</b>
            <del v-if="detail.from !== '—'">{{ detail.from }}</del>
            <span v-if="detail.to !== '—'">{{ detail.to }}</span>
          </div>
        </article>
      </q-card-section>
      <q-card-section>
        <p>Aplicar altera só o rascunho no editor. Confira os destinos e simule antes de publicar.</p>
        <div class="row justify-end q-gutter-sm">
          <q-btn flat no-caps label="Pedir ajuste" @click="revise" />
          <q-btn unelevated color="primary" no-caps icon="check" label="Aplicar ao desenho" :disable="stale" @click="apply" />
        </div>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.tg-proposal,.tg-review article{padding:14px;border:1px solid #b9d9ed;border-radius:14px;background:#f2faff;color:#0a4266;overflow-wrap:anywhere}
.tg-proposal p,.tg-review p{margin:6px 0 12px}
.tg-review{display:flex;flex-direction:column;width:min(620px,100%);max-width:100%;color:#153353;overflow:hidden}
.tg-review .scroll{min-height:0;flex:1 1 auto;background:#f5f9fc}
.tg-review h2{margin:4px 0 0;font-size:21px;line-height:1.2;font-weight:700}
.tg-review small{color:#45627c;letter-spacing:.05em}
.tg-review article{background:white;margin:10px 0}
.tg-review article div{display:grid;gap:2px;font-size:13px;margin-top:7px;white-space:pre-wrap}
.tg-review del{color:#924932}
.tg-review article span{color:#056249}
</style>
