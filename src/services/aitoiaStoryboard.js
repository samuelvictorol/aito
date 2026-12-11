import { marketingFormats } from './aitoiaMarketingLocal.js'
import { filesForComponent } from './aitoiaComponentReferences.js'

export const maxStoryboardPromptLength = 16000
export const storyboardType = 'Storyboard'
export const storyboardLimits = Object.freeze({ scripts: 8, scenes: 12, references: 5, components: 6, results: 40 })
export const storyboardFormats = [
  { id: 'banner', label: '16:9 · YouTube / paisagem', icon: 'mdi-panorama-wide-angle-outline' },
  { id: 'story', label: '9:16 · Reels / TikTok / Shorts', icon: 'mdi-cellphone' },
  { id: 'feed', label: '1:1 · Quadrado', icon: 'mdi-square-outline' },
  { id: 'feed-portrait', label: '4:5 · Feed retrato', icon: 'mdi-rectangle-portrait-outline' },
]
export const storyboardStyles = ['Cinematográfico', 'Institucional', 'Vlog', 'Documentário', 'Publicitário', 'Anime',
  'Disney / animação 3D', 'Dreamcore', 'Dark Fantasy', 'Frutiger Aero', 'Fotografia editorial', 'Retrô anos 70', 'Cyberpunk', 'Stop motion']
export const storyboardLenses = [
  { label: 'Automática', value: 0, note: 'Adaptação ao enquadramento' },
  { label: '16 mm', value: 16, note: 'Ultragrande angular · ambiente e perspectiva' },
  { label: '24 mm', value: 24, note: 'Grande angular · cenas amplas' },
  { label: '35 mm', value: 35, note: 'Natural · rua, ação e contexto' },
  { label: '50 mm', value: 50, note: 'Plano médio · perspectiva próxima à natural' },
  { label: '85 mm', value: 85, note: 'Retrato · destaque e separação do fundo' },
  { label: '135 mm', value: 135, note: 'Teleobjetiva · campo estreito e compressão de planos' },
]
export const storyboardShots = ['Automático', 'Plano geral', 'Plano médio', 'Close-up', 'Plano detalhe',
  'Sobre o ombro', 'Ponto de vista (POV)', 'Contra-plongée (de baixo)', 'Plongée (de cima)', 'Zenital', 'Travelling visual']
export const storyboardPanels = [3, 4, 6, 9]

const text = (value, max) => typeof value === 'string' ? value.slice(0, max) : ''
const id = value => text(value, 128) || crypto.randomUUID()
const ids = (value, max) => Array.isArray(value) ? [...new Set(value.filter(value => typeof value === 'string' && value.length <= 128))].slice(0, max) : []
const duration = value => Math.max(1, Math.min(15, Math.round(Number(value) || 5)))
const format = value => storyboardFormats.some(item => item.id === value) ? value : 'banner'
const choice = (value, values, fallback) => values.includes(value) ? value : fallback

export function newStoryboardScene(value = {}) {
  value ||= {}
  return { id: id(value.id), title: text(value.title, 80), prompt: text(value.prompt, maxStoryboardPromptLength), duration: duration(value.duration),
    componentIds: ids(value.componentIds, storyboardLimits.components), imageId: text(value.imageId, 128) }
}

export function newStoryboardScript(value = {}) {
  value ||= {}
  return { id: id(value.id), title: text(value.title, 80) || 'Novo roteiro', brief: text(value.brief, 4000),
    scenes: (Array.isArray(value.scenes) ? value.scenes : []).slice(0, storyboardLimits.scenes).map(newStoryboardScene) }
}

function storyboardEditor(value = {}) {
  value ||= {}
  return {
    title: text(value.title, 80), prompt: text(value.prompt, maxStoryboardPromptLength), formatId: format(value.formatId),
    mode: choice(value.mode, ['image', 'board'], 'board'), panels: choice(value.panels, storyboardPanels, 6),
    style: text(value.style, 220), lens: choice(value.lens, storyboardLenses.map(item => item.value), 0),
    shot: text(value.shot, 120) || 'Automático', modelId: text(value.modelId, 180) || 'openai',
    resolution: text(value.resolution, 32), componentIds: ids(value.componentIds, storyboardLimits.components),
    references: (Array.isArray(value.references) ? value.references : []).filter(file => file instanceof Blob).slice(0, storyboardLimits.references),
    scriptId: text(value.scriptId, 128), sceneId: text(value.sceneId, 128),
  }
}

function pendingImage(value) {
  if (!value || !/^[a-f0-9-]{36}$/i.test(value.requestId || '')) return null
  return { requestId: value.requestId, title: text(value.title, 80), prompt: text(value.prompt, 20000),
    mode: choice(value.mode, ['image', 'board'], 'board'), formatId: format(value.formatId), scriptId: text(value.scriptId, 128),
    sceneId: text(value.sceneId, 128), submittedAt: Number.isFinite(value.submittedAt) ? value.submittedAt : Date.now() }
}

export function normalizeStoryboard(value = {}) {
  value ||= {}
  const scripts = (Array.isArray(value.scripts) ? value.scripts : []).slice(0, storyboardLimits.scripts).map(newStoryboardScript)
  const selected = scripts.find(item => item.id === value.selectedScriptId) || scripts[0]
  return { scripts, editor: storyboardEditor(value.editor), selectedScriptId: selected?.id || '',
    selectedSceneId: selected?.scenes.some(scene => scene.id === value.selectedSceneId) ? value.selectedSceneId : selected?.scenes[0]?.id || '',
    resultIds: ids(value.resultIds, storyboardLimits.results), selectedResultId: text(value.selectedResultId, 128),
    pending: pendingImage(value.pending) }
}

