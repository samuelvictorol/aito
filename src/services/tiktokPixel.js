const pixelId = 'DCDLPTRC77U7JI3SBHR0'
const pixelUrl = 'https://analytics.tiktok.com/i18n/pixel/events.js'
const consentKey = 'aito.ad-measurement.v1'
const clickKey = 'aito.tiktok-click.v1'
const clickLifetime = 7 * 24 * 60 * 60 * 1000
const hosts = new Set(['aitoia.app', 'www.aitoia.app', 'aitosoftwares.com', 'www.aitosoftwares.com'])
const publicPaths = new Set(['/', '/videostudio', '/estudio-de-video', '/marketing-studio', '/marketingstudio', '/chat', '/aitoia', '/ia',
  '/aitotokens', '/sobre', '/quem-somos', '/links', '/links-servicos'])
const clickIdPattern = /^[A-Za-z0-9_.~-]{1,512}$/
const testIdPattern = new RegExp(`^${pixelId}_\\d{10}$`)

function readStorage(browser, key) {
  try { return browser?.localStorage.getItem(key) } catch { return null }
}

function writeStorage(browser, key, value) {
  try {
    if (value === null) browser.localStorage.removeItem(key)
    else browser.localStorage.setItem(key, value)
  } catch { /* Advertising measurement is optional when storage is unavailable. */ }
}

function storedConsent(browser) {
  const value = readStorage(browser, consentKey)
  return value === 'accepted' || value === 'rejected' ? value : null
}

function websiteUrl(address) {
  try {
    const url = new URL(address)
    if (url.protocol === 'https:' && !url.port && !url.username && !url.password && hosts.has(url.hostname)) return url
  } catch { /* Unknown URLs cannot report events. */ }
  return null
}

export function tiktokMeasurementHost(address) { return Boolean(websiteUrl(address)) }

export function tiktokPublicLanding(address) {
  const url = websiteUrl(address)
  return url && publicPaths.has(url.pathname) && !url.hash ? url : null
}

export function tiktokEligiblePage(address) {
  const url = tiktokPublicLanding(address)
  if (!url) return null
  const params = [...url.searchParams]
  if (params.length > 1) return null
  if (params.length) {
    const [key, value] = params[0]
    if (!(key === 'ttclid' && clickIdPattern.test(value)) && !(key === 'tt_test_id' && testIdPattern.test(value))) return null
  }
  return url
}

function installPixel(browser) {
  if (browser.ttq) return Promise.resolve(browser.ttq)
  const ttq = []
  const methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group',
    'enableCookie', 'disableCookie', 'holdConsent', 'revokeConsent', 'grantConsent']
  const defer = (queue, method) => { queue[method] = (...args) => queue.push([method, ...args]) }
  methods.forEach(method => defer(ttq, method))
  const instance = []
  instance._u = pixelUrl
  ttq._i = { [pixelId]: instance }
  ttq._t = { [pixelId]: Date.now() }
  ttq._o = { [pixelId]: { historyObserver: false } }
  ttq.instance = id => {
    const queue = ttq._i[id] || []
    methods.forEach(method => defer(queue, method))
    return queue
  }
  ttq.holdConsent()
  browser.TiktokAnalyticsObject = 'ttq'
  browser.ttq = ttq
  return new Promise((resolve, reject) => {
    const script = browser.document.createElement('script')
    script.async = true
    script.referrerPolicy = 'no-referrer'
    script.src = `${pixelUrl}?sdkid=${pixelId}&lib=ttq`
    script.onload = () => resolve(browser.ttq)
    script.onerror = () => {
      delete browser.ttq
      script.remove()
      reject(new Error('TikTok Pixel unavailable'))
    }
    browser.document.head.append(script)
  })
}

