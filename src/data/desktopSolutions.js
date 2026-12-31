export const desktopSolutions = {
  intro: 'Criador de Chatbots e Disparador de Notificações em Massa para WhatsApp, Gmail e Telegram.',
  notifications: {
    title: 'Envie seus avisos de um só lugar.',
    summary: 'O AitoZap reúne campanhas, confirmações e lembretes na API oficial do WhatsApp, no Gmail e no Telegram.',
    features: [
      { icon: 'mdi-whatsapp', title: 'Disparos pelo WhatsApp oficial', text: 'Use a API oficial da Meta para enviar avisos em escala com modelos aprovados e destinatários que autorizaram o contato.' },
      { icon: 'mdi-email-multiple-outline', title: 'E-mail e Telegram no mesmo envio', text: 'Use um texto próprio para cada canal. Envie e-mails pelo Gmail e avisos pelo bot do Telegram.' },
      { icon: 'mdi-calendar-clock', title: 'Programação e recorrência', text: 'Marque o horário do próximo envio ou configure lembretes que se repetem.' },
      { icon: 'mdi-account-check-outline', title: 'Público e consentimento', text: 'Organize contatos em grupos, convide novos destinatários e acompanhe as permissões.' },
      { icon: 'mdi-file-document-outline', title: 'Modelos que poupam retrabalho', text: 'Reaproveite mensagens com campos para nome, data ou pedido e confira a prévia de cada canal.' },
      { icon: 'mdi-chart-timeline-variant', title: 'Status de entrega por contato', text: 'Veja o que saiu, o que ainda está na fila e onde ocorreu uma falha.' },
    ],
  },
  bot: {
    title: 'Tire as perguntas repetidas da fila.',
    summary: 'Monte o fluxo que conduz a conversa até o pedido, o agendamento ou a hora de chamar alguém da equipe.',
    features: [
      { icon: 'mdi-sitemap-outline', title: 'Fluxograma que vira bot', text: 'Ligue mensagens, escolhas e ações no editor visual. Importe fluxos e teste cada caminho no simulador antes de ativar.' },
      { icon: 'mdi-robot-outline', title: 'IA no atendimento', text: 'Conecte sua chave de IA para o bot responder com contexto e encaminhar a conversa quando precisar de uma pessoa.' },
      { icon: 'mdi-storefront-outline', title: 'Catálogo, pedidos e pagamentos', text: 'Mostre produtos, organize pedidos e gere links de pagamento com a integração configurada.' },
      { icon: 'mdi-qrcode', title: 'Conexão por QR Code', text: 'Conecte uma sessão do WhatsApp Web no computador e acompanhe as conversas pelo administrador do Desktop.' },
      { icon: 'mdi-message-reply-text-outline', title: 'Triagem, arquivos e atendimento humano', text: 'Organize conversas, compartilhe anexos e defina quem assume o atendimento.' },
      { icon: 'mdi-palette-outline', title: 'Painel com sua marca', text: 'Personalize a identidade do painel e configure as ferramentas no aplicativo.' },
    ],
  },
  telegram: {
    title: 'Organize o atendimento com menus no Telegram.',
    summary: 'Conecte um bot, crie escolhas e submenus e guie cada conversa a partir do comando /start.',
    features: [
      { icon: 'mdi-sitemap-outline', title: 'Editor visual de menus e submenus', text: 'Monte etapas com botões de resposta e caminhos de volta ao menu principal.' },
      { icon: 'mdi-robot-outline', title: 'Conexão com o bot do Telegram', text: 'Use o token do bot criado no BotFather para configurar a integração no painel.' },
      { icon: 'mdi-gesture-tap', title: 'Atalhos e escolhas guiadas', text: 'Apresente ações no menu inicial. Use os botões para levar o visitante ao assunto certo sem depender de texto livre.' },
    ],
  },
  agent: {
    title: 'Agente especializado em campanhas e atendimento.',
    summary: 'A AitoIA usa as ferramentas do AitoZap para preparar campanhas pelo WhatsApp oficial, Telegram e Gmail e montar o atendimento no WhatsApp Web. Revise as ações antes de autorizar a execução.',
    features: [
      { icon: 'mdi-bullhorn-outline', title: 'Disparos em massa', text: 'Prepare mensagens, modelos e públicos para WhatsApp pela API oficial da Meta, Gmail e Telegram. Confira a prévia de cada canal antes de programar.' },
      { icon: 'mdi-sitemap-outline', title: 'Fluxos no WhatsApp Web', text: 'Descreva como a conversa deve funcionar. A IA prepara os cards e conexões para o simulador do Bot Builder, que usa WhatsApp Web por QR Code, uma integração não oficial.' },
      { icon: 'mdi-magnify', title: 'Diagnóstico da operação', text: 'Consulte históricos e logs autorizados para identificar falhas de envio e configurações que precisam de atenção.' },
      { icon: 'mdi-shield-check-outline', title: 'Ações com revisão', text: 'As ações seguem as permissões da conta. A IA mostra o que será alterado para você aprovar.' },
    ],
  },
}

