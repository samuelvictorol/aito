// @vitest-environment jsdom
import { createApp, h, nextTick, ref } from 'vue'
import { Quasar } from 'quasar'
import { expect, it, vi } from 'vitest'
import TelegramAssistant from '../src/components/TelegramAssistant.vue'

let requestContext
const response = ref(null)
vi.mock('../src/components/AdminAssistant.vue', () => ({
  default: {
    props: ['scope', 'workspaceContext', 'manualOpen'],
    setup(props, { slots, expose }) {
      requestContext = () => JSON.parse(props.workspaceContext(response.value))
      expose({ show() {}, minimize() {} })
      return () => h('div', response.value ? slots['telegram-review']({ proposal: response.value }) : [])
    },
  },
}))

it('only reviews proposals for the current tab, carries edits over to revisions and detects newer changes', async () => {
  const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const mount = document.createElement('div')
  const draft = ref({ name: 'Demo', command: 'start', nodes: [
    { type: 'start', id: 'start', next: 'end' }, { type: 'end', id: 'end', text: 'Até logo' },
  ] })
  const apply = vi.fn()
  const app = createApp({ render: () => h(TelegramAssistant, { draft: draft.value, selectedId: 'end', onApply: apply }) })
  app.use(Quasar)
  app.config.globalProperties.$ui = text => text
  app.mount(mount)
  const button = (root, label) => [...root.querySelectorAll('button')].find(b => b.textContent.includes(label))
  try {
    const request = requestContext()
    expect(request.selectedId).toBe('end')
    request.draft.nodes[1].text = 'Até amanhã!'
    response.value = { ...request, id: 'answer', baseId: 'another-tab', summary: 'Despedida' }
    await nextTick()
    expect(mount.querySelector('.tg-proposal')).toBeNull()
    response.value.baseId = request.baseId
    await nextTick()
    button(mount, 'Revisar proposta').click()
    await vi.waitFor(() => expect(document.querySelector('.tg-review del')?.textContent).toBe('Até logo'))
    expect(apply).not.toHaveBeenCalled()
    button(document, 'Pedir ajuste').click()
    await nextTick()
    const revision = requestContext()
    expect(revision.draft.nodes[1].text).toBe('Até amanhã!')
    response.value = { ...revision, id: 'second', summary: 'Ajuste' }
    draft.value.nodes[1].text = 'Uma edição manual'
    await nextTick()
    expect(button(mount, 'Revisar proposta')).toBeUndefined()
    expect(mount.textContent).toContain('O desenho mudou')
    expect(apply).not.toHaveBeenCalled()
  } finally { app.unmount(); scrollTo.mockRestore() }
})
