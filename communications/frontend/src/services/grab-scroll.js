// Mouse users can pan overflowing navigation without losing normal link clicks.
const handles = new WeakMap()

export const vGrabScroll = {
  mounted(root) {
    // Quasar renders the arrow buttons alongside (not inside) the scrollable rail.
    const element = root.querySelector(':scope > .q-tabs__content') || root
    const document = element.ownerDocument
    let gesture = null
    let suppressClick = false
    let resetTimer

    function start(event) {
      if (event.pointerType !== 'mouse' || event.button !== 0 || element.scrollWidth <= element.clientWidth) return
      clearTimeout(resetTimer)
      suppressClick = false
      gesture = { id: event.pointerId, x: event.clientX, scrollLeft: element.scrollLeft, moving: false }
      document.addEventListener('pointermove', move, { passive: false })
      document.addEventListener('pointerup', stop)
      document.addEventListener('pointercancel', stop)
      document.defaultView?.addEventListener('blur', stopOnBlur)
    }

    function move(event) {
      if (!gesture || event.pointerId !== gesture.id) return
      const offset = event.clientX - gesture.x
      if (!gesture.moving && Math.abs(offset) < 7) return
      if (!gesture.moving) {
        gesture.moving = true
        element.classList.add('is-grab-scrolling')
      }
      element.scrollLeft = gesture.scrollLeft - offset
      event.preventDefault()
    }

    function stop(event) {
      if (!gesture || (event && event.pointerId !== gesture.id)) return
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerup', stop)
      document.removeEventListener('pointercancel', stop)
      document.defaultView?.removeEventListener('blur', stopOnBlur)
      suppressClick = gesture.moving
      gesture = null
      element.classList.remove('is-grab-scrolling')
      resetTimer = setTimeout(() => { suppressClick = false }, 0)
    }

    function click(event) {
      if (suppressClick && event.detail !== 0) {
        event.preventDefault()
        event.stopImmediatePropagation()
      }
    }

    const drag = event => { if (gesture) event.preventDefault() }
    element.addEventListener('pointerdown', start)
    element.addEventListener('dragstart', drag)
    element.addEventListener('click', click, true)

    function stopOnBlur() { stop() }
    handles.set(root, () => {
      stop()
      clearTimeout(resetTimer)
      element.removeEventListener('pointerdown', start)
      element.removeEventListener('dragstart', drag)
      element.removeEventListener('click', click, true)
    })
  },
  unmounted(element) {
    handles.get(element)?.()
    handles.delete(element)
  },
}
