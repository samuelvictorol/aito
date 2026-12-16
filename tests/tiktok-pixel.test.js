import assert from 'node:assert/strict'
import test from 'node:test'
import { createTikTokPixel, tiktokEligiblePage } from '../src/services/tiktokPixel.js'

function fixture(address = 'https://aitoia.app/?ttclid=test-click') {
  const storage = new Map()
  const events = []
  const sdk = {
    grantConsent: () => events.push(['grant']),
    enableCookie: () => events.push(['enableCookie']),
    revokeConsent: () => events.push(['revoke']),
    disableCookie: () => events.push(['disableCookie']),
    page: () => events.push(['page']),
    track: (...args) => events.push(args),
  }
  const browser = { location: new URL(address), localStorage: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
  } }
  return { browser, events, sdk, storage }
}

test('the pixel loader allows public routes and one validated TikTok click or test parameter', () => {
  assert.ok(tiktokEligiblePage('https://aitoia.app/?ttclid=click-id_123'))
  assert.ok(tiktokEligiblePage('https://aitosoftwares.com/aitotokens'))
  assert.ok(tiktokEligiblePage('https://aitosoftwares.com/links?ttclid=click-id_123'))
  assert.ok(tiktokEligiblePage('https://aitoia.app/links-servicos'))
  assert.ok(tiktokEligiblePage('https://aitoia.app/aitotokens?tt_test_id=DCDLPTRC77U7JI3SBHR0_1796956019'))
  for (const url of [
    'https://aitoia.app/?ttclid=a&ttclid=b', 'https://aitoia.app/?ttclid=a&ttclid=', 'https://aitoia.app/?ttclid=email%40example.com',
    'https://aitoia.app/?email=example', 'https://aitoia.app/?ttclid=a#private', 'https://aitoia.app/recarga/projeto#secret',
    'https://aitoia.app/aitotokens?tt_test_id=another-pixel_1796956019',
    'https://aitoia.app/auth/google/callback', 'https://aitoia.app/apps', 'https://aitoia.app.evil.example/',
    'https://name:password@aitoia.app/', 'http://aitoia.app/', 'https://localhost/',
  ]) assert.equal(tiktokEligiblePage(url), null, url)
})

test('only accepted consent can activate the pixel, and each verified BRL checkout is reported once', async () => {
  const { browser, sdk, storage, events } = fixture()
  let loads = 0
  const pixel = createTikTokPixel(browser, { load: async () => { loads++; return sdk } })
  await pixel.trackPage()
  assert.equal(loads, 0)
  assert.equal(storage.size, 0)
  assert.deepEqual(pixel.attribution(), {})
  pixel.setConsent('accepted')
  await pixel.trackPage()
  assert.equal(loads, 1)
  assert.deepEqual(pixel.attribution(), { tiktokAttribution: { consent: true, ttclid: 'test-click' } })
  assert.deepEqual(events, [['grant'], ['enableCookie'], ['page']])
  assert.equal(await pixel.trackCheckout({ orderNsu: 'test-order', brlCents: 2450 }), true)
  assert.equal(await pixel.trackCheckout({ orderNsu: 'test-order', brlCents: 2450 }), false)
  assert.equal(await pixel.trackCheckout({ orderNsu: 'bad-order', brlCents: -1 }), false)
  assert.deepEqual(events.at(-1), ['InitiateCheckout', { currency: 'BRL', value: 24.5 }])
  pixel.setConsent('rejected')
  assert.deepEqual(pixel.attribution(), {})
  assert.deepEqual(events.slice(-2), [['revoke'], ['disableCookie']])
  assert.equal(await pixel.trackCheckout({ orderNsu: 'second-order', brlCents: 2450 }), false)
})

test('marketing attribution survives checkout navigation without exposing a private page to the browser pixel', async () => {
  const { browser, sdk, events } = fixture('https://aitoia.app/?ttclid=valid&utm_source=campaign')
  let time = 1000
  const pixel = createTikTokPixel(browser, { now: () => time, load: async () => sdk })
  pixel.setConsent('accepted')
  await pixel.trackPage()
  assert.deepEqual(events, [])
  assert.deepEqual(pixel.attribution(), { tiktokAttribution: { consent: true, ttclid: 'valid' } })

  browser.location = new URL('https://aitoia.app/aitotokens')
  await pixel.trackPage()
  assert.deepEqual(events.slice(-2).map(event => event[0]), ['page', 'ViewContent'])
  pixel.pauseBeforeNavigation('/recarga/projeto#secret')
  assert.equal(events.at(-1)[0], 'revoke')
  browser.location = new URL('https://aitoia.app/recarga/projeto#secret')
  await pixel.trackPage()
  assert.equal(await pixel.trackCheckout({ orderNsu: 'project-order', brlCents: 2400 }), false)
  assert.equal(events.at(-1)[0], 'revoke')
  assert.deepEqual(pixel.attribution(), { tiktokAttribution: { consent: true, ttclid: 'valid' } })
  time += 8 * 24 * 60 * 60 * 1000
  assert.deepEqual(pixel.attribution(), {})
})

test('TikTok test sessions report page content without recording a production checkout attribution', async () => {
  const { browser, sdk, events } = fixture()
  const pixel = createTikTokPixel(browser, { load: async () => sdk })
  pixel.setConsent('accepted')
  await pixel.trackPage()
  assert.equal(pixel.attribution().tiktokAttribution.ttclid, 'test-click')
  browser.location = new URL('https://aitoia.app/aitotokens?tt_test_id=DCDLPTRC77U7JI3SBHR0_1796956019')
  await pixel.trackPage()
  assert.equal(events.at(-1)[0], 'ViewContent')
  assert.deepEqual(pixel.attribution(), {})
})

test('late script initialization cannot send events after navigation to a sensitive URL', async () => {
  const { browser, events, sdk } = fixture()
  let resolveSdk
  const pixel = createTikTokPixel(browser, { load: () => new Promise(resolve => { resolveSdk = resolve }) })
  pixel.setConsent('accepted')
  const reporting = pixel.trackPage()
  pixel.pauseBeforeNavigation('/auth/google/callback?code=secret')
  browser.location = new URL('https://aitoia.app/auth/google/callback?code=secret')
  resolveSdk(sdk)
  await reporting
  assert.deepEqual(events, [])
})

test('browser bootstrap queues consent before loading any script and disables automatic SPA pageviews', async () => {
  const { browser } = fixture()
  const scripts = []
  browser.document = { createElement: () => ({}), head: { append: script => scripts.push(script) } }
  const pixel = createTikTokPixel(browser)
  assert.equal(browser.ttq, undefined)
  assert.equal(scripts.length, 0)
  pixel.setConsent('accepted')
  const pageReport = pixel.trackPage()
  assert.equal(scripts.length, 1)
  assert.equal(scripts[0].src, 'https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=DCDLPTRC77U7JI3SBHR0&lib=ttq')
  assert.equal(scripts[0].referrerPolicy, 'no-referrer')
  assert.equal(browser.ttq._o.DCDLPTRC77U7JI3SBHR0.historyObserver, false)
  assert.deepEqual(Array.from(browser.ttq), [['holdConsent']])
  scripts[0].onload()
  await pageReport
  assert.deepEqual(Array.from(browser.ttq), [['holdConsent'], ['grantConsent'], ['enableCookie'], ['page']])
})
