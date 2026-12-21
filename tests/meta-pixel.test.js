import assert from 'node:assert/strict'
import test from 'node:test'
import { createMetaPixel, metaEligiblePage } from '../src/services/metaPixel.js'

const id = '123456789101112'
const epoch = 1781200000123
function fixture(url = 'https://aitoia.app/', options = {}) {
  const storage = new Map()
  const calls = [], changes = []
  const fbq = (...args) => calls.push(args)
  const browser = {
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: key => storage.delete(key),
    },
    document: { cookie: '' },
    location: new URL(url),
    dispatchEvent: event => changes.push(event.type),
  }
  let loads = 0
  const config = { id, load: async () => { loads++; return fbq }, now: () => epoch, ...options }
  const pixel = createMetaPixel(browser, config)
  const events = () => calls.filter(([command]) => command.startsWith('track'))
  return { storage, calls, changes, fbq, browser, config, pixel, events, loads: () => loads }
}

test('an absent or invalid ID keeps both attribution and Pixel off, even with stored consent', async () => {
  for (const invalid of ['', undefined, '0', '1234X', '12345678?token=1']) {
    const { storage, browser, config, loads } = fixture(undefined, { id: invalid })
    storage.set('aito.meta-measurement.v1', 'accepted')
    const pixel = createMetaPixel(browser, config)
    assert.equal(pixel.configured, false)
    assert.equal(pixel.enabled(), false)
    assert.deepEqual(pixel.attribution(), {})
    await pixel.trackPage()
    assert.equal(loads(), 0)
  }
})

test('Meta requires its own opt-in, even for visitors who accepted TikTok', async () => {
  const { browser, storage, config, changes, events, loads } = fixture('https://aitosoftwares.com/links?fbclid=Meta-click')
  storage.set('aito.ad-measurement.v1', 'accepted')
  const pixel = createMetaPixel(browser, config)
  await pixel.trackPage()
  await pixel.track('Contact')
  assert.deepEqual(pixel.attribution(), {})
  assert.equal(loads(), 0)
  assert.equal(storage.size, 1)
  pixel.setConsent('accepted')
  await pixel.trackPage()
  assert.equal(loads(), 1)
  assert.deepEqual(events(), [['trackSingle', id, 'PageView', {}]])
  storage.set('aito.meta-measurement.v1', 'rejected')
  assert.equal(pixel.syncConsent(), 'rejected')
  assert.deepEqual(changes, ['aito:meta-consent-change', 'aito:meta-consent-change'])
  assert.equal(storage.has('aito.meta-click.v1'), false)
  assert.equal(storage.get('aito.ad-measurement.v1'), 'accepted')
  assert.equal(await pixel.track('ViewPlans'), false)
  assert.deepEqual(pixel.attribution('/links'), {})
})

test('a stale opt-in cannot override revocation if the browser blocks writes', async () => {
  const { browser, pixel, events } = fixture()
  pixel.setConsent('accepted')
  await pixel.trackPage()
  const count = events().length
  browser.localStorage.setItem = browser.localStorage.removeItem = () => { throw Error('denied') }
  pixel.setConsent('rejected')
  assert.equal(pixel.syncConsent({ key: 'unrelated' }), 'rejected')
  assert.equal(pixel.syncConsent(), 'rejected')
  await pixel.trackPage()
  assert.equal(events().length, count)
  assert.deepEqual(pixel.attribution(), {})
})

test('a direct project link can offer consent without starting the SDK', async () => {
  const { pixel, browser, loads } = fixture('https://aitoia.app/recarga/projeto#private')
  assert.ok(pixel.canOffer(browser.location.href))
  pixel.setConsent('accepted')
  await pixel.trackPage()
  assert.equal(loads(), 0)
  assert.deepEqual(pixel.attribution(), { metaAttribution: { consent: true, sourceUrl: 'https://aitoia.app/aitotokens' } })
})

