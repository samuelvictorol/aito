<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useQuasar } from 'quasar'

const props = defineProps({ title: { type: String, required: true }, icon: { type: String, required: true }, subtitle: String, modelNote: Boolean, collapsedActionLabel: String, projectTitle: String,
  tools: { type: Array, default: () => [] }, activeTool: String, toolsDisabled: Boolean })
const open = defineModel('open', { type: Boolean, required: true })
const fullscreen = defineModel('fullscreen', { type: Boolean, default: false })
const emit = defineEmits(['interact', 'select-tool'])
const selectedTool = computed(() => props.tools.find(item => item.id === props.activeTool))
const footerToggle = ref(null)
const modelNoteDismissed = ref(false)
const fieldsId = 'video-studio-composer-fields'
const componentsId = 'video-studio-composer-components'
const { screen } = useQuasar()
const overlayComponents = computed(() => screen.width <= 900)
const componentsOpen = ref(false)
const componentsToggle = ref(null)
const componentsClose = ref(null)
watch(open, value => { if (!value) fullscreen.value = false })
watch(fullscreen, value => { if (!value) componentsOpen.value = false })
watch([fullscreen, footerToggle], ([value, toggle]) => {
  if (value && toggle && !toggle.closest('footer')?.contains(document.activeElement)) toggle.focus({ preventScroll: true })
}, { flush: 'post', immediate: true })
async function toggleComponents() {
  componentsOpen.value = !componentsOpen.value
  await nextTick()
  const target = componentsOpen.value ? componentsClose.value : componentsToggle.value
  target?.focus({ preventScroll: true })
}
defineExpose({ openComponentsMenu: () => { if (fullscreen.value && !componentsOpen.value) void toggleComponents() } })
function escapeFullscreen(event) {
  if (!fullscreen.value || event.defaultPrevented) return
  event.stopPropagation()
  if (componentsOpen.value) void toggleComponents()
  else toggleFields()
}
function toggleFullscreen() {
  emit('interact')
  if (fullscreen.value) {
    fullscreen.value = false
    open.value = false
    return
  }
  open.value = true
  fullscreen.value = true
}
function toggleFields() {
  emit('interact')
  if (fullscreen.value) { fullscreen.value = false; open.value = true; return }
  open.value = !open.value
}
</script>

