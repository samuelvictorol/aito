import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

test('the iOS install guide includes Safari and the four locally served tutorial screenshots', async () => {
  const source = await readFile(new URL('../src/components/AitoInstallDialog.vue', import.meta.url), 'utf8')
  const safari = await readFile(new URL('../public/install-ios/safari.png', import.meta.url))
  assert.equal(safari.toString('ascii', 1, 4), 'PNG')
  assert.match(source, /\/install-ios\/safari\.png/)
  for (let n = 1; n <= 4; n++) {
    const photo = await readFile(new URL(`../public/install-ios/passo-${n}.webp`, import.meta.url))
    assert.equal(photo.toString('ascii', 8, 12), 'WEBP')
    assert.ok(source.includes(`/install-ios/passo-${n}.webp`))
  }
  assert.match(source, /Adicionar à Tela de Início/)
  assert.match(source, /expandedScreenshot/)
})
