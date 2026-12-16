import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { createMemoryHistory, createRouter } from 'vue-router'
import routes from '../src/router/routes.js'
import { siteEntryRedirect } from '../src/router/siteEntry.js'
import { siteManifest } from '../src/services/siteManifest.js'
import { AITO_INSTALL_PATH, installPlatform, isInstalledAito, offersAitoInstall } from '../src/services/aitoInstall.js'
import { codexInstallerFilename, codexInstallerPath, codexInstallerUrl, codexInstallerVersion, codexOfficialUrl, codexOfferDelay, codexOfferInterval, offersCodex } from '../src/services/aitoCodexInstall.js'
import { requestsVideoGeneration, readVideoDraft, saveVideoDraft, clearVideoDraft } from '../src/services/aitoiaVideoDraft.js'
import { loadMarketingReferenceUrl } from '../src/services/aitoiaMarketingLocal.js'

test('public, client and admin routes advertise distinct app installations', async () => {
  const manifest = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'))
  const aito = await manifest('../public/aitoia.webmanifest')
  const notify = await manifest('../communications/frontend/public/manifest.webmanifest')
  assert.notEqual(aito.id, notify.id)
  assert.notEqual(aito.scope, notify.scope)
  assert.equal(aito.start_url, '/videostudio')
  assert.equal(AITO_INSTALL_PATH, aito.start_url)
  assert.equal(aito.id, '/aitoia')
  assert.equal(siteManifest({ path: '/app' }).title, 'Aito IA')
  assert.equal(siteManifest({ path: '/whatsapp-solucoes' }).title, 'Aito IA')
  assert.equal(siteManifest({ path: '/admin/comunicacao' }).title, 'AitoNotify')
  assert.equal(siteManifest({ path: '/generate-notifications' }).title, 'Notification Lab')
})

test('the root aliases video while the company hub and service catalog have distinct routes', () => {
  const router = createRouter({ history: createMemoryHistory(), routes })
  assert.equal(router.resolve('/').name, 'aito-ia-video-studio')
  assert.equal(router.resolve('/').matched[0].aliasOf, router.resolve('/videostudio').matched[0])
  assert.equal(router.resolve('/chat').name, 'aito-ia')
  assert.equal(router.resolve('/ia').name, 'aito-ia')
  assert.equal(router.resolve('/afiliados').name, 'affiliate-landing')
  assert.equal(router.resolve('/aitoia?auth=register').name, 'aito-ia')
  assert.equal(router.resolve('/aitoia?auth=register').query.auth, 'register')
  assert.equal(router.resolve('/sobre').name, 'landing-3d')
  assert.equal(router.resolve('/quem-somos').name, 'landing-3d')
  assert.equal(router.resolve('/links').name, 'aito-home')
  assert.equal(router.resolve('/links-servicos').name, 'bio-links')
  assert.equal(router.resolve('/aito-codex').name, 'aito-codex-product')
  assert.equal(router.resolve('/estudio-de-video').name, 'aito-ia-video-studio')
  assert.equal(router.resolve('/videostudio').name, 'aito-ia-video-studio')
  assert.equal(router.resolve({ name: 'aito-ia-video-studio' }).href, '/videostudio')
  assert.equal(router.resolve({ name: 'aito-ia-marketing-studio' }).href, '/marketing-studio')
  for (const [aliases, path] of [
    [['/aitocodex', '/aitoia-codex'], '/aito-codex'],
    [['/video-studio', '/aitoia-video-studio'], '/videostudio'],
    [['/marketingstudio', '/aitoia-marketing-studio'], '/marketing-studio'],
  ]) {
    for (const alias of aliases) {
      const initial = router.resolve(alias + '?origem=links&auth=register#instalacao')
      const target = router.resolve(initial.matched.at(-1).redirect(initial))
      assert.equal(target.fullPath, path + '?origem=links&auth=register#instalacao')
    }
  }
  assert.equal(router.resolve({ name: 'aito-ia' }).href, '/chat')
})

test('only the corporate root redirects to the hub, retaining campaign data and older deep links', async () => {
  const entryRoutes = routes
    .filter(route => ['aito-ia-video-studio', 'aito-home', 'bio-links', 'landing-3d', 'google-auth-callback'].includes(route.name))
    .map(route => ({ ...route, component: {} }))
  const visit = async (host, path) => {
    const router = createRouter({ history: createMemoryHistory(), routes: entryRoutes })
    router.beforeEach(to => siteEntryRedirect(to, host))
    await router.push(path)
    return router.currentRoute.value.fullPath
  }
  const tracking = '?utm_source=bio&ref=123#redes-sociais'
  for (const host of ['aitosoftwares.com', 'www.aitosoftwares.com']) {
    assert.equal(await visit(host, '/' + tracking), '/links' + tracking)
    assert.equal(await visit(host, '/?tab=ferramentas&ferramenta=gifs'), '/videostudio?tab=ferramentas&ferramenta=gifs')
    assert.equal(await visit(host, '/?auth'), '/videostudio?auth')
    assert.equal(await visit(host, '/links?tab=ferramentas&ferramenta=gifs'), '/videostudio?tab=ferramentas&ferramenta=gifs')
    assert.equal(await visit(host, '/links?auth=login'), '/videostudio?auth=login')
    assert.equal(await visit(host, '/links?draft=1'), '/videostudio?draft=1')
    assert.equal(await visit(host, '/links#cases'), '/sobre#cases')
  }
  for (const host of ['aitoia.app', 'www.aitoia.app', 'localhost', 'aitosoftwares.com.example']) {
    assert.equal(await visit(host, '/' + tracking), '/' + tracking)
    assert.equal(await visit(host, '/?auth=login'), '/?auth=login')
  }
  for (const host of ['aitosoftwares.com', 'aitoia.app']) {
    assert.equal(await visit(host, '/#contato'), '/sobre#contato')
    for (const path of ['/links', '/links-servicos', '/videostudio', '/auth/google/callback?code=demo']) {
      assert.equal(await visit(host, path), path)
    }
  }
})

