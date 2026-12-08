// Leave carousels, timelines and text selection to their native controls.
const listeners = new WeakMap()

function handlesHorizontalInput(target, container) {
  if (target.closest('input, textarea, select, [contenteditable], [draggable="true"], [role="slider"], [role="tablist"], video, canvas, .q-dialog, .video-studio__composer')) return true
  for (let el = target; el && el !== container; el = el.parentElement) {
    const style = getComputedStyle(el)
    if (style.touchAction === 'none' || style.touchAction === 'pan-x' ||
        (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(style.overflowX))) return true
  }
  return false
}

export const vStudioMenuSwipe = {
  mounted(container, binding) {
    const controller = new AbortController()
    const { signal } = controller
    listeners.set(container, controller)
    let start
    let horizontal = false
    container.addEventListener('touchstart', event => {
      start = null
      horizontal = false
      const touch = event.touches[0]
      if (event.touches.length !== 1 || window.innerWidth > 900 || touch.clientX < window.innerWidth * .55 ||
          (window.visualViewport?.scale || 1) > 1.05 || handlesHorizontalInput(event.target, container)) return
      start = { x: touch.clientX, y: touch.clientY }
    }, { passive: true, signal })
    container.addEventListener('touchmove', event => {
      if (!start) return
      const touch = event.touches[0]
      const dx = start.x - touch.clientX
      const dy = Math.abs(start.y - touch.clientY)
      if (event.touches.length !== 1 || dy > Math.max(16, dx * .7) || dx < -12) { start = null; return }
      if (dx > 12 && dx > dy * 1.8) horizontal = true
      if (horizontal && event.cancelable) event.preventDefault()
    }, { passive: false, signal })
    container.addEventListener('touchend', event => {
      const touch = event.changedTouches[0]
      if (start && horizontal && !event.touches.length) {
        const dx = start.x - touch.clientX
        if (dx >= 56 && dx > Math.abs(touch.clientY - start.y) * 1.8) binding.value()
      }
      start = null
    }, { passive: true, signal })
    container.addEventListener('touchcancel', () => { start = null }, { passive: true, signal })
  },
  unmounted(container) {
    listeners.get(container)?.abort()
    listeners.delete(container)
  },
}
