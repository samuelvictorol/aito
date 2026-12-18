// @vitest-environment jsdom
import { createApp } from 'vue'
import { expect, it, vi } from 'vitest'
import {
  Quasar, QAvatar, QBadge, QBtn, QCard, QCheckbox, QIcon, QInput, QItem, QItemLabel,
  QItemSection, QList, QSkeleton, QTooltip,
} from 'quasar'
import { http } from '../src/services/http.js'
import { uiText } from '../src/i18n/index.js'
import ChatsPage from '../src/pages/ChatsPage.vue'

const socket = vi.hoisted(() => ({ on: vi.fn(), off: vi.fn(), connected: true }))
vi.mock('../src/services/socket.js', () => ({ connectSocket: () => socket, getSocket: () => socket }))
vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }), useRouter: () => ({}) }))
vi.mock('../src/components/ContactDialog.vue', () => ({ default: { render: () => null } }))
vi.mock('../src/components/StartConversationDialog.vue', () => ({ default: { render: () => null } }))

it('busca no servidor, reinicia a página e mantém somente os chats do resultado visível', async () => {
  const get = vi.spyOn(http, 'get').mockImplementation(async (_path, { params: { page, limit, search } }) => ({
    data: {
      items: [{ id: String(page), displayName: search || 'Contato ' + page, channel: 'whatsapp_cloud' }],
      page, limit, total: search ? 1 : 123,
    },
  }))
  const app = createApp(ChatsPage, { embedded: true, studio: true })
  app.config.globalProperties.$ui = uiText
  app.use(Quasar, { components: {
    QAvatar, QBadge, QBtn, QCard, QCheckbox, QIcon, QInput, QItem, QItemLabel,
    QItemSection, QList, QSkeleton, QTooltip,
  } })
  const root = document.createElement('div')
  try {
    app.mount(root)
    await vi.waitFor(() => expect(root.textContent).toContain('123 chats'))
    root.querySelector('[aria-label="Próxima página"]').click()
    await vi.waitFor(() => expect(root.textContent).toContain('Contato 2'))
    expect(get.mock.calls[1][1].params).toMatchObject({ page: 2, limit: 25 })
    const field = root.querySelector('[placeholder="Buscar nome ou telefone"]')
    field.value = 'Maria'
    field.dispatchEvent(new Event('input', { bubbles: true }))
    await vi.waitFor(() => expect(root.textContent).toContain('Maria'))
    expect(get.mock.calls.at(-1)[0]).toBe('/whatsapp-cloud/conversations')
    expect(get.mock.calls.at(-1)[1].params).toEqual({ page: 1, limit: 25, search: 'Maria' })
    expect(root.querySelector('[aria-label="Próxima página"]')).toBeNull()
    expect(root.textContent).not.toContain('Contato 2')
  } finally {
    app.unmount()
    get.mockRestore()
  }
})
