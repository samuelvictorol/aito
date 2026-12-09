export const factorySceneCount = 3
export const factoryStyles = Object.freeze(['Curiosidades', 'Histórias', 'Educativo', 'Animação 3D', 'Documentário', 'Humor', 'Suspense'])

// Curadoria dos exemplos públicos fornecidos para inspiração visual. Mantemos a
// URL exclusivamente no player; o modelo recebe direções de arte em texto.
const examples = [
  ['fd5531bbf0399e6efa245ab702015be557a8388c08c12988ea1a54ca1e61f2ba', 'Cidade low-poly', '3D low-poly em cores pastel, cenário urbano estilizado, figuras simples, luz suave, câmera em movimento pelo ambiente e uma ação clara em primeiro plano.'],
  ['13ba62976f57d2acab115f35fd421a7f22ce2cf965baf21413905290791b740a', 'Suspense encontrado', 'Found footage escuro, câmera de segurança, monitor e visão noturna, granulação, interferência e cortes de tensão; revelar pistas gradualmente.'],
  ['cf3a78be1eff98c19c1b4ddac74b2547cb6437d54eb0a2f546c96641a0c85b05', 'Mundo em miniatura', 'Globo e dioramas 3D arredondados, proporções lúdicas, personagens simpáticos, iluminação difusa e transições de escala entre visão geral e detalhe.'],
  ['4021e6b6fd39224327b0907ee8aceb9ab20a8e890bf0fcd40b7e1edbc222794b', 'Ciência por dentro', 'Demonstração 3D realista de objetos cotidianos, cortes em seção e macro, física visualizada com partículas, câmera didática e iluminação contrastada.'],
  ['c7c077cc85b2439589aed357d888921cbfbdc5bd5ca3562b5e3303d00da64255', 'Editorial retrô', 'Ilustração editorial 2D de alto contraste, papel texturizado, cores limitadas, enquadramentos gráficos, figuras geométricas e composição de pôster vintage.'],
  ['1fd338884451ae38574ecc50577cd8a1177b23b9e6df29a4c64303479690e05d', 'Simulação de fenômenos', 'Simulação 3D low-poly de ambientes e personagens, enquadramento documental, paleta sóbria, passagem de tempo e mudança entre cena concreta e mapa ou diagrama.'],
  ['f963e6bf5f8c05a7a20b7aef2e7de6e1daa5d1510cb329c638bf539936bf1051', 'Tecnologia minimalista', 'Motion design 3D de fundo azul escuro, iconografia luminosa, silhuetas simplificadas, interfaces abstratas, linhas de conexão e revelações precisas.'],
  ['d728b71032ec90d014bf4bd7b637e90f07622e109d2287a434367b6225942f9b', 'Aquarela em papel', 'Ilustração didática minimalista em fundo de papel claro, aquarela azul suave, objetos isolados com sombras leves, transições limpas de um objeto a outro.'],
  ['ad20612f1e496d3779fe80e73d1e305b7a682180ecfa0cb60f61c645fb6f480d', 'Infografia animada', 'Ícones e diagramas em corte com cores saturadas, contornos simples, partículas para visualizar processos e close em cada etapa; design didático 2D.'],
  ['4d395224d03e0e3b205620431a5588557a82554bef77736bfa5758026c8cd93d', 'Cotidiano em simulação', 'Cenários urbanos e comerciais 3D realistas estilizados, personagens em movimento, câmera documental, textura e atmosfera que mudam com o contexto.'],
  ['0f453a727c29df5a1c49a021ec445e3ef7ba18dbe290ad001d5062570b0916a5', 'Experimento ilustrado', 'Cartoon 2D com contornos desenhados, tons pastel, close em objetos, diagramas de seção e transições simples para explicar escalas e comparações.'],
  ['5568f84cb52ff2daa35feb61a78a3354c069ef09ef042e4daa02832141aac88c', 'Diorama de laboratório', 'Maquetes 3D táteis, objetos arredondados, foco seletivo, macro e transições para minicenários; iluminação de estúdio e cores suaves.'],
  ['d24c1afab3cfc7b26850d1fece57c6619381be88c365706016051206e13464e0', 'Experimento cinematográfico', 'Fundo muito escuro, macro de objetos e materiais com iluminação dramática âmbar, câmera fixa e movimentos físicos precisos, espaço negativo.'],
  ['327afb74037b3a7f9d9d4ac70a29438604ba23f2e326bfbb70ac8dc134cd9a0b', 'Infografia geográfica', 'Ilustração editorial com ondas, relevo e cortes estratificados, papel texturizado, paleta azul e areia, transições didáticas entre vistas de escala e detalhes.'],
  ['247dd8b0b340adb4d5d79171656df508d000cd3651d7934da9b9dffcb60cbcda', 'Diagramas de escala', 'Motion design minimalista sobre fundo bege, círculos, linhas, pontos e gráficos que evoluem no tempo; direção visual monocromática e composição com muito espaço vazio.'],
]
let configuredItems = null
export function applyCatalog(items) { configuredItems = items }
export const factoryReferences = Object.freeze(examples.map(([key, title, direction], i) => Object.freeze({
  id: `factory-style-${i + 1}`, title, direction,
  video: `https://static-public-media.higgsfield.ai/what-if-styles/published/${key}`,
  poster: `/aitoia-content-factory/${String(i + 1).padStart(2, '0')}.webp`,
})))
export const factoryReference = id => (configuredItems ?? factoryReferences).find(item => item.id === id) || null
const pickStyle = style => factoryStyles.includes(style) ? style : factoryStyles[0]
const safeText = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : ''

