import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { higgsfieldReferenceCollections, higgsfieldReferenceCategories, searchHiggsfieldReferenceCollections, validateHiggsfieldReferenceFile } from '../src/data/higgsfieldReferenceCollections.js'

test('Higgsfield directory is made of official navigation links, not a fabricated live feed', () => {
  const ids = new Set()
  for (const item of higgsfieldReferenceCollections) {
    assert.ok(!ids.has(item.id))
    ids.add(item.id)
    assert.ok(higgsfieldReferenceCategories.some(category => category.id === item.category))
    assert.equal(new URL(item.url).origin, 'https://higgsfield.ai')
    assert.ok(item.title && item.description)
    assert.ok(!('videoUrl' in item || 'views' in item || 'rank' in item))
  }
  assert.ok(ids.has('trending') && ids.has('genjutsu') && ids.has('shots'))
})

test('collection search is accent-insensitive, supports multiple words and category filters', () => {
  assert.equal(searchHiggsfieldReferenceCollections().length, higgsfieldReferenceCollections.length)
  assert.ok(searchHiggsfieldReferenceCollections('  ANIMACAO ').some(item => item.id === 'isekai'))
  assert.deepEqual(searchHiggsfieldReferenceCollections('dança personagem', 'motion').map(item => item.id), ['genjutsu'])
  assert.ok(searchHiggsfieldReferenceCollections('', 'community').every(item => item.category === 'community'))
  assert.equal(searchHiggsfieldReferenceCollections('dança', 'formats').length, 0)
  assert.equal(searchHiggsfieldReferenceCollections('zzzzzzzzzzzzzz').length, 0)
})

test('local-video selection rejects nonvideo MIME, zero-length and oversize files', () => {
  assert.equal(validateHiggsfieldReferenceFile({ type: 'video/mp4', size: 60 * 1024 * 1024 }), '')
  assert.match(validateHiggsfieldReferenceFile({ type: 'video/mp4', size: 60 * 1024 * 1024 + 1 }), /60 MB/)
  assert.match(validateHiggsfieldReferenceFile({ type: 'video/mp4', size: 0 }), /60 MB/)
  assert.match(validateHiggsfieldReferenceFile({ type: 'image/gif', size: 500 }), /vídeo válido/)
  assert.match(validateHiggsfieldReferenceFile(null), /vídeo válido/)
})

test('collapsible panel states the provider limitation and emits only user-authorized local files', async () => {
  const source = await readFile(new URL('../src/components/AitoHiggsfieldTrending.vue', import.meta.url), 'utf8')
  assert.match(source, /<details id="higgsfield-trending"/)
  assert.match(source, /Não há um feed público documentado/)
  assert.match(source, /!rightsConfirmed\.value/)
  assert.match(source, /!props\.signedIn/)
  assert.match(source, /emit\('login'\)/)
  assert.match(source, /emit\('source', file\)/)
  assert.match(source, /picker\?\.click\(\)/)
  assert.doesNotMatch(source, /<iframe|\bfetch\(|\baxios\b/)
})