test('the SDK only sees recognized public routes and campaign parameters', () => {
  for (const address of [
    'https://www.aitoia.app/aitotokens?pacote=500#pacotes', 'https://aitosoftwares.com/links?fbclid=ok&utm_campaign=IA-2026&utm_medium=paid_social',
    'https://www.aitosoftwares.com/whatsapp-solucoes#planos', 'https://aitoia.app/videostudio?tab=ferramentas&ferramenta=reels',
  ]) assert.ok(metaEligiblePage(address), address)
  for (const address of [
    'https://aitoia.app/admin', 'https://aitoia.app/auth/google/callback#code=private', 'https://aitoia.app/recarga/projeto#secret',
    'https://aitoia.app/chat?email=secret', 'https://aitoia.app/videostudio?draft=private', 'https://aitoia.app/apps',
    'https://aitoia.app/#token=private', 'https://aitoia.app/?fbclid=x&fbclid=y', 'https://aitoia.app/?fbclid=private%40email.com',
    'https://aitoia.app/?utm_term=a%40b.cc', 'https://aitoia.app/?utm_content=foo&access_token=secret', 'https://aitoia.app:123/links',
    'https://aitoia.app.evil.example/', 'https://user:pass@aitoia.app/', 'http://aitoia.app/', 'https://localhost/',
  ]) assert.equal(metaEligiblePage(address), null, address)
})

test('route changes report one page and fixed product events, never tabs, content from the URL or a client Purchase', async () => {
  const { browser, pixel, events, loads } = fixture()
  pixel.setConsent('accepted')
  await Promise.all([pixel.trackPage(), pixel.trackPage()])
  for (const path of ['/videostudio', '/videostudio?tab=scenes', '/marketing-studio', '/chat', '/aitotokens',
    '/aitotokens#pacotes', '/whatsapp-solucoes', '/whatsapp-solucoes/prototipo']) {
    browser.location = new URL(path, browser.location)
    await pixel.trackPage()
  }
  assert.deepEqual(events().map(row => row[2]), [
    'PageView', 'ViewContent', 'VideoStudioOpened', 'PageView', 'ViewContent', 'VideoStudioOpened',
    'PageView', 'ViewContent', 'MarketingStudioOpened', 'PageView', 'ViewContent', 'PageView', 'ViewContent',
    'PageView', 'ViewContent', 'PageView', 'DemoOpened',
  ])
  assert.equal(loads(), 1)
  assert.equal(await pixel.track('Purchase'), false)
  assert.equal(await pixel.track('PageView'), false)
})

test('checkout is counted once in BRL, standard/custom events are distinct, no order or lead ID leaves the browser', async () => {
  const { pixel, events } = fixture('https://www.aitosoftwares.com/aitotokens')
  pixel.setConsent('accepted')
  const checkout = { orderNsu: 'private-order', brlCents: 8990 }
  assert.deepEqual(await Promise.all([pixel.trackCheckout(checkout), pixel.trackCheckout(checkout)]), [true, false])
  assert.equal(await pixel.trackCheckout({ orderNsu: 'other', brlCents: 0 }), false)
  for (const name of ['CompleteRegistration', 'Contact', 'Lead', 'Lead', 'FirstGeneration', 'ViewPlans']) {
    await pixel.track(name, 'private-id')
  }
  assert.deepEqual(events().slice(2), [
    ['trackSingle', id, 'InitiateCheckout', { value: 89.9, currency: 'BRL', content_ids: ['aitotokens'] }],
    ['trackSingle', id, 'CompleteRegistration', {}], ['trackSingle', id, 'Contact', {}],
    ['trackSingle', id, 'Lead', {}], ['trackSingleCustom', id, 'FirstGeneration', {}],
    ['trackSingleCustom', id, 'ViewPlans', {}],
  ])
})

