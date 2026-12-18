// @vitest-environment jsdom
import { createApp, h, nextTick, onMounted } from 'vue'
import { Quasar, QTable } from 'quasar'
import { expect, it, vi } from 'vitest'
import { useDirectoryPage } from '../src/services/contact-directory.js'

it('requests just one more page through Quasar and replaces the visible contacts', async () => {
  const get = vi.fn(async (_path, { params: { page, limit } }) => ({
    data: {
      items: Array.from({ length: limit }, (_, i) => ({ id: i + 1 + (page - 1) * limit })),
      page, limit, total: 10000,
    },
  }))
  const error = vi.fn()
  const mount = document.createElement('div')
  const app = createApp({
    setup() {
      const table = useDirectoryPage('/contacts', () => ({}), error, { get })
      onMounted(() => table.load())
      return () => h(QTable, {
        rows: table.rows.value, rowKey: 'id', loading: table.loading.value,
        columns: [{ name: 'id', field: 'id', label: 'Contato' }],
        rowsPerPageOptions: [10, 25, 50],
        pagination: table.pagination.value,
        'onUpdate:pagination': value => { table.pagination.value = value },
        onRequest: ({ pagination }) => table.load(pagination),
      })
    },
  })
  app.use(Quasar)
  app.mount(mount)
  try {
    await vi.waitFor(() => expect(mount.querySelector('tbody td')?.textContent).toBe('1'))
    expect(get).toHaveBeenCalledTimes(1)
    expect(mount.querySelectorAll('tbody tr')).toHaveLength(10)
    const next = Array.from(mount.querySelectorAll('.q-table__bottom button')).find(btn => btn.textContent.includes('chevron_right'))
    expect(next).toBeDefined()
    next.click()
    await nextTick()
    await vi.waitFor(() => expect(mount.querySelector('tbody td')?.textContent).toBe('11'))
    expect(get).toHaveBeenCalledTimes(2)
    expect(get.mock.calls[1][1].params).toMatchObject({ page: 2, limit: 10 })
    expect(mount.querySelectorAll('tbody tr')).toHaveLength(10)
    expect(error).not.toHaveBeenCalled()
  } finally { app.unmount() }
})
