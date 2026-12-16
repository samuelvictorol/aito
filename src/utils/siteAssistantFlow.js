export const assistantMenu = Object.freeze(['Criar com IA', 'Soluções WhatsApp', 'Planos e créditos', 'Projeto sob medida'])
const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const back = 'Voltar ao início'
const studioOptions = ['Criar vídeos', 'Criar imagens', 'Abrir o Chat', 'Como usar AitoTokens?']
const zapOptions = ['Criar um chatbot', 'Enviar campanhas', 'Instalar o AitoZap', 'Ver planos do AitoZap']
const labOptions = ['Testar no celular', 'Instalar o Notification Lab', 'Salvar template de teste', 'Campanhas no WhatsApp']
const link = (label, url) => ({ label, url })
const zap = link('Conhecer o AitoZap', '/whatsapp-solucoes')
const tokens = link('Ver pacotes de AitoTokens', '/aitotokens')
const services = link('Ver todos os serviços', '/links-servicos')

export function assistantEntry(pagePath) {
  if (pagePath === '/whatsapp-solucoes') return {
    text: 'Oi! Posso explicar como testar o AitoZap, ativar sua licença ou escolher entre chatbot e campanhas.',
    topic: 'AitoZap', suggestions: [...zapOptions, 'Como testar o AitoZap?']
  }
  if (['/generate-notifications', '/gn'].includes(pagePath)) return {
    text: 'Quer testar um alerta neste aparelho ou automatizar avisos para seus clientes?',
    topic: 'Notification Lab', suggestions: labOptions
  }
  return { text: 'Oi! Posso ajudar a escolher uma ferramenta ou tirar uma dúvida. O que você quer fazer?', topic: '', suggestions: assistantMenu }
}

// Only a public topic label is shared in the WhatsApp draft, never the visitor's form or chat text.
export function assistantCommercialUrl(topic = '') {
  const subject = topic ? ' Tenho interesse em ' + topic + '.' : ' Gostaria de falar com a equipe.'
  return 'https://wa.me/5561982637685?text=' + encodeURIComponent('Olá! Vim pelo Assistente AITO.' + subject)
}

