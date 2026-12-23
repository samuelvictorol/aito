import assert from 'node:assert/strict'
import test from 'node:test'
import { setImmediate as settle } from 'node:timers/promises'
import { createRenderer, ref } from 'vue'
import { useAitoStudioProjects } from '../src/composables/useAitoStudioProjects.js'
import { AITOIA_RETENTION_MS, createAitoIALocalStore } from '../src/services/aitoiaLocal.js'

async function mountStudio(t, studio) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() })
  globalThis.window = new EventTarget()
  globalThis.document = new EventTarget()
  const accountId = ref(crypto.randomUUID())
  const local = createAitoIALocalStore(`studio:${studio}:${accountId.value}`, { studio: true })
  const title = ref('')
  const uploads = []
  const items = ['one', 'two'].map((id, i) => ({
    id, title: id, createdAt: Date.now() - 10, updatedAt: Date.now() - i, expiresAt: Date.now() + AITOIA_RETENTION_MS, project: {},
  }))
  const api = {
    current: () => true,
    get: async () => ({ data: { data: { items } } }),
    put: async (url, body) => {
      const id = url.split('/').at(-1)
      uploads.push({ id, title: body.title })
      return { data: { data: { ...body, id, updatedAt: Date.now() } } }
    },
  }
  let state
  const app = createRenderer({ insert() {}, remove() {}, createComment: () => ({}) }).createApp({
    setup() {
      state = useAitoStudioProjects({
        studio, accountId, access: () => api, busy: ref(false), defaultName: 'Studio', watch: [title],
        snapshot: () => ({ title: title.value }), restore: project => { title.value = project.title },
      })
      return () => null
    },
  })
  app.mount({})
  t.after(() => {
    app.unmount()
    local.dispose()
    delete globalThis.window
    delete globalThis.document
  })
  await settle()
  assert.equal(state.activeId.value, 'one')
  return { state, uploads, title, local, api }
}

for (const studio of ['video', 'marketing']) {
  test(`${studio} persists local drafts but only syncs after 1.5 s without edits`, async t => {
    const { state, uploads, title, local } = await mountStudio(t, studio)
    for (const text of ['A', 'Ai', 'Aito']) {
      title.value = text
      t.mock.timers.tick(500)
      await settle()
      assert.equal((await local.list())[0].title, text)
      assert.equal(state.cloudState.value, 'pending')
      assert.equal(uploads.length, 0)
    }
    t.mock.timers.tick(999)
    await settle()
    assert.equal(uploads.length, 0)
    t.mock.timers.tick(1)
    await settle()
    assert.deepEqual(uploads, [{ id: 'one', title: 'Aito' }])
    assert.equal(state.cloudState.value, 'saved')
  })
}

test('switching projects, explicit saves and leaving the page flush the right edit exactly once', async t => {
  const { state, uploads, title } = await mountStudio(t, 'video')
  title.value = 'Original'
  t.mock.timers.tick(400)
  await state.openProject('two')
  title.value = 'Segunda montagem'
  await state.saveProject({ waitForCloud: true })
  assert.deepEqual(uploads, [{ id: 'one', title: 'Original' }, { id: 'two', title: 'Segunda montagem' }])
  title.value = 'Última edição'
  document.visibilityState = 'hidden'
  document.dispatchEvent(new Event('visibilitychange'))
  await settle()
  assert.equal(uploads.length, 3)
  window.dispatchEvent(new Event('pagehide'))
  t.mock.timers.tick(3000)
  await settle()
  assert.deepEqual(uploads.slice(2), [{ id: 'two', title: 'Última edição' }])
})

test('a delayed response never marks more recent edits as saved', async t => {
  const { state, title, api } = await mountStudio(t, 'marketing')
  const put = api.put
  let release
  const pending = new Promise(resolve => { release = resolve })
  api.put = async (...args) => { await pending; return put(...args) }
  title.value = 'Rascunho'
  t.mock.timers.tick(1500)
  await settle()
  assert.equal(state.cloudState.value, 'saving')
  title.value = 'Texto atualizado'
  t.mock.timers.tick(500)
  release()
  await settle()
  assert.equal(state.cloudState.value, 'pending')
  t.mock.timers.tick(1000)
  await settle()
  assert.equal(state.cloudState.value, 'saved')
})
