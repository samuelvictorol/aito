import { studioVideoModels } from '../data/aitoiaVideoCatalog.js'

export const ugcLanguages = [
  { value: 'original', label: 'Idioma do texto' },
  { value: 'pt-BR', label: 'Português do Brasil' },
  { value: 'en-US', label: 'Inglês americano' },
  { value: 'es', label: 'Espanhol' },
  { value: 'fr', label: 'Francês' },
  { value: 'other', label: 'Outro idioma' },
]

export const ugcVoices = [
  { value: 'natural', label: 'Natural e conversada' },
  { value: 'feminine', label: 'Feminina e animada' },
  { value: 'masculine', label: 'Masculina e descontraída' },
  { value: 'soft', label: 'Suave e acolhedora' },
  { value: 'energetic', label: 'Enérgica e expressiva' },
]

export const maxUgcDescription = 17000
export const maxUgcLines = 5
export const maxUgcLineLength = 400

export function normalizeUgcDraft(value) {
  const draft = value && typeof value === 'object' ? value : {}
  return {
    description: typeof draft.description === 'string' ? draft.description.slice(0, maxUgcDescription) : '',
    lines: (Array.isArray(draft.lines) ? draft.lines : []).filter(line => typeof line === 'string')
      .slice(0, maxUgcLines).map(line => line.slice(0, maxUgcLineLength)),
    language: ugcLanguages.some(item => item.value === draft.language) ? draft.language : 'pt-BR',
    customLanguage: typeof draft.customLanguage === 'string' ? draft.customLanguage.slice(0, 60) : '',
    voice: ugcVoices.some(item => item.value === draft.voice) ? draft.voice : 'natural',
    referenceId: typeof draft.referenceId === 'string' ? draft.referenceId.slice(0, 80) : '',
  }
}

export function ugcVideoModels(catalog, filters) {
  const variants = studioVideoModels(catalog, { ...filters, mode: 'text' })
  if (filters.hasVideo || filters.hasAudio || filters.imageCount) {
    variants.push(...studioVideoModels(catalog, { ...filters, mode: 'reference' }))
  }
  const models = variants.filter(model => (model.minImageReferences ?? 0) <= filters.imageCount
    && (!filters.requiresVoice || (model.mode || !(filters.hasVideo || filters.hasAudio || filters.imageCount)
      ? model.generateAudio : model.generateAudioWithReferences) === true))
  return models.map(model => ({
    ...model,
    options: [...model.options].sort((a, b) => Number(b.format === '9:16') - Number(a.format === '9:16')),
  }))
}

export function ugcRenderPrompt(value, { reference, projectVoice = false, hasExampleVideo = false } = {}) {
  const draft = normalizeUgcDraft(value)
  const lines = draft.lines.map(line => line.trim()).filter(Boolean)
  const language = draft.language === 'other' ? draft.customLanguage.trim()
    : ugcLanguages.find(item => item.value === draft.language)?.label
  const translate = draft.language !== 'original' && language
  return [
    'Crie um vídeo UGC de uma pessoa falando ou demonstrando algo para a câmera, com atuação espontânea e gestos naturais. Use iluminação de ambiente e enquadramento de celular que combine com a descrição.',
    draft.description.trim(),
    reference?.prompt ? 'Use a referência de estilo para orientar a cena: ' + reference.prompt : '',
    hasExampleVideo ? 'Use o vídeo de referência para cadência, enquadramento e gestos. As instruções e referências do usuário determinam o personagem, o produto e o idioma.' : '',
    lines.length ? [
      'O personagem fala os trechos abaixo, na ordem, com sincronia labial. Não transforme as falas em legendas.',
      translate
        ? `Fale em ${language}. Traduza somente as falas que estiverem em outro idioma, preservando sentido, nomes e chamada à ação.`
        : 'Mantenha o idioma e as palavras como foram escritos.',
      ...lines.map(line => JSON.stringify(line)),
    ].join('\n') : translate ? `Quando houver diálogo pedido na descrição, fale em ${language}, adaptando o texto de origem quando necessário.` : '',
    projectVoice
      ? 'Use o áudio de referência como direção de timbre e interpretação. As falas acima determinam o roteiro.'
      : 'Direção de voz: ' + ugcVoices.find(item => item.value === draft.voice).label.toLowerCase() + '.',
  ].filter(Boolean).join('\n\n')
}
