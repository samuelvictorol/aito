export const videoCatalog = [
  { id: 'muse-video-2.0', maker: 'Meta', name: 'Muse Video 2.0', summary: 'Crie cenas em 720p, edite um vídeo ou gere a continuação de uma tomada.' },
  { id: 'seedance-2.5', maker: 'ByteDance', name: 'Seedance 2.5', summary: 'Direção de cena e movimento de câmera com referências multimídia.', poster: '0% 0%' },
  { id: 'genjutsu-light', maker: 'Higgsfield', name: 'Genjutsu Light', summary: 'Transfere movimentos de um vídeo para personagens e cenários de referência.', poster: '100% 0%', mode: 'genjutsu-light' },
  { id: 'genjutsu', maker: 'Higgsfield', name: 'Genjutsu', summary: 'Muda personagens, cenários e estilos preservando o movimento original.', poster: '0% 33.3333%', mode: 'genjutsu', referenceId: 'genjutsu-object-swap' },
  { id: 'kling-4.0', maker: 'Kling', name: 'Kling 4.0', summary: 'Cenas cinematográficas com ações e enquadramentos detalhados.', poster: '100% 33.3333%' },
  { id: 'kling-4.0-flash', maker: 'Kling', name: 'Kling 4.0 Flash', summary: 'Clipes rápidos em 720p para experimentar uma ideia.', poster: '0% 66.6667%' },
  { id: 'minimax-h3', maker: 'MiniMax', name: 'MiniMax H3', summary: 'Movimento de personagem e detalhes em até 2K.', poster: '100% 66.6667%' },
  { id: 'minimax-h3-highspeed', maker: 'MiniMax', name: 'MiniMax H3 Highspeed', summary: 'Gere variações rápidas de uma cena em 480p ou 768p, com controle dos quadros inicial e final.' },
  { id: 'minimax-h3-lite', maker: 'MiniMax', name: 'MiniMax H3 Lite', summary: 'Teste ideias em 480p ou 768p com baixo custo, a partir de texto, imagens ou vídeos de referência.' },
  { id: 'wan-3.0-prime', maker: 'Alibaba', name: 'Wan 3.0 Prime', summary: 'Geração rápida para cenas em movimento e estilos variados.', poster: '0% 100%' },
  { id: 'seedance-2.0', maker: 'ByteDance', name: 'Seedance 2.0', summary: 'Cria clipes a partir de texto ou referências, com som opcional.' },
  { id: 'cinema-studio-4.0', maker: 'Higgsfield', name: 'Cinema Studio 4.0', summary: 'Direção automática para composição e movimento de câmera.', type: 'workflow' },
  { id: 'genjutsu-motion-transfer', familyId: 'genjutsu', maker: 'Higgsfield', name: 'Genjutsu · Transferência de movimento', summary: 'Aplica o movimento do vídeo a personagens, produtos ou roupas.', type: 'workflow', mode: 'genjutsu', referenceId: 'genjutsu' },
  { id: 'wan-3.0', maker: 'Alibaba', name: 'Wan 3.0', summary: 'Transforma texto ou imagens em clipes com áudio nativo.' },
  { id: 'ltx-2.5-fast', maker: 'Lightricks', name: 'LTX 2.5 Fast', summary: 'Geração rápida com controles de câmera e áudio nativo.' },
  { id: 'ltx-2.5-pro', maker: 'Lightricks', name: 'LTX 2.5 Pro', summary: 'Cenas em alta definição com áudio e movimento de câmera.' },
  { id: 'grok-imagine-video-1.5', maker: 'xAI', name: 'Grok Imagine Video 1.5', summary: 'Cria clipes em 1080p a partir de texto ou imagens.' },
  { id: 'wan-2.7', maker: 'Alibaba', name: 'Wan 2.7', summary: 'Mantém a identidade visual dos personagens entre cenas.' },
  { id: 'happy-horse-1.1', maker: 'Alibaba', name: 'Happy Horse 1.1', summary: 'Clipes em 1080p a partir de texto e referências visuais.' },
  { id: 'kling-3.0', maker: 'Kling', name: 'Kling 3.0', summary: 'Clipes com vários planos e áudio nativo.' },
  { id: 'happy-horse-1.0', maker: 'Alibaba', name: 'Happy Horse 1.0', summary: 'Cria vídeos a partir de texto ou imagens de referência.' },
  { id: 'pixverse-6', maker: 'PixVerse', name: 'PixVerse 6', summary: 'Combina som nativo e controle dos quadros inicial e final.' },
  { id: 'kling-o3', maker: 'Kling', name: 'Kling O3', summary: 'Cria e edita clipes com imagens, vídeo-base e áudio nativo.' },
  { id: 'kling-2.6', maker: 'Kling', name: 'Kling 2.6', summary: 'Gera cenas com diálogos, efeitos e som ambiente.' },
  { id: 'kling-o1-omni', maker: 'Kling', name: 'Kling O1 (Omni)', summary: 'Cria e edita vídeos com referências e quadros inicial e final.', mode: 'reference' },
  { id: 'wan-2.6', maker: 'Alibaba', name: 'Wan 2.6', summary: 'Clipes com vários planos, áudio nativo e referências opcionais.' },
  { id: 'minimax-hailuo-2.3', maker: 'MiniMax', name: 'MiniMax Hailuo 2.3', summary: 'Movimentos corporais fluidos e expressões naturais.' },
  { id: 'kling-2.5', maker: 'Kling', name: 'Kling 2.5', summary: 'Geração rápida com resposta precisa às instruções do prompt.' },
  { id: 'grok-imagine-2.0', maker: 'xAI', name: 'Grok Imagine 2.0', summary: 'Cria e edita imagens com atenção aos detalhes.', poster: '100% 100%', type: 'image', limitation: 'Geração de imagem' },
]

