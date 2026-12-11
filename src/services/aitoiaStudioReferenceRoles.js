import { componentMentionAt, componentMentionLabel, filesForComponent } from './aitoiaComponentReferences.js'

const labels = { base: 'Vídeo-base', start: 'Quadro inicial', end: 'Quadro final', reference: 'Referência visual', voice: 'Áudio de referência', context: 'Só no texto' }
const single = ['base', 'start', 'end', 'voice']
const modes = ['text', 'edit', 'reference', 'ugc-creator', 'transition', 'continuation', 'genjutsu', 'cartoon']

export function normalizeStudioReferenceRoles(value, mapId = id => id) {
  return Object.fromEntries(modes.flatMap(mode => {
    const rows = value && Object.hasOwn(value, mode) && Array.isArray(value[mode]) ? value[mode] : []
    const entries = rows.slice(0, 200).flatMap(row => {
      const id = typeof row?.id === 'string' && row.id.length <= 128 ? mapId(row.id) : ''
      return id && (Object.hasOwn(labels, row.role) || row.role === 'omit') ? [{ id, role: row.role }] : []
    })
    return entries.length ? [[mode, entries]] : []
  }))
}

export function studioReferenceOptions(component, capability) {
  const kinds = filesForComponent(component).map(file => file.type.split('/')[0])
  const video = kinds.includes('video')
  const visual = video || kinds.includes('image')
  return [video && capability.base && 'base', visual && capability.start && 'start', visual && capability.end && 'end',
    visual && capability.reference && 'reference', kinds.includes('audio') && capability.voice && 'voice', 'context']
    .filter(Boolean).map(value => ({ value, label: labels[value] }))
}

export function resolveStudioReferences(components, assignments, capability, reserved = {}) {
  const roles = new Map(assignments?.map(({ id, role }) => [id, role]))
  const rows = components.filter(component => roles.get(component.id) !== 'omit').map(component => ({
    component, options: studioReferenceOptions(component, capability), requested: roles.get(component.id),
  }))
  const used = new Set()
  for (const row of rows) {
    if (!row.options.some(option => option.value === row.requested) || used.has(row.requested)) continue
    row.role = row.requested
    if (single.includes(row.role)) used.add(row.role)
  }
  for (const role of single) if (reserved[role]) used.add(role)
  for (const row of rows) {
    if (row.role) continue
    const options = row.options.filter(option => !used.has(option.value))
    // Additional videos stay as text unless the editor assigns them as visual references.
    const files = filesForComponent(row.component)
    const videoOnly = files.some(file => file.type.startsWith('video/')) && !files.some(file => file.type.startsWith('image/'))
    const next = row.requested ? 'context' : options.find(option => option.value !== 'reference' || !capability.base || !videoOnly)?.value
    row.role = next || 'context'
    if (single.includes(row.role)) used.add(row.role)
  }
  return rows.map(({ component, role, options }) => ({ component, role, options }))
}

export function studioReferenceMedia(rows) {
  const media = { base: null, start: null, end: null, voice: null, visuals: [] }
  for (const { component, role } of rows) {
    const files = filesForComponent(component)
    const entry = file => ({ file, componentId: component.id })
    const visual = file => /^(image|video)\//.test(file.type)
    if (role === 'reference') {
      const images = files.filter(file => file.type.startsWith('image/'))
      const video = files.find(visual)
      media.visuals.push(...(images.length ? images : video ? [video] : []).map(entry))
    } else if (single.includes(role)) {
      const file = files.find(role === 'base' ? file => file.type.startsWith('video/') : role === 'voice'
        ? file => file.type.startsWith('audio/') : visual)
      if (file) media[role] = entry(file)
    }
  }
  return media
}

export function removeStudioReferenceMention(text, component) {
  const label = componentMentionLabel(component)
  let output = '', previous = 0
  for (let index = text.indexOf(label); index >= 0; index = text.indexOf(label, index + label.length)) {
    if (!componentMentionAt(text, label, index)) continue
    output += text.slice(previous, index)
    previous = index + label.length
    if (text[previous] === ' ' && (!output || /[ \t\n]$/.test(output))) previous++
    if (index + label.length === text.length && /[ \t\n]$/.test(output)) output = output.slice(0, -1)
  }
  return output + text.slice(previous)
}
