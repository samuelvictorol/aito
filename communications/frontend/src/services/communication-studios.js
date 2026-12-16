import { isAitoZapAdminPreview } from './embedded-host.js'
import { isPrototypePath } from './prototype-mode.js'

export const NOTIFICATION_STUDIO = '/agent-ai/campaigns'
export const CHATBOT_STUDIO = '/agent-ai/chatbot'

export const chatbotTabs = [
  { path: '/flows', key: 'flows', icon: 'account_tree', label: 'Fluxos e simulador' },
  { path: '', key: 'conversations', icon: 'forum', label: 'Conversas' },
  { path: '/connection', key: 'connection', icon: 'qr_code_2', label: 'Conexão' },
  { path: '/flows', key: 'manage-flows', icon: 'list_alt', label: 'Gerenciar fluxos' },
  { path: '/native-flows', key: 'native-flows', icon: 'terminal', label: 'Comandos nativos' },
  { path: '/contacts', key: 'contacts', icon: 'contacts', label: 'Contatos e grupos' },
  { path: '/catalog', key: 'catalog', icon: 'storefront', label: 'Catálogo e pedidos' },
  { path: '/files', key: 'files', icon: 'perm_media', label: 'Arquivos' },
  { path: '/integrations', key: 'integrations', icon: 'hub', label: 'Integrações' },
  { path: '/logs', key: 'logs', icon: 'monitor_heart', label: 'Monitoramento' },
  { path: '/settings', key: 'settings', icon: 'tune', label: 'Configurações' },
  { path: '/colaboradores', key: 'team', icon: 'support_agent', label: 'Equipe' },
]

export function usesCommunicationStudios() {
  return isAitoZapAdminPreview() || isPrototypePath(globalThis.location?.pathname)
}

// Keep existing links (including inbox alerts and flow links) shareable.
export function communicationStudioTarget(path, query = {}, hash = '') {
  if (path === '/whatsapp-cloud') {
    const tab = ['conversations', 'webhook'].includes(query.tab) ? query.tab : query.tab === 'broadcast' ? 'official' : 'conversations'
    return { path: NOTIFICATION_STUDIO, query: { ...query, tab }, hash }
  }
  if (path !== '/whatsapp-web' && !path.startsWith('/whatsapp-web/')) return null
  const subpath = path.slice('/whatsapp-web'.length).replace(/\/$/, '')
  const item = chatbotTabs.find(entry => entry.path === (subpath === '/chats' ? '' : subpath))
  const flow = /^\/flows\/([^/]+)$/.exec(subpath)?.[1]
  if (!item && !flow) return null
  const tab = subpath === '/flows' ? 'manage-flows' : item?.key || 'flows'
  return { path: CHATBOT_STUDIO, query: { ...query, tab, ...(flow && { flow }) }, hash }
}
