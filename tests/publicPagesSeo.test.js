import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import test from 'node:test'
import { buildPublicPages } from '../scripts/build-public-pages.mjs'
import { publicPageAliases, publicPageSeo, publicPages } from '../src/data/publicPagesSeo.js'
import { aitoLinks } from '../src/data/aitoLinks.js'

test('links showcase includes the Codex plugin and the credit wallet', async () => {
  assert.deepEqual(aitoLinks.map(card => card.id), ['video', 'chat', 'marketing', 'codex', 'campanhas', 'chatbot', 'tokens', 'stickers', 'reels', 'affiliate', 'aito'])
  assert.equal(aitoLinks.find(card => card.id === 'affiliate').path, '/afiliados')
  assert.equal(aitoLinks.find(card => card.id === 'affiliate').images, 1)
  assert.match((await readFile(new URL('../public/links-studio/affiliate-1.webp', import.meta.url))).toString('ascii', 8, 12), /WEBP/)
  for (const id of ['stickers','reels']) assert.equal(aitoLinks.find(card => card.id === id).path, '/videostudio?tab=ferramentas')
  const codex = aitoLinks.find(card => card.id === 'codex')
  assert.equal(codex.path, '/aito-codex')
  assert.equal(codex.tone, 'purple')
  assert.equal(aitoLinks.find(card => card.id === 'tokens').path, '/aitotokens')
  for (let frame = 1; frame <= codex.images; frame++) {
    assert.ok((await readFile(new URL(`../public/links-studio/codex-${frame}.webp`, import.meta.url))).length > 0)
  }
})

test('public URLs and aliases have a robot social preview and consistent canonicals', async () => {
  const titleSet = new Set()
  for (const [path, page] of Object.entries(publicPages)) {
    const { title, meta, link } = publicPageSeo(path)
    assert.equal(title, page.title)
    assert.ok(!titleSet.has(title), `Repeated title for ${path}`)
    titleSet.add(title)
    assert.equal(meta.description.content, page.description)
    assert.equal(meta.ogUrl.content, link.canonical.href)
    assert.equal(meta.ogImage.content, 'https://aitoia.app/icons/aitoia-512.png')
    assert.match(meta.ogImageAlt.content, /Robô/)
    assert.deepEqual(publicPageSeo(`${path}/`), publicPageSeo(path))
  }
  for (const [alias, path] of Object.entries(publicPageAliases)) assert.deepEqual(publicPageSeo(alias), publicPageSeo(path))
  assert.equal(publicPageSeo('/admin/').link, undefined)
  const robot = await readFile(new URL('../public/icons/aitoia-512.png', import.meta.url))
  assert.equal(robot.readUInt32BE(16), 512)
  assert.equal(robot.readUInt32BE(20), 512)
})

test('product identities, answers and destinations represent the same public page', () => {
  const codex = publicPageSeo('/aito-codex')
  const graph = JSON.parse(codex.script.siteIdentity.innerHTML)['@graph']
  const app = graph.find(item => item['@type'] === 'SoftwareApplication')
  assert.equal(app.name, 'AitoCodex')
  assert.equal(app.alternateName, 'Aito Codex')
  assert.equal(app.operatingSystem, 'Windows')
  assert.equal(app.url, codex.link.canonical.href)
  const tokens = JSON.parse(publicPageSeo('/aitotokens').script.siteIdentity.innerHTML)['@graph']
  const faqSection = tokens.find(item => item['@type'] === 'WebPage').hasPart
  assert.equal(faqSection['@type'], 'WebPageElement')
  const answers = faqSection.hasPart
  assert.deepEqual(answers.map(item => ({ question: item.name, answer: item.acceptedAnswer.text })), publicPages['/aitotokens'].faq)
})