test('the app installation offer adapts to the current device', () => {
  assert.equal(installPlatform({ userAgent: 'Mozilla iPhone' }), 'ios')
  assert.equal(installPlatform({ platform: 'MacIntel', maxTouchPoints: 5 }), 'ios')
  assert.equal(installPlatform({ userAgentData: { platform: 'Android' } }), 'android')
  assert.equal(installPlatform({ userAgent: 'Mozilla Windows Chrome' }), 'desktop')
  assert.equal(isInstalledAito({ navigator: { standalone: true } }), true)
  assert.equal(isInstalledAito({ navigator: {}, matchMedia: () => ({ matches: true }) }), true)
  assert.equal(isInstalledAito({ navigator: {}, matchMedia: () => ({ matches: false }) }), false)
  assert.equal(offersAitoInstall({ name: 'aito-ia' }), true)
  assert.equal(offersAitoInstall({ name: 'aito-ia-video-studio' }), true)
  assert.equal(offersAitoInstall({ name: 'user-app', query: { tab: 'profile' } }), false)
  assert.equal(offersAitoInstall({ name: 'communication-admin' }), false)
})

test('all Windows installation entry points offer the official app and the native installer', async () => {
  assert.equal(codexOfficialUrl, 'https://apps.microsoft.com/detail/9plm9xgg6vks')
  assert.equal(codexInstallerPath, '/downloads/AitoCodex-Setup.exe')
  assert.equal(codexInstallerFilename, 'AitoCodex-Setup.exe')
  assert.equal(codexInstallerUrl, codexInstallerPath + '?v=' + codexInstallerVersion)
  const read = name => readFile(new URL('../src/' + name + '.vue', import.meta.url), 'utf8')
  const downloads = await read('components/AitoCodexDownloads')
  assert.match(downloads, /:href="codexOfficialUrl"/)
  assert.match(downloads, /:href="codexInstallerUrl"[^>]*:download="codexInstallerFilename"/)
  for (const path of ['components/UserProductsPanel', 'components/AitoCodexOffer', 'components/AitoCodexInstallDialog', 'pages/AitoCodexLandingPage']) {
    const source = await read(path)
    assert.match(source, /<AitoCodexDownloads\b/, path)
    assert.doesNotMatch(source, /copiar prompt|codex-install-prompt|auto-download/i, path)
  }
})

test('the Codex offer is limited to the customer app at fifteen-minute intervals', () => {
  for (const name of ['aito-ia', 'aito-ia-video-studio', 'aito-ia-marketing-studio', 'landing-3d', 'aito-codex-product']) {
    assert.equal(offersCodex({ name }, false), false)
  }
  assert.equal(offersCodex({ name: 'user-app', query: { tab: 'products' } }, false), true)
  assert.equal(offersCodex({ name: 'communication-admin' }, false), false)
  assert.equal(offersCodex({ name: 'bio-links' }, false), false)
  assert.equal(offersCodex({ name: 'user-app' }, true), false)
  assert.equal(offersCodex({ name: 'user-app', query: { tab: 'profile' } }, false), false)
  const now = 990_000
  assert.equal(codexOfferDelay(now, null), 0)
  assert.equal(codexOfferInterval, 15 * 60 * 1000)
  assert.equal(codexOfferDelay(now, now - 10_000), codexOfferInterval - 10_000)
  assert.equal(codexOfferDelay(now, now - codexOfferInterval), 0)
  assert.equal(codexOfferDelay(now, now + 10_000), 0)
})

test('hands off direct generation requests while keeping instructional prompts in chat', async () => {
  for (const input of ['Gere um vídeo de um cachorro', 'Pode me criar um clipe?', 'Por favor, você pode gerar um vídeo?',
    'Eu quero que você faça um vídeo curto', 'Preciso que gere um vídeo', 'Gostaria de criar uma animação', 'Could you make a clip?']) {
    assert.equal(requestsVideoGeneration(input), true, input)
  }
  for (const input of ['Crie um roteiro para um vídeo', 'Como gerar um vídeo?', 'Analise este clipe', 'Faça uma imagem',
    'Pode me explicar como gerar um vídeo?', 'Gostaria de saber como fazer um vídeo']) {
    assert.equal(requestsVideoGeneration(input), false, input)
  }
  const image = { id: 'image', name: 'ref.png', mime: 'image/png', blob: new Blob(['fixture'], { type: 'image/png' }) }
  await saveVideoDraft('alice', { prompt: 'Gere um clipe', attachments: [image] })
  assert.equal(await readVideoDraft('bob'), null)
  assert.equal((await readVideoDraft('alice')).attachments[0].blob.size, image.blob.size)
  await clearVideoDraft('alice')
  assert.equal(await readVideoDraft('alice'), null)
})

test('Marketing rejects private, non-HTTPS and credential-bearing hosts before loading an image', async () => {
  for (const value of ['javascript:alert(1)', 'http://example.com/logo.png', 'https://user:secret@example.com/logo.png',
    'https://127.0.0.1/logo.png', 'https://[::1]/logo.png', 'https://server.local/logo.png']) {
    await assert.rejects(loadMarketingReferenceUrl(value, 500, new AbortController().signal), /HTTPS público/)
  }
})
