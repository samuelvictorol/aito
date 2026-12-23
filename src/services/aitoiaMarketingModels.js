const familyUse = {
  'muse-image-2.0': 'Meta · Ilustrações, fotos de produto e variações visuais em 1K ou 2K.',
  'marketing-studio-image': 'Peças publicitárias, campanhas e identidade visual.',
  'ads-studio': 'Criativos para anúncios, vitrines e campanhas.',
  'ai-influencer': 'Personagens e retratos para conteúdo de creators.',
  'ideogram-4.0': 'Composições gráficas, cartazes e lettering.',
  'recraft-4.1': 'Design visual, ilustração e elementos gráficos.',
  'soul-standard': 'Retratos, fotografia conceitual e identidade de marca.',
  'soul-2': 'Retratos e conceitos de imagem a partir do briefing ou da referência.',
  'z-image-turbo': 'Exploração rápida de conceitos a partir de texto.',
}

const knownPrice = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null

export function resolveMarketingModel(options, preference) {
  const available = options.filter(option => !option.disable)
  return available.find(option => option.id === preference) ||
    (preference === 'openai' && available.find(option => option.openai && option.default)) ||
    available.find(option => option.familyId === 'ads-studio') || available[0]
}

export function openaiMarketingModelOptions(catalog, formatId) {
  if (!catalog) return []
  const entries = catalog.openaiImageModels?.length ? catalog.openaiImageModels : [{
    id: 'openai', label: catalog.model || 'GPT Image', estimatedAitoTokensByFormat: catalog.openaiEstimatedAitoTokensByFormat,
  }]
  return entries.map(model => ({
    id: model.id,
    label: `OpenAI · ${model.label}`,
    description: model.description || 'Peças de marketing com instruções detalhadas, layout, textos e referências visuais.',
    estimatedAitoTokensPerImage: knownPrice(model.estimatedAitoTokensByFormat?.[formatId]),
    openai: true,
    default: model.id === 'openai' || model.id === catalog.model,
    disable: catalog.openaiAvailable === false,
  }))
}

export function marketingImageModelOptions(catalog, formatId) {
  if (!catalog) return []
  const models = (catalog?.imageModels || []).map(model => {
    const use = familyUse[model.familyId] || (model.id?.includes('/edit')
      ? 'Edite imagens mantendo os elementos visuais de referência.'
      : 'Gere conceitos visuais a partir de uma descrição.')
    const references = model.minReferences > 0 ? `Requer ${model.minReferences} ou mais referências.`
      : model.maxReferences > 0 ? `Até ${model.maxReferences} referências.` : 'Geração a partir de texto.'
    return { id: model.id, familyId: model.familyId, label: `${model.familyLabel} · ${model.label}`, description: `${use} ${references}`,
      estimatedAitoTokensPerImage: knownPrice(model.estimatedAitoTokensPerImage) }
  })
  return [...openaiMarketingModelOptions(catalog, formatId), ...models].sort((a, b) => Number(Boolean(a.disable)) - Number(Boolean(b.disable)) ||
    (a.estimatedAitoTokensPerImage ?? Infinity) - (b.estimatedAitoTokensPerImage ?? Infinity) ||
    a.label.localeCompare(b.label, 'pt-BR'))
}
