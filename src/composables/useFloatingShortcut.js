import { onBeforeUnmount, onMounted, ref } from 'vue'

const arrows = { ArrowUp: [0, -16], ArrowDown: [0, 16], ArrowLeft: [-16, 0], ArrowRight: [16, 0] }

// Each shortcut keeps its own position. Capture on press so quick swipes and
// mouse drags that leave the button still release on the same element.
export function useFloatingShortcut() {
  const trigger = ref(null)
  const position = ref(null)
  const dragging = ref(false)
  let gesture
  let suppressClick = false

  function place(x, y) {
    const { offsetWidth, offsetHeight } = trigger.value
    const clamp = (value, max) => Math.max(8, Math.min(value, max - 8))
    position.value = {
      left: clamp(x, window.innerWidth - offsetWidth) + 'px',
      top: clamp(y, window.innerHeight - offsetHeight) + 'px',
      right: 'auto', bottom: 'auto',
    }
  }

  function start(event) {
    if (!event.isPrimary || event.button !== 0) return
    const { left, top } = trigger.value.getBoundingClientRect()
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, left, top }
    suppressClick = false
    trigger.value.setPointerCapture(event.pointerId)
  }

  function move(event) {
    if (gesture?.id !== event.pointerId) return
    const dx = event.clientX - gesture.x
    const dy = event.clientY - gesture.y
    if (!dragging.value && Math.hypot(dx, dy) < 6) return
    dragging.value = true
    place(gesture.left + dx, gesture.top + dy)
  }

  function finish(event) {
    if (gesture?.id !== event.pointerId) return
    suppressClick = dragging.value
    dragging.value = false
    gesture = null
  }

  function activate(event, action) {
    if (suppressClick && event.detail !== 0) event.preventDefault()
    else action(event)
    suppressClick = false
  }

  function moveByKey(event) {
    const direction = arrows[event.key]
    if (!direction) return
    event.preventDefault()
    const { left, top } = trigger.value.getBoundingClientRect()
    place(left + direction[0], top + direction[1])
  }

  function fit() {
    if (position.value && trigger.value) place(parseFloat(position.value.left), parseFloat(position.value.top))
  }

  onMounted(() => window.addEventListener('resize', fit))
  onBeforeUnmount(() => window.removeEventListener('resize', fit))

  return {
    trigger, position, dragging, activate,
    listeners: { pointerdown: start, pointermove: move, pointerup: finish, pointercancel: finish, lostpointercapture: finish, keydown: moveByKey },
  }
}
