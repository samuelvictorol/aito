// Public, deterministic demo. No contact, payment, AI or messaging API is called.
export const simulatorFlows = Object.freeze([
  { id: 'dentist', label: 'Dentista', icon: 'mdi-tooth-outline', business: 'Clínica Sorriso', subtitle: 'Recepção virtual · demonstração', nodes: {
    start: { text: 'Olá! 👋 Sou a assistente da Clínica Sorriso. Vamos cuidar do seu sorriso? Escolha como posso ajudar.', options: [['Agendar consulta', 'appointment'], ['Ver tratamentos', 'treatments'], ['Falar com a equipe', 'human']] },
    appointment: { text: 'Claro! Qual período funciona melhor para você? Os horários abaixo são fictícios.', options: [['Manhã · 9h', 'confirm'], ['Tarde · 15h', 'confirm']] },
    confirm: { text: '🦷 Perfeito! Seu horário de demonstração foi reservado. Na sua operação, o fluxo pode enviar lembretes e encaminhar o atendimento à recepção.', end: true },
    treatments: { text: 'Temos avaliação, limpeza e clareamento. O bot apresenta suas opções, tira dúvidas e organiza o próximo passo.', options: [['Quero uma avaliação', 'appointment'], ['Falar com a equipe', 'human']] },
    human: { text: 'Sua conversa entrou na triagem da recepção. O administrador pode assumir o atendimento pelo Desktop com o histórico à vista.', end: true },
  } },
  { id: 'payment', label: 'Compra e pagamento', icon: 'mdi-credit-card-check-outline', business: 'Ateliê Aurora', subtitle: 'Pedido e pagamento · simulação', nodes: {
    start: { text: 'Olá! ✨ Bem-vindo ao Ateliê Aurora. Nosso kit presente está disponível por R$ 89,90. Quer conhecer ou simular uma compra?', options: [['Conhecer o kit', 'details'], ['Simular compra', 'checkout']] },
    details: { text: '🎁 O kit vem com uma caneca e um cartão personalizado. Neste exemplo, o bot apresenta o produto e conduz o pedido.', options: [['Quero esse kit', 'checkout'], ['Tirar uma dúvida', 'human']] },
    checkout: { text: '🛍️ Pedido fictício #1042 criado! Uma integração de pagamento pode gerar o checkout. Aqui não há cobrança nem checkout real.', payment: true, options: [['Simular pagamento aprovado', 'paid'], ['Simular pagamento recusado', 'declined']] },
    paid: { text: '✅ Pagamento de demonstração confirmado! Seu pedido foi encaminhado à equipe. Como foi essa experiência de compra?', options: [['Adorei! ⭐⭐⭐⭐⭐', 'feedback'], ['Quero falar com alguém', 'human']] },
    declined: { text: 'O pagamento de demonstração foi recusado. O fluxo pode oferecer uma nova tentativa ou chamar a equipe.', options: [['Tentar novamente', 'checkout'], ['Falar com a equipe', 'human']] },
    feedback: { text: '💚 Obrigado pelo feedback! Compra, confirmação e pós-venda podem fazer parte do mesmo fluxo. Nenhum pedido ou pagamento foi realizado.', end: true },
    human: { text: 'Tudo certo! A equipe recebe o contexto da compra e continua o atendimento pelo painel.', end: true },
  } },
  { id: 'catalog', label: 'Catálogo', icon: 'mdi-store-outline', business: 'Casa Botânica', subtitle: 'Catálogo virtual · demonstração', nodes: {
    start: { text: 'Olá! 🌿 Bem-vindo à Casa Botânica. Que tal encontrar um pouco de verde para o seu espaço? Escolha uma categoria do nosso catálogo fictício.', options: [['Plantas de interior', 'plants'], ['Vasos e acessórios', 'pots']] },
    plants: { text: 'Estas plantas gostam de luz indireta. Escolha uma para ver o próximo passo.', products: [{ emoji: '🌱', name: 'Jiboia', price: 'R$ 39,90' }, { emoji: '🪴', name: 'Zamioculca', price: 'R$ 69,90' }], options: [['Quero a Jiboia', 'order'], ['Quero a Zamioculca', 'order'], ['Ver vasos', 'pots']] },
    pots: { text: 'Um vaso novo muda o ambiente! Veja um exemplo de catálogo que pode ser organizado na sua operação.', products: [{ emoji: '🏺', name: 'Vaso Terracota', price: 'R$ 29,90' }, { emoji: '🧺', name: 'Cachepô Natural', price: 'R$ 49,90' }], options: [['Escolher um vaso', 'order'], ['Ver plantas', 'plants']] },
    order: { text: '🛒 Boa escolha! No seu fluxo, a seleção pode virar um pedido e seguir para pagamento ou atendimento humano. Aqui é só uma demonstração.', options: [['Simular pedido', 'finish'], ['Voltar ao catálogo', 'start']] },
    finish: { text: '🌿 Pedido fictício preparado! A equipe pode conferir os itens e continuar com você no mesmo histórico.', end: true },
  } },
])

