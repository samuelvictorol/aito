import { marketingReferences, marketingReferencePrompt } from '../data/marketingReferences.js'
import { studioStyles } from '../data/studioStyleReferences.js'

export const libraryReferenceType = 'Referências'

export function libraryReferenceMetadata(collection, id, medium = 'image') {
  const item = (collection === 'style' ? studioStyles : collection === 'marketing' ? marketingReferences : []).find(row => row.id === id)
  if (!item) throw Error('Referência indisponível.')
  return {
    title: item.label,
    prompt: collection === 'style' ? item[medium === 'scene' ? 'scenePrompt' : 'imagePrompt'] : marketingReferencePrompt(item),
    source: collection === 'style' ? '/marketing-estilos/' + item.id + '.webp' : '/marketing-referencias/' + item.id + '.webp',
  }
}

export async function loadLibraryReference(collection, id, { medium, fetchAsset = globalThis.fetch } = {}) {
  const metadata = libraryReferenceMetadata(collection, id, medium)
  const response = await fetchAsset(metadata.source)
  if (!response.ok) throw Error('Não foi possível carregar a imagem de referência.')
  const blob = await response.blob()
  if (blob.size < 12 || blob.size > 786432) throw Error('A imagem de referência não está disponível em um formato compatível.')
  // Reject the SPA fallback and corrupt files, irrespective of the server's MIME header.
  const bytes = new Uint8Array(await blob.slice(0, 12).arrayBuffer())
  if (String.fromCharCode(...bytes.slice(0, 4)) !== 'RIFF' || String.fromCharCode(...bytes.slice(8, 12)) !== 'WEBP') {
    throw Error('Não foi possível validar a imagem de referência.')
  }
  return { ...metadata, file: new File([blob], id + '.webp', { type: 'image/webp' }) }
}
