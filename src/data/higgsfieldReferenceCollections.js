// Public destinations verified against Higgsfield's own navigation and Help Center.
// This directory is intentionally not a mirror, ranking, or feed of user publications.
export const higgsfieldReferenceCategories = [
  { id: 'all', label: 'Tudo' },
  { id: 'community', label: 'Comunidade' },
  { id: 'motion', label: 'Movimento e personagens' },
  { id: 'formats', label: 'Formatos e efeitos' },
]

export const higgsfieldReferenceCollections = [
  {
    id: 'trending', category: 'community', title: 'Trending',
    description: 'Descubra os vídeos e formatos destacados no momento, na página inicial oficial.',
    url: 'https://higgsfield.ai/', icon: 'mdi-fire', tone: 'amber', label: 'Página inicial',
    keywords: 'em alta viral tendências explore novidades popular comunidade vídeos',
  },
  {
    id: 'community', category: 'community', title: 'Community',
    description: 'Explore trabalhos publicados pelos criadores e seleções da equipe Higgsfield.',
    url: 'https://higgsfield.ai/community', icon: 'mdi-account-group-outline', tone: 'teal', label: 'Comunidade',
    keywords: 'inspiração criadores artistas projetos seguidores comunidade novidades',
  },
  {
    id: 'projects', category: 'community', title: 'Open Projects',
    description: 'Veja filmes e projetos abertos com busca e filtros no site oficial.',
    url: 'https://higgsfield.ai/community/projects', icon: 'mdi-movie-open-outline', tone: 'violet', label: 'Projetos',
    keywords: 'filmes curtas narrativas cinema projetos abertura história longa metragem animação',
  },
  {
    id: 'shots', category: 'community', title: 'Shots',
    description: 'Encontre cenas e gerações publicadas por criadores, com referências visuais variadas.',
    url: 'https://higgsfield.ai/community/generations', icon: 'mdi-image-multiple-outline', tone: 'blue', label: 'Imagens e clipes',
    keywords: 'shots clipes cenas individuais imagens vídeos animações nova geração inspiração',
  },
  {
    id: 'genjutsu', category: 'motion', title: 'Genjutsu · Motion Library',
    description: 'Biblioteca de movimentos e formatos para trocar personagens, objetos e estilos.',
    url: 'https://higgsfield.ai/ai/video?model=genjutsu', icon: 'mdi-motion-play-outline', tone: 'violet', label: 'Transferência de movimento',
    keywords: 'dança movimento personagem pessoas individual casal família amigos troca objetos motion transfer action genjutsu',
    creation: true,
  },
  {
    id: 'isekai', category: 'motion', title: 'Isekai',
    description: 'Explore a ferramenta de animação e transformação de personagens da Higgsfield.',
    url: 'https://higgsfield.ai/ai/video?model=isekai', icon: 'mdi-animation-play-outline', tone: 'pink', label: 'Animação',
    keywords: 'isekai desenho anime animado personagem cena animação fantasia',
    creation: true,
  },
  {
    id: 'viral', category: 'formats', title: 'Viral Effects',
    description: 'Descubra efeitos criativos, transições e formatos para redes sociais.',
    url: 'https://higgsfield.ai/viral', icon: 'mdi-auto-fix', tone: 'amber', label: 'Efeitos',
    keywords: 'viral efeitos zoom transição câmera transformação memes efeitos especiais reels',
  },
  {
    id: 'shorts', category: 'formats', title: 'Shorts Studio',
    description: 'Explore os formatos curtos e referências de criação para Reels, Shorts e TikTok.',
    url: 'https://higgsfield.ai/shorts-studio', icon: 'mdi-cellphone-play', tone: 'teal', label: 'Vídeos curtos',
    keywords: 'short shorts reels tiktok conteúdo formato vertical rede social canal conteúdo',
    creation: true,
  },
  {
    id: 'templates', category: 'formats', title: 'Trending Templates',
    description: 'Veja os modelos de efeitos e formatos criativos disponíveis no catálogo oficial.',
    url: 'https://higgsfield.ai/apps/trending-templates', icon: 'mdi-view-grid-outline', tone: 'blue', label: 'Modelos criativos',
    keywords: 'templates preset efeitos fotografia estilo criativo memes trends viral',
  },
  {
    id: 'contests', category: 'community', title: 'Contests',
    description: 'Conheça os desafios criativos e trabalhos premiados na comunidade.',
    url: 'https://higgsfield.ai/community/contests', icon: 'mdi-trophy-outline', tone: 'pink', label: 'Desafios criativos',
    keywords: 'concursos festival desafios premiados prêmios filmes competição comunidade',
  },
]

const normalized = value => String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

export function searchHiggsfieldReferenceCollections(query = '', category = 'all') {
  const terms = normalized(query).split(/\s+/).filter(Boolean)
  return higgsfieldReferenceCollections.filter(item => {
    const haystack = normalized(`${item.title} ${item.description} ${item.label} ${item.keywords}`)
    return (category === 'all' || item.category === category) && terms.every(term => haystack.includes(term))
  })
}

// The Studio applies its own browser/media decoder and project-budget validation afterwards.
export function validateHiggsfieldReferenceFile(file) {
  if (!file || typeof file.type !== 'string' || !file.type.startsWith('video/')) return 'Escolha um arquivo de vídeo válido.'
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > 60 * 1024 * 1024) return 'Escolha um vídeo de até 60 MB.'
  return ''
}
