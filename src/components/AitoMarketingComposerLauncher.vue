<script setup>
import { computed, ref } from 'vue'

const emit = defineEmits(['open'])
const bounds = ref(null)
const x = ref(1)
const y = ref(1)
const dragging = ref(false)
const style = computed(() => ({
  left: x.value * 100 + '%',
  top: y.value * 100 + '%',
  transform: `translate(${-100 * x.value}%, ${-100 * y.value}%)`,
}))
let pointer
let ignoreClick = false

function start(event) {
  if (!event.isPrimary || event.button !== 0) return
  const box = event.currentTarget.getBoundingClientRect()
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: event.clientX - box.left, dy: event.clientY - box.top }
  ignoreClick = false
  event.currentTarget.setPointerCapture(event.pointerId)
}
function move(event) {
  if (event.pointerId !== pointer?.id) return
  if (!dragging.value && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) < 6) return
  dragging.value = true
  const area = bounds.value.getBoundingClientRect()
  const box = event.currentTarget.getBoundingClientRect()
  const fraction = (offset, space) => space > 0 ? Math.min(1, Math.max(0, offset / space)) : 0
  x.value = fraction(event.clientX - pointer.dx - area.left, area.width - box.width)
  y.value = fraction(event.clientY - pointer.dy - area.top, area.height - box.height)
}
function finish(event) {
  if (event.pointerId !== pointer?.id) return
  const touchEnd = event.type === 'pointerup' && event.pointerType === 'touch'
  const tapped = touchEnd && !dragging.value
  ignoreClick = dragging.value || touchEnd
  dragging.value = false
  pointer = undefined
  if (tapped) emit('open')
}
function activate(event) {
  if (!ignoreClick || event.detail === 0) emit('open')
  ignoreClick = false
}
</script>

<template>
  <div ref="bounds" class="marketing-launcher">
    <button type="button" class="marketing__compose-fab" :class="{ moving: dragging }" :style="style"
      aria-haspopup="dialog" @pointerdown="start" @pointermove="move" @pointerup="finish"
      @pointercancel="finish" @lostpointercapture="finish" @touchend.prevent @click="activate">
      <q-icon name="mdi-image-plus-outline" size="22px" aria-hidden="true" />
      Gerar imagem
      <q-icon class="marketing-launcher__ai" name="mdi-creation" size="18px" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.marketing-launcher {
  position: fixed;
  inset: max(12px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
  z-index: 12;
  pointer-events: none;
}
.marketing__compose-fab {
  position: absolute; display: inline-flex; align-items: center; gap: 8px; min-height: 48px; width: max-content;
  padding: 10px 17px; border: 1px solid #ffffff52; border-radius: 28px;
  background: linear-gradient(145deg, #2d3836, #101615); color: white; box-shadow: 0 5px 18px #0d192a55;
  background: linear-gradient(145deg, color-mix(in srgb, var(--aito-ai-accent) 66%, #13171b), color-mix(in srgb, var(--aito-ai-accent) 22%, #0d1013));
  font: inherit; font-weight: 700; cursor: grab; touch-action: none; pointer-events: auto; user-select: none;
}
.marketing__compose-fab.moving { cursor: grabbing; }
.marketing__compose-fab:focus-visible { outline: 3px solid var(--aito-ai-accent); outline-offset: 3px; }
.marketing-launcher__ai { flex: none; margin-inline-start: 2px; color: #f2fffe; filter: drop-shadow(0 0 4px #cdfff58c); }
:global(html[data-aito-ia-theme='dark'] .marketing__compose-fab) { background: linear-gradient(145deg, #34343a, #111115); }
</style>