export function factoryVisualDirection(style, referenceId) {
  const reference = factoryReference(referenceId)
  return `Gênero do conteúdo: ${pickStyle(style)}. ${reference ? `Direção de arte de inspiração: ${reference.direction} Transponha somente a linguagem visual, os recursos e o ritmo para este conteúdo, criando novos cenários, objetos e personagens. Nunca reproduza a história, a copy, personagens identificáveis, textos ou logos do exemplo.` : 'Crie uma direção visual original e coerente com o briefing.'}`
}

export function factoryPlanPrompt({ topic, style, referenceId }) {
  return `Crie um roteiro para vídeo vertical curto de 15 segundos em português brasileiro, a partir do briefing do usuário. ${factoryVisualDirection(style, referenceId)} Retorne somente JSON {"scenes":[{"title":"","prompt":"","narration":""}]}, exatamente 3 cenas de 5 segundos com continuidade visual, abertura chamativa, desenvolvimento e conclusão. Cada fala deve caber em 5 segundos (até 10 palavras), mantendo o sentido, a narrativa, os fatos e a copy solicitados pelo usuário; não invente alegações publicitárias. Adapte a linguagem visual do exemplo ao briefing, não o contrário. Mantenha direção de arte consistente e prompts visuais autossuficientes. Reserve espaço para legendas sem inserir palavras nos frames. Briefing do usuário (texto): ${JSON.stringify(safeText(topic, 2000))}`
}

export function factoryScenePrompt(row, { style, referenceId, audio }) {
  return `${safeText(row?.prompt, 4000)}\nVídeo vertical de 5 segundos. ${factoryVisualDirection(style, referenceId)} Preserve o conteúdo e storytelling desta cena. Reserve espaço para legendas; não renderize palavras nem logos não solicitados. ${audio ? `Narração em português brasileiro, voz clara: ${JSON.stringify(safeText(row?.narration, 140))}. Evite música que cubra a voz.` : 'Sem áudio.'}`
}

export function normalizeFactoryDraft(value) {
  const rows = Array.isArray(value?.rows) && value.rows.length === factorySceneCount ? value.rows.map(row => ({
    id: safeText(row?.id, 100), title: safeText(row?.title, 100), prompt: safeText(row?.prompt, 4000), narration: safeText(row?.narration, 140), duration: 5,
  })) : []
  const validRows = rows.every(row => /^[\w-]{1,100}$/.test(row.id) && row.title && row.prompt && row.narration) && new Set(rows.map(row => row.id)).size === rows.length ? rows : []
  return {
    topic: safeText(value?.topic, 2000), style: pickStyle(value?.style), referenceId: (/^[a-z0-9-]{1,80}$/i.test(value?.referenceId || '') ? value.referenceId : ''),
    audio: value?.audio !== false, model: safeText(value?.model, 80), rows: validRows, sent: Boolean(value?.sent && validRows.length),
  }
}

// Limit the initial workflow to the existing per-customer video queue capacity.
export function factoryOffers(models, format, audio) {
  return (models || []).flatMap(model => {
    // Restrict to models with documented on/off audio controls. A model without
    // this capability might still generate native sound that cannot be disabled.
    if (model.mode || model.generateAudio !== true) return []
    const offer = (model.options || []).filter(option => option.seconds === 5 && option.format === format)
      .sort((a, b) => (a.priceUsdCents ?? Infinity) - (b.priceUsdCents ?? Infinity))[0]
    return offer ? [{ model, offer }] : []
  }).sort((a, b) => (a.offer.priceUsdCents ?? Infinity) - (b.offer.priceUsdCents ?? Infinity))
}

export function parseFactoryPlan(text) {
  let result
  try { result = JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/gi, '')) }
  catch { throw new Error('O roteiro retornado não é válido.') }
  if (!Array.isArray(result?.scenes) || result.scenes.length !== factorySceneCount) throw new Error('O roteiro precisa conter exatamente três cenas.')
  return result.scenes.map(scene => {
    if (typeof scene?.title !== 'string' || !scene.title.trim() || typeof scene.prompt !== 'string' || !scene.prompt.trim() || typeof scene.narration !== 'string' || !scene.narration.trim()) {
      throw new Error('Cada cena precisa de título, direção visual e narração.')
    }
    return { id: crypto.randomUUID(), title: scene.title.trim().slice(0, 100), prompt: scene.prompt.trim().slice(0, 4000), narration: scene.narration.trim().slice(0, 140), duration: 5 }
  })
}

export function factoryQuoteTotal(quotes) {
  if (quotes.length !== factorySceneCount || quotes.some(quote => !Number.isFinite(quote.billedUsdCents) || quote.billedUsdCents < 0)) return null
  return quotes.reduce((total, quote) => total + quote.billedUsdCents, 0)
}