export const videoModelTagOptions = [
  { id: 'test', label: 'Bom para testar', color: 'teal-7' },
  { id: 'value', label: 'Custo-benefício', color: 'green-8' },
  { id: 'quality', label: 'Qualidade máxima', color: 'deep-purple-7' },
  { id: 'delivery', label: 'Foco em entrega', color: 'blue-8' },
  { id: 'cinema', label: 'Cinematográfico', color: 'indigo-7' },
  { id: 'creative', label: 'Criativo', color: 'pink-7' },
  { id: 'motion', label: 'Movimento e ação', color: 'orange-9' },
  { id: 'reference', label: 'Referências e edição', color: 'cyan-9' },
  { id: 'sound', label: 'Áudio e diálogo', color: 'purple-7' },
]

// Guidance reflects the families and input contracts in the official Higgsfield
// API catalog. The live catalog remains authoritative for pricing and options.
const modelGuidance = {
  'seedance-2.5': ['Direção narrativa para cenas com várias ações e personagens. Use referências de imagem, vídeo ou áudio para orientar a continuidade, expressões e movimentos. Indicado para a tomada final de anúncios e sequências com direção de câmera.', 'quality cinema delivery reference'],
  'seedance-2.0': ['Boa opção para movimento humano realista e composição de cenas a partir de texto ou imagens. Útil para contar histórias curtas e animar quadros de storyboard, com som quando a modalidade permite.', 'cinema delivery motion reference'],
  'genjutsu-light': ['Transferência de movimento econômica: preserve a ação de um trecho de vídeo e aplique-a a outra referência visual. Use para testar uma substituição de personagem ou cenário antes de escolher a versão completa.', 'test value motion reference'],
  genjutsu: ['Especialista em transformar material existente, substituindo personagens, objetos e cenários ou transferindo uma atuação. Ideal quando a composição temporal já está boa e precisa de uma nova identidade visual.', 'quality creative motion reference'],
  'muse-video-2.0': ['Descreva a ação e a câmera ou use imagens, áudio e vídeo como referências para criar uma cena em 720p.', 'value motion reference'],
  'kling-4.0': ['Direção cinematográfica com sequências detalhadas, ações complexas, referências visuais e movimento de câmera. Use para cenas aprovadas que precisam de acabamento e continuidade de composição.', 'quality cinema delivery reference'],
  'kling-4.0-flash': ['Versão rápida para ensaiar enquadramento, movimento e interpretação do prompt. Valide a ideia em uma resolução econômica antes de investir na tomada final.', 'test value motion'],
  'minimax-h3': ['Movimento expressivo e detalhamento de personagens. Indicado para ações físicas, gestos e planos nos quais a continuidade do corpo e a nitidez são importantes.', 'delivery motion cinema'],
  'minimax-h3-highspeed': ['Gera variantes de movimento rapidamente, especialmente para testar ações e duração. Use os quadros inicial e final nas opções compatíveis para planejar transições.', 'test value motion reference'],
  'minimax-h3-lite': ['Modelo econômico para pré-visualizar conceitos, animar o storyboard e testar timing ou composição em resoluções menores. Pode ser o primeiro passo de uma produção.', 'test value creative'],
  'wan-3.0-prime': ['Útil para protótipos de movimento e clipes com diferentes estilos, equilibrando tempo de geração e resultado. Experimente durações curtas e use quadros de referência para orientar continuidade.', 'test value motion'],
  'wan-3.0': ['Indicado para cenas com continuidade, ação de personagens e composições variadas. Explore referências e controle de quadros quando disponíveis; áudio nativo conforme o modo.', 'delivery cinema reference sound'],
  'wan-2.7': ['Ótimo para orientar a identidade visual entre tomadas e controlar os quadros de início e fim em modalidades compatíveis. Indicado para transições, continuidade e animação de storyboard.', 'value reference cinema'],
  'wan-2.6': ['Clipes narrativos com possibilidade de múltiplos planos, referências e som integrado. Use para sequências curtas com cortes planejados e elementos recorrentes.', 'cinema value sound'],
  'cinema-studio-4.0': ['Direção cinematográfica orientada a enquadramento, câmera, iluminação e composição. Use quando a linguagem visual da tomada é o centro da produção.', 'quality cinema delivery creative'],
  'ltx-2.5-fast': ['Ideal para experimentar movimento de câmera e cenas com som integrado em um ciclo de revisão rápido. Teste a composição antes de refinar a geração.', 'test value cinema sound'],
  'ltx-2.5-pro': ['Dirija a cena com movimentos de câmera precisos e áudio nativo. Indicado para planos de entrega com acabamento visual, desde que a configuração escolhida suporte os controles desejados.', 'quality cinema sound delivery'],
  'grok-imagine-video-1.5': ['Anima quadros e prompts com ação e som sincronizado conforme o modo. Uma escolha criativa para personagens, planos curtos, expressões e experimentação visual.', 'creative motion sound'],
  'happy-horse-1.1': ['Geração de tomadas a partir de referências de imagem ou texto. Boa alternativa para clipes de personagens e movimento com composição visual definida.', 'creative motion delivery'],
  'happy-horse-1.0': ['Planeje uma ação simples e anime uma imagem de referência ou uma descrição. Útil para avaliar movimentos e explorar diferentes interpretações de um quadro.', 'creative motion'],
  'pixverse-6': ['Opção para testar ideias com baixo custo de entrada, especialmente animação dos quadros inicial e final e cenas curtas. Pode incluir áudio nativo conforme opção.', 'test value reference sound'],
  'kling-3.0': ['Cenas cinematográficas com múltiplos planos, expressões e movimento coerente. Use para narrativas, publicidade e continuidade, variando resolução conforme o orçamento.', 'value cinema delivery sound'],
  'kling-o3': ['Criação e edição de vídeo com referências visuais ou vídeo-base. Recomendado para refinar elementos de tomadas existentes e orientar cenas com vários planos.', 'quality reference cinema sound'],
  'kling-2.6': ['Útil para cenas faladas, efeitos sonoros e ambiente quando o modo oferece áudio. Experimente em rascunhos com ação simples e personagens bem definidos.', 'value sound cinema'],
  'kling-o1-omni': ['Especialista em edição e geração orientada por mídia, incluindo quadros inicial e final. Use para transições e ajustes em um plano que já possui referências úteis.', 'reference creative cinema'],
  'minimax-hailuo-2.3': ['Bom para movimento físico, expressões corporais e animações rápidas. Indicado para testar ações dinâmicas, tecidos e movimento de objetos antes de finalizar.', 'test value motion'],
  'kling-2.5': ['Útil para protótipos de cenas orientadas por texto, movimentos diretos e composições simples. Teste o prompt e refine os detalhes quando necessário.', 'test value cinema'],
  'grok-imagine-2.0': ['Geração e edição de imagens, indicada para quadros iniciais, referências de personagens e exploração visual de storyboards.', 'creative reference'],
}

