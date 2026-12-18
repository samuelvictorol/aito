import { describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { useDirectoryPage } from '../src/services/contact-directory.js'

function directory(client) {
  const scope = effectScope()
  const onError = vi.fn()
  const page = scope.run(() => useDirectoryPage('/contacts', () => ({ search: 'ana' }), onError, client))
  return { ...page, onError, stop: () => scope.stop() }
}

describe('paginação da agenda', () => {
  it('busca somente a página solicitada com seus filtros, limite e ordenação', async () => {
    const client = { get: vi.fn(async () => ({ data: { items: [{ id: '21' }], page: 2, limit: 20, total: 52 } })) }
    const page = directory(client)
    await page.load({ page: 2, rowsPerPage: 20, sortBy: 'name', descending: false })
    expect(client.get).toHaveBeenCalledTimes(1)
    expect(client.get.mock.calls[0][1].params).toEqual({
      page: 2, limit: 20, match: 'contains', search: 'ana', sortBy: 'name', descending: false,
    })
    expect(page.rows.value).toEqual([{ id: '21' }])
    expect(page.pagination.value.rowsNumber).toBe(52)
    page.stop()
  })

  it('cancela requisições antigas e ignora respostas atrasadas', async () => {
    let delayed
    const client = { get: vi.fn().mockImplementationOnce(() => new Promise(resolve => { delayed = resolve }))
      .mockResolvedValueOnce({ data: { items: [{ id: 'new' }], total: 1 } }) }
    const page = directory(client)
    const stale = page.load()
    await page.first()
    expect(client.get.mock.calls[0][1].signal.aborted).toBe(true)
    delayed({ data: { items: [{ id: 'old' }], total: 1 } })
    await stale
    expect(page.rows.value).toEqual([{ id: 'new' }])
    expect(page.loading.value).toBe(false)
    expect(page.onError).not.toHaveBeenCalled()
    page.stop()
  })

  it('volta à última página após excluir o único registro', async () => {
    const client = { get: vi.fn()
      .mockResolvedValueOnce({ data: { items: [], page: 3, total: 20 } })
      .mockResolvedValueOnce({ data: { items: [{ id: '11' }], page: 2, total: 20 } }) }
    const page = directory(client)
    await page.load({ ...page.pagination.value, page: 3 })
    expect(client.get.mock.calls.map(([, opts]) => opts.params.page)).toEqual([3, 2])
    expect(page.pagination.value.page).toBe(2)
    expect(page.rows.value).toEqual([{ id: '11' }])
    page.stop()
  })
})
