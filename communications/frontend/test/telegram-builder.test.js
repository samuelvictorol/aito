// @vitest-environment jsdom
import { createApp, nextTick } from 'vue'
import { describe, expect, it, vi, afterEach } from 'vitest'
import { amountText, arrange, blocks, buttonRows, link, newNode, outputs, removeNode, summary } from '../src/components/telegram-builder/flow.js'
import { useBuilderDraft } from '../src/components/telegram-builder/useBuilderDraft.js'

const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }))
vi.mock('../src/services/http.js', () => ({ http, unwrap: r => r, errorMessage: () => 'Falha' }))
vi.mock('quasar', () => ({ useQuasar: () => ({ notify: vi.fn() }) }))
vi.mock('vue-router', () => ({ onBeforeRouteLeave: vi.fn() }))

describe('Telegram Bot Builder · graph', () => {
  it('distinguishes contact and location messages from collecting personal data', () => {
    const contact = newNode('contact', 0, 0)
    const location = newNode('location', 0, 0)
    expect(location.latitude).toBeNull()
    expect(location.longitude).toBeNull()
    expect(summary({ ...location, latitude: 0, longitude: -29.5 })).toBe('0, -29.5')
    expect(summary({ ...contact, firstName: 'Loja', phone: '+0000000' })).toBe('Loja +0000000')
    expect(summary({ ...newNode('input', 0, 0), input: 'contact' })).toContain('Compartilhar contato')
  })

  it('preserves the original callback index across visual rows and non-navigation actions', () => {
    const menu = { type: 'menu', buttons: [
      { label: 'Web', action: 'url', row: 2, url: 'https://example.org/' },
      { label: 'A', action: 'goto', row: 1 },
      { label: 'Copiar', action: 'copy', row: 1, value: 'Exemplo' },
      { label: 'B', action: 'goto', row: 2 },
    ] }
    expect(buttonRows(menu.buttons).map(row => row.map(b => b.index))).toEqual([[1,2],[0,3]])
    expect(outputs(menu).map(p => p.id)).toEqual(['button-1','button-3'])
    link(menu, 'button-3', 'finish')
    link(menu, 'button-0', 'should-not-connect')
    expect(menu.buttons.map(b => b.next)).toEqual([undefined,undefined,undefined,'finish'])
    link(menu, 'button-3', null)
    expect(menu.buttons[3]).not.toHaveProperty('next')
  })

  it('produces stable non-overlapping levels even for menus with cycles and disconnected nodes', () => {
    const nodes = [
      { id: 'start', type: 'start', next: 'menu' },
      { id: 'menu', type: 'menu', buttons: [{ action: 'goto', next: 'api' }, { action: 'goto', next: 'pay' }] },
      { id: 'pay', type: 'payment', next: 'end', otherwise: 'menu' },
      { id: 'api', type: 'api', next: 'pay', otherwise: 'end' },
      { id: 'end', type: 'end' }, { id: 'loose', type: 'message' },
    ]
    arrange(nodes)
    const snapshot = JSON.stringify(nodes)
    arrange(nodes)
    expect(JSON.stringify(nodes)).toBe(snapshot)
    expect(nodes[2].x).toBe(nodes[3].x)
    expect(Math.abs(nodes[2].y - nodes[3].y)).toBeGreaterThan(200)
    expect(new Set(nodes.map(n => n.x + '/' + n.y)).size).toBe(nodes.length)
    const draft = { nodes }
    removeNode(draft, 'pay')
    expect(draft.nodes).toHaveLength(5)
    expect(nodes[3].next).toBeUndefined()
    expect(nodes[3].otherwise).toBe('end')
    expect(nodes[1].buttons[1].next).toBeUndefined()
    expect(nodes[1].buttons[0].next).toBe('api')
  })

  it('uses units of Stars and cents of BRL and creates valid identifiers for all blocks', () => {
    expect(amountText({ amount: 599, currency: 'XTR' })).toContain('599')
    expect(amountText({ amount: 599, currency: 'BRL' })).toContain('5,99')
    for (const type of Object.keys(blocks)) {
      const node = newNode(type, 10.25, 12.05)
      expect(node.id).toMatch(/^[\w-]{1,40}$/)
      expect(node.x).toBe(10)
      expect(outputs(node).length).toBe(['api','condition','payment'].includes(type) ? 2 : type === 'end' ? 0 : 1)
    }
  })
})

describe('Telegram Bot Builder · draft isolation', () => {
  let app
  afterEach(() => { app.unmount(); vi.resetAllMocks() })
  async function mount() {
    let state
    const data = { revision: 3, issues: [], draft: { name: 'Atendimento', command: 'start', nodes: [] } }
    http.get.mockResolvedValue(data)
    app = createApp({ setup() { state = useBuilderDraft(); return () => null } })
    app.mount(document.createElement('div'))
    await nextTick()
    await nextTick()
    return state
  }

  it('keeps an AI replacement undoable without saving or publishing automatically', async () => {
    const state = await mount()
    state.draft.value = { name: 'Proposta IA', command: 'start', nodes: [] }
    await nextTick()
    expect(state.dirty.value).toBe(true)
    state.travel(true)
    await nextTick()
    expect(state.dirty.value).toBe(false)
    state.travel(false)
    await nextTick()
    expect(state.draft.value.name).toBe('Proposta IA')
    expect(http.put).not.toHaveBeenCalled()
    expect(http.post).not.toHaveBeenCalled()
  })

  it('keeps last-minute edits local and excludes credentials from graph, history and publication', async () => {
    const state = await mount()
    let finish
    http.put.mockImplementation(() => new Promise(resolve => { finish = resolve }))
    const draft = { name: 'Atendimento', command: 'start', nodes: [] }
    const save = state.update('save', { providerToken: 'secret' })
    expect(http.put).toHaveBeenCalledWith('/telegram-builder', { draft, revision: 3, providerToken: 'secret' })
    state.draft.value.name = 'Em edição'
    finish({ draft, revision: 4, issues: [], hasProviderToken: true })
    await save
    expect(state.dirty.value).toBe(true)
    expect(state.draft.value.name).toBe('Em edição')
    expect(JSON.stringify([state.draft.value, state.past.value])).not.toContain('secret')
    state.travel(true)
    await nextTick()
    http.post.mockResolvedValue({ draft, revision: 5, issues: [], active: true })
    await state.update('publish')
    expect(http.post).toHaveBeenCalledWith('/telegram-builder/publish', { revision: 4 })
    expect(state.status.value.active).toBe(true)
  })

  it('does not discard unsaved changes after a revision conflict', async () => {
    const state = await mount()
    state.draft.value.command = 'ajuda'
    http.put.mockRejectedValue({ response: { status: 409 } })
    expect(await state.update('save')).toBe(false)
    expect(state.status.value.revision).toBe(3)
    expect(state.draft.value.command).toBe('ajuda')
    expect(state.dirty.value).toBe(true)
    expect(http.post).not.toHaveBeenCalled()
  })
})
