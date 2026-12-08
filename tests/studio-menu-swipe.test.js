import test from 'node:test'
import assert from 'node:assert/strict'
import { vStudioMenuSwipe } from '../src/directives/studioMenuSwipe.js'

test('a studio menu opens on an intentional left swipe while editors, drag handles, pinch and carousels keep their gestures', t => {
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
  let opens = 0
  vStudioMenuSwipe.mounted(container, { value: () => { opens++ } })
  function touch(type, x, y, count) {
    const event = new Event(type, { cancelable: true })
    const point = { clientX: x, clientY: y }
    Object.defineProperties(event, {
      target: { value: target }, changedTouches: { value: [point] },
      touches: { value: Array(count).fill(point) },
    })
    container.dispatchEvent(event)
    return event.defaultPrevented
  }
  function swipe(x = 350, y = 150, touches = 1) {
    touch('touchstart', x, 150, touches)
    const claimed = touch('touchmove', x - 90, y, touches)
    touch('touchend', x - 110, y, 0)
    return claimed
  }
  assert.equal(swipe(80), false)
  assert.equal(swipe(350, 280), false)
  assert.equal(swipe(350, 150, 2), false)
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
  window.innerWidth = 1280
  assert.equal(swipe(1200), false)
  window.innerWidth = 390
  touch('touchstart', 350, 150, 1)
  touch('touchmove', 315, 152, 1)
  touch('touchend', 245, 290, 0)
  assert.equal(opens, 0)
  assert.equal(swipe(), true)
  assert.equal(opens, 1)
  vStudioMenuSwipe.unmounted(container)
  assert.equal(swipe(), false)
})
