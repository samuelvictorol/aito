// Leave native touch scrolling and keyboard activation to the browser.
const listeners = new WeakMap()

export const vGrabScroll = {
  mounted(element) {
    const controller = new AbortController()
    listeners.set(element, controller)
    const { signal } = controller
    let pointer
    let suppressClick = false
    element.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || element.scrollWidth <= element.clientWidth) return
      suppressClick = false
      pointer = { id: event.pointerId, start: event.clientX, left: element.scrollLeft }
    }, { signal })
    element.addEventListener('pointermove', event => {
      if (event.pointerId !== pointer?.id) return
      const distance = event.clientX - pointer.start
      if (!suppressClick && Math.abs(distance) < 6) return
      if (!suppressClick) {
        element.setPointerCapture(event.pointerId)
        element.classList.add('is-grabbing')
        suppressClick = true
      }
      element.scrollLeft = pointer.left - distance
    }, { signal })
    function release(event) {
      if (event.pointerId !== pointer?.id) return
      pointer = null
      element.classList.remove('is-grabbing')
    }
    element.addEventListener('pointerup', release, { signal })
    element.addEventListener('pointercancel', release, { signal })
    element.addEventListener('lostpointercapture', release, { signal })
    element.addEventListener('pointerleave', event => {
      if (!element.hasPointerCapture(event.pointerId)) release(event)
    }, { signal })
    element.addEventListener('click', event => {
      if (suppressClick && event.detail > 0) {
        event.preventDefault()
        event.stopPropagation()
        suppressClick = false
      }
    }, { signal, capture: true })
  },
  unmounted(element) {
    listeners.get(element)?.abort()
    listeners.delete(element)
  },
}