export function guidedAssistantReply(message, previousTopic = '', pagePath = '') {
  const text = normalize(message)
  const answer = (topic, reply, destination = null, options = []) => ({
    topic, text: reply, link: destination, suggestions: options.length ? [...options, back] : [...assistantMenu]
  })
  const wantsPrice = /preco|valor|quanto custa|quanto pago|planos?\b|credito|orcamento|mensalidade/.test(text)
  const zapTopic = /aitozap|whats|\bwpp\b|chatbot|botbuilder|dispar|campanha|api oficial/.test(text)
  const zapContext = zapTopic || /AitoZap/.test(previousTopic)
  const labContext = previousTopic === 'Notification Lab' || /notification lab/.test(text)
  const installing = /instal|adicionar.*tela|baixar.*aito/.test(text)
  const studioTopic = /aito ?ia|estudio|videostudio|video|marketing|chat\b/.test(text)

  if (/^(voltar ao inicio|inicio|menu|oi|ola|bom dia|boa tarde|boa noite)[!.?]*$/.test(text))
    return assistantEntry(pagePath)
  if (/^(?:falar com a equipe|especialista|atendente|atendimento humano)|entrar em contato|quero (?:falar|conversar)|pedir (?:contato|um orcamento)/.test(text))
    return answer(previousTopic, 'Em “Pedir contato”, deixe seu nome, um meio de contato e o assunto. Se preferir, abra o WhatsApp para conversar diretamente com a equipe.')
  if (/^(?:planos e creditos|quanto custa|preco|valores|precos|planos)\??$/.test(text) && (!previousTopic || text === 'planos e creditos'))
    return answer('', 'O que você quer comparar? Para criar com IA, consulte os pacotes de créditos. O AitoZap tem planos de licença e projetos sob medida recebem uma proposta da equipe.', null, ['Como usar AitoTokens?', 'Ver planos do AitoZap', 'Projeto sob medida'])
  if (/codex|plugin/.test(text))
    return answer('AitoCodex', 'O plugin AitoCodex usa a carteira de AitoTokens para trabalhar com código e arquivos. Veja como instalar e conectar sua conta.', link('Conhecer o AitoCodex', '/aito-codex'), ['Como usar AitoTokens?'])
  if (installing && !zapTopic && (studioTopic || /Aito IA|vídeo com IA|marketing com IA/.test(previousTopic) && !/notification lab/.test(text)))
    return answer('Aito IA', 'Abra o Estúdio de Vídeo e escolha “Instalar Aito IA” se o navegador oferecer a opção. No iPhone, use Compartilhar no Safari e depois Adicionar à Tela de Início.', link('Abrir Estúdio de Vídeo', '/videostudio'), ['Criar vídeos', 'Como usar AitoTokens?'])
  if (labContext && !zapTopic && !studioTopic) {
    if (installing) return answer('Notification Lab', 'No iPhone, abra o gerador no Safari e toque em Compartilhar e Adicionar à Tela de Início. Abra o ícone do Notification Lab e permita os alertas. Nos demais dispositivos, procure a opção de instalação no navegador.', null, ['Testar no celular', 'Salvar template de teste'])
    if (/template|salvar|imagem/.test(text)) return answer('Notification Lab', 'Escolha “Salvar template” e um dos três espaços. Os modelos e as imagens do dispositivo ficam neste navegador. Limpar os dados do site pode apagá-los.', null, ['Testar no celular'])
    if (/alerta|testar|notificac|permitir|ativar|celular/.test(text) && !/clientes|empresa|automatiz/.test(text))
      return answer('Notification Lab', 'O teste vai só para este navegador. Toque em Ativar e permita as notificações. Escolha a espera, revise e confirme o envio. Minimize a tela para ver o alerta. Confira as permissões e o modo Foco se ele não aparecer.', null, ['Instalar o Notification Lab', 'Salvar template de teste'])
  }
  if (installing && !zapContext && !/windows|desktop|aitokey/.test(text))
    return answer('', 'Qual produto você quer instalar?', null, ['Instalar Aito IA', 'Instalar o AitoZap', 'Instalar AitoCodex'])
  if (/aitotoken|tokens?|recarga|recarregar|credito/.test(text) || (wantsPrice && !zapTopic && (studioTopic || /\bia\b|aitoia|video|imagem|marketing|chat\b/.test(normalize(previousTopic)))))
    return answer('AitoTokens', 'Os AitoTokens são créditos para usar o Chat, os estúdios e o AitoCodex. Nos estúdios, clique em “Consultar preço antes de gerar” para conferir o custo da sua criação. As dúvidas aqui no assistente são gratuitas.', tokens, ['Criar com IA', 'Ver planos do AitoZap'])
  if (zapContext && /teste|testar|gratis|experimentar/.test(text))
    return answer('teste do AitoZap', 'Novos clientes elegíveis sem licença ativa podem resgatar uma vez o teste de 7 dias em Meus produtos. O prazo começa no resgate. Para conhecer as telas antes de instalar, abra a demonstração.', link('Ver por dentro', '/whatsapp-solucoes/teste-gratis'), ['Instalar o AitoZap', 'Ver planos do AitoZap'])
  if (/instal|desktop|aitokey|codigo.fonte|executavel|qr.?code|colaborador|multiacesso|acess.*mesmo whatsapp/.test(text))
    return answer('instalação do AitoZap', 'O AitoZap Desktop funciona no Windows 10 e 11 de 64 bits. Ative a licença com a AitoKey ou com a conta Google da compra. O acesso é único no dispositivo. Para o chatbot, conecte o WhatsApp Web por QR Code.', zap, ['Criar um chatbot', 'Enviar campanhas'])
  if (wantsPrice && zapContext)
    return answer('planos do AitoZap', 'O AitoZap Desktop tem licença mensal, semestral ou anual. Confira os valores e as opções disponíveis na página do produto. Os recursos de IA usam os AitoTokens da licença.', link('Ver planos', '/whatsapp-solucoes#planos'), ['Instalar o AitoZap', 'Criar um chatbot'])
  if (/dispar|campanh|massa|notifica|api oficial|cloud api|template|telegram|gmail/.test(text))
    return answer('campanhas com o AitoZap', 'Para avisar clientes sobre pedidos ou enviar campanhas, escolha a API oficial do WhatsApp no AitoZap. Selecione os contatos autorizados, revise o modelo e programe o envio. Há também canais de Gmail e Telegram.', zap, ['Criar um chatbot', 'Ver planos do AitoZap'])
  if (/chat.?bot|\bbot\b|botbuilder|fluxo|atendimento|responder.*whats/.test(text))
    return answer('chatbot do AitoZap', 'Para responder quem chega pelo WhatsApp, desenhe uma conversa no editor visual do AitoZap. Experimente um menu com pedidos e dúvidas frequentes. Você pode simular o caminho antes de ativar.', link('Experimentar o editor', '/whatsapp-solucoes/teste-gratis'), ['Enviar campanhas', 'Instalar o AitoZap', 'Ver planos do AitoZap'])
  if (zapTopic || (zapContext && /^\d+/.test(text)))
    return answer('AitoZap', 'Quer responder clientes ou enviar avisos? O AitoZap reúne o chatbot conectado ao WhatsApp Web e as campanhas pela API oficial da Meta. Você pode testar os fluxos antes de escolher.', zap, zapOptions)
  if (/reels?|figurinhas?|giphy/.test(text))
    return answer('ferramentas de vídeo', 'Em Ferramentas, cole o link de um Reel para baixar e recortar o vídeo. Você também pode criar figurinhas para o WhatsApp.', link('Abrir Ferramentas', '/videostudio?tab=ferramentas'), ['Criar vídeos', 'Criar imagens'])
  if (/video|cena|roteiro|storyboard|locucao/.test(text))
    return answer('vídeo com IA', 'No Estúdio de Vídeo, descreva a primeira cena ou use uma referência. Escolha o modelo, consulte o preço e gere o vídeo. No Vídeo Master você pode juntar as cenas e adicionar locução.', link('Abrir Estúdio de Vídeo', '/videostudio'), ['Criar imagens', 'Como usar AitoTokens?'])
  if (/image[mn]|marketing|anuncio|criativo|banner|stories|foto|feed|post\b/.test(text))
    return answer('marketing com IA', 'No Estúdio de Marketing, escolha o formato de um post, story ou banner. Descreva o produto e inclua o logo e as referências da sua marca para orientar a criação.', link('Abrir Estúdio de Marketing', '/marketing-studio'), ['Criar vídeos', 'Como usar AitoTokens?'])
  if (/chat\b|analisar|documento|pdf/.test(text))
    return answer('Chat Aito IA', 'O Chat Aito IA ajuda a escrever, revisar e analisar documentos. Experimente anexar um arquivo e pedir um resumo com os pontos mais importantes.', link('Abrir Chat Aito IA', '/chat'), ['Criar vídeos', 'Como usar AitoTokens?'])
  if (/sistema|projeto|sob medida|automat|automac|integra|api\b|crm|site\b|aplicativo|orcamento/.test(text))
    return answer('projeto sob medida', 'A equipe cria sistemas e conecta ferramentas como CRM e lojas virtuais. Em “Pedir contato”, conte qual tarefa toma mais tempo hoje e quais sistemas você já usa. Isso ajuda a definir uma primeira entrega.', link('Ver projetos e equipe', '/sobre'), ['Soluções WhatsApp', 'Criar com IA'])
  if (/\bia\b|aitoia|inteligencia artificial/.test(text))
    return answer('Aito IA', 'Comece com um roteiro no Chat, transforme a ideia em cenas no Estúdio de Vídeo ou prepare uma campanha visual no Estúdio de Marketing. Por onde vamos começar?', null, studioOptions)
  if (/ajuda|suporte|conta|login|senha/.test(text))
    return answer('suporte da Aito', 'Veja os guias da Aito ou entre na sua conta para abrir um chamado. Se precisar de ajuda para entrar, peça contato por aqui. Guarde suas senhas e chaves de acesso em segurança.', link('Abrir ajuda', '/ajuda'))
  if (/quem (sao|somos)|sobre a aito|desenvolvedores/.test(text))
    return answer('AitoSoftwares', 'Conheça os desenvolvedores, veja projetos que já entregamos e converse com a equipe sobre o seu negócio.', link('Conhecer a equipe', '/sobre'))
  if (/servicos|atalhos|produtos/.test(text))
    return answer('', 'Veja os atalhos para os nossos produtos, ferramentas e serviços.', services)
  return answer(previousTopic, 'Ainda não tenho uma resposta pronta para essa pergunta. Escolha um assunto ou peça contato para que a equipe possa ajudar.', services)
}
