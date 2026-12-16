import { desktopSolutions, desktopSolutionsFaq, desktopSolutionsSeo } from './desktopSolutions.js'
import { institutionalFounders, institutionalServices } from './landingInstitutional.js'
import { notificationGeneratorSeo } from './notificationGeneratorSeo.js'
import { aitoLinks } from './aitoLinks.js'
import { codexInstallSteps } from '../services/aitoCodexInstall.js'
import { productRouteAliases } from './productRouteAliases.js'
import { helpFaq, helpIndex, helpTopics } from './aitoHelp.js'
import { aitoHomeCards } from './aitoHome.js'

export const siteOrigin = 'https://aitoia.app'
const siteName = 'AitoSoftwares'
const socialImage = `${siteOrigin}/icons/aitoia-512.png`
const socialImageAlt = 'Robô da Aito IA em fundo verde escuro'

export const homeIntro = ''
export const homeLinks = [
  { path: '/videostudio', label: 'Aito Estúdio de Vídeo com IA' },
  { path: '/marketing-studio', label: 'Estúdio de Marketing' },
  { path: '/aito-codex', label: 'Aito Codex para Windows' },
  { path: '/whatsapp-solucoes', label: 'Soluções para WhatsApp' },
  { path: '/sobre', label: 'Desenvolvimento sob medida' },
  { path: '/afiliados', label: 'Programa de afiliados AitoTokens' },
]

const organization = {
  '@type': 'Organization', '@id': `${siteOrigin}/#organization`, name: siteName, alternateName: ['Aito Softwares', 'Aito IA', 'Aito'], url: `${siteOrigin}/`,
  logo: `${siteOrigin}/aito-logo-restored.png`, sameAs: ['https://www.instagram.com/aitosoftwares/', 'https://www.instagram.com/aito.ia/', 'https://www.tiktok.com/@aito.ia'],
}
const desktopSeo = desktopSolutionsSeo()

