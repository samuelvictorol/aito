<script setup>
defineProps({ title: { type: String, required: true }, icon: { type: String, required: true }, subtitle: String })
const open = defineModel('open', { type: Boolean, required: true })
const emit = defineEmits(['interact'])
</script>

<template>
  <q-footer class="video-studio__composer aito-ai-theme-inverse" :aria-label="title">
    <div class="video-studio__composer-inner" @focusin="emit('interact')" @pointerdown="emit('interact')">
      <div class="video-studio__composer-bar">
        <button type="button" class="video-studio__composer-toggle" :aria-expanded="open" aria-controls="video-studio-composer-fields" @click="emit('interact'); open = !open">
          <q-icon class="video-studio__composer-icon" :name="icon" size="22px" />
          <span><strong>{{ title }}</strong><small v-if="subtitle">{{ subtitle }}</small></span>
          <q-icon :name="open ? 'mdi-chevron-down' : 'mdi-chevron-up'" size="20px" />
        </button>
        <div class="video-studio__composer-action"><slot name="action" /></div>
      </div>
      <div v-show="open" id="video-studio-composer-fields" class="video-studio__composer-fields"><slot /></div>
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
.video-studio__composer-action { flex: 0 0 auto; max-width: 48%; }
.video-studio__composer-action :deep(button) { min-height: 44px; max-width: 100%; line-height: 1.25; }
.video-studio__composer-toggle:focus-visible,.video-studio__composer-action :deep(button:focus-visible) { outline: 2px solid var(--aito-ai-accent); outline-offset: 2px; border-radius: 8px; }
.video-studio__composer-fields { display: grid; gap: 12px; max-height: min(43dvh, 400px); overflow-y: auto; overscroll-behavior: contain; padding: 12px 3px 15px; border-top: 1px solid var(--aito-ai-line); scrollbar-color: var(--aito-ai-accent-strong) var(--aito-ai-surface); }
.video-studio__composer-fields :deep(label:has(> select)) { display: grid; gap: 5px; min-width: 0; }
.video-studio__composer-fields :deep(select) { min-height: 40px; min-width: 0; padding: 7px 10px; border: 1px solid var(--aito-ai-line); border-radius: 8px; background: var(--aito-ai-bg); color: var(--aito-ai-text); font: inherit; }
@media (max-width: 600px) {
  .video-studio__composer-inner { padding-inline: max(10px, env(safe-area-inset-left)) max(10px, env(safe-area-inset-right)); }
  .video-studio__composer-bar,.video-studio__composer-toggle { gap: 6px; }
  .video-studio__composer-toggle strong { font-size: .94rem; }
  .video-studio__composer-action :deep(button) { flex-wrap: wrap; font-size: .8rem; }
  .video-studio__composer-fields { max-height: min(40dvh, 320px); }
}
</style>
