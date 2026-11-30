import { desktopSolutions, desktopSolutionsFaq, desktopSolutionsSeo } from './desktopSolutions.js'
import { institutionalFounders, institutionalServices } from './landingInstitutional.js'
import { notificationGeneratorSeo } from './notificationGeneratorSeo.js'
import { aitoLinks } from './aitoLinks.js'
import { helpFaq, helpIndex, helpTopics } from './aitoHelp.js'

export const siteOrigin = 'https://aitosoftwares.com'
const siteName = 'AitoSoftwares'
const socialImage = `${siteOrigin}/icons/aitoia-512.png`
const socialImageAlt = 'Robô da Aito IA em fundo verde escuro'

export const homeIntro = 'Converse com modelos GPT da OpenAI, analise arquivos e crie imagens no navegador. Pague pelo uso com AitoTokens, sem mensalidade.'
export const homeLinks = [
  { path: '/aitoia-video-studio', label: 'Estúdio de Vídeo com IA' },
  { path: '/aitoia-marketing-studio', label: 'Estúdio de Marketing' },
  { path: '/aitoia-codex', label: 'Aito Codex para Windows' },
  { path: '/whatsapp-solucoes', label: 'Soluções para WhatsApp' },
  { path: '/sobre', label: 'Desenvolvimento sob medida' },
]

const organization = {
  '@type': 'Organization', '@id': `${siteOrigin}/#organization`, name: siteName, alternateName: 'Aito Softwares', url: `${siteOrigin}/`,
  logo: `${siteOrigin}/aito-logo-restored.png`, sameAs: ['https://www.instagram.com/aitosoftwares/'],
}
const desktopSeo = desktopSolutionsSeo()

