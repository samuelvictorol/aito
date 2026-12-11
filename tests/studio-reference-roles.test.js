import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizeStudioReferenceRoles, removeStudioReferenceMention, resolveStudioReferences, studioReferenceMedia } from '../src/services/aitoiaStudioReferenceRoles.js'

const scene = (id, kind = 'video') => ({ id, title: id, files: [new File(['content'], id, { type: kind === 'video' ? 'video/mp4' : 'image/jpeg' })] })

test('the first mentioned scene supplies a real base, with other videos available for reassignment', () => {
  const [first, second, character] = [scene('Primeira'), scene('Segunda'), scene('Personagem', 'image')]
  const capability = { base: true, reference: true }
  const rows = resolveStudioReferences([first, second, character], [], capability)
  assert.deepEqual(rows.map(row => row.role), ['base', 'context', 'reference'])
  assert.equal(studioReferenceMedia(rows).base.file, first.files[0])
  const reassigned = resolveStudioReferences([first, second, character], [{ id: second.id, role: 'base' }, { id: first.id, role: 'reference' }], capability)
  const media = studioReferenceMedia(reassigned)
  assert.equal(media.base.file, second.files[0])
  assert.deepEqual(media.visuals.map(entry => entry.componentId), [first.id, character.id])
})

test('frame modes use their own slots and preserve an uploaded frame by default', () => {
  const [first, second, third] = [scene('Saída'), scene('Entrada'), scene('Detalhe')]
  const rows = resolveStudioReferences([first, second, third], [], { start: true, end: true, reference: true }, { start: true })
  assert.deepEqual(rows.map(row => row.role), ['end', 'reference', 'reference'])
  assert.equal(studioReferenceMedia(rows).end.componentId, first.id)
})

test('removed mentions preserve similar handles and the archive remaps valid assigned roles', () => {
  const item = scene('Lucia')
  assert.equal(removeStudioReferenceMention('Use @Lucia em @Lucia.nick e @Lucia', item), 'Use em @Lucia.nick e')
  assert.deepEqual(normalizeStudioReferenceRoles({ genjutsu: [{ id: 'old', role: 'base' }, { id: 'bad', role: 'other' }], other: [{ id: 'old', role: 'base' }] }, id => id === 'old' ? 'new' : ''),
    { genjutsu: [{ id: 'new', role: 'base' }] })
})
