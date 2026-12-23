import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import routes from '../src/router/routes.js'
import { desktopDemoSupports, isPrototypePath, prototypeRedirect } from '../communications/frontend/src/services/prototype-mode.js'
import { createAppNavigation, createDesktopDemoNavigation } from '../communications/frontend/src/services/app-navigation.js'
import { prototypeSection } from '../communications/frontend/src/services/prototype-data.js'
import { SHOWROOM_STEPS, restoreTour } from '../communications/frontend/src/services/prototype-tour.js'
import { chatbotTabs } from '../communications/frontend/src/services/communication-studios.js'
import { createHelpGuides } from '../communications/frontend/src/services/help-guides.js'
import { prototypeRead } from '../communications/frontend/src/services/prototype-api.js'
import { communicationUrl, communicationPayload } from '../communications/frontend/src/services/communication-urls.js'
import { protectedMediaPath } from '../communications/frontend/src/modules/whatsapp-web/media-url.js'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('embedded prototype remains an isolated demo under the new public mount',()=>{
  assert.equal(isPrototypePath('/comunicacao/app/prototype/whatsapp-web/flows/demo-flow'),true)
  assert.equal(isPrototypePath('/comunicacao/app/whatsapp-web'),false)
  assert.equal(isPrototypePath('/admin/comunicacao'),false)
})
test('AitoZap desktop demo only presents available screens and preserves hosted administration', () => {
  const links = menu => menu.flatMap(item => item.children || [item]).map(item => item.to).filter(Boolean)
  const demo = links(createDesktopDemoNavigation())
  const admin = links(createAppNavigation({ aitozapPreview: true }))
  const help = createHelpGuides().filter(item => desktopDemoSupports(item.to))
  for (const path of ['/collaborators', '/app-mobile', '/administrators', '/logins']) {
    assert.ok(admin.includes(path))
    assert.ok(!demo.includes(path))
    assert.ok(!help.some(item => item.to === path))
    assert.equal(prototypeSection('/prototype' + path), null)
  }
  for (const path of ['/contacts', '/telegram', '/email', '/agent-ai/chatbot?tab=conversations', '/agent-ai/campaigns?tab=conversations']) {
    assert.ok(demo.includes(path))
  }
  for (const path of demo) assert.ok(prototypeSection('/prototype' + path), path)
  const tabs = chatbotTabs.filter(item => desktopDemoSupports('/whatsapp-web' + item.path))
  assert.ok(tabs.some(item => item.key === 'flows'))
  assert.ok(!tabs.some(item => item.key === 'team'))
  for (const step of SHOWROOM_STEPS) assert.equal(prototypeSection(step.path)?.key, step.key)
  assert.equal(restoreTour({ step: 'mobile', started: true }).index, 0)
})
test('bookmarks for discontinued demo views return to a working public screen', () => {
  for (const path of ['login', 'colaborador', 'colaboradores', 'whatsapp-web/atendente', 'whatsapp-web/colaboradores', 'app-mobile/cloud', 'app-mobile/web']) {
    assert.equal(prototypeRedirect({ path: '/prototype/' + path }), '/prototype/agent-ai')
  }
  const path = '/prototype/agent-ai/chatbot'
  assert.equal(prototypeRedirect({ path, query: { tab: 'team' } }), path + '?tab=conversations')
  assert.equal(prototypeRedirect({ path, query: { tab: 'flows' } }), undefined)
})
test('demo WhatsApp settings return one account and valid automation lists', () => {
  const readWeb = url => prototypeRead({ baseURL:'/api/whatsapp-web', url })
  const account = readWeb('/conversation-profile')
  assert.equal(account.canChoose, false)
  assert.deepEqual(account.profiles.map(item => item.role), ['admin'])
  for (const kind of ['allowlist', 'blocklist']) {
    const { items, contactIds } = readWeb('/settings/automation-' + kind)
    assert.deepEqual(contactIds, items.map(item => item.id))
  }
})
test('stored media links are remapped without altering opaque signatures or third party content',()=>{
  assert.equal(communicationUrl('/api/media/abc?sig=opaque'),'/comunicacao/api/media/abc?sig=opaque')
  assert.equal(communicationUrl('https://notify-flow.onrender.com/invite/demo','https://aitosoftwares.com'),'https://aitosoftwares.com/comunicacao/app/invite/demo')
  assert.equal(communicationUrl('https://example.com/api/media/abc'),'https://example.com/api/media/abc')
  assert.deepEqual(communicationPayload({media:{url:'/api/media/abc'},token:'nf_live_opaque'}),{media:{url:'/comunicacao/api/media/abc'},token:'nf_live_opaque'})
  assert.equal(protectedMediaPath('https://notify-flow.onrender.com/api/whatsapp-web/assets/abc/content?sig=opaque','/comunicacao/api/whatsapp-web','https://aitosoftwares.com'),'/assets/abc/content?sig=opaque')
  assert.equal(protectedMediaPath('https://evil.test/api/whatsapp-web/assets/abc/content','/comunicacao/api/whatsapp-web','https://aitosoftwares.com'),null)
})
test('host gates administration and exposes the public prototype separately; landing floats are never suppressed',()=>{
  assert.equal(routes.find(r=>r.name==='communication-admin').meta.requiresAuth,'admin')
  assert.equal(routes.find(r=>r.name==='communication-demo').meta.communicationDemo,true)
  assert.ok(routes.find(r=>r.name==='communication-demo').alias.includes('/whatsapp-solucoes/prototipo/:section(.*)*'))
  assert.ok(routes.find(r=>r.name==='communication-demo').alias.includes('/prototipo/:section(.*)*'))
  assert.ok(routes.find(r=>r.name==='communication-system'))
  assert.doesNotMatch(read('src/pages/WhatsAppBotBuilderProductPage.vue'),/demoInView|v-show="!demo/)
  const bridge=read('communications/frontend/src/services/embedded-session.js')
  assert.match(bridge,/event\.origin !== location\.origin/)
  assert.match(bridge,/event\.source !== window\.parent/)
  assert.doesNotMatch(bridge,/aito_admin_token/)
})

test('Netlify preserves API/session proxies and independent SPA fallbacks with automatic child dependency installation',()=>{
  const redirects=read('public/_redirects')
  assert.ok(redirects.indexOf('/comunicacao/api/*')<redirects.indexOf('/comunicacao/app/*'))
  assert.ok(redirects.indexOf('/comunicacao/app/*')<redirects.lastIndexOf('/* /index.html'))
  assert.match(redirects,/\/comunicacao\/session https:\/\/api\.aitosoftwares\.com\/comunicacao\/session 200!/)
  assert.match(JSON.parse(read('package.json')).scripts.prebuild,/npm ci --prefix communications\/frontend/)
  assert.match(read('communications/frontend/vite.config.js'),/VITE_SOCKET_URL.*https:\/\/api\.aitosoftwares\.com/)
  assert.doesNotMatch(redirects,/^\/comunicacao\/app\s+\/comunicacao\/app\//m)
  assert.match(read('netlify.toml'),/command = "npm run build"/)
  assert.match(read('netlify.toml'),/publish = "dist\/spa"/)
})
