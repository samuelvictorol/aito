import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { youtubeEmbedUrl, landingVideoSource } from '../src/services/landingVideoSources.js'
import { landingVideoPages } from '../src/data/landingVideoSlots.js'
import { botBuilderHeroVideo } from '../src/data/landingHeroVideo.js'
import { helpIndex, helpTopics } from '../src/data/aitoHelp.js'

const id = 'uOTy7V6n_WU'
const fallback = '/videos/presentation.mp4'
const watch = `https://www.youtube.com/watch?v=${id}`
test('AitoZap uses its bundled presentation, cover and captions unless the admin overrides it', async () => {
  const slot = 'desktop-presentation'
  const { src, poster, captions } = botBuilderHeroVideo
  assert.equal(landingVideoSource({}, slot, src), src)
  assert.equal(landingVideoSource({ [slot]: watch }, slot, src), watch)
  assert.equal(landingVideoSource({ [slot]: null }, slot, src), '')
  const asset = path => readFile(new URL('../public' + path, import.meta.url))
  assert.equal((await asset(src)).toString('ascii', 4, 8), 'ftyp')
  assert.equal((await asset(poster)).toString('ascii', 8, 12), 'WEBP')
  const subtitles = (await asset(captions)).toString()
  assert.match(subtitles, /^WEBVTT\s+[\s\S]*vinte clientes/)
  assert.match(subtitles, /WhatsApp Bot Builder[\s\S]*Telegram[\s\S]*sete dias/)
})

test('landing monitors only embed video IDs from accepted YouTube URL forms', () => {
  for (const url of [watch, `youtu.be/${id}?si=share`, `https://www.youtube.com/shorts/${id}`,
    `https://m.youtube.com/live/${id}`, `https://www.youtube-nocookie.com/embed/${id}`]) {
    assert.equal(youtubeEmbedUrl(url), `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0`)
  }
  for (const url of [`https://youtube.com.evil.invalid/watch?v=${id}`, `https://admin@www.youtube.com/watch?v=${id}`,
    `https://www.youtube.com/watch?v=${id}&v=ekZtwCJvH1g`, 'javascript:alert(1)']) {
    assert.equal(youtubeEmbedUrl(url), '')
  }
})

test('missing, cleared and malformed overrides preserve the expected monitor behavior', () => {
  const slot = 'home-presentation'
  assert.equal(landingVideoSource({}, slot, fallback), fallback)
  assert.equal(landingVideoSource({ [slot]: null }, slot, fallback), '')
  assert.equal(landingVideoSource({ [slot]: watch }, slot, fallback), watch)
  assert.equal(landingVideoSource({ [slot]: 'https://example.com/video' }, slot, fallback), fallback)
})

test('the AitoCodex presentation accepts only its published local file or a YouTube video', () => {
  const slot = 'codex-presentation'
  const localFile = '/public/landing-videos/codex-presentation/file/' + '1'.repeat(24)
  assert.equal(landingVideoSource({ [slot]: localFile }, slot, fallback), localFile)
  assert.equal(landingVideoSource({ [slot]: 'https://outside.example' + localFile }, slot, fallback), fallback)
  assert.equal(landingVideoSource({ [slot]: localFile + '?download' }, slot, fallback), fallback)
  assert.equal(landingVideoSource({ 'home-presentation': localFile }, 'home-presentation', fallback), fallback)
})

test('each labeled landing slot is wired to a unique public monitor', async () => {
  const files = ['pages/AitoLanding3DPage.vue', 'pages/WhatsAppBotBuilderProductPage.vue', 'components/DesktopSolutionFeatures.vue',
    'pages/AitoTokensPage.vue', 'pages/AitoLearnLaunchPage.vue', 'pages/AitoCodexLandingPage.vue', 'pages/AitoAffiliateLandingPage.vue',
    'components/AitoCodexInstallVideo.vue', 'data/aitoHelp.js']
  const sources = (await Promise.all(files.map(file => readFile(new URL('../src/' + file, import.meta.url), 'utf8')))).join('\n')
  const ids = landingVideoPages.filter(page => !page.path.startsWith('/admin/')).flatMap(page => page.slots.map(slot => slot.id))
  assert.equal(ids.length, new Set(ids).size)
  for (const id of ids) assert.equal(sources.split(id).length - 1, 1, id)
})

test('the AitoZap admin video slot points to the embedded help page', async () => {
  const page = landingVideoPages.find(item => item.path === '/admin/comunicacao/help');
  assert.deepEqual(page?.slots.map(({ id, anchor }) => ({ id, anchor })), [{ id: 'aitozap-home', anchor: 'apresentacao' }]);
  const workspace = await readFile(new URL('../communications/frontend/src/pages/HelpPage.vue', import.meta.url), 'utf8');
  assert.match(workspace, /aitozap-home/);
  assert.match(workspace, /id="apresentacao"/);
});

test('each help guide and index has an independent admin video slot above its heading', async () => {
  const help = await readFile(new URL('../src/pages/AitoHelpPage.vue', import.meta.url), 'utf8')
  const configured = landingVideoPages.filter(page => page.path.startsWith('/ajuda')).map(page => page.slots[0])
  assert.deepEqual(configured.map(slot => slot.id), [helpIndex.videoSlot, ...helpTopics.map(topic => topic.videoSlot)])
  assert.ok(configured.every(slot => slot.anchor === 'tutorial'))
  assert.match(help, /id="tutorial"[\s\S]*?<LandingVideoMonitor[\s\S]*?:video-slot="topic\?\.videoSlot \|\| helpIndex.videoSlot"[\s\S]*?<h1>/)
  for (const topic of helpTopics) {
    const screenshot = await readFile(new URL('../public' + topic.screenshot, import.meta.url))
    assert.equal(screenshot.readUInt32BE(16), topic.screenshotWidth)
    assert.equal(screenshot.readUInt32BE(20), topic.screenshotHeight)
    assert.equal(landingVideoSource({ [topic.videoSlot]: watch }, topic.videoSlot, ''), watch)
    assert.equal(landingVideoSource({ [topic.videoSlot]: null }, topic.videoSlot, ''), '')
  }
})

test('both Codex dialogs reuse the same configurable installation monitor', async () => {
  for (const file of ['AitoCodexOffer.vue', 'AitoCodexInstallDialog.vue']) {
    const source = await readFile(new URL('../src/components/' + file, import.meta.url), 'utf8')
    assert.match(source, /<AitoCodexInstallVideo\b/, file)
  }
})
