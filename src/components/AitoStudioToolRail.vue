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
    <button v-for="item in items" :key="item.id"
      type="button" :aria-pressed="active === item.id" :disabled="disabled" @click="emit('select', item.id)">
      <q-icon :name="item.icon" size="18px" /> {{ item.label }}
      <q-tooltip v-if="item.description" :delay="450" anchor="bottom middle" self="top middle">{{ item.description }}</q-tooltip>
    </button>
  </div>
</template>

<style scoped>
.video-studio__generation-modes { display: flex; align-items: center; min-width: 0; overflow-x: auto; scrollbar-width: thin; scrollbar-color: var(--aito-scrollbar-thumb, var(--aito-ai-line)) transparent; padding: 0 3px 3px; scroll-padding-inline: 7px; border-radius: 999px; }
.video-studio__generation-modes > button { display: inline-flex; align-items: center; justify-content: center; flex: none; gap: 6px; min-height: 42px; padding: 0 12px; border: 0; border-radius: 999px; background: transparent; color: var(--aito-ai-text); font: inherit; font-size: .875rem; font-weight: 550; white-space: nowrap; cursor: pointer; }
.video-studio__generation-modes > button:not(:disabled):hover { background: color-mix(in srgb, var(--aito-ai-text) 8%, transparent); }
.video-studio__generation-modes > button:disabled { opacity: .55; cursor: default; }
.video-studio__generation-modes > button:focus-visible { outline: 2px solid var(--aito-ai-accent); outline-offset: -2px; }
.video-studio__generation-modes > button[aria-pressed=true]:is(button, :hover) { background: var(--aito-glass-purple, var(--aito-ai-purple-soft)); color: var(--aito-ai-purple); }
@media (max-width: 600px) {
  .video-studio__generation-modes > button { padding-inline: 10px; font-size: .78rem; }
}
@media (pointer: fine) {
  .video-studio__generation-modes, .video-studio__generation-modes > button:not(:disabled) { cursor: grab; user-select: none; }
  .video-studio__generation-modes.is-grabbing, .video-studio__generation-modes.is-grabbing > button:not(:disabled) { cursor: grabbing; }
}
</style>
