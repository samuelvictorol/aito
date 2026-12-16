import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { publicPageAliases, publicPageSeo, publicPages, siteOrigin } from '../src/data/publicPagesSeo.js'
import { aitoLinks } from '../src/data/aitoLinks.js'
import { companyHosts } from '../src/router/siteEntry.js'

const escapeHtml = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

function makeTag(name, { innerHTML = '', ...attributes }) {
  const props = Object.entries(attributes).map(([key, value]) => `${key}="${escapeHtml(value)}"`).join(' ')
  const open = `<${name} ${props} data-public-seo>`
  return name === 'script' ? `${open}${innerHTML}</script>` : open
}

function featureList(features = []) {
  if (!features.length) return ''
  return `<ul>${features.map(({ title, text }) => `<li><strong>${escapeHtml(title)}</strong> ${escapeHtml(text)}</li>`).join('')}</ul>`
}

function fallbackBody(page) {
  const sections = (page.sections || []).map(({ title, summary, features }) =>
    `<section><h2>${escapeHtml(title)}</h2><p>${escapeHtml(summary)}</p>${featureList(features)}</section>`).join('')
  const faq = page.faq ? `<h2>Perguntas frequentes</h2><dl>${page.faq.map(({ question, answer }) =>
    `<dt>${escapeHtml(question)}</dt><dd>${escapeHtml(answer)}</dd>`).join('')}</dl>` : ''
  const links = page.links ? `<nav aria-label="Páginas relacionadas"><ul>${page.links.map(({ path, label }) =>
    `<li><a href="${escapeHtml(path)}">${escapeHtml(label)}</a></li>`).join('')}</ul></nav>` : ''
  const screenshot = page.images?.[0] && page.imageAlt
    ? `<img src="${escapeHtml(page.images[0])}" alt="${escapeHtml(page.imageAlt)}" loading="lazy">` : ''
  return `<main class="public-page-intro"><h1>${escapeHtml(page.heading)}</h1><p>${escapeHtml(page.intro || page.description)}</p>${featureList(page.features)}${screenshot}${sections}${faq}${links}</main>`
}

function renderPage(source, path) {
  const seo = publicPageSeo(path)
  const head = ['meta', 'link', 'script'].flatMap(name => Object.values(seo[name]).map(attributes => makeTag(name, attributes))).join('\n')
  // Keep the accessible HTML fallback out of the app's first paint. The page
  // metadata stays available in the initial response in either browsing mode.
  const mount = /(<div id=(?:"q-app"|'q-app'|q-app)>)<\/div>/
  if (!mount.test(source)) throw new Error('Public HTML requires the empty Quasar mount point.')
  return source.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(seo.title)}</title>`)
    .replace('</head>', () => `${head}\n<style data-public-seo>.public-page-intro{box-sizing:border-box;max-width:68rem;margin:auto;padding:2rem clamp(1rem,5vw,4rem);font:1rem/1.6 system-ui,sans-serif;color:#10382e;background:#fff}.public-page-intro h1,.public-page-intro h2{font:700 1.8em/1.2 system-ui,sans-serif;letter-spacing:normal}.public-page-intro h2{font-size:1.35em}.public-page-intro dt{font-weight:700}.public-page-intro dd{margin:0 0 1em}.public-page-intro a{color:#075d52}.public-page-intro img{max-width:100%;height:auto}</style>\n</head>`)
    .replace(mount, (_, open) => `${open}<noscript>${fallbackBody(publicPages[path])}</noscript></div>`)
}

const outputPath = path => `/seo-pages${path}.html`

export async function buildPublicPages(dist, redirects) {
  const index = await readFile(new URL('index.html', dist), 'utf8')
  const shell = new URL('seo-pages/app.html', dist)
  const source = index.includes('data-public-seo') ? await readFile(shell, 'utf8') : index
  const paths = Object.keys(publicPages)
  const galleryImages = aitoLinks.flatMap(card => Array.from({ length: card.images }, (_, i) => `/links-studio/${card.id}-${i + 1}.webp`))
  const sitemap = paths.map(path => {
    const images = path === '/links-servicos' ? galleryImages : publicPages[path].images || []
    const imageEntries = images.map(image => `<image:image><image:loc>${escapeHtml(new URL(image, siteOrigin).href)}</image:loc></image:image>`)
    return `  <url><loc>${escapeHtml(publicPageSeo(path).link.canonical.href)}</loc>${imageEntries.join('')}</url>`
  }).join('\n')
  const rules = [
    ...companyHosts.map(host => `https://${host}/ https://${host}/links 302!`),
    ...Object.entries(publicPageAliases).map(([alias, path]) => `${alias} ${path} 301`),
    ...paths.flatMap(path => [`${outputPath(path)} ${path} 301!`, `/seo-pages${path} ${path} 301!`]),
    ...paths.map(path => `${path} ${outputPath(path)} 200`),
  ]
  const existingRules = redirects.trimEnd().replace(/(?:^|\r?\n)\/\* \/index\.html 200$/, '')
  await mkdir(new URL('seo-pages/', dist), { recursive: true })
  await Promise.all([
    ...paths.map(async path => {
      const file = new URL(outputPath(path).slice(1), dist)
      await mkdir(new URL('.', file), { recursive: true })
      await writeFile(file, renderPage(source, path))
    }),
    writeFile(new URL('index.html', dist), renderPage(source, '/videostudio')),
    writeFile(shell, source),
    writeFile(new URL('_redirects', dist), `${existingRules}\n${rules.join('\n')}\n/* /seo-pages/app.html 200\n`),
    writeFile(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${sitemap}\n</urlset>\n`),
  ])
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const redirects = await readFile(new URL('../public/_redirects', import.meta.url), 'utf8')
  await buildPublicPages(new URL('../dist/spa/', import.meta.url), redirects)
  console.log('Páginas públicas, prévias sociais e sitemap preparados.')
}
