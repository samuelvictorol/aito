const listeners = new WeakMap()
const edgeWidth = 18
const interactive = 'a, button, [role="button"], label, summary'

function handlesHorizontalInput(target, container) {
  if (target.closest('input, textarea, select, [contenteditable], [draggable="true"], [role="slider"], [role="tablist"], video, canvas, .q-dialog, .q-menu, .video-studio__composer')) return true
  for (let el = target; el && el !== container; el = el.parentElement) {
    const { touchAction, overflowX } = getComputedStyle(el)
    if (touchAction === 'none' || /\bpan-(x|left|right)\b/.test(touchAction) ||
        (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(overflowX))) return true
  }
  return false
}

export const vStudioMenuSwipe = {
  mounted(container, binding) {
    const controller = new AbortController()
    const { signal } = controller
    const state = { controller, options: binding.value }
    listeners.set(container, state)
    let start
    let horizontal = false
    container.addEventListener('touchstart', event => {
      start = null
      horizontal = false
      const touch = event.touches[0]
      const { open, breakpoint = 900, disabled } = state.options
      const { innerWidth, visualViewport } = window
      if (disabled || event.touches.length !== 1 || innerWidth > breakpoint || (visualViewport?.scale || 1) > 1.05 ||
          !event.target.closest || handlesHorizontalInput(event.target, container)) return
      const x = touch.clientX
      // Reserve the immediate edges before browsers can start a history swipe.
      // Controls keep their normal tap behavior, even when placed at an edge.
      if (event.cancelable && (x <= edgeWidth || x >= innerWidth - edgeWidth) && !event.target.closest(interactive)) {
        event.preventDefault()
      }
      if (!open && x > innerWidth * .45) return
      start = { x, y: touch.clientY, id: touch.identifier, open }
    }, { passive: false, signal })
    container.addEventListener('touchmove', event => {
      if (!start) return
      const touch = event.touches[0]
      if (event.touches.length !== 1 || touch.identifier !== start.id) { start = null; return }
      const dx = (touch.clientX - start.x) * (start.open ? -1 : 1)
      const dy = Math.abs(start.y - touch.clientY)
      if (dy > Math.max(16, dx * .7) || dx < -12) { start = null; return }
      if (dx > 12 && dx > dy * 1.8) horizontal = true
      if (horizontal && event.cancelable) event.preventDefault()
    }, { passive: false, signal })
    container.addEventListener('touchend', event => {
      const { onChange, open, disabled } = state.options
      const touch = event.changedTouches[0]
      if (start && horizontal && !disabled && open === start.open && touch?.identifier === start.id && !event.touches.length) {
        const dx = (touch.clientX - start.x) * (start.open ? -1 : 1)
        if (dx >= 56 && dx > Math.abs(touch.clientY - start.y) * 1.8) onChange(!start.open)
      }
      start = null
    }, { passive: true, signal })
    container.addEventListener('touchcancel', () => { start = null }, { passive: true, signal })
  },
  updated(container, binding) {
    listeners.get(container).options = binding.value
  },
  unmounted(container) {
    listeners.get(container)?.controller.abort()
    listeners.delete(container)
  },
}
