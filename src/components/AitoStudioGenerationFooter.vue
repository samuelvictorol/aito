<script setup>
import { watch } from 'vue'

defineProps({ title: { type: String, required: true }, icon: { type: String, required: true }, subtitle: String })
const open = defineModel('open', { type: Boolean, required: true })
const fullscreen = defineModel('fullscreen', { type: Boolean, default: false })
const emit = defineEmits(['interact'])
const fieldsId = 'video-studio-composer-fields'
watch(open, value => { if (!value) fullscreen.value = false })
function toggleFullscreen() {
  emit('interact')
  open.value = true
  fullscreen.value = !fullscreen.value
}
function toggleFields() {
  emit('interact')
  if (fullscreen.value) fullscreen.value = false
  open.value = !open.value
}
</script>

<template>
  <q-footer class="video-studio__composer aito-ai-theme-inverse" :class="{ 'video-studio__composer--full': fullscreen }" :aria-label="title"
    @keydown.esc="fullscreen && toggleFullscreen()">
    <div class="video-studio__composer-inner" @focusin="emit('interact')" @pointerdown="emit('interact')">
      <div class="video-studio__composer-bar">
        <button type="button" class="video-studio__composer-toggle" :aria-expanded="open" :aria-controls="fieldsId" @click="toggleFields">
          <q-icon class="video-studio__composer-icon" :name="icon" size="22px" />
          <span><strong>{{ title }}</strong><small v-if="subtitle">{{ subtitle }}</small></span>
          <q-icon :name="open ? 'mdi-chevron-down' : 'mdi-chevron-up'" size="20px" />
        </button>
        <div class="video-studio__composer-tools">
          <button type="button" class="video-studio__composer-size" :aria-pressed="fullscreen" :aria-label="fullscreen ? 'Sair da tela cheia' : 'Abrir em tela cheia'"
            :title="fullscreen ? 'Sair da tela cheia' : 'Abrir em tela cheia'" @click="toggleFullscreen">
            <q-icon :name="fullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'" size="23px" />
          </button>
          <div class="video-studio__composer-action"><slot name="action" /></div>
        </div>
      </div>
      <div v-show="open" :id="fieldsId" class="video-studio__composer-fields"><slot /></div>
    </div>
  </q-footer>
</template>

<style scoped>
.video-studio__composer { padding-bottom: env(safe-area-inset-bottom, 0px); color: var(--aito-ai-text); background: var(--aito-ai-surface); border-top: 2px solid var(--aito-ai-accent-strong); box-shadow: 0 -5px 24px #0003; }
.video-studio__composer-inner { width: min(1180px, 100%); margin: auto; padding-inline: max(14px, env(safe-area-inset-left)) max(14px, env(safe-area-inset-right)); }
.video-studio__composer-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-block: 7px; }
.video-studio__composer-toggle { display: flex; align-items: center; gap: 10px; min-height: 44px; min-width: 0; padding: 0; border: 0; background: transparent; color: inherit; text-align: left; font: inherit; cursor: pointer; }
.video-studio__composer-toggle span { min-width: 0; }
.video-studio__composer-toggle strong,.video-studio__composer-toggle small { display: block; line-height: 1.3; }
.video-studio__composer-toggle strong { font-size: 1.02rem; font-weight: 750; }
.video-studio__composer-toggle small { color: var(--aito-ai-muted); font-size: .78rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.video-studio__composer-icon { flex: none; height: 37px; width: 37px; border-radius: 10px; color: var(--aito-ai-accent); background: var(--aito-ai-accent-soft); }
.video-studio__composer-tools { display: flex; gap: 8px; align-items: center; justify-content: flex-end; max-width: 60%; }
.video-studio__composer-size { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border: 1px solid var(--aito-ai-line); border-radius: 9px; background: var(--aito-ai-panel); color: var(--aito-ai-text); cursor: pointer; }
.video-studio__composer--full { top: var(--video-header-height, 64px); visibility: visible; }
.video-studio__composer--full .video-studio__composer-inner { display: flex; flex-direction: column; height: 100%; width: min(1024px, 100%); }
.video-studio__composer--full .video-studio__composer-bar { flex: none; padding-block: clamp(10px, 2vh, 22px); }
.video-studio__composer--full .video-studio__composer-fields { flex: 1; align-content: start; min-height: 0; max-height: none; padding-block: 18px 30px; gap: 16px; }
.video-studio__composer--full .video-studio__composer-toggle strong { font-size: clamp(1.1rem, 3vw, 1.8rem); }
.video-studio__composer-action :deep(button) { min-height: 44px; max-width: 100%; line-height: 1.25; }
.video-studio__composer-toggle:focus-visible,.video-studio__composer-action :deep(button:focus-visible) { outline: 2px solid var(--aito-ai-accent); outline-offset: 2px; border-radius: 8px; }
.video-studio__composer-fields { display: grid; gap: 12px; max-height: min(43dvh, 400px); overflow-y: auto; overscroll-behavior: contain; padding: 12px 3px 15px; border-top: 1px solid var(--aito-ai-line); scrollbar-color: var(--aito-ai-accent-strong) var(--aito-ai-surface); }
.video-studio__composer-fields :deep(label:has(> select)) { display: grid; gap: 5px; min-width: 0; }
.video-studio__composer-fields :deep(select) { min-height: 40px; min-width: 0; padding: 7px 10px; border: 1px solid var(--aito-ai-line); border-radius: 8px; background: var(--aito-ai-bg); color: var(--aito-ai-text); font: inherit; }
@media (max-width: 600px) {
  .video-studio__composer-inner { padding-inline: max(10px, env(safe-area-inset-left)) max(10px, env(safe-area-inset-right)); }
  .video-studio__composer-bar,.video-studio__composer-toggle { gap: 6px; }
  .video-studio__composer-tools { max-width: 58%; gap: 4px; }
  .video-studio__composer-toggle small { white-space: normal; }
  .video-studio__composer-toggle strong { font-size: .94rem; }
  .video-studio__composer-action :deep(button) { flex-wrap: wrap; font-size: .8rem; }
  .video-studio__composer-fields { max-height: min(40dvh, 320px); }
}
</style>
