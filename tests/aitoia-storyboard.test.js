import assert from 'node:assert/strict'
import test from 'node:test'
import { archiveProjectStoryboards, importProjectStoryboards, normalizeProjectStoryboards, archiveStoryboard, composeStoryboardPrompt, normalizeStoryboard, storyboardLimits, storyboardReferences } from '../src/services/aitoiaStoryboard.js'
import { readStudioProject } from '../src/services/aitoiaStudioArchive.js'
import { zipAitoIAFiles } from '../src/services/aitoiaArchive.js'

const png = new File([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+rLf0AAAAASUVORK5CYII=', 'base64')], 'ref.png', { type: 'image/png' })
const mp4 = new File(['video'], 'scene.mp4', { type: 'video/mp4' })
const base = { format: 'aitoia-video', aspectRatio: '16:9', scenes: [{}] }
const zip = (manifest, files) => zipAitoIAFiles([{ name: 'projeto.json', blob: new Blob([JSON.stringify(manifest)]) }, ...files])

test('storyboard drafts normalize legacy values and bound references, scripts and scenes', () => {
  const empty = normalizeStoryboard({ editor: null, scripts: [null] })
  assert.equal(empty.editor.mode, 'board')
  assert.equal(empty.editor.formatId, 'banner')
  assert.equal(empty.editor.modelId, 'openai')
  assert.equal(empty.scripts[0].title, 'Novo roteiro')
  const state = normalizeStoryboard({ scripts: Array(9).fill({ scenes: Array(14).fill({ duration: 500 }) }),
    editor: { mode: 'invalid', panels: 6, references: Array(7).fill(png), lens: 85, componentIds: ['a', 'a', 'b'] } })
  assert.equal(state.scripts.length, storyboardLimits.scripts)
  assert.equal(state.scripts[0].scenes.length, storyboardLimits.scenes)
  assert.equal(state.scripts[0].scenes[0].duration, 15)
  assert.equal(state.editor.references.length, storyboardLimits.references)
  assert.deepEqual(state.editor.componentIds, ['a', 'b'])
  assert.equal(state.editor.lens, 85)
})

test('storyboard prompt preserves context while choosing between single image and actual panel layout', () => {
  const { editor } = normalizeStoryboard({ editor: { prompt: 'Gato atravessa a rua', panels: 4,
    lens: 24, shot: 'Plano geral', style: 'Cinematográfico' } })
  const board = composeStoryboardPrompt(editor, { brief: 'Cidade ao amanhecer' }, { title: 'Chegada' })
  for (const term of ['exatamente 4 quadros', 'Gato atravessa a rua', 'Cidade ao amanhecer', 'Chegada', 'Cinematográfico', '24 mm', 'Plano geral']) assert.ok(board.includes(term))
  const single = composeStoryboardPrompt({ ...editor, mode: 'image' })
  assert.match(single, /sem colagem, sem painéis/)
  assert.doesNotMatch(single, /exatamente 4 quadros/)
})

test('reference order maps to component instructions and excludes nonimage files', () => {
  const { editor } = normalizeStoryboard({ editor: { references: [png], componentIds: ['car', 'street'] } })
  const { references, componentText } = storyboardReferences(editor, [
    { id: 'car', title: 'Carro', type: 'Objetos da cena', prompt: 'Azul', files: [png, mp4] },
    { id: 'not-selected', title: 'Não usar', file: png },
    { id: 'street', title: 'Rua', type: 'Cenários', prompt: 'Rua vazia' },
  ])
  assert.deepEqual(references.map(({ componentId }) => componentId), [undefined, 'car'])
  assert.deepEqual(componentText, ['@Carro (Objetos da cena) · Referências 2: Azul', '@Rua (Cenários): Rua vazia'])
})

test('storyboard ZIP v7 preserves drafts and media, remaps component IDs and excludes live pending jobs', async () => {
  const files = [{ name: 'midias/component.png', blob: png }]
  const state = normalizeStoryboard({ scripts: [{ id: 'script', scenes: [{ id: 'scene', title: 'Chegada', prompt: 'Ação', componentIds: ['old'], imageId: 'old' }] }],
    selectedScriptId: 'script', selectedSceneId: 'scene', editor: { prompt: 'Prancha', references: [png], componentIds: ['old'], scriptId: 'script', sceneId: 'scene' },
    resultIds: ['old'], selectedResultId: 'old', pending: { requestId: crypto.randomUUID() } })
  const storyboard = archiveStoryboard(state, (blob, name) => {
    const path = `midias/${name}.png`; files.push({ blob, name: path }); return path
  })
  assert.equal(storyboard.pending, undefined)
  const project = await readStudioProject(await zip({ ...base, version: 7, storyboard, components: [
    { id: 'old', title: 'Prancha visual', type: 'Storyboard', media: ['midias/component.png'] },
  ] }, files), 'video')
  const newId = project.components[0].id
  assert.notEqual(newId, 'old')
  assert.deepEqual(project.storyboard.editor.componentIds, [newId])
  assert.equal(project.storyboard.editor.sceneId, 'scene')
  assert.equal(project.storyboard.scripts[0].scenes[0].imageId, newId)
  assert.deepEqual(project.storyboard.resultIds, [newId])
  assert.deepEqual(await project.storyboard.editor.references[0].arrayBuffer(), await png.arrayBuffer())
  assert.equal(project.storyboard.pending, null)
  assert.equal((await readStudioProject(await zip({ ...base, version: 6 }, []), 'video')).storyboard, null)
  await assert.rejects(readStudioProject(await zip({ ...base, version: 7, storyboard: { editor: { references: Array(6).fill('midias/component.png') } } }, files), 'video'), /Referências de storyboard inválidas/)
})

test('migra a prancha antiga e preserva duas pranchas independentes e a seleção no ZIP', async () => {
  const legacy = normalizeStoryboard({ editor: { prompt: 'Abertura' } })
  const collection = normalizeProjectStoryboards(null, legacy)
  const first = collection.boards[0]
  const second = { id: 'final', title: 'Encerramento', draft: normalizeStoryboard({ editor: { prompt: 'Encerramento' } }) }
  const saved = archiveProjectStoryboards({ boards: [first, second], activeId: second.id }, () => assert.fail())
  const imported = await importProjectStoryboards(saved, () => assert.fail(), new Map())
  assert.equal(imported.activeId, second.id)
  assert.deepEqual(imported.boards.map(board => board.draft.editor.prompt), ['Abertura', 'Encerramento'])
  assert.equal(imported.boards[0].id, first.id)
})
