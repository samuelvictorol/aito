// @vitest-environment jsdom
import { createApp, h, nextTick, ref } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import RemoteSelect from '../src/components/RemoteSelect.vue'
import { fetchByIds } from '../src/services/remote-options.js'

const { get, notify, stub } = vi.hoisted(() => ({ get: vi.fn(), notify: vi.fn(), stub: {} }))
vi.mock('quasar', () => ({
  useQuasar: () => ({ notify }),
  QItem: {}, QItemSection: {}, QBtn: {},
  QSelect: {
    inheritAttrs: false,
    setup(_, { attrs }) {
      stub.select = attrs
      return () => h('div')
    },
  },
}))
vi.mock('../src/services/http.js', () => ({
  http: { get },
  errorMessage: err => err.message,
  unwrap: result => result,
  asList: result => result.items,
}))
vi.mock('../src/services/tokens.js', () => ({ getStoredUser: () => ({ role: 'admin' }) }))

let app
async function mount(initial, multiple = true) {
  const model = ref(initial)
  const selected = vi.fn()
  app = createApp({
    setup: () => () => h(RemoteSelect, {
      path: '/contacts', modelValue: model.value, multiple, summarize: true, clearable: true,
      'onUpdate:modelValue': value => { model.value = value },
      onSelected: selected,
    }),
  })
  app.config.globalProperties.$ui = value => value
  app.mount(document.createElement('div'))
  await nextTick()
  return { model, selected, select: stub.select }
}

afterEach(() => {
  app?.unmount()
  app = null
  vi.clearAllMocks()
})

it('loads options on demand, preserving selection across pages and searches', async () => {
  const { model, selected, select } = await mount([])
  expect(get).not.toHaveBeenCalled()
  const first = { id: 'a', name: 'Alice' }
  const second = { id: 'b', name: 'Bruno' }
  get.mockResolvedValueOnce({ items: [first], pages: 2 }).mockResolvedValueOnce({ items: [second], pages: 2 })
  select.onFilter('', done => done())
  await vi.waitFor(() => expect(select.options).toEqual([first]))
  select['onUpdate:modelValue']([first])
  await nextTick()
  select.onVirtualScroll({ to: 0, direction: 'increase' })
  await vi.waitFor(() => expect(select.options).toEqual([first, second]))
  select['onUpdate:modelValue']([first, second])
  await nextTick()
  get.mockResolvedValueOnce({ items: [second], pages: 1 })
  select.onFilter(' Bruno ', done => done())
  await vi.waitFor(() => expect(select.options).toEqual([second]))
  expect(select['option-label'](second)).toBe('Bruno')
  expect(model.value).toEqual(['a', 'b'])
  expect(selected).toHaveBeenLastCalledWith([first, second])
  expect(get.mock.calls.map(([, { params }]) => params.page)).toEqual([1, 2, 1])
  expect(get.mock.calls[2][1].params).toMatchObject({ search: 'Bruno', match: 'contains' })
})

it('resolves a single preselected ID and permits clearing it', async () => {
  get.mockResolvedValueOnce({ items: [{ _id: 'abc', name: 'Ana' }], pages: 1 })
  const { model, selected, select } = await mount('abc', false)
  await vi.waitFor(() => expect(select['model-value'].name).toBe('Ana'))
  expect(get.mock.calls[0][1].params).toMatchObject({ limit: 1, ids: 'abc' })
  select['onUpdate:modelValue'](null)
  await nextTick()
  expect(model.value).toBeNull()
  expect(selected).toHaveBeenLastCalledWith(null)
})

it('ignores results superseded by a newer query', async () => {
  const { select } = await mount([])
  let resolveOld
  get.mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve }))
    .mockResolvedValueOnce({ items: [{ id: 'new' }], pages: 1 })
  select.onFilter('a', done => done())
  select.onFilter('ab', done => done())
  await vi.waitFor(() => expect(select.options).toEqual([{ id: 'new' }]))
  resolveOld({ items: [{ id: 'old' }], pages: 1 })
  await nextTick()
  await nextTick()
  expect(select.options).toEqual([{ id: 'new' }])
  expect(notify).not.toHaveBeenCalled()
})

it('keeps all campaign IDs without expanding a large saved selection', async () => {
  const ids = Array.from({ length: 130 }, (_, index) => String(index + 1))
  const { select } = await mount(ids)
  expect(get).not.toHaveBeenCalled()
  expect(select['model-value'].map(item => item.id)).toEqual(ids)
  get.mockImplementation(async (_, { params }) => ({ items: params.ids.split(',').map(id => ({ id })) }))
  const rows = await fetchByIds('/templates', [...ids, ...ids])
  expect(rows.map(item => item.id)).toEqual(ids)
  expect(get.mock.calls.map(([, { params }]) => params.limit)).toEqual([100, 30])
})