export function videoModelTags(model) {
  const family = model?.familyId || model?.id
  const ids = modelGuidance[family]?.[1].split(' ') || []
  return videoModelTagOptions.filter(tag => ids.includes(tag.id))
}

export function videoModelSpecialty(model) {
  if (model?.id === 'genjutsu' && model.mode === 'genjutsu') return 'Transfere os movimentos do vídeo para os personagens ou objetos de referência.'
  if (model?.id === 'genjutsu-light-object-swap') return 'Troca personagens ou objetos enquanto preserva movimentos do vídeo original.'
  if (model?.id === 'muse-video-2.0-extend') return 'Descreva o que acontece a seguir. O arquivo gerado contém apenas o novo trecho.'
  if (model?.id === 'muse-video-2.0-edit') return 'Mude o cenário, a iluminação ou o estilo do vídeo-base com uma descrição e imagens opcionais.'
  if (model?.mode === 'transition') return model.maxImageReferences > 2
    ? 'Conecta o fim de um clipe ao começo do próximo e permite quadros intermediários.'
    : 'Usa os quadros inicial e final para criar a transição em alta definição.'
  if (model?.mode === 'continuation') return model.maxImageReferences > 1
    ? 'Continua o movimento a partir do último quadro e aceita quadros intermediários.'
    : 'Continua a ação a partir do último quadro em alta definição.'
  const family = model?.familyId || model?.id
  return modelGuidance[family]?.[0] || model?.specialty || videoCatalog.find(item => item.id === family)?.summary || ''
}

