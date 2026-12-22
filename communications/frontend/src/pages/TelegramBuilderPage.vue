<template>
  <section class="tg-builder" :class="{ immersive }" aria-label="Telegram Bot Builder">
    <div v-if="!draft" class="empty">
      <template v-if="loadError">
        <q-icon name="cloud_off" size="36px" />
        <span>{{ loadError }}</span>
        <q-btn no-caps unelevated color="blue-8" label="Tentar novamente" @click="load()" />
      </template>
      <template v-else><q-spinner color="blue-8" size="32px" /> Carregando seu fluxo…</template>
    </div>
    <template v-else>
      <header class="mast">
        <div class="identity">
          <q-icon name="account_tree" color="blue-8" size="30px" />
          <button type="button" class="name" aria-label="Configurar fluxo" @click="settings = true">
            <span>Telegram Bot Builder</span>
            <strong class="ellipsis">{{ draft.name || 'Nome do fluxo' }}</strong>
          </button>
          <q-btn round flat dense icon="settings" aria-label="Configurações e credenciais" @click="settings = true">
            <q-tooltip>Configurações e credenciais</q-tooltip>
          </q-btn>
        </div>
        <div class="actions">
          <button class="state" type="button" :class="{ live: status.active }" @click="showStatus = true">
            <span class="dot"></span>{{ status.active ? 'Ativo' : 'Rascunho' }}
            <q-icon name="expand_more" size="16px" />
          </button>
          <q-btn unelevated no-caps class="save" :disable="demo || !!busy || (!dirty && !!status.revision)" :loading="busy === 'save'" @click="save()">
            <q-icon name="save" size="18px" /> {{ dirty || !status.revision ? 'Salvar' : 'Salvo' }}
          </q-btn>
          <q-btn no-caps unelevated class="publish" icon="publish" label="Publicar" :disable="demo || !!busy || (!dirty && !status.pendingChanges)" :loading="busy === 'publish'" @click="publish" />
        </div>
      </header>
      <div class="workspace">
        <div class="toolbar">
          <q-btn no-caps unelevated class="add" icon="add" label="Bloco" :disable="draft.nodes.length >= 100" @click="add()" />
          <q-btn flat dense round icon="undo" aria-label="Desfazer" :disable="!past.length || !!busy" @click="historyStep(true)"><q-tooltip>Desfazer</q-tooltip></q-btn>
          <q-btn flat dense round icon="redo" aria-label="Refazer" :disable="!future.length || !!busy" @click="historyStep(false)"><q-tooltip>Refazer</q-tooltip></q-btn>
          <q-btn flat dense round icon="account_tree" class="arrange" aria-label="Organizar blocos" @click="organize"><q-tooltip>Organizar blocos</q-tooltip></q-btn>
          <q-btn v-if="issues.length" class="review" flat dense no-caps icon="warning_amber" :label="String(issues.length)" aria-label="Revisar pendências" @click="review = true"><q-tooltip>Ver pendências</q-tooltip></q-btn>
          <q-space />
          <q-btn no-caps unelevated class="ai" icon="auto_awesome" label="Aito IA" @click="openAssistant()" />
          <q-btn no-caps unelevated class="simulate" :class="{ open: panel === 'simulate' }" icon="play_arrow" label="Simular" :aria-pressed="panel === 'simulate'" @click="toggleSimulator" />
          <q-btn flat dense round :icon="immersive ? 'fullscreen_exit' : 'fullscreen'" :aria-label="immersive ? 'Sair da tela cheia' : 'Tela cheia'" @click="immersive = !immersive" />
        </div>
        <div class="studio">
          <div ref="canvas" class="canvas">
            <VueFlow :nodes="nodes" :edges="edges" :delete-key-code="null" :min-zoom="0.08" :max-zoom="2"
              :snap-to-grid="true" :snap-grid="[8,8]" :connect-on-click="true" :connection-radius="32"
              @init="onInit" @connect="connect" @node-click="inspect($event.node.id)" @edge-click="disconnect" @node-drag-stop="moveNodes">
              <template #node-telegram="{ data }"><BlockCard :data="data" @add="add" /></template>
              <Background pattern-color="#bfd2e6" :size="1.15" :gap="19" />
            </VueFlow>
            <div class="helper">
              <q-icon name="tips_and_updates" size="16px" />
              <span>Toque no bloco para editar. Ligue os pontos ou use + para continuar.</span>
              <small>Arraste para explorar. Toque para editar.</small>
            </div>
            <div class="zoom">
              <q-btn flat dense round icon="remove" aria-label="Diminuir zoom" @click="flow?.zoomOut()" />
              <q-btn flat dense round icon="center_focus_strong" aria-label="Enquadrar fluxo" @click="fit"><q-tooltip>Enquadrar fluxo</q-tooltip></q-btn>
              <q-btn flat dense round icon="add" aria-label="Aumentar zoom" @click="flow?.zoomIn()" />
              <q-btn flat dense round class="small-arrange" icon="account_tree" aria-label="Organizar blocos" @click="organize" />
            </div>
            <button type="button" class="counter" @click="list = true"><q-icon name="format_list_bulleted" size="18px" /> {{ draft.nodes.length }} blocos</button>
          </div>
          <aside v-if="panel">
            <Inspector v-if="selected && panel === 'edit'" :key="selected.id" :node="selected" :flow="draft" :notes="notes" :status="status"
              @settings="settings = true" @help="helpBlock" @close="closePanel" @duplicate="create(selected.type, selected)" @remove="remove" @add="add" />
            <Simulator v-else-if="panel === 'simulate'" :key="simulationId" :draft="draft" @result="onSimulation" @inspect="inspect" @close="closePanel" @issues="review = true" />
          </aside>
          <q-inner-loading :showing="!!busy" color="blue-8" />
        </div>
      </div>
      <q-dialog v-model="settings" :persistent="!!busy">
        <Settings :draft="draft" :status="status" :busy="!!busy" @save="save" @webhook="settings = false; immersive = false; emit('webhook')" />
      </q-dialog>
      <q-dialog v-model="palette">
        <q-card class="tg-dialog">
          <q-card-section class="row items-center">
            <strong class="col">{{ pendingPort ? 'Adicionar e conectar' : 'Adicionar bloco' }}</strong>
            <q-btn v-close-popup flat round dense icon="close" aria-label="Fechar" />
          </q-card-section>
          <q-card-section class="palette scroll q-pt-none">
            <button v-for="([type, item]) in available" :key="type" type="button" :style="{ '--tint': item.color }" @click="create(type)">
              <q-icon :name="item.icon" size="22px" />
              <span><b>{{ item.name }}</b><small>{{ item.hint }}</small></span>
            </button>
          </q-card-section>
        </q-card>
      </q-dialog>
      <q-dialog v-model="review">
        <q-card class="tg-dialog">
          <q-card-section class="row items-center">
            <strong class="col">Revisar fluxo</strong>
            <q-btn v-close-popup flat dense round icon="close" aria-label="Fechar" />
          </q-card-section>
          <q-list separator class="scroll">
            <q-item v-for="(issue, i) in issues" :key="i" clickable @click="openIssue(issue)">
              <q-item-section side><q-icon name="error_outline" color="deep-orange-8" /></q-item-section>
              <q-item-section>
                <q-item-label v-if="find(issue.nodeId)" class="text-weight-bold">{{ blockName(issue.nodeId) }}</q-item-label>
                <q-item-label>{{ issue.message }}</q-item-label>
              </q-item-section>
              <q-item-section side><q-icon name="chevron_right" /></q-item-section>
            </q-item>
          </q-list>
          <q-card-actions align="right">
            <q-btn no-caps unelevated color="deep-purple-6" icon="auto_awesome" label="Corrigir com IA" @click="helpIssues" />
          </q-card-actions>
        </q-card>
      </q-dialog>
      <q-dialog v-model="list">
        <q-card class="tg-dialog">
          <q-card-section class="row items-center">
            <strong class="col">Ir para um bloco</strong>
            <q-btn v-close-popup round flat dense icon="close" aria-label="Fechar" />
          </q-card-section>
          <q-list separator class="scroll">
            <q-item v-for="(node, i) in draft.nodes" :key="node.id" clickable @click="list = false; inspect(node.id, true)">
              <q-item-section avatar><q-icon :name="blocks[node.type].icon" :style="{color: blocks[node.type].color}" /></q-item-section>
              <q-item-section>
                <q-item-label>{{ i + 1 }}. {{ node.label || blocks[node.type].name }}</q-item-label>
                <q-item-label caption lines="1">{{ summary(node, draft.command) }}</q-item-label>
              </q-item-section>
            </q-item>
          </q-list>
        </q-card>
      </q-dialog>
      <q-dialog v-model="showStatus">
        <q-card class="tg-dialog">
          <q-card-section class="row items-center">
            <strong class="col">{{ status.active ? 'Fluxo ativo' : 'Rascunho' }}</strong>
            <q-btn v-close-popup flat dense round icon="close" aria-label="Fechar" />
          </q-card-section>
          <q-card-section class="q-pt-none">
            <p v-if="status.publishedAt">Última publicação em {{ new Date(status.publishedAt).toLocaleString('pt-BR') }}</p>
            <p>{{ dirty || !status.revision ? 'Há edições locais que ainda não foram salvas.' : 'O rascunho está atualizado.' }}</p>
            <p>{{ status.active ? 'O Telegram usa a última versão publicada. Salvar o rascunho não altera o bot ativo.' : 'Este fluxo só vai responder no Telegram depois que você publicar.' }}</p>
          </q-card-section>
          <q-card-actions align="right">
            <q-btn v-close-popup no-caps flat icon="refresh" label="Recarregar" @click="load()" />
            <q-btn v-if="status.active" v-close-popup flat color="negative" no-caps icon="pause" label="Desativar" @click="deactivate" />
          </q-card-actions>
        </q-card>
      </q-dialog>
      <TelegramAssistant v-if="!demo" ref="assistant" :active="active" :draft="draft" :issues="issues" :selected-id="selectedId" @apply="replaceDraft" />
    </template>
  </section>
