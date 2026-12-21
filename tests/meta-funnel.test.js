import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parse } from '@babel/parser'
import { checkoutLink } from '../src/services/aitoiaChat.js'
import { safeReceiptUrl } from '../src/services/purchase-history.js'
import { createMetaPixel } from '../src/services/metaPixel.js'

// Run the actual handlers with an isolated DOM, API and pixels, without loading Quasar.
function fixture(file, name, dependencies) {
  let code = readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')
    .split('<script setup>').at(-1).split('</script>')[0]
  if (file.endsWith('.vue') || name === 'checkout') {
    let body = parse(code, { sourceType: 'module' }).program.body
    if (name === 'checkout') body = body.find(node => node.declaration?.id?.name === 'useAitoIA').declaration.body.body
    const handler = body.find(node => node.id?.name === name)
    code = code.slice(handler.start, handler.end)
  } else code = code.replace(/^import .+$/gm, '').replace(/^export /gm, '')
  return new Function(...Object.keys(dependencies), code + '\nreturn ' + name)(...Object.values(dependencies))
}

test('Lead requires a confirmed form or assistant save and Contact only counts the commercial WhatsApp action', () => {
  const events = []
  let click, response
  const metaPixel = { track: (...args) => events.push(args) }
  const api = { interceptors: { request: { use() {} }, response: { use(fn) { response = fn } } } }
  const install = fixture('services/lead-attribution.js', 'installLeadAttribution', {
    api, metaPixel, location: { pathname: '/sobre' }, document: { addEventListener(_, fn) { click = fn } },
  })
  install({ afterEach() {} })
  const save = (url, data, status = 201) => {
    const result = { config: { method: 'post', url }, data, status }
    assert.equal(response(result), result)
  }
  const received = { data: { id: 'lead-1', received: true } }
  save('/leads/visit', received)
  save('/leads', received, 422)
  save('/leads', { data: { received: false } })
  save('/site-assistant/start', { conversationToken: 'session' })
  const follow = (url, defaultPrevented = false) => {
    const link = Object.assign(new URL(url), { dataset: {}, getAttribute: () => url })
    click({ target: { closest: () => link }, defaultPrevented })
  }
  follow('https://wa.me/12345')
  follow('https://wa.me.example/5561982637685')
  follow('https://wa.me/5561982637685', true)
  assert.deepEqual(events, [])
  save('/leads', received)
  save('/site-assistant/start', { contactSaved: true })
  follow('https://wa.me/5561982637685?text=private')
  const open = fixture('pages/AitoLanding3DPage.vue', 'openCommercialWhatsapp', { metaPixel, window: { open() {} } })
  open('private')
  assert.deepEqual(events, [['Lead', 'lead-1'], ['Lead'], ['Contact'], ['Contact']])
})

test('legacy fbclid follows Meta consent without changing other campaign fields or exposing duplicate lead IDs', async () => {
  for (const id of ['', '123456']) {
    const events = []
    const window = new EventTarget()
    const location = window.location = new URL('https://aitoia.app/sobre?fbclid=new&utm_source=video&ttclid=tiktok')
    const document = window.document = { referrer: '', cookie: '', addEventListener() {} }
    const storage = new Map([['aito.campaign', JSON.stringify({ fbclid: 'old', gclid: 'google' })]])
    const sessionStorage = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) }
    const localStorage = window.localStorage = { ...sessionStorage, removeItem: key => storage.delete(key) }
    const metaPixel = createMetaPixel(window, { id, load: async () => (...args) => events.push(args) })
    let request, response
    const api = { interceptors: { request: { use(fn) { request = fn } }, response: { use(fn) { response = fn } } } }
    const install = fixture('services/lead-attribution.js', 'installLeadAttribution', {
      window, document, location, sessionStorage, localStorage, api, metaPixel, crypto: { randomUUID: () => 'fixture' },
    })
    install({ afterEach() {} })
    const lead = () => request({ method: 'post', url: '/leads', data: {} }).data.attribution
    const campaign = () => JSON.parse(storage.get('aito.campaign'))
    const original = { gclid: 'google', utm_source: 'video', ttclid: 'tiktok' }
    assert.equal(lead().fbclid, id ? undefined : 'new')
    assert.deepEqual(campaign(), id ? original : { ...original, fbclid: 'new' })
    if (!id) continue
    metaPixel.setConsent('accepted')
    assert.equal(lead().fbclid, 'new')
    assert.deepEqual(campaign(), { ...original, fbclid: 'new' })
    location.search = '?fbclid=new&utm_source=video'
    const saved = { config: { method: 'post', url: '/leads' }, status: 201, data: { data: { id: 'private-lead-id', received: true } } }
    response(saved)
    response(saved)
    await new Promise(resolve => setImmediate(resolve))
    assert.deepEqual(events.filter(args => args[2] === 'Lead'), [['trackSingle', id, 'Lead', {}]])
    location.search = '?utm_source=changed'
    metaPixel.setConsent('rejected')
    assert.equal(lead().fbclid, undefined)
    assert.deepEqual(campaign(), original)
  }
})