const previewFamilies = new Set(videoCatalog.filter(item => item.type !== 'image').map(item => item.familyId || item.id))
const variantCovers = new Set(['genjutsu-motion-transfer', 'genjutsu-light-object-swap',
  'kling-3.0-turbo-text', 'kling-3.0-pro-text', 'kling-3.0-4k-text'])

export const gptVideoModel = Object.freeze({
  id: 'gpt-6.3-astra', name: 'GPT-6.3 Astra', maker: 'OpenAI', type: 'video',
  summary: 'Animações por código, motion graphics e loops em MP4 ou GIF.',
  preview: Object.freeze({ cover: '/aito-models/gpt-6.3-astra-whale.webp' }),
  requirement: 'Texto para animação', durationLabel: '3, 5 ou 8 s', mode: 'gpt-video',
})

export function videoModelPreview(model) {
  const family = model?.familyId || model?.id
  if (family === 'muse-video-2.0' || family === 'muse-image-2.0') {
    return { cover: '/aitoia-model-previews/muse-video-2.0.webp', logo: '/brands/meta.svg' }
  }
  if (!previewFamilies.has(family)) return null
  const asset = `/aitoia-model-previews/${family}`
  const coverId = model?.id === 'genjutsu' && model.mode === 'genjutsu' && !model.referenceId ? 'genjutsu-motion-transfer'
    : model?.id?.replace(/^(kling-3\.0-(?:pro|turbo|4k))-image$/, '$1-text')
  const cover = variantCovers.has(coverId) ? `/aitoia-model-previews/${coverId}.webp` : `${asset}.webp`
  return { cover, motion: `${asset}.mp4` }
}

export const studioGenerationMode = mode => mode === 'genjutsu-light' ? 'genjutsu' : mode

export function videoSourceRange(model, limit = Infinity) {
  const min = model?.sourceSecondsMin
  const max = Math.min(model?.sourceSecondsMax ?? Infinity, limit)
  return Number.isFinite(min) && Number.isFinite(max) && min > 0 && max >= min ? { min, max } : null
}

export function videoModelDurationLabel(model, { sourceLimit = Infinity } = {}) {
  const source = videoSourceRange(model, sourceLimit)
  if (source) return `${model.sourceDuration ? 'Duração do vídeo-base' : 'Vídeo-base'} ${source.min === source.max ? source.min : `${source.min}–${source.max}`} s`
  const seconds = [...new Set((model?.options || []).map(option => option.seconds).filter(value => Number.isInteger(value) && value > 0))].sort((a, b) => a - b)
  if (!seconds.length) return ''
  const contiguous = seconds.length > 1 && seconds.at(-1) - seconds[0] + 1 === seconds.length
  return `${contiguous ? `${seconds[0]}–${seconds.at(-1)}` : seconds.join(' / ')} s por cena`
}

