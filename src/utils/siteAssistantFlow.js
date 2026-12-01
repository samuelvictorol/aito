export const assistantMenu = Object.freeze(['Criação, migração ou integração de Sistemas', 'Soluções para WhatsApp', 'I.A e Automações', 'Atendimento Humanizado']);
const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const plans = ['Comprar executável Desktop', 'Conhecer o BotBuilder', 'Conhecer a API oficial'];
const productLink = { label: 'Conhecer o Desktop AitoIA + Kit AitoNotify e WhatsApp Bot Builder', url: '/whatsapp-solucoes' };
export function assistantCommercialUrl(history = [], message = '', flow = '') {
  const entries = history.filter(entry => entry?.from === 'user' && typeof entry.text === 'string').map(entry => entry.text.slice(0, 1200));
  if (message && entries.at(-1) !== message) entries.push(message.slice(0, 1200));
  const summary = entries.slice(-5).join('\n').slice(0, 1200);
  return 'https://wa.me/5561982637685?text=' + encodeURIComponent('Olá! Vim pelo Assistente AITO.\nFluxo: ' + (flow || 'Atendimento AitoIA + Kit AitoNotify e WhatsApp Bot Builder') + '.' + (summary ? '\nMeu contexto:\n' + summary : ''));
}
export function guidedAssistantReply(message, history = []) {
  const text = normalize(message);
  const reply = (ia_replies, link = productLink, suggestions = plans, topic = 'aitonotify') => ({ ia_replies, link, suggestions, topic });
  const handoff = flow => reply(['A equipe AITO pode avaliar implantação, personalização e integrações como serviço separado. Consulte os planos do Desktop na página do produto.', 'O botão abre um rascunho no WhatsApp para você revisar e enviar.'],{label:'Conversar com a AITO',url:assistantCommercialUrl(history,message,flow)},['Voltar ao início'],'handoff');
  if (/^(voltar ao inicio|quero entender as solucoes|quero continuar tirando duvidas)$/.test(text)) return reply(['Qual destas opções ajuda mais sua empresa agora?'],null,[...assistantMenu],'menu');
  if (/atendimento humanizado|^(especialista|atendente|humano)$/.test(text)) return handoff('Atendimento humanizado');
  if (text===normalize(assistantMenu[0])) return reply(['Criamos e evoluímos sistemas, migramos aplicações e conectamos ferramentas por APIs e webhooks. Entendemos seu processo e definimos as entregas por etapas.','Você quer criar, migrar ou integrar um sistema?'],null,['Criar um sistema','Migrar meu sistema','Integrar meus sistemas','Atendimento Humanizado'],'custom');
  if (text===normalize(assistantMenu[2])) return reply(['A AITO aplica IA e automações para responder dúvidas, organizar leads e consultar dados. O AitoIA + Kit AitoNotify e WhatsApp Bot Builder permite combinar fluxos, IA e equipe humana.','Qual rotina você quer melhorar?'],null,['IA no atendimento','Automatizar processos','Soluções para WhatsApp','Atendimento Humanizado'],'ai');
  if (/carrinho|combo|codigo.fonte|whitelabel|desktop|executavel|instalador|sqlite|ngrok|comprar pelo site/.test(text)) return reply(['O Desktop é o aplicativo pronto para Windows 10 e 11 de 64 bits. Escolha uma licença mensal, semestral ou anual. O agente do aplicativo e os fluxos com IA do BotBuilder usam os AitoTokens dessa licença.','A configuração é guiada: armazenamento integrado sem Docker por padrão, com Docker Compose opcional. O computador precisa permanecer ligado para atender e executar tarefas. Ative WhatsApp da equipe na área do cliente para compartilhar as conversas sem ngrok.'],productLink,['Comprar executável Desktop','Como configurar os canais?'],'botbuilder');
  if (/qr code|colaborad|atendent|equipe|multiacess/.test(text)&&/acess|login|qr|compartilh|simultan|varios|varias|clon/.test(text)) return reply(['No AitoIA + Kit AitoNotify e WhatsApp Bot Builder, conecte o WhatsApp Web uma vez por QR Code na instalação. A equipe acessa o painel com login individual, identificação do responsável e assinatura opcional nas respostas.','Colaboradores podem assumir, transferir e finalizar conversas mantendo o histórico. Isso compartilha a mesma instalação; não cria licenças nem instalações adicionais. A capacidade depende da infraestrutura e do plano da instalação.'],productLink,plans,'botbuilder');
  if (/print|imagem do modelo|converter.*modelo|agente.*template/.test(text)) return reply(['A Aito I.A interpreta prints de modelos da Meta e prepara texto, idioma, variáveis e botões para cadastrar o template. Você revisa os dados e confirma a ação.','Ela também auxilia com fluxos, campanhas e configurações. No Desktop, os recursos de IA usam AitoTokens da licença. A aprovação Meta e a revisão humana continuam necessárias.']);
  if (/usar mensal|implantacao pela aito|comprar pelo whatsapp/.test(text)) return handoff('Implantação e orientação de compra');
  if (/^(solucoes para whatsapp|bot ou ia para whatsapp|comparar as solucoes para whatsapp|aitonotify|notify ?flow|quero conhecer o notify ?flow|quero combinar atendimento e campanhas)$/.test(text)) return reply(['O AitoIA + Kit AitoNotify e WhatsApp Bot Builder combina API oficial da Meta para notificações e campanhas com WhatsApp Web para fluxos, IA e atendimento humano. Gmail e Telegram também estão incluídos nas funcionalidades.','Escolha uma licença mensal, semestral ou anual para o aplicativo Desktop.']);
  if (/^(whatsapp botbuilder|wppbotbuilder|botbuilder|quero conhecer o (?:whatsapp )?botbuilder|conhecer o botbuilder)$/.test(text)) return reply(['No BotBuilder, desenhe mensagens, decisões e ações no editor visual, simule os caminhos e combine IA com atendimento humano. A conexão WhatsApp Web por QR Code é separada da Cloud API oficial.','Você pode usar o aplicativo Desktop pronto com licença mensal, semestral ou anual.'],productLink,plans,'botbuilder');
  if (/^(conhecer a api oficial|api oficial|conhecer notificacoes)$/.test(text)) return reply(['Prepare templates, contatos autorizados e agendamentos para disparos com WhatsApp Cloud oficial, Gmail e Telegram. Revise o conteúdo antes de confirmar a fila.','A API oficial segue os limites e as políticas da Meta. Não existe garantia absoluta de entrega ou ausência de bloqueio por conteúdos e comportamentos indevidos.']);
  if (/como integrar o (?:notify flow|aitonotify)/.test(text)) return reply(['APIs e webhooks permitem integrar contatos, notificações por eventos e autenticação por e-mail para aplicações autorizadas. Configure as integrações no painel do Desktop.','Qual sistema você quer conectar?']);
  return null;
}

export function waitForAssistantBubble(signal, text, index = 0) {
  const delay = index === 0 ? 1500 : Math.min(4500, Math.max(2200, text.length * 15))
  return new Promise((resolve, reject) => {
    const abort = () => { clearTimeout(timer); signal?.removeEventListener('abort', abort); reject(new Error('Resposta cancelada')) }
    const timer = setTimeout(() => { signal?.removeEventListener('abort', abort); resolve() }, delay)
    if (signal?.aborted) abort()
    else signal?.addEventListener('abort', abort, { once: true })
  })
}
