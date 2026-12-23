import { whatsappWebNavigation } from '../modules/whatsapp-web/navigation.js'
import { CHATBOT_STUDIO, NOTIFICATION_STUDIO } from './communication-studios.js'
import { desktopDemoSupports } from './prototype-mode.js'

export function createDesktopDemoNavigation() {
  const available = item => desktopDemoSupports(item.to)
  return createAppNavigation({ aitozapPreview: true })
    .filter(available)
    .map(item => {
      if (item.children) return { ...item, children: item.children.filter(available) }
      if (item.channelColor === 'cloud') return { ...item, label: 'WhatsApp API oficial', caption: 'Estúdio de Notificações' }
      if (item.to?.startsWith(CHATBOT_STUDIO)) return { ...item, caption: 'Estúdio de Chatbot' }
      return item
    })
}

// Shared ordering and grouping for the real panel and the public demonstration.
export function createAppNavigation({invitesAvailable=true,inviteAccessExplanation='',usefulLinks=[],channelEnabled=()=>true,creditsAvailable=false,aitozapPreview=false,centralized=aitozapPreview}={}) {
  const whatsappWebRoutes = [...whatsappWebNavigation, { path: '/colaboradores', label: 'Equipe de atendimento', icon: 'support_agent' }]
  return [
    ...(aitozapPreview ? [{ label: 'Início', icon: 'space_dashboard', to: '/', available: true }] : []),
    {key: 'home',label: aitozapPreview ? 'Central' : 'Início',icon: aitozapPreview ? 'dashboard_customize' : 'space_dashboard',children:[
      {label: 'Configurações',icon: 'settings',to: aitozapPreview ? '/settings' : '/',available:true},
      {label: 'Sistema',icon: 'dns',to: '/sistema',available:true},
      {label: 'Templates',icon: 'dashboard_customize',to: centralized ? NOTIFICATION_STUDIO + '?tab=library' : '/templates',available:true},
      {label: 'Notificações',icon: 'send',to: centralized ? NOTIFICATION_STUDIO : '/notifications',available:true},
      {label: 'Programações',icon: 'schedule_send',to: centralized ? NOTIFICATION_STUDIO + '?tab=schedule' : '/schedules',available:true},
      {label: 'Convites',icon: 'link',to: '/invites',available:invitesAvailable,unavailableMessage:inviteAccessExplanation,tooltip:invitesAvailable?'':inviteAccessExplanation},
    ]},
    {label: 'App de atendimento',caption: 'Acesso rápido aos chats',icon: 'smartphone',to: '/app-mobile',available:true},
    {label: 'Colaboradores',icon: 'support_agent',to: '/collaborators',available:true},
    {label: 'Contatos',caption: 'Pessoas e grupos',icon: 'group',to: '/contacts',available:true},
    {separator:true,label: 'Canais'},
    ...(centralized ? [
      {label: 'WhatsApp Web', caption: 'Estúdio de chatbot · QR Code', icon: 'mdi-whatsapp', to: CHATBOT_STUDIO + '?tab=conversations', available: true},
      {label: 'WhatsApp Cloud', channelColor: 'cloud', caption: 'Estúdio de notificações · API oficial', icon: 'cloud', to: NOTIFICATION_STUDIO + '?tab=conversations', available: true},
    ] : aitozapPreview ? [
      { key: 'whatsapp', label: 'WhatsApp Web', icon: 'mdi-whatsapp', children: whatsappWebRoutes.map(item => ({ ...item, to: `/whatsapp-web${item.path}`, available: true })) },
      { label: 'WhatsApp Cloud', channelColor: 'cloud', caption: 'API oficial da Meta', icon: 'cloud', to: '/whatsapp-cloud', available: true },
    ] : [{key: 'whatsapp',label: 'WhatsApp',icon: 'mdi-whatsapp',children:[
      {label: 'WhatsApp Cloud', channelColor: 'cloud',caption: 'API oficial da Meta',icon: 'cloud',to: '/whatsapp-cloud',available:true},
      {label: 'WhatsApp Web',caption: 'Aparelho conectado e atendimento',icon: 'qr_code_2',to: '/whatsapp-web',available:true},
    ]}]),
    {label: 'Telegram',icon: 'bi-telegram',to: '/telegram',available:channelEnabled('telegram'),channelColor:'telegram'},
    {label: 'Gmail',icon: 'mdi-gmail',to: '/email',available:channelEnabled('email'),channelColor:'gmail'},
    {separator:true,label: 'Úteis'},
    ...(creditsAvailable ? [{ label: 'Recarregar Créditos', icon: 'img:' + import.meta.env.BASE_URL + 'aitotokens.svg', trailingIcon: 'auto_awesome', to: '/aitotokens', available: true }] : []),
    {label: 'Ajuda',caption: 'Guias e primeiros passos',icon: 'help_center',to: '/help',available:true},
    ...usefulLinks,
    {key:'governance',label:'Governança',icon:'account_balance',children:[
      {label: 'Administradores',icon: 'admin_panel_settings',to: '/administrators',available:true},
      {label: 'Whitelabel',caption: 'Marca e aparência',icon: 'palette',to: '/whitelabel',available:true},
      {label: 'Backup e armazenamento',icon: 'backup',to: '/whitelabel#storage',available:true},
      {label: 'Integrações',icon: 'hub',to: '/integrations',available:true},
      {label: 'Termos e LGPD',icon: 'verified_user',to: '/terms',available:true},
      {label: 'Logins',caption: 'Acesso seguro dos contatos',icon: 'login',to: '/logins',available:true},
    ]},
  ]
}
