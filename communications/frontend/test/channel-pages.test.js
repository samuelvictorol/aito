import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { useChannelPage } from '../src/services/channel-pages.js'

const { get, post, notify } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), notify: vi.fn() }))
vi.mock('quasar', () => ({ useQuasar: () => ({ notify }) }))
vi.mock('../src/services/http.js', () => ({
  http: { get, post }, asList: data => data.items, unwrap: response => response.data, errorMessage: String,
}))

describe('paginação dos canais', () => {
  let scope
  beforeEach(() => { scope = effectScope() })
  afterEach(() => { scope.stop(); vi.clearAllMocks() })

  it('envia apenas a página visível e ignora uma resposta atrasada', async () => {
    const table = scope.run(() => useChannelPage('/logs', { params: () => ({ channel: 'email' }) }))
    let complete
    get.mockImplementationOnce(() => new Promise(resolve => { complete = resolve }))
      .mockResolvedValueOnce({ data: { total: 4200, items: [{ id: 'novo' }] } })
    const previous = table.load()
    await table.load({ pagination: { page: 5, rowsPerPage: 25 } })
    expect(get.mock.calls[0][1].signal.aborted).toBe(true)
    expect(get.mock.calls[1][1].params).toEqual({ channel: 'email', page: 5, limit: 25 })
    complete({ data: { total: 42, items: [{ id: 'antigo' }] } })
    await previous
    expect(table.rows.value).toEqual([{ id: 'novo' }])
    expect(table.pagination.value).toEqual({ page: 5, rowsPerPage: 25, rowsNumber: 4200 })
    expect(notify).not.toHaveBeenCalled()
  })

  it('recua para a última página válida após exclusão sem carregar a lista toda', async () => {
    const table = scope.run(() => useChannelPage('/contacts'))
    get.mockResolvedValueOnce({ data: { total: 20, items: [] } })
      .mockResolvedValueOnce({ data: { total: 20, items: [{ id: '20' }] } })
    await table.load({ pagination: { page: 3, rowsPerPage: 10 } })
    expect(get.mock.calls.map(call => call[1].params)).toEqual([{ page: 3, limit: 10 }, { page: 2, limit: 10 }])
    expect(table.pagination.value.page).toBe(2)
    expect(table.loading.value).toBe(false)
  })
})