export const storyboardFormat = formatId => marketingFormats.find(item => item.id === format(formatId))

export function newProjectStoryboard(title, draft) {
  return { id: crypto.randomUUID(), title: text(title, 80).trim() || 'Storyboard', draft: normalizeStoryboard(draft) }
}

export function normalizeProjectStoryboards(collection, legacyDraft) {
  const seen = new Set()
  const boards = (Array.isArray(collection?.boards) ? collection.boards : []).map((item, index) => {
    const board = newProjectStoryboard(item?.title || `Storyboard ${index + 1}`, item?.draft)
    const storedId = text(item?.id, 128)
    if (storedId && !seen.has(storedId)) board.id = storedId
    seen.add(board.id)
    return board
  })
  if (!boards.length) boards.push(newProjectStoryboard('Storyboard 1', legacyDraft))
  return { boards, activeId: boards.find(item => item.id === collection?.activeId)?.id || boards[0].id }
}

export function unlinkStoryboardComponent(draft, removedId) {
  const keep = ids => ids.filter(id => id !== removedId)
  return { ...draft, editor: { ...draft.editor, componentIds: keep(draft.editor.componentIds) },
    resultIds: keep(draft.resultIds), selectedResultId: draft.selectedResultId === removedId ? '' : draft.selectedResultId,
    scripts: draft.scripts.map(script => ({ ...script, scenes: script.scenes.map(scene => ({ ...scene,
      componentIds: keep(scene.componentIds), imageId: scene.imageId === removedId ? '' : scene.imageId })) })) }
}

// Order is significant: providers receive uploaded files followed by the
// selected components' visual files; the textual instructions follow this order.
export function storyboardReferences(editor, components) {
  const selected = new Set(editor.componentIds)
  const references = editor.references.map(file => ({ file }))
  const componentText = []
  for (const component of components.filter(item => selected.has(item.id))) {
    const indexes = []
    for (const file of filesForComponent(component).filter(item => item.type.startsWith('image/'))) {
      references.push({ file, componentId: component.id })
      indexes.push(references.length)
    }
    componentText.push((`@${component.title} (${component.type || 'Componente'})` +
      (indexes.length ? ` · Referências ${indexes.join(', ')}` : '') + (component.prompt ? `: ${component.prompt}` : '')).slice(0, 500))
  }
  return { references, componentText }
}

export function composeStoryboardPrompt(editor, script, scene) {
  const lens = storyboardLenses.find(item => item.value === editor.lens)
  const board = editor.mode === 'board'
  return [
    board ? `Gere uma única prancha de storyboard com exatamente ${editor.panels} quadros em sequência narrativa, separados por bordas discretas. Organize os painéis da esquerda para a direita e de cima para baixo. Números pequenos opcionais; evite textos longos. Mostre enquadramentos complementares, mantenha personagens, vestuário, objetos e cenários consistentes entre quadros e preserve a leitura de cada quadro.`
      : 'Gere uma única imagem de uma cena, com composição clara, sem colagem, sem painéis e sem moldura.',
    editor.prompt.trim(),
    script?.brief.trim() && 'Contexto do roteiro: ' + script.brief.trim().slice(0, 1600),
    scene?.title && 'Cena: ' + scene.title,
    editor.style.trim() && 'Estilo visual: ' + editor.style.trim(),
    lens?.value && `Lente ${lens.value} mm (equivalente full-frame): ${lens.note}.`,
    editor.shot !== 'Automático' && 'Enquadramento ou ângulo principal: ' + editor.shot,
    'Preserve a identidade visual das referências fornecidas. Sem logotipos ou textos decorativos não solicitados.',
  ].filter(Boolean).join('\n\n')
}

export function archiveStoryboard(value, add) {
  const state = normalizeStoryboard(value)
  return { ...state, pending: undefined, editor: { ...state.editor,
    references: state.editor.references.map((file, index) => add(file, `storyboard-ref-${index + 1}`)) } }
}

export async function importStoryboard(value, file, componentIds) {
  if (!value || typeof value !== 'object') return normalizeStoryboard()
  const mapped = id => componentIds.get(id) || ''
  const remap = values => ids(values, storyboardLimits.results).map(mapped).filter(Boolean)
  const mediaNames = value.editor?.references || []
  if (!Array.isArray(mediaNames) || mediaNames.length > storyboardLimits.references) throw Error('Referências de storyboard inválidas.')
  const references = await Promise.all(mediaNames.map(name => file(name)))
  const state = normalizeStoryboard({ ...value, pending: null, editor: { ...value.editor, references,
    componentIds: remap(value.editor?.componentIds) },
  resultIds: remap(value.resultIds), selectedResultId: mapped(value.selectedResultId) })
  state.scripts = state.scripts.map(script => ({ ...script, scenes: script.scenes.map(scene => ({
    ...scene, componentIds: remap(scene.componentIds), imageId: mapped(scene.imageId),
  })) }))
  return state
}

export function archiveProjectStoryboards({ boards, activeId }, add) {
  return { activeId, boards: boards.map((board, index) => ({ ...board, draft: archiveStoryboard(board.draft,
    (file, name) => add(file, `prancha-${index + 1}-${name}`)) })) }
}

export async function importProjectStoryboards(value, file, componentIds) {
  if (!Array.isArray(value?.boards) || !value.boards.length) throw Error('Lista de storyboards inválida.')
  const boards = []
  for (const board of value.boards) {
    if (!board?.draft || typeof board.draft !== 'object') throw Error('Storyboard inválido.')
    boards.push({ id: board.id, title: board.title, draft: await importStoryboard(board.draft, file, componentIds) })
  }
  return normalizeProjectStoryboards({ boards, activeId: value.activeId })
}