export function createTikTokPixel(browser, { now = Date.now, load = installPixel } = {}) {
  let consent = storedConsent(browser)
  let sdk
  let loading
  let lastPage = null
  let paused = true
  const checkouts = new Set()

  function stopPageEvents() {
    if (!paused) sdk?.revokeConsent?.()
    paused = true
    lastPage = null
  }

  function revoke() {
    stopPageEvents()
    sdk?.disableCookie?.()
    writeStorage(browser, clickKey, null)
    if (sdk && browser?.document && websiteUrl(browser.location.href)) {
      const domain = browser.location.hostname.replace(/^www\./, '')
      for (const cookie of ['_ttp', '_tt_enable_cookie', 'ttclid', 'ttcsid', `ttcsid_${pixelId}`]) {
        browser.document.cookie = `${cookie}=; Max-Age=0; Path=/; Secure`
        browser.document.cookie = `${cookie}=; Max-Age=0; Path=/; Domain=${domain}; Secure`
      }
    }
  }

  function setConsent(value) {
    if (value !== 'accepted' && value !== 'rejected') return
    consent = value
    writeStorage(browser, consentKey, value)
    if (value === 'rejected') revoke()
    else void trackPage()
  }

  function syncConsent() {
    const saved = storedConsent(browser)
    if (saved === consent) return consent
    consent = saved
    if (consent === 'accepted') void trackPage()
    else revoke()
    return consent
  }

  function eligible() { return consent === 'accepted' && tiktokEligiblePage(browser?.location.href) }

  async function trackPage() {
    const landing = consent === 'accepted' && tiktokPublicLanding(browser?.location.href)
    const [click, duplicate] = landing ? landing.searchParams.getAll('ttclid') : []
    if (typeof click === 'string' && duplicate === undefined && clickIdPattern.test(click)) {
      writeStorage(browser, clickKey, JSON.stringify({ ttclid: click, expires: now() + clickLifetime }))
    }
    const url = eligible()
    if (!url) { stopPageEvents(); return }
    try {
      loading ||= load(browser)
      sdk = await loading
      if (!eligible() || browser.location.href !== url.href || lastPage === url.href) return
      if (paused) {
        sdk.grantConsent?.()
        sdk.enableCookie?.()
      }
      paused = false
      lastPage = url.href
      sdk.page()
      if (url.pathname === '/aitotokens') sdk.track('ViewContent', { contents: [{ content_id: 'aitotokens', content_type: 'product' }] })
    } catch { loading = null }
  }

  function pauseBeforeNavigation(fullPath) {
    if (!browser) return
    const destination = new URL(fullPath, browser.location.href)
    if (!tiktokEligiblePage(destination.href)) stopPageEvents()
  }

  function attribution() {
    const url = websiteUrl(browser?.location.href)
    if (consent !== 'accepted' || !url || url.searchParams.has('tt_test_id')) return {}
    try {
      const click = JSON.parse(readStorage(browser, clickKey))
      if (click && Number.isSafeInteger(click.expires) && click.expires > now() && typeof click.ttclid === 'string' && clickIdPattern.test(click.ttclid)) {
        return { tiktokAttribution: { consent: true, ttclid: click.ttclid } }
      }
      writeStorage(browser, clickKey, null)
    } catch { writeStorage(browser, clickKey, null) }
    return {}
  }

  async function trackCheckout({ orderNsu, brlCents } = {}) {
    if (!eligible() || typeof orderNsu !== 'string' || !orderNsu || !Number.isSafeInteger(brlCents) || brlCents <= 0 || checkouts.has(orderNsu)) return false
    await trackPage()
    if (!eligible() || paused || !sdk || checkouts.has(orderNsu)) return false
    try {
      sdk.track('InitiateCheckout', { currency: 'BRL', value: brlCents / 100 })
      checkouts.add(orderNsu)
      return true
    } catch { return false }
  }

  return { consent: () => consent, setConsent, syncConsent, trackPage, pauseBeforeNavigation, attribution, trackCheckout }
}

export const tiktokPixel = createTikTokPixel(typeof window === 'undefined' ? null : window)