export const publicPages = {
  '/ajuda': {
    title: 'Ajuda Aito IA | Guias do Chat e dos Estúdios de Vídeo e Marketing',
    ...helpIndex,
    faq: helpFaq,
    links: [...helpTopics.map(topic => ({ path: `/ajuda/${topic.id}`, label: topic.heading })), { path: '/aitotokens', label: 'Recargas e saldo AitoTokens' }, { path: '/aitoia-codex', label: 'Aito Codex para Windows' }],
  },
  ...Object.fromEntries(helpTopics.map(topic => [`/ajuda/${topic.id}`, {
    title: `${topic.heading} | Guia Aito`, heading: topic.heading, description: topic.intro,
    images: [topic.screenshot], imageAlt: topic.alt,
    features: topic.sections.map(({ title, text }) => ({ title, text })),
    links: [{ path: topic.route, label: `Abrir ${topic.label}` }, { path: '/ajuda', label: 'Todos os guias da Aito IA' }],
  }])),
  '/': {
    title: 'Aito IA | Chat com modelos GPT sem assinatura',
    heading: 'Chat Aito IA',
    description: 'Use modelos GPT sem assinar o ChatGPT. No Chat Aito IA da AitoSoftwares, você analisa PDFs, cria imagens e paga pelo uso com créditos pré-pagos em reais.',
    intro: homeIntro,
    faq: [{
      question: 'Como usar modelos GPT sem assinar o ChatGPT?',
      answer: 'Entre com sua conta AitoSoftwares, escolha um modelo e envie sua pergunta ou arquivo. O chat usa o saldo da sua carteira AitoTokens, que você pode recarregar em reais. O ChatGPT é um serviço separado da OpenAI.',
    }],
    links: [...homeLinks, { path: '/aitotokens', label: 'Ver recargas de AitoTokens' }],
  },
  '/sobre': {
    title: 'Quem somos | AitoSoftwares, software sob medida e inteligência artificial',
    heading: 'Desenvolvimento de software sob medida na AitoSoftwares',
    description: 'Conheça a empresa que desenvolve a Aito IA e o AitoCodex. A AitoSoftwares cria sistemas sob medida e integra inteligência artificial, WhatsApp, CRM e ERP.',
    features: institutionalServices.map(({ title, text }) => ({ title, text })),
    sections: [{ title: 'Quem fundou a AitoSoftwares?', summary: 'Samuel Victor e Dion Vitor são os fundadores da empresa.',
      features: institutionalFounders.map(({ name, role }) => ({ title: name, text: role })) }],
    links: [
      { path: '/', label: 'Chat Aito IA' }, { path: '/aitoia-codex', label: 'Aito Codex para Windows' },
      { path: '/sobre#cases', label: 'Cases e produtos' }, { path: '/sobre#contato', label: 'Solicitar diagnóstico gratuito' },
    ],
  },
  '/whatsapp-solucoes': {
    title: desktopSeo.title,
    heading: 'Notificações e chatbots para WhatsApp no Desktop',
    description: desktopSeo.meta.description.content,
    intro: desktopSolutions.intro,
    sections: [desktopSolutions.notifications, desktopSolutions.bot, desktopSolutions.agent],
    faq: desktopSolutionsFaq,
    links: [{ path: '/whatsapp-solucoes-whitelabel', label: 'Versão Whitelabel com código-fonte' }],
  },
  '/whatsapp-solucoes-whitelabel': {
    title: 'Software Whitelabel para WhatsApp, Chatbot e Notificações | AitoSoftwares',
    heading: 'Soluções para WhatsApp Whitelabel',
    description: 'Adapte e hospede o código-fonte do Bot Builder e do AitoNotify com sua marca. Inclui fluxos, agentes de IA e notificações por WhatsApp, Telegram e e-mail.',
    links: [{ path: '/whatsapp-solucoes', label: 'Conhecer a versão Desktop para Windows' }],
  },
  '/aitoia-video-studio': {
    title: 'Estúdio de Vídeo Aito IA | Criar vídeos com Higgsfield',
    heading: 'Estúdio de Vídeo da Aito IA',
    description: 'Crie vídeos a partir de texto, refaça cenas, gere locução em português e monte o Vídeo Master no navegador. Consulte o custo de cada geração em AitoTokens.',
    features: [
      { title: 'Criação de cenas com IA', text: 'Use um prompt com referências de imagem ou vídeo, conforme o modelo.' },
      { title: 'Refazer vídeos', text: 'Divida o vídeo de referência em cenas para editar e regenerar trechos.' },
      { title: 'Composição por código', text: 'Use modelos de motion para renderizar cenas e adicionar ao vídeo master.' },
    ],
    links: [{ path: '/ajuda/video', label: 'Como criar e refazer vídeos com IA' }, { path: '/aitotokens', label: 'Como funcionam os AitoTokens' }],
  },
  '/aitoia-marketing-studio': {
    title: 'Estúdio de Marketing Aito IA | Criar posts e stories com IA',
    heading: 'Estúdio de Marketing da Aito IA',
    description: 'Crie posts para Instagram, stories, capas de Reels e banners com os modelos de imagem da OpenAI. Use o logo, a paleta de cores e as referências da sua marca.',
    links: [{ path: '/ajuda/marketing', label: 'Como criar peças para redes sociais com a sua marca' }, { path: '/aitoia-video-studio', label: 'Estúdio de Vídeo com IA' }, { path: '/aitotokens', label: 'Como funcionam os AitoTokens' }],
  },
  '/aitotokens': {
    title: 'AitoTokens | Créditos pré-pagos para usar IA sem mensalidade',
    heading: 'AitoTokens',
    description: 'Compare pacotes de AitoTokens com bônus e preço em reais. Use créditos pré-pagos no Chat Aito IA, nos estúdios de Vídeo e Marketing e no AitoCodex.',
    faq: [
      { question: 'Preciso de uma assinatura?', answer: 'A recarga é avulsa. Você usa os créditos disponíveis e escolhe quando comprar outro pacote. O pagamento não se repete automaticamente.' },
      { question: 'Quanto entra na minha carteira?', answer: 'Você recebe o total de AitoTokens indicado no pacote. Ele já soma os créditos da recarga e a parcela de bônus. O preço em reais considera a cotação do dólar usada na compra.' },
      { question: 'Quando posso começar a usar os créditos?', answer: 'O crédito entra quando a InfinitePay confirma o pagamento. Toque no saldo de AitoTokens para abrir a carteira e consultar o histórico. Se a recarga aparecer como pendente, você pode atualizar o saldo por ali.' },
      { question: 'Quanto custa criar um vídeo?', answer: 'O custo varia de acordo com o modelo, a duração e as opções da cena. No Estúdio de Vídeo, use “Consultar preço” para ver o valor em AitoTokens antes de confirmar a geração.' },
      { question: 'O que acontece se a geração do vídeo falhar?', answer: 'Abra a janela Gerações no Estúdio de Vídeo para acompanhar o pedido. Quando a falha é confirmada, a plataforma libera a reserva e mostra a situação do estorno.' },
      { question: 'Os créditos têm validade?', answer: 'O saldo pode expirar após 60 dias sem consumo ou entrada de créditos. Recargas, bônus e estornos também contam como movimentação. Abrir o aplicativo, por si só, não reinicia esse prazo.' },
      { question: 'Como recarrego um projeto que usa AitoKey?', answer: 'Use o link de recarga do próprio projeto para que os créditos entrem na carteira dele. A chave identifica o projeto. Se ela for substituída, o saldo e o histórico continuam na mesma carteira.' },
    ],
    links: [{ path: '/', label: 'Abrir Aito IA' }, { path: '/aitoia-codex', label: 'Conhecer Aito IA para Codex' }],
  },
  '/aitoia-codex': {
    title: 'Aito Codex | Use o Codex sem assinatura no Windows',
    heading: 'Use o Codex sem assinatura no Windows',
    description: 'Conecte o Codex para Windows à sua carteira de AitoTokens com o plugin AitoCodex. Revise código, edite arquivos e rode testes com créditos pré-pagos.',
    intro: 'O AitoCodex é o plugin da AitoSoftwares que conecta sua carteira de AitoTokens ao aplicativo Codex da OpenAI. Abra seu projeto e peça para revisar uma alteração, editar arquivos ou rodar os testes.',
    features: [
      { icon: 'mdi-download-outline', title: 'Instale o Codex e o plugin no Windows', text: 'Instale o aplicativo Codex da OpenAI e o Node.js 20 ou superior. Extraia o ZIP do plugin e abra Iniciar AitoIA.exe para criar os atalhos de configuração e uso.' },
      { icon: 'mdi-key-outline', title: 'Conecte sua AitoKey', text: 'Entre na conta AitoSoftwares e gere uma AitoKey em Meus dados. Na primeira abertura do plugin, insira a chave na janela de configuração. O Windows a guarda para as próximas sessões.' },
      { icon: 'mdi-console', title: 'Abra um repositório', text: 'Escolha a pasta do projeto no Codex. Experimente pedir uma revisão das alterações e indicar os testes que devem rodar. Você define as permissões do aplicativo.' },
    ],
    faq: [
      { question: 'O que pago para usar o Codex com a AitoKey?', answer: 'O uso dos modelos é cobrado em AitoTokens da carteira vinculada à chave. Você escolhe quando recarregar e pode consultar o saldo pelo próprio Codex. As assinaturas do ChatGPT são oferecidas separadamente pela OpenAI.' },
      { question: 'Posso usar a Aito IA sem instalar o Codex?', answer: 'Sim. Para conversar sobre um arquivo ou um trecho de código, abra o Chat Aito IA no navegador. Para trabalhar diretamente nas pastas do seu computador com o plugin, use o aplicativo Codex para Windows.' },
    ],
    links: [{ path: '/', label: 'Abrir o Chat Aito IA' }, { path: '/aitoia-video-studio', label: 'Estúdio de vídeo' }, { path: '/aitocodex-theme', label: 'Instalar o tema Aito IA no Codex' }, { path: '/aitotokens', label: 'Ver recargas de AitoTokens' }],
  },
  '/aitocodex-theme': {
    title: 'Tema Aito IA para Codex | Cores, Ícones e Mascote',
    heading: 'Tema Aito IA para Codex',
    description: 'Baixe os arquivos e veja como instalar as cores, os ícones e o mascote Aito IA no Codex.',
    links: [{ path: '/aitoia-codex', label: 'Conhecer Aito IA para Codex' }],
  },
  '/links': {
    title: 'Links da AitoSoftwares | Aito IA, AitoTokens e WhatsApp',
    heading: 'Links da AitoSoftwares',
    description: 'Explore o Chat Aito IA, os estúdios de vídeo e marketing, as soluções para WhatsApp e o AitoCodex. Conheça a AitoSoftwares e recarregue seus AitoTokens.',
    links: aitoLinks.map(card => ({ path: card.path, label: card.category + ' · ' + card.title })),
  },
  '/generate-notifications': {
    title: notificationGeneratorSeo.title,
    heading: 'Aito Notification Lab',
    description: notificationGeneratorSeo.meta.description.content,
  },
  '/aitolearn': {
    title: 'AitoLearn | Cursos de Desenvolvimento da AitoSoftwares',
    heading: 'Cursos AitoLearn',
    description: 'Conheça os cursos de desenvolvimento da AitoSoftwares, confira o conteúdo das aulas e veja as opções de acesso no AitoLearn.',
  },
  '/politica-privacidade': {
    title: 'Política de Privacidade | AitoSoftwares',
    heading: 'Política de Privacidade',
    description: 'Conheça o tratamento de dados pessoais na AitoSoftwares, seus direitos e o canal de atendimento para solicitações de privacidade.',
  },
  '/termos-servico': {
    title: 'Termos de Serviço | AitoSoftwares',
    heading: 'Termos de Serviço',
    description: 'Consulte as condições de uso dos serviços, produtos digitais e cursos da AitoSoftwares.',
  },
}