test('checkout attribution uses only allowed cookie values and public URLs, even on a private link or callback', async () => {
  let clock = epoch
  const { browser, pixel, events, calls } = fixture('https://aitosoftwares.com/links?fbclid=abc.123&utm_source=fb', { now: () => clock })
  browser.document.cookie = 'secret=abc; _fbp=fb.1.1781200000000.123456; _fbc=fb.1.1781200000000.old'
  pixel.setConsent('accepted')
  await pixel.trackPage()
  clock += 3000
  await pixel.trackPage()
  pixel.pauseBeforeNavigation('/recarga/projeto#token')
  assert.deepEqual(calls.at(-1), ['consent', 'revoke'])
  browser.location = new URL('/recarga/projeto#token', browser.location)
  assert.equal(await pixel.trackCheckout({ orderNsu: 'private', brlCents: 1000 }), false)
  const data = { consent: true, sourceUrl: 'https://aitosoftwares.com/aitotokens', fbp: 'fb.1.1781200000000.123456', fbc: 'fb.1.1781200000123.abc.123' }
  assert.deepEqual(pixel.attribution(), { metaAttribution: data })
  browser.location = new URL('/auth/google/callback#code=private', browser.location)
  assert.deepEqual(pixel.attribution('/links'), { metaAttribution: { ...data, sourceUrl: 'https://aitosoftwares.com/links' } })
  assert.equal(events().length, 1)
  clock += 7 * 86400000
  assert.equal(pixel.attribution().metaAttribution.fbc, undefined)
  browser.document.cookie = '_fbp=notvalid'
  assert.deepEqual(pixel.attribution(), { metaAttribution: { consent: true, sourceUrl: data.sourceUrl } })
  pixel.setConsent('rejected')
  assert.deepEqual(pixel.attribution(), {})
})

test('late SDK resolution cannot override revocation or navigation to a private page', async () => {
  for (const revoke of [true, false]) {
    let finish
    const { browser, pixel, calls, fbq } = fixture('https://aitoia.app/chat', { load: () => new Promise(resolve => { finish = resolve }) })
    pixel.setConsent('accepted')
    const pending = pixel.track('FirstGeneration')
    if (revoke) pixel.setConsent('rejected')
    else {
      pixel.pauseBeforeNavigation('/admin')
      browser.location = new URL('https://aitoia.app/admin')
    }
    finish(fbq)
    assert.equal(await pending, false)
    assert.deepEqual(calls, [])
  }
})

test('manual-only Pixel initializes once, after permission, without automatic history events', async () => {
  const { browser, pixel } = fixture('https://aitoia.app/links', { load: undefined })
  const scripts = []
  browser.document = { createElement: () => ({}), head: { append: script => scripts.push(script) } }
  assert.equal(browser.fbq, undefined)
  pixel.setConsent('accepted')
  const pending = pixel.trackPage()
  assert.equal(scripts.length, 1)
  assert.equal(scripts[0].src, 'https://connect.facebook.net/en_US/fbevents.js')
  assert.equal(scripts[0].referrerPolicy, 'no-referrer')
  assert.equal(browser.fbq.disablePushState, true)
  assert.deepEqual(browser.fbq.queue, [['consent', 'revoke']])
  scripts[0].onload()
  await pending
  assert.deepEqual(browser.fbq.queue.slice(1), [
    ['set', 'autoConfig', false, id], ['init', id], ['consent', 'grant'], ['trackSingle', id, 'PageView', {}],
  ])
  pixel.setConsent('rejected')
  assert.deepEqual(browser.fbq.queue.at(-1), ['consent', 'revoke'])
})

test('blocked storage and failed script cannot break checkout', async () => {
  const { browser, pixel } = fixture(undefined, { load: async () => { throw Error('blocked') } })
  Object.defineProperty(browser, 'localStorage', { get() { throw Error('denied') } })
  Object.defineProperty(browser.document, 'cookie', { get() { throw Error('denied') } })
  pixel.setConsent('accepted')
  assert.equal(await pixel.trackCheckout({ orderNsu: 'a', brlCents: 123 }), false)
  assert.deepEqual(pixel.attribution(), { metaAttribution: { consent: true, sourceUrl: 'https://aitoia.app/aitotokens' } })
  pixel.setConsent('rejected')
  assert.deepEqual(pixel.attribution(), {})
})