test('ViewPlans waits for loaded, visible offers and consent, once per open list', () => {
  const events = []
  let consent = false, notify
  const window = new EventTarget(), document = new EventTarget()
  const directive = fixture('directives/viewPlans.js', 'vViewPlans', {
    window, document, metaPixel: { configured: true, enabled: () => consent, track: name => events.push(name) },
    IntersectionObserver: class {
      constructor(callback) { notify = ratio => callback([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]) }
      observe() {}
      disconnect() {}
    },
  })
  const grid = {}
  directive.mounted(grid, { value: false })
  notify(0.6)
  directive.updated(grid, { value: true })
  assert.deepEqual(events, [])
  notify(0)
  consent = true
  window.dispatchEvent(new Event('aito:meta-consent-change'))
  document.hidden = true
  notify(0.6)
  assert.deepEqual(events, [])
  document.hidden = false
  document.dispatchEvent(new Event('visibilitychange'))
  notify(0.5)
  directive.updated(grid, { value: true })
  assert.deepEqual(events, ['ViewPlans'])
  directive.mounted(grid, { value: true })
  directive.beforeUnmount(grid)
  notify(1)
  assert.deepEqual(events, ['ViewPlans'])
  directive.mounted(grid, { value: true })
  notify(1)
  assert.deepEqual(events, ['ViewPlans', 'ViewPlans'])
})

test('web checkout sends both attributions and reports only a validated order at its actual discounted total', async () => {
  const events = [], requests = []
  const plan = { usdCents: 500, brlCents: 3000 }
  const quote = { couponCode: 'TEST', brlCents: 2700 }
  const order = { orderNsu: 'order-1', usdCents: 500, brlCents: 2700, url: 'https://invalid.example/pay' }
  const metaAttribution = { consent: true, sourceUrl: 'https://aitoia.app/aitotokens' }
  const checkout = fixture('composables/useAitoIA.js', 'checkout', {
    checkoutLink, adminMode: {}, checkoutBusy: {}, sessionEpoch: 0, walletId: { value: 'web' },
    pending: {}, walletError: {}, paymentNotice: {}, loadHistory() {}, errorMessage: error => error.message,
    generationApi: { async post(_, body) { requests.push(body); return { data: { data: order } } } },
    metaPixel: { attribution: () => ({ metaAttribution }), trackCheckout: data => events.push(['meta', data]) },
    tiktokPixel: { attribution: () => ({ tiktokAttribution: { consent: true } }), trackCheckout: data => events.push(['tiktok', data]) },
  })
  assert.equal(await checkout(plan, quote), false)
  assert.deepEqual(events, [])
  order.url = 'https://checkout.infinitepay.io/pay'
  assert.equal(await checkout(plan, quote), true)
  assert.deepEqual(requests.at(-1), {
    walletId: 'web', usdCents: 500, expectedBrlCents: 2700, couponCode: 'TEST', metaAttribution, tiktokAttribution: { consent: true },
  })
  const event = { orderNsu: 'order-1', brlCents: 2700 }
  assert.deepEqual(events, [['tiktok', event], ['meta', event]])
})

test('private project checkout forwards only allowed attribution without invoking browser tracking', async () => {
  for (const attribution of [{}, { metaAttribution: { consent: true, sourceUrl: 'https://aitoia.app/aitotokens' } }]) {
    const requests = [], payments = []
    const buy = fixture('pages/ProjectRechargePage.vue', 'buy', {
      safeReceiptUrl, session: {}, buying: {}, order: {}, error: {}, checkError: {}, selected: { value: 500 },
      offers: { value: { checkoutConfigured: true, plans: [{ usdCents: 500, brlCents: 3000 }] } },
      tiktokPixel: { attribution: () => ({}) }, metaPixel: { attribution: () => attribution },
      async call(_, action, body) {
        requests.push([action, body])
        return { orderNsu: 'order-1', url: 'https://checkout.infinitepay.io/pay' }
      },
      openPaymentCheckout: url => payments.push(url),
    })
    await buy()
    assert.deepEqual(requests, [['checkout', { usdCents: 500, expectedBrlCents: 3000, ...attribution }]])
    assert.deepEqual(payments, ['https://checkout.infinitepay.io/pay'])
  }
})