export const publicPageAliases = {
  '/aitoia': '/', '/gn': '/generate-notifications', '/quem-somos': '/sobre',
  '/whatsappbotbuilder': '/whatsapp-solucoes', '/cursos': '/aitolearn',
}

const products = {
  '/': { name: 'Aito IA', alternateName: 'Aito IA Chat', applicationCategory: 'ProductivityApplication' },
  '/aitoia-codex': { name: 'AitoCodex', alternateName: 'Aito Codex', applicationCategory: 'DeveloperApplication', operatingSystem: 'Windows' },
  '/aitoia-video-studio': { name: 'Estúdio de Vídeo Aito IA', applicationCategory: 'MultimediaApplication' },
  '/aitoia-marketing-studio': { name: 'Estúdio de Marketing Aito IA', applicationCategory: 'DesignApplication' },
}

function pageGraph(path, canonical, page) {
  const publisher = { '@id': organization['@id'] }
  const website = {
    '@type': 'WebSite', '@id': `${siteOrigin}/#website`, url: siteOrigin + '/', name: siteName,
    alternateName: 'Aito Softwares', inLanguage: 'pt-BR', publisher,
  }
  const document = {
    '@type': 'WebPage', '@id': canonical + '#webpage', url: canonical,
    name: page.heading, description: page.description, inLanguage: 'pt-BR', isPartOf: { '@id': website['@id'] }, publisher,
  }
  if (page.faq?.length) {
    document.hasPart = {
      '@type': 'WebPageElement', name: 'Perguntas frequentes',
      hasPart: page.faq.map(({ question, answer }) => ({
        '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer },
      })),
    }
  }
  const graph = [organization, website, document]
  const product = products[path]
  if (product) {
    const productId = canonical + '#software'
    document.mainEntity = { '@id': productId }
    graph.push({
      '@type': product.operatingSystem ? 'SoftwareApplication' : 'WebApplication',
      '@id': productId, url: canonical, ...product, inLanguage: 'pt-BR', description: page.description, publisher,
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

export function publicPageSeo(path = '/') {
  const cleanPath = path.replace(/\/+$/, '') || '/'
  const canonicalPath = publicPageAliases[cleanPath] || cleanPath
  const page = publicPages[canonicalPath]
  if (!page) return { title: siteName }

  const { title, description } = page
  const canonical = new URL(canonicalPath, siteOrigin).href
  const meta = {
    description: { name: 'description', content: description },
    robots: { name: 'robots', content: 'index,follow,max-image-preview:large' },
    ogTitle: { property: 'og:title', content: title },
    ogDescription: { property: 'og:description', content: description },
    ogUrl: { property: 'og:url', content: canonical },
    ogType: { property: 'og:type', content: 'website' },
    ogLocale: { property: 'og:locale', content: 'pt_BR' },
    ogSiteName: { property: 'og:site_name', content: siteName },
    ogImage: { property: 'og:image', content: socialImage },
    ogImageType: { property: 'og:image:type', content: 'image/png' },
    ogImageWidth: { property: 'og:image:width', content: '512' },
    ogImageHeight: { property: 'og:image:height', content: '512' },
    ogImageAlt: { property: 'og:image:alt', content: socialImageAlt },
    twitterCard: { name: 'twitter:card', content: 'summary' },
  }
  const script = {
    siteIdentity: { type: 'application/ld+json', innerHTML: JSON.stringify(pageGraph(canonicalPath, canonical, page)).replaceAll('<', '\\u003c') },
    ...(canonicalPath === '/whatsapp-solucoes' && desktopSeo.script),
    ...(canonicalPath === '/generate-notifications' && notificationGeneratorSeo.script),
  }

  return { title, meta, link: { canonical: { rel: 'canonical', href: canonical } }, script }
}
