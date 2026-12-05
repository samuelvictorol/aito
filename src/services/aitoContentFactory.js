export const factorySceneCount = 3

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