</template>

<script setup>
import { computed, inject, nextTick, ref, shallowRef, watch } from 'vue'
import { inPrototype } from '../services/prototype-runtime.js'
import { useQuasar } from 'quasar'
import { MarkerType, VueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import TelegramAssistant from '../components/TelegramAssistant.vue'
import BlockCard from '../components/telegram-builder/BlockCard.vue'
import Settings from '../components/telegram-builder/Settings.vue'
import Inspector from '../components/telegram-builder/Inspector.vue'
import Simulator from '../components/telegram-builder/Simulator.vue'
import { arrange, blocks, link, newNode, outputs, removeNode, summary } from '../components/telegram-builder/flow.js'
import { useBuilderDraft } from '../components/telegram-builder/useBuilderDraft.js'

const props = defineProps({ active: Boolean })
const emit = defineEmits(['webhook'])
const demo = inPrototype()
const openDemoAssistant = inject('aito-prototype-assistant:open', null)
const $q = useQuasar()
const { draft, status, issues, busy, loadError, load, dirty, update, confirm, travel, past, future } = useBuilderDraft()
const assistant = ref(null)
const flow = shallowRef(null)
const canvas = ref(null)
const selectedId = ref('')
const current = ref('')
const simulationId = ref(0)
const panel = ref($q.screen.width >= 1200 ? 'simulate' : '')
const settings = ref(false)
const review = ref(false)
const list = ref(false)
const palette = ref(false)
const pendingPort = ref(null)
const showStatus = ref(false)
const immersive = ref(false)
const available = Object.entries(blocks).filter(([type]) => type !== 'start')
const find = id => draft.value.nodes.find(n => n.id === id)
function blockName(id) {
  const node = find(id)
  return node ? (draft.value.nodes.indexOf(node) + 1) + '. ' + (node.label || blocks[node.type].name) : ''
}
const selected = computed(() => selectedId.value && find(selectedId.value))
const notes = computed(() => issues.value.filter(i => i.nodeId === selectedId.value))
const nodes = computed(() => draft.value.nodes.map(n => ({
  id: n.id, type: 'telegram', position: { x: n.x, y: n.y },
  data: { node: n, command: draft.value.command, active: selectedId.value === n.id,
    current: current.value === n.id, invalid: issues.value.find(i => i.nodeId === n.id)?.message },
})))
const edges = computed(() => draft.value.nodes.flatMap(n => outputs(n).filter(port => port.target && find(port.target)).map(port => {
  const color = port.id === 'otherwise' ? '#c87440' : blocks[n.type].color
  return {
    id: n.id + ':' + port.id, source: n.id, sourceHandle: port.id, target: port.target,
    type: 'default', style: { stroke: color, strokeWidth: 2 }, interactionWidth: 22,
    markerEnd: { type: MarkerType.ArrowClosed, color },
  }
})))

function fit() {
  nextTick(() => requestAnimationFrame(() => flow.value?.fitView({ padding: 0.12, maxZoom: 1, duration: 180 })))
}
function focus(node) {
  nextTick(() => requestAnimationFrame(() => flow.value?.setCenter(node.x + 112, node.y + 78, { zoom: 1, duration: 200 })))
}
function onInit(instance) {
  flow.value = instance
  initialView()
}
function initialView() {
  const first = draft.value.nodes.find(n => n.type === 'start')
  if (canvas.value.clientWidth < 760 && first) focus(find(first.next) || first)
  else fit()
}
function inspect(id, center = false) {
  if (!find(id)) return
  current.value = ''
  selectedId.value = id
  panel.value = 'edit'
  if (center || canvas.value?.offsetWidth > 720) focus(find(id))
}
function closePanel() {
  panel.value = selectedId.value = current.value = ''
}
function toggleSimulator() {
  const wasOpen = panel.value === 'simulate'
  closePanel()
  if (!wasOpen) panel.value = 'simulate'
  if (canvas.value.clientWidth > 760) fit()
}
function onSimulation(result) {
  issues.value = result.issues
  current.value = result.current
}
function organize() {
  arrange(draft.value.nodes)
  fit()
}
function add(source, handle) {
  if (draft.value.nodes.length >= 100) return $q.notify({ message: 'Você já usou os 100 blocos disponíveis.', type: 'warning' })
  pendingPort.value = source ? { source, handle } : null
  palette.value = true
}
function create(type, original = null) {
  palette.value = false
  if (draft.value.nodes.length >= 100) return $q.notify({ message: 'Limite de 100 blocos atingido.', type: 'warning' })
  const port = !original && pendingPort.value
  const source = port ? find(port.source) : original
  const center = flow.value?.project({ x: canvas.value.clientWidth / 2, y: canvas.value.clientHeight / 2 })
  const node = newNode(type, source ? source.x + 326 : (center?.x ?? 0) - 112, source ? source.y : (center?.y ?? 0) - 70)
  if (original) {
    Object.assign(node, JSON.parse(JSON.stringify(original)), { id: node.id, x: node.x, y: node.y })
    for (const port of outputs(node)) link(node, port.id, null)
  }
  while (draft.value.nodes.some(n => Math.abs(n.x - node.x) < 250 && Math.abs(n.y - node.y) < 175 + 32 * Math.max(outputs(n).length, outputs(node).length))) node.y += 225
  draft.value.nodes.push(node)
  if (port) link(source, port.handle, node.id)
  pendingPort.value = null
  inspect(node.id, true)
}
function connect({ source, sourceHandle, target }) {
  if (!target || source === target || find(target)?.type === 'start') return
  link(find(source), sourceHandle, target)
  if (panel.value === 'simulate') simulationId.value++
}
async function disconnect({ edge }) {
  if (await confirm('Remover conexão?', 'Os dois blocos serão mantidos e você poderá ligá-los de novo.', 'Remover')) {
    link(find(edge.source), edge.sourceHandle, null)
    if (panel.value === 'simulate') simulationId.value++
  }
}
function moveNodes({ nodes }) {
  for (const { id, position } of nodes) {
    const node = find(id)
    if (node) Object.assign(node, { x: Math.round(position.x), y: Math.round(position.y) })
  }
}
async function remove() {
  if (!selected.value || selected.value.type === 'start') return
  if (!await confirm('Excluir bloco?', 'As conexões com este bloco também serão removidas.', 'Excluir')) return
  removeNode(draft.value, selectedId.value)
  closePanel()
}
function historyStep(back) {
  travel(back)
  if (panel.value === 'edit' && !selected.value) {
    closePanel()
    initialView()
  }
}
function replaceDraft(candidate) {
  closePanel()
  draft.value = candidate
  initialView()
  $q.notify({ message: 'Proposta aplicada localmente. Simule e confira antes de salvar.' })
}
function openAssistant(prompt) {
  if (demo) openDemoAssistant?.()
  else assistant.value?.show(prompt)
}
function helpBlock() {
  openAssistant('Revise o bloco selecionado e proponha uma melhoria para esta etapa do bot, preservando o restante do atendimento.')
}
function helpIssues() {
  review.value = false
  openAssistant('Corrija estas pendências no fluxo do Telegram e explique os ajustes. ' + issues.value.map(i => blockName(i.nodeId) + ' — ' + i.message).join(' ').slice(0, 1200))
}
function openIssue(issue) {
  review.value = false
  if (find(issue.nodeId)) inspect(issue.nodeId, true)
  else settings.value = true
}
async function save(credentials, graph) {
  if (!await update('save', credentials, graph)) return false
  settings.value = false
  if (issues.value.length) review.value = true
  return !dirty.value && !issues.value.length
}
async function publish() {
  if (issues.value.length) { review.value = true; return }
  const command = '/' + draft.value.command
  const accepted = await confirm('Publicar no Telegram?',
    'O bot passará a responder ao comando ' + command + ' em conversas privadas. APIs e cobranças configuradas serão reais. A versão ativa será substituída.',
    dirty.value || !status.value.revision ? 'Salvar e publicar' : 'Publicar')
  if (!accepted) return
  if ((dirty.value || !status.value.revision) && !await save()) return
  await update('publish')
}
async function deactivate() {
  if (await confirm('Desativar o bot?', 'O fluxo deixará de responder no Telegram. Seu rascunho será mantido.', 'Desativar')) await update('disable')
}
watch(immersive, initialView)
watch(() => props.active, active => {
  if (!active) immersive.value = false
})
watch(() => draft.value, (after, before) => {
  if (before && panel.value === 'simulate') simulationId.value++
  if (after && panel.value === 'edit' && !selected.value) closePanel()
})
</script>

<style scoped>
.tg-builder {
  --blue: #0a71bd;
  display: flex;
  flex-direction: column;
  gap: 13px;
  min-height: 480px;
  height: calc(100dvh - 265px);
  border-radius: 20px;
  padding: clamp(10px, 1.4vw, 18px);
  background: radial-gradient(ellipse at 85% 15%, #d9f4fc, transparent 55%), linear-gradient(130deg, #f2faff, #eaf2ff 70%);
  color: #15334f;
  overflow: hidden;
  container-type: inline-size;
}
.tg-builder.immersive { position: fixed; inset: 0; z-index: 2400; height: 100dvh; min-height: 0; border-radius: 0; }
.empty { margin: auto; text-align: center; display: grid; gap: 12px; justify-items: center; }
.mast, .identity, .actions, .toolbar, .zoom, .helper, .state, .counter { display: flex; align-items: center; gap: 8px; }
.mast { justify-content: space-between; }
.identity { flex: 1; min-width: 0; }
button:not(.q-btn) { color: inherit; cursor: pointer; border: none; }
.state, .name { background: transparent; }
.name { min-width: 0; text-align: left; padding: 0; }
.name span { display: block; color: #25668d; font-size: 11px; font-weight: 750; letter-spacing: 1.3px; text-transform: uppercase; }
.name strong { display: block; font-size: clamp(18px, 2.2vw, 23px); font-weight: 800; line-height: 1.3; }
.state { font-size: 12px; font-weight: 650; color: #516e89; gap: 6px; }
.state .dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.state.live { color: #04775c; }
.actions .q-btn, .toolbar .q-btn:not(.q-btn--round) { border-radius: 11px; min-height: 38px; font-size: 13px; padding: 5px 14px; }
.save { background: #fff; color: #14547e; box-shadow: inset 0 0 0 1px #d7e5f1; }
.save .q-icon { margin-right: 6px; }
.publish, .add { color: white; background: linear-gradient(125deg,#137dcd,#0864ae); }
.workspace { flex: 1; min-height: 0; display: flex; flex-direction: column; background: #fff; border: 1px solid #d3e3f3; box-shadow: 0 8px 32px #1a557b0c; border-radius: 22px; overflow: hidden; }
.toolbar { padding: 10px 12px; border-bottom: 1px solid #d9e6f3; color: #335575; background: #ffffffc9; }
.toolbar :deep(.q-icon), .actions :deep(.q-icon) { font-size: 19px; }
.review { color: #a44805; background: #fff0d6; }
.ai { color: white; background: linear-gradient(120deg,#6e46cd,#4644b8); box-shadow: 0 3px 9px #40319222; }
.simulate { background: #e4f4ff; color: #075896; }
.simulate.open { background: #dcedff; box-shadow: inset 0 0 0 1px #6db6eb; }
.studio { flex: 1; min-height: 0; display: flex; position: relative; }
.canvas { flex: 1; min-width: 0; position: relative; background: linear-gradient(155deg,#f7fbff,#ebf3fb); }
.canvas :deep(.vue-flow__edge) { cursor: pointer; }
.canvas :deep(.vue-flow__edge:hover .vue-flow__edge-path) { stroke-width: 4 !important; }
.helper, .counter, .zoom { position: absolute; z-index: 2; font-size: 12px; background: #ffffffed; color: #355572; border-radius: 13px; box-shadow: 0 2px 8px #153b6110; }
.helper { top: 14px; left: 14px; padding: 7px 10px; pointer-events: none; }
.helper small { display: none; }
.counter { bottom: 14px; right: 14px; padding: 10px 12px; font-weight: 650; }
.zoom { bottom: 14px; left: 14px; padding: 4px; gap: 3px; }
.small-arrange { display: none; }
aside { width: clamp(316px, 32%, 392px); border-left: 1px solid #dce6f2; background: #fff; }
.tg-dialog { width: 570px; max-width: 96vw; max-height: 90dvh; border-radius: 20px; color: #1e3c58; display: flex; flex-direction: column; }
.tg-dialog strong { font-size: 17px; font-weight: 750; }
.palette { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 10px; }
.palette button { display: flex; align-items: center; text-align: left; gap: 12px; padding: 13px; border-radius: 13px; background: #f6f9fc; }
.palette button:hover { background: color-mix(in srgb, var(--tint) 8%, white); }
.palette .q-icon { color: var(--tint); background: color-mix(in srgb, var(--tint) 10%, white); border-radius: 12px; padding: 10px; }
.palette small { display: block; margin-top: 3px; font-size: 12px; color: #526c82; }
@container (max-width: 790px) {
  .helper { top: 8px; left: 8px; max-width: calc(100% - 16px); }
  .helper span { display: none; }
  .helper small { display: block; font-size: 12px; }
  aside { position: absolute; z-index: 4; inset: 0 0 0 auto; width: min(390px, 100%); box-shadow: -10px 0 35px #14345722; }
  .mast { flex-wrap: wrap; }
  .identity { flex-basis: 100%; }
  .identity .name { flex: 1; }
  .actions { width: 100%; }
  .state { margin-right: auto; }
}
@container (max-width: 590px) {
  .workspace { border-radius: 15px; }
  .name span { font-size: 10px; }
  .name strong { font-size: 17px; }
  .actions .q-btn, .toolbar .q-btn:not(.q-btn--round) { padding: 4px 9px; font-size: 12px; }
  .toolbar { padding: 7px; gap: 3px; flex-wrap: wrap; }
  .toolbar :deep(.q-btn .q-icon.on-left) { margin-right: 3px; }
  .toolbar .arrange { display: none; }
  .small-arrange { display: inline-flex; }
  .counter { bottom: 8px; right: 8px; }
  .zoom { bottom: 8px; left: 8px; }
}
@container (max-width: 405px) {
  .toolbar { display: grid; grid-template-columns: 1fr 36px 36px minmax(48px, 1fr) 36px; }
  .toolbar .q-space { display: none; }
  .toolbar .q-btn:last-child { grid-column: 5; grid-row: 1; }
  .toolbar .ai { grid-row: 2; grid-column: 1 / 3; }
  .toolbar .simulate { grid-row: 2; grid-column: 3 / 6; }
  .state { padding: 0; font-size: 11px; gap: 4px; }
  .actions { gap: 4px; }
  .actions :deep(.q-btn .q-icon.on-left) { margin-right: 3px; }
}
@media (max-width: 540px) {
  .tg-builder { padding: 8px; gap: 8px; }
  .palette { grid-template-columns: 1fr; }
}
</style>
