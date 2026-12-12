import { landingHeroVideo, botBuilderHeroVideo, desktopSolutionVideos } from './landingHeroVideo.js'

export const learnPreviewDefault = 'https://www.youtube.com/watch?v=ekZtwCJvH1g'
export const landingVideoDefaults = {
  'home-presentation': landingHeroVideo.src,
  'desktop-presentation': botBuilderHeroVideo.src,
  'desktop-notifications': desktopSolutionVideos.notifications.src,
  'desktop-botbuilder': desktopSolutionVideos.botBuilder.src,
  'desktop-installation': desktopSolutionVideos.installation.src,
  'aitolearn-preview': learnPreviewDefault,
}

export const landingVideoPages = [
  { title: 'AitoSoftwares', path: '/sobre', slots: [
    { id: 'home-presentation', section: 'Seu próximo passo começa com uma ideia', anchor: 'inicio' },
  ] },
  { title: 'AitoZap para Windows', path: '/whatsapp-solucoes', slots: [
    { id: 'desktop-presentation', section: 'Apresentação do AitoZap', anchor: 'apresentacao' },
    { id: 'desktop-notifications', section: 'Notificações com a API oficial', anchor: 'notificacoes' },
    { id: 'desktop-botbuilder', section: 'Conheça o WhatsApp Bot Builder', anchor: 'chatbots' },
    { id: 'desktop-installation', section: 'Passo a passo de instalação', anchor: 'instalacao' },
  ] },
  { title: 'AitoZap · Início', path: '/admin/comunicacao', slots: [
    { id: 'aitozap-home', section: 'Vídeo do banner inicial da AitoIA', anchor: 'apresentacao' },
  ] },
  { title: 'AitoTokens', path: '/aitotokens', slots: [
    { id: 'aitotokens-presentation', section: 'Um saldo para criar com IA', anchor: 'apresentacao' },
  ] },
  { title: 'Programa de Afiliados', path: '/afiliados', slots: [
    { id: 'affiliate-presentation', section: 'Conheça o programa Aito Afiliados', anchor: 'apresentacao' },
  ] },
  { title: 'Plugin AitoIA para Codex', path: '/aito-codex', slots: [
    { id: 'codex-presentation', section: 'Demonstração do AitoCodex · página e janelas do aplicativo', anchor: 'demonstracao' },
    { id: 'codex-installation', section: 'Instalação do plugin', anchor: 'instalacao' },
  ] },
  { title: 'AitoLearn', path: '/aitolearn', slots: [
    { id: 'aitolearn-preview', section: 'Aula demonstrativa · A plataforma', anchor: 'metodo' },
  ] },
  { title: 'Ajuda da Aito IA', path: '/ajuda', slots: [
    { id: 'help-overview', section: 'Apresentação dos guias', anchor: 'tutorial' },
  ] },
  { title: 'Ajuda · Chat Aito IA', path: '/ajuda/chat', slots: [
    { id: 'help-chat', section: 'Tutorial do Chat Aito IA', anchor: 'tutorial' },
  ] },
  { title: 'Ajuda · Estúdio de Vídeo', path: '/ajuda/video', slots: [
    { id: 'help-video', section: 'Como criar e refazer vídeos com IA', anchor: 'tutorial' },
  ] },
  { title: 'Ajuda · Estúdio de Marketing', path: '/ajuda/marketing', slots: [
    { id: 'help-marketing', section: 'Como criar posts, stories e capas de Reels com IA', anchor: 'tutorial' },
  ] },
]