export const publicPages = {
  '/ajuda': {
    title: 'Ajuda Aito IA | Guias do Chat e dos Estúdios de Vídeo e Marketing',
    ...helpIndex,
    faq: helpFaq,
    links: [...helpTopics.map(topic => ({ path: `/ajuda/${topic.id}`, label: topic.heading })), { path: '/aitotokens', label: 'Recargas e saldo AitoTokens' }, { path: '/aito-codex', label: 'Aito Codex para Windows' }],
  },
  ...Object.fromEntries(helpTopics.map(topic => [`/ajuda/${topic.id}`, {
    title: `${topic.heading} | Guia Aito`, heading: topic.heading, description: topic.intro,
    images: [topic.screenshot], imageAlt: topic.alt,
    features: topic.sections.map(({ title, text }) => ({ title, text })),
    links: [{ path: topic.route, label: `Abrir ${topic.label}` }, { path: '/ajuda', label: 'Todos os guias da Aito IA' }],
  }])),
  '/chat': {
    title: 'Aito IA – Chat com inteligência artificial | AitoSoftwares',
    heading: 'Chat Aito IA',
    description: 'Use modelos GPT sem assinar o ChatGPT. No Chat Aito IA da AitoSoftwares, você analisa PDFs, cria imagens e paga pelo uso com créditos pré-pagos em reais.',
    intro: homeIntro,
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
      { path: '/chat', label: 'Chat Aito IA' }, { path: '/aito-codex', label: 'Aito Codex para Windows' },
      { path: '/sobre#cases', label: 'Cases e produtos' }, { path: '/sobre#contato', label: 'Solicitar diagnóstico gratuito' },
    ],
  },
  '/whatsapp-solucoes': {
    title: desktopSeo.title,
    heading: 'AitoZap para WhatsApp com assistente de IA',
    description: desktopSeo.meta.description.content,
    intro: desktopSolutions.intro,
    sections: [desktopSolutions.notifications, desktopSolutions.bot, desktopSolutions.agent],
    faq: desktopSolutionsFaq,
    links: [{ path: '/whatsapp-solucoes/prototipo', label: 'Ver o AitoZap por dentro' }],
  },
  '/links': {
    title: 'AitoSoftwares | Aito IA, WhatsApp e serviços digitais',
    heading: 'AitoSoftwares',
    description: 'Conheça o Chat e os estúdios de Vídeo e Marketing da Aito IA, as soluções de WhatsApp, a equipe e os serviços da AitoSoftwares.',
    features: aitoHomeCards.map(({ title, help }) => ({ title, text: help })),
    images: aitoHomeCards.map(({ id }) => `/home-banners/${id}.webp`),
    links: [...aitoHomeCards.map(({ path, title }) => ({ path, label: title })), { path: '/aitotokens', label: 'Conhecer ou recarregar AitoTokens' }],
  },
  '/videostudio': {
    title: 'Aito IA – Estúdio de Vídeo com IA | AitoSoftwares',
    heading: 'Aito Estúdio de Vídeo com IA',
    description: 'Aito Estúdio de Vídeo é a plataforma de criação de vídeos com inteligência artificial da AitoSoftwares. Crie cenas, cartoons, refaça vídeos e monte o Vídeo Master pagando em AitoTokens.',
    faq: [{ question: 'O que é o Aito Estúdio de Vídeo?', answer: 'É o estúdio de criação de vídeos com inteligência artificial da Aito IA, desenvolvido pela AitoSoftwares. Ele reúne geração de cenas, animação, edição e créditos pré-pagos AitoTokens.' }],
    features: [
      { title: 'Criação de cenas com IA', text: 'Use um prompt com referências de imagem ou vídeo, conforme o modelo.' },
      { title: 'Refazer vídeos', text: 'Divida o vídeo de referência em cenas para editar e regenerar trechos.' },
      { title: 'Criar cartoons com Aito IA', text: 'Crie animações e personagens com modelos de vídeo compatíveis e referências visuais.' },
      { title: 'Composição por código', text: 'Use modelos de motion para renderizar cenas e adicionar ao vídeo master.' },
    ],
    links: [{ path: '/ajuda/video', label: 'Como criar e refazer vídeos com IA' }, { path: '/aitotokens', label: 'Como funcionam os AitoTokens' },
      { path: '/chat', label: 'Chat Aito IA' }, { path: '/marketing-studio', label: 'Estúdio de Marketing' },
      { path: '/whatsapp-solucoes', label: 'Soluções para WhatsApp' }, { path: '/afiliados', label: 'Programa de afiliados' },
      { path: '/links', label: 'Sobre a Aito' }],
  },
  '/marketing-studio': {
    title: 'Estúdio de Marketing Aito IA | Criar posts e stories com IA',
    heading: 'Estúdio de Marketing da Aito IA',
    description: 'Crie posts para Instagram, stories, capas de Reels e banners com os modelos de imagem da OpenAI. Use o logo, a paleta de cores e as referências da sua marca.',
    links: [{ path: '/ajuda/marketing', label: 'Como criar peças para redes sociais com a sua marca' }, { path: '/videostudio', label: 'Estúdio de Vídeo com IA' }, { path: '/aitotokens', label: 'Como funcionam os AitoTokens' }],
  },
  '/aitotokens': {
    title: 'AitoTokens | Créditos pré-pagos para usar IA sem mensalidade',
    heading: 'AitoTokens',
    description: 'Compare pacotes de AitoTokens com bônus e preço em reais. Use créditos pré-pagos no Chat Aito IA, nos estúdios de Vídeo e Marketing e no AitoCodex.',
    faq: [
      { question: 'Preciso de uma assinatura?', answer: 'A recarga é avulsa. Você usa os créditos disponíveis e escolhe quando comprar outro pacote. O pagamento não se repete automaticamente.' },
      { question: 'Qual é o bônus da primeira recarga?', answer: 'A primeira recarga elegível confirmada dá 25.000 AitoTokens extras. Esse benefício é concedido uma vez por cliente e se soma ao total indicado no pacote.' },
      { question: 'Como uso um cupom de afiliado?', answer: 'Abra o link enviado pelo afiliado ou digite o código no checkout. Confira o desconto aplicado e o total antes de gerar o pagamento.' },
      { question: 'Quanto entra na minha carteira?', answer: 'Você recebe o total de AitoTokens indicado no pacote. Ele já soma os créditos da recarga e a parcela de bônus. O preço em reais considera a cotação do dólar usada na compra.' },
      { question: 'Quando posso começar a usar os créditos?', answer: 'O crédito entra quando a InfinitePay confirma o pagamento. Toque no saldo de AitoTokens para abrir a carteira e consultar o histórico. Se a recarga aparecer como pendente, você pode atualizar o saldo por ali.' },
      { question: 'Quanto custa criar um vídeo?', answer: 'O custo varia de acordo com o modelo, a duração e as opções da cena. No Estúdio de Vídeo, use “Consultar preço” para ver o valor em AitoTokens antes de confirmar a geração.' },
      { question: 'O que acontece se a geração do vídeo falhar?', answer: 'Abra a janela Gerações no Estúdio de Vídeo para acompanhar o pedido. Quando a falha é confirmada, a plataforma libera a reserva e mostra a situação do estorno.' },
      { question: 'Os créditos têm validade?', answer: 'O saldo pode expirar após 60 dias sem consumo ou entrada de créditos. Recargas, bônus e estornos também contam como movimentação. Abrir o aplicativo, por si só, não reinicia esse prazo.' },
      { question: 'Como recarrego um projeto que usa AitoKey?', answer: 'Use o link de recarga do próprio projeto para que os créditos entrem na carteira dele. A chave identifica o projeto. Se ela for substituída, o saldo e o histórico continuam na mesma carteira.' },
    ],
    links: [{ path: '/chat', label: 'Abrir Chat IA' }, { path: '/aito-codex', label: 'Conhecer Aito IA para Codex' }, { path: '/afiliados', label: 'Programa de afiliados' }],
  },
  '/aito-codex': {
    title: 'Aito Codex | Use o Codex sem assinatura no Windows',
    heading: 'Programe com o Codex no seu Windows',
    description: 'Baixe o instalador AitoCodex para Windows e conecte o Codex oficial à sua carteira com a AitoKey. Revise código, edite arquivos e rode testes com AitoTokens.',
    intro: 'Abra a pasta do seu projeto e peça ao Codex para explicar um erro, editar arquivos ou rodar os testes. Com o AitoCodex, você usa sua carteira pré-paga de AitoTokens, sem mensalidade.',
    features: codexInstallSteps,
    faq: [
      { question: 'Preciso entrar no Codex da OpenAI para instalar o AitoCodex?', answer: 'Basta ter o aplicativo oficial instalado no Windows. O instalador faz a configuração local, sem login na OpenAI e sem consumir tokens. Sua AitoKey identifica a carteira quando você abre o Codex pelo atalho AitoCodex.' },
      { question: 'O que pago para usar o Codex com a AitoKey?', answer: 'O uso dos modelos é cobrado em AitoTokens da carteira vinculada à chave. Você escolhe quando recarregar e pode consultar o saldo pelo próprio Codex. As assinaturas do ChatGPT são oferecidas separadamente pela OpenAI.' },
      { question: 'Posso usar a Aito IA sem instalar o Codex?', answer: 'Sim. Para conversar sobre um arquivo ou um trecho de código, abra o Chat Aito IA no navegador. Para trabalhar diretamente nas pastas do seu computador com o plugin, use o aplicativo Codex para Windows.' },
    ],
    links: [{ path: '/chat', label: 'Abrir o Chat Aito IA' }, { path: '/videostudio', label: 'Estúdio de vídeo' }, { path: '/aitotokens', label: 'Ver recargas de AitoTokens' }],
  },
  '/afiliados': {
    title: 'Aito Afiliados | Indique AitoTokens e ganhe comissões',
    heading: 'Programa de afiliados AitoSoftwares',
    description: 'Indique recargas AitoTokens, ofereça 5% de desconto em compras elegíveis e participe da campanha temporária de aquisição com até 30% na primeira recarga com cupom e 1% nas seguintes, sujeito às condições do programa.',
    links: [{ path: '/aitotokens', label: 'Conhecer AitoTokens' }, { path: '/affiliate/login', label: 'Entrar como afiliado' }, { path: '/videostudio', label: 'Estúdio de vídeo com IA' }],
  },
  '/links-servicos': {
    title: 'Serviços da AitoSoftwares | Aito IA, AitoTokens e WhatsApp',
    heading: 'Serviços da AitoSoftwares',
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
  ...productRouteAliases,
  '/estudio-de-video': '/videostudio', '/aitoia': '/chat', '/ia': '/chat', '/gn': '/generate-notifications', '/quem-somos': '/sobre',
  '/whatsappbotbuilder': '/whatsapp-solucoes', '/cursos': '/aitolearn',
}

