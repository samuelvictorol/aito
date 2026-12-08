// Empty categories are part of the project UI, not fabricated selected media.
export const marketingComponentGroups = Object.freeze([
  { name: 'Logo', singular: 'logo', icon: 'mdi-shape-outline', description: 'Variações da marca, versão clara, escura ou símbolo.', example: 'Ex. Logo principal', textLabel: 'Orientações de uso', textPlaceholder: 'Ex. não distorcer, preserve a margem de segurança.' },
  { name: 'Produto', singular: 'produto', icon: 'mdi-package-variant-closed', description: 'Fotos, nome, embalagem e detalhes do que você vende.', example: 'Ex. Coleção de verão', textLabel: 'Descrição do produto', textPlaceholder: 'Ex. nome, características, materiais e benefícios.' },
  { name: 'Serviço', singular: 'serviço', icon: 'mdi-hand-heart-outline', description: 'Benefícios, ofertas e imagens de serviços.', example: 'Ex. Consultoria de identidade visual', textLabel: 'Descrição do serviço', textPlaceholder: 'Ex. público, diferenciais, entregáveis e condições.' },
  { name: 'Tipografia', singular: 'tipografia', icon: 'mdi-format-text-variant', description: 'Nomes de fontes, estilos e imagens de referência.', example: 'Ex. Tipografia de títulos', textLabel: 'Fontes e orientações tipográficas', textPlaceholder: 'Ex. Montserrat Bold para títulos e Inter Regular para textos.' },
])

export function isMarketingProjectComponent(type, customTypes = []) {
  return customTypes.includes(type) || marketingComponentGroups.some(group => group.name === type)
}

export function marketingComponentType(type, customTypes = []) {
  return isMarketingProjectComponent(type, customTypes) || ['Referências', 'Sons'].includes(type) ? type : 'Marca'
}

export function marketingCustomTypes(names) {
  const reserved = ['Marca', 'Componentes de marca', 'Referências', 'Sons', ...marketingComponentGroups.map(group => group.name)]
  const result = []
  for (const value of Array.isArray(names) ? names : []) {
    const name = typeof value === 'string' ? value.trim() : ''
    if (!name || name.length > 32 || reserved.some(entry => entry.localeCompare(name, 'pt-BR', { sensitivity: 'base' }) === 0)) continue
    reserved.push(name)
    result.push(name)
    if (result.length === 20) break
  }
  return result
}
