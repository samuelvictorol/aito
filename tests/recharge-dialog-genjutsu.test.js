import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { studioGenerationMode, studioVideoModels } from '../src/data/aitoiaVideoCatalog.js'

test('character swap includes both Genjutsu families without changing provider modes', () => {
  const referenceModels = ['genjutsu', 'genjutsu-object-swap', 'genjutsu-light', 'genjutsu-light-object-swap', 'other'].map(id => ({ id, mode: id.startsWith('genjutsu-light') ? 'genjutsu-light' : id.startsWith('genjutsu') ? 'genjutsu' : 'reference', supportsVideo: true, maxImageReferences: 8, sourceDuration: true, options: [{id:'720p'}] }))
  const catalog = { referenceModels }
  for (const mode of ['genjutsu', 'genjutsu-light']) {
    assert.equal(studioGenerationMode(mode), 'genjutsu')
    assert.deepEqual(studioVideoModels(catalog, {mode, hasVideo:true, imageCount:1, maxSeconds:30}).map(m=>m.id), referenceModels.slice(0,4).map(m=>m.id))
  }
  assert.equal(studioVideoModels(catalog, {mode:'genjutsu', maxSeconds:30})[2].mode, 'genjutsu-light')
})

test('recharge checkout is outside scrolling body and history is in Finance', async () => {
  const wallet = await readFile(new URL('../src/components/AitoIAWallet.vue', import.meta.url), 'utf8')
  const finance = await readFile(new URL('../src/components/UserFinancePanel.vue', import.meta.url), 'utf8')
  assert.match(wallet, /<\/div>\s*<footer v-if="!adminMode && selected" class="aito-wallet__checkout">/)
  assert.match(wallet, /5% off/)
  assert.match(wallet, /:maximized="\$q.screen.lt.sm"/)
  assert.doesNotMatch(wallet, /Histórico de recargas|Use um cupom elegível/)
  assert.match(finance, /<UserRechargeHistory\s*\/>/)
})
