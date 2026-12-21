import assert from 'node:assert/strict'
import test from 'node:test'
import { createStudioCloud } from '../src/services/aitoiaStudioCloud.js'
import { AITOIA_RETENTION_MS } from '../src/services/aitoiaLocal.js'

test('a fresh studio client restores generated files and references without browser URLs', async () => {
  const createdAt = Date.now()
  const expiresAt = createdAt + AITOIA_RETENTION_MS
  const id = crypto.randomUUID()
  const file = new File(['clip'], 'demo.webm', { type: 'video/webm;codecs=vp9' })
  let bytes, record, current = true
  let uploads = 0
  const desktop = createStudioCloud('video', {
    current: () => current,
    async put(url, body, config) {
      if (url.includes('/assets/')) {
        uploads++
        assert.equal(config.headers['Content-Type'], 'video/webm')
        bytes = await body.arrayBuffer()
        return { data: { data: { expiresAt } } }
      }
      assert.equal(url, '/aitoia/studios/video/projects/' + id)
      record = JSON.parse(JSON.stringify({ ...body, id, expiresAt, updatedAt: createdAt }))
      return { data: { data: record } }
    },
  })
  await desktop.save({ id, title: 'Vídeo', createdAt, expiresAt, clips: [{ file, url: 'blob:local' }], components: [{ file }] })
  assert.equal(uploads, 1)
  assert.equal(record.assetIds.length, 1)
  assert.equal(record.project.clips[0].url, undefined)
  current = false
  await assert.rejects(desktop.list(), /sessão mudou/)
  desktop.dispose()

  let downloads = 0
  const phone = createStudioCloud('video', {
    current: () => true,
    async get(url, config) {
      if (url.endsWith('/projects')) return { data: { data: { items: [record] } } }
      downloads++
      assert.equal(config.params.projectId, id)
      assert.equal(url, '/aitoia/studios/video/assets/' + record.assetIds[0])
      return { data: new Blob([bytes], { type: 'video/webm' }) }
    },
  })
  const restored = await phone.expand((await phone.list()).items[0])
  assert.equal(downloads, 1)
  assert.equal(restored.clips[0].file.name, file.name)
  assert.equal(await restored.clips[0].file.text(), 'clip')
  assert.equal(await restored.components[0].file.text(), 'clip')
  assert.equal(restored.expiresAt, expiresAt)
  phone.dispose()
})