const products = {
  '/chat': { name: 'Aito IA', alternateName: 'Aito IA Chat', applicationCategory: 'ProductivityApplication' },
  '/aito-codex': { name: 'AitoCodex', alternateName: 'Aito Codex', applicationCategory: 'DeveloperApplication', operatingSystem: 'Windows' },
  '/videostudio': { name: 'Aito Estúdio de Vídeo', alternateName: ['Estúdio de Vídeo Aito IA', 'Aito IA Vídeo'], applicationCategory: 'MultimediaApplication' },
  '/marketing-studio': { name: 'Estúdio de Marketing Aito IA', applicationCategory: 'DesignApplication' },
}

function pageGraph(path, canonical, page) {
  const publisher = { '@id': organization['@id'] }
  const website = {
    '@type': 'WebSite', '@id': `${siteOrigin}/#website`, url: siteOrigin + '/', name: 'Aito IA',
    alternateName: ['AitoIA.app', 'AitoSoftwares', 'Aito'], inLanguage: 'pt-BR', publisher,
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
  const cleanPath = path.replace(/\/+$/, '') || '/videostudio'
  const canonicalPath = publicPageAliases[cleanPath] || cleanPath
  const page = publicPages[canonicalPath]
  if (!page) return { title: siteName }

  const { title, description } = page
  const canonical = new URL(canonicalPath === '/videostudio' ? '/' : canonicalPath, siteOrigin).href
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
