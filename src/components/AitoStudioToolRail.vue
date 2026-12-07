<script setup>
import { onMounted, ref, watch } from 'vue'
import { vGrabScroll } from 'src/directives/grabScroll'

const props = defineProps({
  items: { type: Array, required: true },
  active: String,
  disabled: Boolean,
})
const emit = defineEmits(['select'])
const rail = ref(null)

function revealActive() {
  const element = rail.value
  const active = element?.querySelector('[aria-pressed="true"]')
  if (!active) return
  const bounds = element.getBoundingClientRect(), button = active.getBoundingClientRect()
  // Move only the horizontal rail; scrollIntoView could move the page or the
  // fullscreen editor underneath it when the selected tab changes.
  const distance = button.left < bounds.left + 7 ? button.left - bounds.left - 7
    : button.right > bounds.right - 7 ? button.right - bounds.right + 7 : 0
  if (distance) element.scrollBy({ left: distance, behavior: 'auto' })
}
onMounted(revealActive)
watch(() => props.active, revealActive, { flush: 'post' })
</script>

<template>
  <div ref="rail" v-grab-scroll class="video-studio__generation-modes" role="group" aria-label="Escolher ferramenta de vídeo">
    <button v-for="item in items" :key="item.id" class="video-studio__secondary" :class="{ 'video-studio__remake-button': item.id === 'remake' }"
      type="button" :aria-pressed="active === item.id" :disabled="disabled" @click="emit('select', item.id)">
      <q-icon :name="item.icon" size="19px" /> {{ item.label }}
      <q-tooltip v-if="item.description" :delay="450" anchor="bottom middle" self="top middle">{{ item.description }}</q-tooltip>
    </button>
  </div>
</template>

<style scoped>
.video-studio__generation-modes { display: flex; align-items: center; gap: 7px; min-width: 0; margin: 0; overflow-x: auto; scrollbar-width: thin; scrollbar-color: var(--aito-scrollbar-thumb, var(--aito-ai-line)) transparent; padding: 3px 7px 5px; scroll-padding-inline: 7px; border-radius: 999px; }
.video-studio__generation-modes > button { display: inline-flex; align-items: center; justify-content: center; flex: none; gap: 5px; min-height: 36px; padding: 6px 9px; border: 1px solid var(--aito-ai-line); border-radius: 999px; background: var(--aito-ai-panel); color: var(--aito-ai-text); font: inherit; font-weight: 690; white-space: nowrap; cursor: pointer; }
.video-studio__generation-modes > button:disabled { opacity: .55; cursor: default; }
.video-studio__generation-modes > button:focus-visible { outline: 2px solid var(--aito-ai-accent); outline-offset: -2px; }
.video-studio__generation-modes [aria-pressed=true] { border-color: var(--aito-ai-accent-strong); background: var(--aito-ai-accent-soft); color: var(--aito-ai-accent); }
.video-studio__generation-modes .video-studio__remake-button { border-color: var(--aito-ai-purple-line); color: var(--aito-ai-purple); }
.video-studio__generation-modes .video-studio__remake-button[aria-pressed=true] { background: var(--aito-ai-purple-soft); }
:global(html[data-aito-ia-theme='dark'] .video-studio__generation-modes > button) { background:#24282c !important; color:#f1f4f3 !important; border-color:#53585c !important; }
:global(html[data-aito-ia-theme='dark'] .video-studio__generation-modes > button[aria-pressed=true]) { background:#283c3a !important; color:#bdf6e3 !important; border-color:#58b39a !important; }
@media (pointer: fine) {
  .video-studio__generation-modes, .video-studio__generation-modes > button:not(:disabled) { cursor: grab; user-select: none; }
  .video-studio__generation-modes.is-grabbing, .video-studio__generation-modes.is-grabbing > button:not(:disabled) { cursor: grabbing; }
}
</style>