test('static build publishes crawlable content, unique metadata, redirects and canonical sitemap', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'aito-public-pages-'))
  const dist = pathToFileURL(temp + sep)
  const fallback = '<!doctype html><html lang="pt-BR"><head><title>AitoSoftwares</title></head><body><div id="q-app"></div></body></html>'
  try {
    await writeFile(new URL('index.html', dist), fallback)
    await buildPublicPages(dist, '/comunicacao/app/* /comunicacao/app/index.html 200\r\n/* /index.html 200\r\n')
    const home = await readFile(new URL('index.html', dist), 'utf8')
    assert.ok(home.includes(`<title>${publicPages['/videostudio'].title}</title>`))
    assert.match(home, /<link rel="canonical" href="https:\/\/aitoia.app\/"/)
    assert.match(home, /<meta property="og:image" content="https:\/\/aitoia.app\/icons\/aitoia-512.png"/)
    assert.match(home, /<a href="\/whatsapp-solucoes">[^<]+<\/a>/)
    assert.equal((home.match(/name="description"/g) || []).length, 1)
    const siteSchema = JSON.parse(home.match(/<script type="application\/ld\+json" data-public-seo>([^<]+)<\/script>/)[1])
    const graph = siteSchema['@graph']
    const organization = graph.find(item => item['@type'] === 'Organization')
    assert.deepEqual(organization.alternateName, ['Aito Softwares', 'Aito IA', 'Aito'])
    const homePage = graph.find(item => item['@id'].endsWith('#webpage'))
    assert.equal(homePage['@type'], 'WebPage')
    assert.equal(homePage.isPartOf['@id'], graph.find(item => item['@type'] === 'WebSite')['@id'])
    const video = await readFile(new URL('seo-pages/videostudio.html', dist), 'utf8')
    assert.equal(home, video)
    assert.deepEqual(publicPageSeo('/'), publicPageSeo('/videostudio'))
    const hub = await readFile(new URL('seo-pages/links.html', dist), 'utf8')
    assert.match(hub, /<a href="\/links-servicos">Serviços<\/a>/)
    assert.match(hub, /<a href="\/videostudio">Aito IA<\/a>/)
    const videoGraph = JSON.parse(video.match(/<script type="application\/ld\+json" data-public-seo>([^<]+)<\/script>/)[1])['@graph']
    const app = videoGraph.find(item => item['@type'] === 'WebApplication')
    assert.equal(app.publisher['@id'], organization['@id'])
    assert.equal(app.name, 'Aito Estúdio de Vídeo')
    assert.equal(videoGraph.find(item => item['@id'].endsWith('#webpage')).mainEntity['@id'], app['@id'])
    const desktop = await readFile(new URL('seo-pages/whatsapp-solucoes.html', dist), 'utf8')
    const codex = await readFile(new URL('seo-pages/aito-codex.html', dist), 'utf8')
    assert.match(codex, /AitoCodex-Setup\.exe/)
    assert.match(codex, /Sair \(Exit\)/)
    assert.match(codex, /Configurar AitoKey/)
    assert.doesNotMatch(codex, /Extraia o ZIP|Node\.js 20|copiar prompt/i)
    assert.match(desktop, /Qual é a diferença entre WhatsApp oficial e WhatsApp Web\?/)
    assert.match(desktop, /"@type":"SoftwareApplication"/)
    const sitemap = await readFile(new URL('sitemap.xml', dist), 'utf8')
    assert.deepEqual(Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), match => match[1]), Object.keys(publicPages).map(path => publicPageSeo(path).link.canonical.href))
    assert.match(sitemap, /<loc>https:\/\/aitoia\.app\/links<\/loc><image:image><image:loc>https:\/\/aitoia\.app\/home-banners\//)
    assert.match(sitemap, /<loc>https:\/\/aitoia\.app\/links-servicos<\/loc><image:image><image:loc>https:\/\/aitoia\.app\/links-studio\//)
    assert.equal((sitemap.match(/<image:loc>https:\/\/aitoia\.app\/links-studio\//g) || []).length, aitoLinks.reduce((count, card) => count + card.images, 0))
    for (const [, url] of sitemap.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)) {
      assert.ok(await readFile(new URL('../public' + new URL(url).pathname, import.meta.url)), `Missing sitemap image ${url}`)
    }
    for (const [path, page] of Object.entries(publicPages).filter(([path]) => path.startsWith('/ajuda/'))) {
      const loc = `<loc>${publicPageSeo(path).link.canonical.href}</loc>`
      assert.ok(sitemap.includes(`${loc}<image:image><image:loc>https://aitoia.app${page.images[0]}</image:loc>`))
    }
    const redirects = await readFile(new URL('_redirects', dist), 'utf8')
    for (const host of ['aitosoftwares.com', 'www.aitosoftwares.com']) {
      assert.ok(redirects.split('\n').includes(`https://${host}/ https://${host}/links 302!`))
    }
    assert.doesNotMatch(redirects, /^(?:https:\/\/(?:www\.)?aitoia\.app)?\/ /m)
    for (const path of Object.keys(publicPages)) {
      assert.ok(redirects.split('\n').includes(`${path} /seo-pages${path}.html 200`), `${path} has its own public document regardless of catalog position`)
      assert.ok(redirects.split('\n').includes(`/seo-pages${path}.html ${path} 301!`))
      assert.ok(redirects.split('\n').includes(`/seo-pages${path} ${path} 301!`))
      const html = await readFile(new URL('seo-pages' + path + '.html', dist), 'utf8')
      assert.match(html, /<div id="q-app"><noscript><main class="public-page-intro"><h1>[^<]+<\/h1>/)
      assert.doesNotMatch(html.replace(/<noscript>[\s\S]*?<\/noscript>/g, ''), /<main class="public-page-intro">/)
    }
    assert.ok(!redirects.split('\n').includes('/ /index.html 200'))
    assert.equal(redirects.trim().split('\n').at(-1), '/* /seo-pages/app.html 200')
    assert.doesNotMatch(redirects, /^\/\* \/index\.html/m)
    for (const [alias, canonical] of Object.entries(publicPageAliases)) {
      assert.ok(redirects.split('\n').includes(`${alias} ${canonical} 301`))
      assert.ok(publicPages[canonical])
    }
    assert.equal(await readFile(new URL('seo-pages/app.html', dist), 'utf8'), fallback)
    await buildPublicPages(dist, '/* /index.html 200\n')
    assert.equal(await readFile(new URL('index.html', dist), 'utf8'), home)
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
})