<template>
  <q-footer class="video-studio__composer" :class="{ 'video-studio__composer--full': fullscreen, 'video-studio__composer--closed': !open }" :aria-label="title"
    @keydown.esc="escapeFullscreen">
    <Transition name="composer-surface">
      <div v-if="fullscreen" class="video-studio__composer-surface" aria-hidden="true" />
    </Transition>
    <div class="video-studio__composer-inner" @focusin="emit('interact')" @pointerdown="emit('interact')">
      <div class="video-studio__composer-header aito-ai-theme-inverse">
        <div class="video-studio__composer-bar">
          <div class="video-studio__composer-leading">
            <button v-if="fullscreen && $slots.components" ref="componentsToggle" type="button" class="video-studio__components-toggle"
              :aria-label="componentsOpen ? 'Fechar menu de componentes' : 'Abrir menu de componentes'"
              :aria-controls="componentsOpen ? componentsId : undefined" :aria-expanded="componentsOpen" @click="toggleComponents">
              <q-icon name="mdi-view-dashboard-edit-outline" size="22px" />
            </button>
            <button ref="footerToggle" type="button" class="video-studio__composer-toggle" :aria-expanded="open" :aria-controls="fieldsId" :aria-label="`${open ? 'Recolher' : 'Abrir'} ${title.toLocaleLowerCase('pt-BR')}`" @click="toggleFields">
              <q-icon class="video-studio__composer-icon" :name="selectedTool?.id === 'ugc-creator' ? selectedTool.icon : icon" size="22px" />
              <span><strong>{{ title }}</strong><small v-if="subtitle">{{ subtitle }}</small></span>
              <q-icon :name="open ? 'mdi-chevron-down' : 'mdi-chevron-up'" size="20px" />
            </button>
          </div>
          <q-select v-if="!fullscreen && tools.length" class="video-studio__composer-picker" :model-value="activeTool" :options="tools"
            option-value="id" option-label="label" emit-value map-options dense outlined dark :disable="toolsDisabled"
            aria-label="Escolher ferramenta de geração" :behavior="$q.screen.lt.sm ? 'dialog' : 'menu'" popup-content-class="aito-ai-theme video-studio-tool-menu"
            @update:model-value="value => emit('select-tool', value)">
            <template #selected><span v-if="selectedTool" class="video-studio__composer-picked"><q-icon :name="selectedTool.icon" size="19px" /><span>{{ selectedTool.label }}</span></span></template>
            <template #option="scope"><q-item v-bind="scope.itemProps" class="video-studio-tool-menu__item" @click="!open && scope.opt.id === activeTool && emit('select-tool', scope.opt.id)">
              <q-item-section avatar><q-icon :name="scope.opt.icon" size="23px" /></q-item-section>
              <q-item-section><q-item-label>{{ scope.opt.label }}</q-item-label><q-item-label v-if="scope.opt.description" caption>{{ scope.opt.description }}</q-item-label></q-item-section>
              <q-item-section v-if="scope.opt.id === activeTool" side><q-icon name="mdi-check-circle" color="positive" size="21px" /></q-item-section>
            </q-item></template>
          </q-select>
          <div class="video-studio__composer-tools">
            <button type="button" class="video-studio__composer-size" :aria-pressed="fullscreen" :aria-label="fullscreen ? 'Sair da tela cheia' : 'Abrir em tela cheia'"
              :title="fullscreen ? 'Sair da tela cheia' : 'Abrir em tela cheia'" @click="toggleFullscreen">
              <q-icon :name="fullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'" size="23px" />
              <span v-if="open">{{ fullscreen ? 'Minimizar' : 'Tela Cheia' }}</span>
            </button>
            <div v-if="(open && $slots.action) || (!open && !tools.length)" class="video-studio__composer-action"><slot v-if="open" name="action" /><button v-else type="button" class="video-studio__composer-launch" @click="toggleFields"><q-icon :name="icon" size="19px" /> {{ collapsedActionLabel || title }}</button></div>
          </div>
        </div>
      </div>
      <div class="video-studio__composer-body">
        <div v-if="fullscreen && componentsOpen && overlayComponents" class="video-studio__components-scrim" aria-hidden="true" @click="toggleComponents" />
        <aside v-if="fullscreen && componentsOpen && $slots.components" :id="componentsId" class="video-studio__components"
          :class="{ 'video-studio__components--overlay': overlayComponents }" aria-labelledby="video-studio-composer-components-heading">
          <header class="video-studio__components-heading">
            <div><p v-if="projectTitle" class="video-studio__components-project">{{ projectTitle }}</p><h2 id="video-studio-composer-components-heading">Componentes</h2></div>
            <button ref="componentsClose" type="button" class="video-studio__components-close" aria-label="Fechar componentes" @click="toggleComponents">
              <q-icon name="mdi-close" size="20px" />
            </button>
          </header>
          <div class="video-studio__components-list"><slot name="components" /></div>
        </aside>
        <div class="video-studio__composer-workspace" :inert="(fullscreen && componentsOpen && overlayComponents) || undefined">
          <div v-if="fullscreen && $slots.navigation" class="video-studio__composer-navigation">
            <slot name="navigation" />
          </div>
          <div v-show="open" :id="fieldsId" class="video-studio__composer-fields">
            <slot />
            <div v-if="modelNote && !modelNoteDismissed" class="video-studio__composer-note">
              <q-icon name="mdi-information-outline" size="18px" />
              <span>Formato, resolução, duração e referências disponíveis variam conforme o modelo e a modalidade selecionados.</span>
              <q-btn flat round dense icon="mdi-close" size="sm" aria-label="Fechar aviso sobre os modelos" @click="modelNoteDismissed = true" />
            </div>
            <slot name="after-note" />
          </div>
          <div v-if="fullscreen && $slots.shortcuts" class="video-studio__composer-shortcuts"><slot name="shortcuts" /></div>
        </div>
      </div>
    </div>
  </q-footer>
</template>