export const desktopSolutionsFaq = [
  { question: 'Qual é a diferença entre WhatsApp oficial e WhatsApp Web?', answer: 'A API oficial da Meta é usada para notificações, modelos aprovados e conversas no canal oficial. A conexão por QR Code do BotBuilder usa o WhatsApp Web, em uma modalidade não oficial voltada à conversa e aos bots.' },
  { question: 'O que os planos do AitoZap incluem?', answer: 'Os planos de 1, 6 e 12 meses incluem o aplicativo Windows com AitoIA, campanhas e editor de chatbots. O assistente e os fluxos com IA usam AitoTokens vinculados à licença. Tarifas da Meta e serviços externos seguem as condições de cada provedor.' },
  { question: 'Como funcionam os 7 dias grátis?', answer: 'Crie e confirme sua primeira conta e abra Meus produtos para resgatar o teste. Os 7 dias começam no resgate. A oferta é única para novos clientes elegíveis sem licença ativa, com acesso aos módulos do Desktop e sem cartão.' },
  { question: 'Posso renovar antes de vencer?', answer: 'Sim. Com a licença ativa, o prazo comprado é somado à data de vencimento. Se já venceu, o novo prazo começa quando o pagamento é confirmado.' },
  { question: 'Como controlo os envios em massa?', answer: 'Selecione contatos autorizados, revise os modelos e acompanhe o resultado por canal. A API oficial está sujeita às políticas, à qualidade e aos limites da conta Meta.' },
  { question: 'Quem pode gerenciar o atendimento?', answer: 'O administrador da instalação gerencia o atendimento pelo aplicativo Desktop. O computador precisa permanecer ligado e com o aplicativo em execução.' },
]

const canonical = 'https://aitoia.app/whatsapp-solucoes'
const title = 'AitoZap para WhatsApp com IA | AitoSoftwares'
const description = 'Prepare campanhas e chatbots com AitoIA, gerencie conversas do WhatsApp Web e envie notificações pelo WhatsApp oficial, Gmail e Telegram. Experimente o AitoZap por 7 dias.'
const image = 'https://aitoia.app/whatsapp-solutions/product-kit.webp'

export function desktopSolutionsSeo(offer) {
  const plans = (offer?.desktopPlans || []).filter(plan => offer.available && plan.enabled && Number.isSafeInteger(plan.priceCents) && plan.priceCents > 0)
  const application = {
    '@context': 'https://schema.org', '@type': 'SoftwareApplication',
    name: 'AitoZap para Windows', url: canonical, image, description,
    operatingSystem: 'Windows 10 e Windows 11 (x64)', applicationCategory: 'BusinessApplication',
    publisher: { '@type': 'Organization', name: 'AitoSoftwares', url: 'https://aitoia.app/' },
    featureList: ['WhatsApp Cloud API oficial da Meta', 'WhatsApp Web com conexão por QR Code', 'Editor visual e simulador de chatbot', 'Notificações pelo Gmail e Telegram', 'Atendimento com logins individuais', 'Agentes de IA para campanhas, fluxos e diagnóstico'],
    ...(plans.length ? { offers: plans.map(plan => ({
      '@type': 'Offer', name: `Desktop · ${plan.label}`, url: `${canonical}#planos`,
      priceCurrency: 'BRL', price: (plan.priceCents / 100).toFixed(2), availability: 'https://schema.org/InStock',
    })) } : {}),
  }
  return {
    title,
    meta: {
      description: { name: 'description', content: description },
      robots: { name: 'robots', content: 'index,follow,max-image-preview:large' },
      ogTitle: { property: 'og:title', content: title },
      ogDescription: { property: 'og:description', content: description },
      ogUrl: { property: 'og:url', content: canonical },
      ogType: { property: 'og:type', content: 'website' },
      ogLocale: { property: 'og:locale', content: 'pt_BR' },
      ogImage: { property: 'og:image', content: image },
      twitterCard: { name: 'twitter:card', content: 'summary_large_image' },
    },
    link: { canonical: { rel: 'canonical', href: canonical } },
    script: { desktopApplication: { type: 'application/ld+json', innerHTML: JSON.stringify(application).replace(/</g, '\\u003c') } },
  }
}
