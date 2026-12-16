import test from 'node:test'
import assert from 'node:assert/strict'
import { vStudioMenuSwipe } from '../src/directives/studioMenuSwipe.js'

test('mobile studio swipes open to the right and close to the left while preserving other gestures', t => {
  const originals = ['window', 'getComputedStyle'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  t.after(() => {
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    }
  })
  globalThis.window = { innerWidth: 390, visualViewport: { scale: 1 } }
  globalThis.getComputedStyle = el => el.style
  const container = new EventTarget()
  const target = { parentElement: container, closest: () => null, clientWidth: 300, scrollWidth: 300, style: {} }
  const changes = []
  const options = { open: false, onChange: open => changes.push(open) }
  const bind = value => vStudioMenuSwipe.updated(container, { value: { ...options, ...value } })
  vStudioMenuSwipe.mounted(container, { value: options })
  function touch(type, x, y, count) {
    const event = new Event(type, { cancelable: true })
    const point = { clientX: x, clientY: y, identifier: 1 }
    Object.defineProperties(event, {
      target: { value: target }, changedTouches: { value: [point] },
      touches: { value: Array(count).fill(point) },
    })
    container.dispatchEvent(event)
    return event.defaultPrevented
  }
  function swipe({ x = 50, y = 150, direction = 1, touches = 1 } = {}) {
    touch('touchstart', x, 150, touches)
    const claimed = touch('touchmove', x + 90 * direction, y, touches)
    touch('touchend', x + 110 * direction, y, 0)
    return claimed
  }
  assert.equal(swipe({ x: 290 }), false)
  assert.equal(swipe({ x: 160, direction: -1 }), false)
  assert.equal(swipe({ y: 280 }), false)
  assert.equal(swipe({ touches: 2 }), false)
  assert.equal(touch('touchstart', 5, 150, 1), true)
  assert.equal(touch('touchstart', 385, 150, 1), true)
  touch('touchcancel', 385, 150, 0)
  target.scrollWidth = 500
  target.style.overflowX = 'auto'
  assert.equal(swipe(), false)
  target.scrollWidth = 300
  target.style.touchAction = 'none'
  assert.equal(swipe(), false)
  target.style.touchAction = 'auto'
  target.closest = () => target
  assert.equal(swipe(), false)
  target.closest = () => null
  window.visualViewport.scale = 2
  assert.equal(swipe(), false)
  window.visualViewport.scale = 1
  window.innerWidth = 800
  bind({ breakpoint: 740 })
  assert.equal(swipe(), false)
  window.innerWidth = 390
  bind({ disabled: true })
  assert.equal(swipe(), false)
  assert.equal(touch('touchstart', 5, 150, 1), false)
  bind()
  touch('touchstart', 50, 150, 1)
  touch('touchmove', 85, 152, 1)
  touch('touchend', 155, 290, 0)
  assert.deepEqual(changes, [])
  assert.equal(swipe(), true)
  bind({ open: true })
  assert.equal(swipe(), false)
  assert.equal(swipe({ x: 245, direction: -1 }), true)
  assert.deepEqual(changes, [true, false])
  vStudioMenuSwipe.unmounted(container)
  assert.equal(swipe(), false)
  assert.equal(touch('touchstart', 5, 150, 1), false)
})
