// Compare initial per-second quotes using the same billing units as the wallet.
// Unknown rates remain at the end in either direction, never as zero-cost models.
export function videoModelRate(model, tokensPerUsd) {
  if (Number.isFinite(model?.estimatedAitoTokensPerSecond) && model.estimatedAitoTokensPerSecond > 0) return model.estimatedAitoTokensPerSecond
  if (!Number.isFinite(tokensPerUsd) || tokensPerUsd <= 0) return Infinity
  const rates = (model?.options || []).map(option => option.seconds > 0 && Number.isFinite(option.priceUsdCents) && option.priceUsdCents >= 0
    ? option.priceUsdCents * tokensPerUsd / (100 * option.seconds) : Infinity)
  return Math.min(Infinity, ...rates)
}
export function sortVideoModelsByPrice(models, tokensPerUsd, direction = 'asc') {
  return [...models].sort((a,b) => {
    const left = videoModelRate(a,tokensPerUsd), right = videoModelRate(b,tokensPerUsd)
    if (!Number.isFinite(left) || !Number.isFinite(right)) return Number(!Number.isFinite(left)) - Number(!Number.isFinite(right))
    return (direction === 'desc' ? right-left : left-right) || String(a.label || a.id).localeCompare(String(b.label || b.id), 'pt-BR')
  })
}
