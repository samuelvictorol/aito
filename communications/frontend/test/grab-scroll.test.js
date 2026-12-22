// @vitest-environment jsdom
import { createApp, h, withDirectives } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QTab, QTabs, Quasar } from 'quasar'
import { vGrabScroll } from '../src/services/grab-scroll.js'

function pointer(target, kind, x, pointerType = 'mouse') {
  const event = new MouseEvent(kind, { bubbles: true, cancelable: true, clientX: x })
  Object.assign(event, { pointerType, pointerId: 7 })
  target.dispatchEvent(event)
}

describe('arraste das abas dos canais', () => {
  let app, root, rail, tab, select
  beforeEach(() => {
    select = vi.fn()
    root = document.body.appendChild(document.createElement('div'))
    app = createApp({
      render: () => withDirectives(h(QTabs, { modelValue: 'chat', 'onUpdate:modelValue': select }, {
        default: () => [
          h(QTab, { name: 'chat', label: 'Conversas' }),
          h(QTab, { name: 'bot', label: 'Fluxos e simulador' }),
        ],
      }), [[vGrabScroll]]),
    })
    app.use(Quasar, {})
    app.mount(root)
    rail = root.querySelector('.q-tabs__content')
    tab = rail.querySelectorAll('.q-tab')[1]
    Object.defineProperties(rail, { clientWidth: { value: 180 }, scrollWidth: { value: 600 } })
  })
  afterEach(() => {
    app.unmount()
    root.remove()
  })

  it('rola o trilho mesmo ao sair da aba e evita a troca acidental ao soltar', () => {
    pointer(tab, 'pointerdown', 150)
    pointer(document, 'pointermove', 40)
    expect(rail.scrollLeft).toBe(110)
    expect(rail.classList.contains('is-grab-scrolling')).toBe(true)
    pointer(tab, 'pointerup', 40)
    tab.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }))
    expect(select).not.toHaveBeenCalled()
    expect(rail.classList.contains('is-grab-scrolling')).toBe(false)
    tab.click() // Keyboard activation has detail 0.
    expect(select).toHaveBeenCalledWith('bot')
  })

  it('preserva cliques, setas e o deslizamento nativo no toque', () => {
    pointer(root.querySelector('.q-tabs__arrow--right'), 'pointerdown', 150)
    pointer(document, 'pointermove', 25)
    pointer(document, 'pointerup', 25)
    pointer(tab, 'pointerdown', 110, 'touch')
    pointer(tab, 'pointermove', 20, 'touch')
    pointer(tab, 'pointerup', 20, 'touch')
    pointer(tab, 'pointerdown', 60)
    pointer(tab, 'pointermove', 58)
    pointer(tab, 'pointerup', 58)
    tab.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }))
    expect(select).toHaveBeenCalledWith('bot')
    expect(rail.scrollLeft).toBe(0)
  })

  it('encerra o arraste ao cancelar o gesto', () => {
    pointer(tab, 'pointerdown', 110)
    pointer(tab, 'pointermove', 50)
    pointer(document, 'pointercancel', 50)
    pointer(document, 'pointermove', 10)
    expect(rail.scrollLeft).toBe(60)
    expect(rail.classList.contains('is-grab-scrolling')).toBe(false)
  })
})