export const upcomingVideoModels = [
  { id: 'isekai', name: 'Higgsfield Isekai', maker: 'Higgsfield', cover: '/aitoia-model-previews/isekai-illustration.webp', description: 'Personalize animações em estilo anime e cartoon com fotos de personagens, cenários e vídeos de referência de 4 a 30 segundos.' },
  { id: 'gemini-omni-flash-1.2', name: 'Gemini Omni Flash 1.2', maker: 'Google DeepMind', cover: '/marketing-estilos/dark-fantasy.webp', description: 'Vídeos com referências visuais, áudio nativo e continuidade de cenas, com resolução de até 4K conforme o modo.' },
]
const cartoonFamilies = new Set(['muse-video-2.0', 'seedance-2.5', 'seedance-2.0', 'kling-4.0', 'kling-4.0-flash', 'wan-3.0', 'wan-3.0-prime', 'pixverse-6', 'minimax-h3-highspeed', 'minimax-h3-lite', 'grok-imagine-video-1.5'])

export function studioVideoModels(catalog, { mode, hasVideo = false, imageCount = 0, hasAudio = false, maxSeconds }) {
  mode = studioGenerationMode(mode)
  if (mode === 'cartoon') {
    const filters = { hasVideo, imageCount, hasAudio, maxSeconds }
    const text = studioVideoModels(catalog, { ...filters, mode: 'text' })
    const references = hasVideo || imageCount || hasAudio ? studioVideoModels(catalog, { ...filters, mode: 'reference' }) : []
    return [...text, ...references].filter(model => cartoonFamilies.has(model.familyId || model.id))
  }
  const models = mode === 'text' ? catalog?.videoModels :
    mode === 'transition' ? catalog?.transitionModels || (catalog?.transitionModel ? [catalog.transitionModel] : []) :
      catalog?.referenceModels?.filter(model => studioGenerationMode(model.mode) === mode)
  const suitable = (models || []).flatMap(model => {
    if ((model.familyId || model.id) === 'magi-2') return []
    if (hasVideo && !model.supportsVideo || hasAudio && !model.audioReference ||
      imageCount > (model.maxImageReferences ?? 0) ||
      mode === 'text' && (model.requiresVideo || !imageCount && model.minImageReferences > 0) ||
      mode === 'reference' && !hasVideo && (imageCount || hasAudio) && model.requiresVideo) return []
    const options = model.options?.filter(option => model.sourceDuration ||
      Number.isInteger(option.seconds) && option.seconds >= 1 && option.seconds <= maxSeconds)
    return options?.length ? [{ ...model, options }] : []
  })
  if (imageCount === 1 && !hasVideo && !hasAudio) suitable.sort((left, right) => Number(Boolean(right.firstFrame)) - Number(Boolean(left.firstFrame)))
  return suitable
}

const aspectNames = { '16:9': 'Horizontal', '9:16': 'Vertical · Reels e Shorts', '1:1': 'Quadrado', '21:9': 'Ultralargo' }

export function videoAspectPreview(value) {
  const [width, height] = String(value).split(':').map(Number)
  const scale = width > 0 && height > 0 ? 19 / Math.max(width, height) : 0
  return { value, label: value, description: aspectNames[value] || '', preview: scale
    ? { width: `${Math.max(5, width * scale)}px`, height: `${Math.max(5, height * scale)}px` }
    : { width: '17px', height: '12px' } }
}

export function chatVideoModels(catalog, { hasVideo = false, imageCount = 0 } = {}) {
  const accepts = (model, supportsLegacyVideo = false) => (model.familyId || model.id) !== 'magi-2' && (!hasVideo || (model.supportsVideo ?? supportsLegacyVideo)) &&
    (hasVideo || !model.requiresVideo) && (model.maxImageReferences ?? 0) >= imageCount
  const text = (catalog?.videoModels || []).filter(model => accepts(model))
  const references = (catalog?.referenceModels || []).filter(model => model.mode !== 'continuation' && accepts(model, true))
  return [...text, ...references]
}