<style scoped>
.video-studio__composer { --composer-content-width: 1180px; padding-bottom: env(safe-area-inset-bottom, 0px); color: var(--aito-ai-text); background: var(--aito-ai-surface); box-shadow: 0 -5px 24px #0003; }
.video-studio__composer--closed { padding-bottom: 0; }
.video-studio__composer-inner { width: 100%; margin: auto; }
.video-studio__composer-header { flex: none; color: var(--aito-ai-text); background: var(--aito-ai-surface); border-top: 2px solid var(--aito-ai-accent-strong); border-bottom: 1px solid var(--aito-ai-line); }
.video-studio__composer--closed .video-studio__composer-header { padding-bottom: env(safe-area-inset-bottom, 0px); }
.video-studio__composer-bar, .video-studio__composer-fields { box-sizing: border-box; width: min(var(--composer-content-width), 100%); margin: 0 auto; padding-inline: max(16px, env(safe-area-inset-left)) max(16px, env(safe-area-inset-right)); }
.video-studio__composer-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-block: 7px; }
.video-studio__composer-toggle { display: flex; align-items: center; gap: 10px; min-height: 44px; min-width: 0; padding: 0; border: 0; background: transparent; color: inherit; text-align: left; font: inherit; cursor: pointer; }
.video-studio__composer-toggle span { min-width: 0; }
.video-studio__composer-toggle strong,.video-studio__composer-toggle small { display: block; line-height: 1.3; }
.video-studio__composer-toggle strong { font-size: 1.02rem; font-weight: 750; }
.video-studio__composer-toggle small { color: var(--aito-ai-muted); font-size: .78rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.video-studio__composer-icon { flex: none; height: 37px; width: 37px; border-radius: 10px; color: var(--aito-ai-accent); background: var(--aito-ai-accent-soft); }
.video-studio__composer-tools { display: flex; gap: 8px; align-items: center; justify-content: flex-end; max-width: 60%; }
.video-studio__composer-size { flex: none; display: inline-flex; gap: 5px; align-items: center; justify-content: center; min-width: 44px; height: 44px; padding: 0 8px; border: 1px solid var(--aito-ai-line); border-radius: 9px; background: var(--aito-ai-panel); color: var(--aito-ai-text); cursor: pointer; }
.video-studio__composer-size span { font-size:.8rem; font-weight:700; white-space:nowrap; }
.video-studio__composer-launch { display:inline-flex; align-items:center; justify-content:center; gap:5px; padding:7px 13px; border:1px solid var(--aito-glass-stroke,var(--aito-ai-line)); background:var(--aito-glass-accent,var(--aito-ai-accent-soft)); color:#092d25; font:inherit; font-weight:700; cursor:pointer; }
.video-studio__composer.video-studio__composer--full {
  --composer-content-width: 1024px;
  position: fixed;
  inset: 0 !important;
  z-index: 3200;
  visibility: visible;
  transition: none !important;
}
.video-studio__composer--full .video-studio__composer-inner { display: flex; flex-direction: column; height: 100%; }
.video-studio__composer--full .video-studio__composer-bar { flex: none; padding-block: clamp(10px, 2vh, 22px); }
.video-studio__composer-leading { display: contents; }
.video-studio__composer--full .video-studio__composer-leading {
  display: flex;
  flex: 1;
  align-items: center;
  gap: clamp(5px, 1vw, 12px);
  min-width: 0;
}
.video-studio__composer--full .video-studio__composer-toggle strong {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.video-studio__composer--full .video-studio__composer-body,
.video-studio__composer--full .video-studio__composer-workspace {
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
}
.video-studio__composer--full .video-studio__composer-body { position: relative; }
.video-studio__composer--full .video-studio__composer-workspace { flex-direction: column; }
.video-studio__components-toggle, .video-studio__components-close {
  flex: none;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1px solid var(--aito-ai-line);
  border-radius: 50%;
  background: var(--aito-ai-panel);
  color: inherit;
  cursor: pointer;
}
.video-studio__components-toggle {
  border-color: var(--composer-toolbar-line);
  background: var(--composer-toolbar-control);
  box-shadow: 0 3px 12px #0003, inset 0 1px 0 #fff3;
}
.video-studio__components-toggle[aria-expanded="true"] { background: #fff3; }
.video-studio__components-toggle:focus-visible, .video-studio__components-close:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.video-studio__components {
  display: flex;
  flex-direction: column;
  flex: none;
  width: clamp(245px, 27vw, 306px);
  min-height: 0;
  background: var(--aito-ai-surface);
  color: var(--aito-ai-text);
  border-inline-end: 1px solid var(--aito-ai-line);
  box-shadow: 6px 0 22px #0002;
}
.video-studio__components-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 14px;
  border-bottom: 1px solid var(--aito-ai-line);
}
.video-studio__components-project { margin: 0 0 3px; font-size: .82rem; font-weight: 700; color: var(--aito-ai-accent); overflow-wrap: anywhere; }
.video-studio__components-heading h2 { margin: 0; font-size: 1rem; font-weight: 720; line-height: 1.35; }
.video-studio__components-list {
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 14px 14px max(14px, env(safe-area-inset-bottom, 0px));
}
.video-studio__components-scrim {
  position: absolute;
  z-index: 1;
  inset: 0;
  background: rgb(0 0 0 / 48%);
}
.video-studio__components--overlay {
  position: absolute;
  z-index: 2;
  inset-block: 0;
  inset-inline-start: 0;
  width: min(306px, calc(100% - 42px));
}
.video-studio__composer-navigation { flex: none; width: min(var(--composer-content-width), calc(100% - 20px)); min-width: 0; margin: 8px auto 0; padding: 4px; border: 1px solid var(--aito-glass-stroke, var(--aito-ai-line)); border-radius: 999px; overflow: hidden; background: var(--aito-glass-float, var(--aito-ai-surface)); box-shadow: var(--aito-glass-shadow); }
.video-studio__composer--full .video-studio__composer-fields { flex: 1; align-content: start; min-height: 0; max-height: none; padding-block: 18px 30px; gap: 16px; }
.video-studio__composer-shortcuts { display:flex; flex:none; justify-content:center; align-items:center; gap:10px; width:100%; padding:10px max(12px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left)); border-top:1px solid var(--aito-ai-line); background:var(--composer-body); }
.video-studio__composer-shortcuts :deep(.q-btn) { flex:1 1 0; max-width:270px; min-height:42px; border-radius:999px; }
.video-studio__composer--full .video-studio__composer-toggle strong { font-size: clamp(1.1rem, 3vw, 1.8rem); }
.video-studio__composer-action :deep(button) { min-height: 44px; max-width: 100%; line-height: 1.25; }
.video-studio__composer-toggle:focus-visible,.video-studio__composer-action :deep(button:focus-visible) { outline: 2px solid var(--aito-ai-accent); outline-offset: 2px; border-radius: 8px; }
.video-studio__composer-fields { display: grid; gap: 14px; max-height: min(43dvh, 400px); overflow-y: auto; overscroll-behavior: contain; padding-block: 16px 20px; color: var(--aito-ai-text); background: var(--aito-ai-surface); scrollbar-color: var(--aito-ai-accent-strong) var(--aito-ai-surface); }
.video-studio__composer-note { display: flex; align-items: center; gap: 8px; margin: 0; padding: 7px 9px 7px 12px; border: 1px solid var(--aito-ai-line); border-radius: 9px; color: var(--aito-ai-muted); background: var(--aito-ai-bg); font-size: .82rem; line-height: 1.45; }
.video-studio__composer-note .q-icon { flex: none; color: var(--aito-ai-accent); }
.video-studio__composer-note .q-btn { flex: none; margin-inline-start: auto; }
.video-studio__composer-fields :deep(label:has(> select)) { display: grid; gap: 5px; min-width: 0; }
.video-studio__composer-fields :deep(select) { min-height: 40px; min-width: 0; padding: 7px 10px; border: 1px solid var(--aito-ai-line); border-radius: 8px; background: var(--aito-ai-bg); color: var(--aito-ai-text); font: inherit; }
@media (max-width: 600px) {
  .video-studio__composer--full .video-studio__composer-leading .video-studio__composer-toggle > .q-icon:last-child { display: none; }
  .video-studio__composer--full .video-studio__composer-leading .video-studio__composer-toggle strong { font-size: 1rem; }
  .video-studio__composer--full .video-studio__composer-leading .video-studio__composer-icon { width: 30px; height: 30px; }
  .video-studio__composer-bar, .video-studio__composer-fields { padding-inline: max(10px, env(safe-area-inset-left)) max(10px, env(safe-area-inset-right)); }
  .video-studio__composer-bar,.video-studio__composer-toggle { gap: 6px; }
  .video-studio__composer-tools { max-width: 58%; gap: 4px; }
  .video-studio__composer-toggle small { white-space: normal; }
  .video-studio__composer-toggle strong { font-size: .94rem; }
  .video-studio__composer-action :deep(button) { flex-wrap: wrap; font-size: .8rem; }
  .video-studio__composer-fields { max-height: min(40dvh, 320px); }
}
/* The footer floats like a glass toolbar when collapsed. The inverted
   toolbar remains separate from the editor material in both expanded modes. */
.video-studio__composer {
  --composer-body: var(--aito-ai-surface);
  --composer-toolbar: linear-gradient(135deg,color-mix(in srgb,var(--aito-ai-accent) 65%,#111),color-mix(in srgb,var(--aito-ai-accent-strong) 60%,#101010));
  --composer-toolbar-control: color-mix(in srgb,var(--aito-ai-accent) 45%,#101010);
  --composer-toolbar-line: #ffffff55;
  background: var(--composer-body);
  border-radius: 23px 23px 0 0;
  box-shadow: var(--aito-glass-elevation, 0 -5px 24px #0003);
}
.video-studio__composer--closed {
  padding: 0 max(12px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
  background: transparent;
  box-shadow: none;
  pointer-events: none;
}
.video-studio__composer-header {
  background: var(--composer-toolbar) !important;
  color: #fff;
  border: 1px solid var(--composer-toolbar-line);
  border-radius: 23px 23px 0 0;
  box-shadow: var(--aito-glass-rim);
  -webkit-backdrop-filter: blur(17px) saturate(130%);
  backdrop-filter: blur(17px) saturate(130%);
}
.video-studio__composer--closed .video-studio__composer-header {
  pointer-events: auto;
  padding-bottom: 0;
  border-radius: 999px;
  box-shadow: var(--aito-glass-elevation);
}
.video-studio__composer--closed .video-studio__composer-bar { padding-inline: clamp(12px, 2.1vw, 28px); }
.video-studio__composer--full { border-radius: 0; padding-bottom: 0; background: transparent; box-shadow: none; }
.video-studio__composer--full .video-studio__composer-header { border-radius: 0; padding-top: env(safe-area-inset-top, 0px); }
.video-studio__composer-fields { background: var(--composer-body); }
.video-studio__composer--full .video-studio__composer-fields { background: transparent; }
:global(html[data-aito-ia-theme='light'] .video-studio__composer) { --composer-body: #fff; }
.video-studio__composer-icon, .video-studio__composer-size {
  border-radius: 999px;
  color: #fff;
  border: 1px solid var(--composer-toolbar-line);
  background: var(--composer-toolbar-control);
  box-shadow: 0 2px 8px #21113738, inset 0 1px 1px #ffffff22;
}
.video-studio__composer-toggle small { color: white; }
.video-studio__composer-toggle:focus-visible, .video-studio__composer-size:focus-visible, .video-studio__composer-action :deep(button:focus-visible) { outline: 2px solid #fff; outline-offset: 2px; }
.video-studio__composer-action :deep(button) {
  border-radius: 999px;
  color: var(--aito-ai-on-accent) !important;
  border-color: #f3e6ff !important;
  background: var(--aito-ai-gradient) !important;
  box-shadow: 0 3px 8px #21113738, inset 0 1px 1px #fff;
  white-space: nowrap;
}
@media (max-width: 600px) {
  .video-studio__composer--closed { padding-inline: max(6px, env(safe-area-inset-right)) max(6px, env(safe-area-inset-left)); }
  .video-studio__composer--closed .video-studio__composer-bar { padding-inline: 9px; }
  .video-studio__composer--closed .video-studio__composer-header { border-radius: 24px; }
}
@media (prefers-reduced-transparency: reduce) {
  .video-studio__composer-header { -webkit-backdrop-filter: none; backdrop-filter: none; }
}
.video-studio__composer:not(.video-studio__composer--full) { background:transparent; box-shadow:none; pointer-events:none; }
.video-studio__composer:not(.video-studio__composer--full) { padding-inline:0; }
.video-studio__composer:not(.video-studio__composer--full) .video-studio__composer-inner { max-width: min(1660px, 100%); padding-inline: clamp(12px,3vw,36px); pointer-events:none; }
.video-studio__composer:not(.video-studio__composer--full) :is(.video-studio__composer-header,.video-studio__composer-fields) { pointer-events:auto; }
.video-studio__composer:not(.video-studio__composer--full):not(.video-studio__composer--closed) .video-studio__composer-fields { width:100%; border-radius:0 0 12px 12px; box-shadow:var(--aito-glass-elevation); }
@media (max-width:600px) { .video-studio__composer-size span { font-size:.68rem; } .video-studio__composer-size { gap:3px; padding-inline:6px; } .video-studio__composer:not(.video-studio__composer--full) .video-studio__composer-inner { padding-inline:6px; } .video-studio__composer-action { min-width:0; } .video-studio__composer-toggle small { display:none; } }
.video-studio__composer-picker { flex:1 1 240px; max-width:340px; min-width:0; color:#fff; }
:global(html[data-aito-ia-theme='dark'] .video-studio__composer) {
  --composer-toolbar: linear-gradient(125deg,#101012,#030304);
  --composer-toolbar-control: #171719;
  --composer-toolbar-line: transparent;
}
:global(html[data-aito-ia-theme='dark'] .video-studio__composer .video-studio__composer-header) {
  border-color: transparent;
  background-clip: padding-box !important;
  box-shadow: inset 0 1px 0 #ffffff2b, 0 6px 22px #0005;
}
:global(html[data-aito-ia-theme='dark'] .video-studio__composer-header .video-studio__composer-picker .q-field__control) {
  background: var(--composer-toolbar-control) !important;
  border-radius: 999px !important;
  box-shadow: inset 0 1px 1px #ffffff26;
}
:global(html[data-aito-ia-theme='dark'] .video-studio__composer-header .video-studio__composer-picker .q-field__control::before) {
  border-color: var(--composer-toolbar-line);
}
.video-studio__composer-surface { position: fixed; inset: 0; z-index: -1; pointer-events: none; background-color: var(--composer-body); background-image: var(--aito-ai-glow, none); clip-path: inset(0 round 0); }
.composer-surface-enter-active { transition: clip-path 400ms cubic-bezier(.16, 1, .3, 1); }
.composer-surface-leave-active { transition: clip-path 300ms cubic-bezier(.55, .05, .68, .19); }
.composer-surface-enter-from, .composer-surface-leave-to { clip-path: inset(calc(100% - 44px) 18% 0 round 60% 60% 0 0); }
.video-studio__composer--full .video-studio__composer-inner { animation: composer-reveal 340ms cubic-bezier(.19, 1, .22, 1) both; }
@keyframes composer-reveal { from { opacity: .4; transform: translateY(18px) scale(.99); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion:reduce) {
  .composer-surface-enter-active, .composer-surface-leave-active { transition: none; }
  .video-studio__composer--full .video-studio__composer-inner { animation: none; }
}
.video-studio__composer-picker :deep(.q-field__control) { min-height:44px; border-radius:999px; background:var(--composer-toolbar-control); }
.video-studio__composer-picker :deep(.q-field__control::before) { border-color:var(--composer-toolbar-line); }
.video-studio__composer-picker :deep(.q-field__native) { min-width:0; color:white; }
.video-studio__composer-picker :deep(.q-field__append) { padding-left:3px; color:white; }
.video-studio__composer-picked { display:flex; align-items:center; gap:7px; min-width:0; font-weight:650; white-space:nowrap; }
.video-studio__composer-picked .q-icon { color:white; flex:none; }
.video-studio__composer-picked > span { overflow:hidden; text-overflow:ellipsis; }
:global(.video-studio-tool-menu) { border:1px solid var(--aito-ai-line); border-radius:16px; background:var(--aito-ai-surface); color:var(--aito-ai-text); min-width:min(300px,calc(100vw - 24px)); }
:global(.video-studio-tool-menu__item) { padding:11px 14px; gap:5px; }
:global(.video-studio-tool-menu__item .q-item__label--caption) { color:var(--aito-ai-muted); white-space:normal; line-height:1.35; }
:global(.video-studio-tool-menu__item.q-item--active) { color:var(--aito-ai-on-accent); background:var(--aito-ai-gradient); }
:global(.video-studio-tool-menu__item .text-positive) { color:var(--aito-ai-accent) !important; }
@media (max-width:760px) {
  .video-studio__composer-bar:has(.video-studio__composer-picker) { flex-wrap:wrap; gap:7px; }
  .video-studio__composer-bar .video-studio__composer-tools { flex:none; max-width:none; margin-inline-start:auto; }
  .video-studio__composer-bar:has(.video-studio__composer-picker) .video-studio__composer-toggle { max-width:40%; flex:none; }
  .video-studio__composer-picker { flex:1 1 100px; max-width:none; }
  .video-studio__composer-bar:has(.video-studio__composer-action) .video-studio__composer-picker { order:1; flex-basis:100%; }
  .video-studio__composer-bar:has(.video-studio__composer-picker) .video-studio__composer-toggle > .q-icon:last-child { display:none; }
  .video-studio__composer-shortcuts { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px 6px; padding-block:6px max(6px, env(safe-area-inset-bottom)); }
  .video-studio__composer-shortcuts :deep(.q-btn) { width:100%; max-width:none; min-height:34px; padding:2px 5px; font-size:.72rem; line-height:1.2; }
  .video-studio__composer-shortcuts :deep(.q-icon) { font-size:15px; margin-inline-end:4px; }
}
@media (max-width:480px) { .video-studio__composer-bar:has(.video-studio__composer-picker) .video-studio__composer-toggle > span { display:none; } .video-studio__composer-picker { min-width:0; } }
</style>