export const telegramFlows = Object.freeze([
  { id: 'support', label: 'Suporte', icon: 'mdi-headset', business: 'Suporte Aito Demo', subtitle: 'Bot de suporte · demonstração', nodes: {
    start: { text: 'Olá! Escolha o que você quer fazer.', options: [['Acompanhar chamado', 'tickets'], ['Central de ajuda', 'help'], ['Falar com suporte', 'team']] },
    tickets: { text: 'Chamado fictício #2048: em análise pela equipe.', options: [['Ver próxima atualização', 'update'], ['Menu principal', 'start']] },
    update: { text: 'Neste exemplo, a próxima atualização está prevista para amanhã pela manhã.', options: [['Voltar aos chamados', 'tickets'], ['Menu principal', 'start']] },
    help: { text: 'Central de ajuda. Qual assunto você quer consultar?', options: [['Acesso à conta', 'access'], ['Horário do suporte', 'hours'], ['Menu principal', 'start']] },
    access: { text: 'Para recuperar o acesso, use a opção “Esqueci a senha” na tela de entrada.', options: [['Voltar à ajuda', 'help'], ['Falar com suporte', 'team']] },
    hours: { text: 'O horário de atendimento do cenário é das 9h às 18h, em dias úteis.', options: [['Voltar à ajuda', 'help'], ['Menu principal', 'start']] },
    team: { text: 'O chamado de demonstração foi encaminhado com o contexto da conversa.', end: true },
  } },
  { id: 'event', label: 'Eventos', icon: 'mdi-calendar-star', business: 'Agenda Oficina', subtitle: 'Bot de eventos · demonstração', nodes: {
    start: { text: 'Bem-vindo à Oficina Criativa. O que você gostaria de ver?', options: [['Ver programação', 'agenda'], ['Local do evento', 'location']] },
    agenda: { text: 'Escolha uma atividade para ver os detalhes.', options: [['Oficina da manhã', 'morning'], ['Palestra da tarde', 'afternoon'], ['Menu principal', 'start']] },
    morning: { text: 'A oficina de prototipagem começa às 9h neste cenário.', options: [['Simular inscrição', 'registered'], ['Voltar à programação', 'agenda']] },
    afternoon: { text: 'A palestra começa às 15h. Quer simular uma inscrição?', options: [['Simular inscrição', 'registered'], ['Voltar à programação', 'agenda']] },
    location: { text: 'O cenário usa um centro de eventos fictício. Confira as sessões disponíveis na programação.', options: [['Ver programação', 'agenda'], ['Menu principal', 'start']] },
    registered: { text: 'Inscrição fictícia registrada. No fluxo real, o bot pode exibir a confirmação e os próximos passos.', end: true },
  } },
  { id: 'orders', label: 'Pedidos', icon: 'mdi-package-variant-closed', business: 'Bot da Loja Alameda', subtitle: 'Bot de pedidos · demonstração', nodes: {
    start: { text: 'Olá! Quer consultar um pedido ou ver as opções de retirada?', options: [['Consultar pedido', 'orders'], ['Entrega e retirada', 'delivery']] },
    orders: { text: 'Pedido fictício #105: pronto para retirada. Escolha o que quer consultar.', options: [['Ver itens do pedido', 'items'], ['Entrega e retirada', 'delivery'], ['Menu principal', 'start']] },
    items: { text: 'O pedido de exemplo contém uma luminária e um cabo USB.', options: [['Voltar ao pedido', 'orders'], ['Menu principal', 'start']] },
    delivery: { text: 'Escolha uma opção de atendimento.', options: [['Retirada na loja', 'pickup'], ['Simular ajuda com entrega', 'team'], ['Menu principal', 'start']] },
    pickup: { text: 'A janela fictícia para retirada é das 10h às 17h.', options: [['Voltar à entrega', 'delivery'], ['Menu principal', 'start']] },
    team: { text: 'O bot incluiria os dados do pedido no encaminhamento à equipe. Você concluiu o cenário de exemplo.', end: true },
  } },
])

export function getSimulatorFlows(channel) {
  return channel === 'telegram' ? telegramFlows : simulatorFlows
}

export function getSimulatorFlow(id, channel) {
  const flows = getSimulatorFlows(channel)
  return flows.find(flow => flow.id === id) || flows[0]
}

export function simulatorReply(flowId, nodeId, input, channel) {
  const flow = getSimulatorFlow(flowId, channel)
  const node = flow.nodes[nodeId] || flow.nodes.start
  const text = String(input || '').trim().toLocaleLowerCase('pt-BR')
  if (['menu', 'início', 'inicio', 'recomeçar'].includes(text) || (channel === 'telegram' && text === '/start'))
    return { nodeId: 'start', node: flow.nodes.start }
  const index = /^\d+$/.test(text) ? Number(text) - 1 : -1
  const option = node.options?.find(([label]) => label.toLocaleLowerCase('pt-BR') === text) || node.options?.[index]
  const next = option?.[1]
  return next ? { nodeId: next, node: flow.nodes[next] } : { nodeId, node: { ...node, text: 'Nesta demonstração, use uma das opções abaixo ou digite o número dela. Digite “menu” para recomeçar. Não informe dados pessoais.' } }
}
