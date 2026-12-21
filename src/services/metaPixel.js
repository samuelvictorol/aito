import { tiktokMeasurementHost } from './tiktokPixel.js'

const consentKey = 'aito.meta-measurement.v1'
const clickKey = 'aito.meta-click.v1'
const clickLifetime = 7 * 24 * 60 * 60 * 1000
const publicPages = new Map([
  ['/links', ''], ['/links-servicos', ''], ['/sobre', ''], ['/quem-somos', ''],
  ['/ajuda', ''], ['/ajuda/video', ''], ['/ajuda/chat', ''], ['/ajuda/marketing', ''],
  ['/afiliados', ''], ['/aitolearn', 'aitolearn'], ['/aito-codex', 'aitocodex'],
  ['/whatsapp-solucoes', 'aitozap'], ['/aitotokens', 'aitotokens'],
  ['/chat', 'chat'], ['/ia', 'chat'], ['/aitoia', 'chat'],
  ['/', 'video'], ['/videostudio', 'video'], ['/estudio-de-video', 'video'],
  ['/marketing-studio', 'marketing'], ['/marketingstudio', 'marketing'],
  ['/whatsapp-solucoes/teste-gratis', 'demo'], ['/whatsapp-solucoes/prototipo', 'demo'], ['/prototipo', 'demo'],
])
const openEvents = { video: 'VideoStudioOpened', marketing: 'MarketingStudioOpened', demo: 'DemoOpened' }
const namedEvents = new Set(['Lead', 'Contact', 'ViewPlans', 'CompleteRegistration', 'FirstGeneration'])
const standardEvents = new Set(['PageView', 'ViewContent', 'Contact', 'Lead', 'CompleteRegistration', 'InitiateCheckout'])
const clickPattern = /^[A-Za-z0-9_.~-]{1,512}$/
const fbpPattern = /^fb\.[012]\.\d{13}\.\d{1,20}$/
const fbcPattern = /^fb\.[012]\.\d{13}\.[A-Za-z0-9_.~-]{1,512}$/
const anchors = new Set(['#inicio', '#marcas', '#cases', '#solucoes', '#satisfacao', '#founder-samuel', '#founder-dion',
  '#contato', '#pacotes', '#precos-modelos', '#pacote', '#requisitos', '#planos', '#simulador-chatbot',
  '#apresentacao', '#demonstracao', '#instalacao', '#teste-desktop', '#vitrine', '#redes-sociais'])

function publicPage(address) {
  if (!tiktokMeasurementHost(address)) return null
  const url = new URL(address)
  return publicPages.has(url.pathname) ? url : null
}

// The SDK reads the actual page address. Never initialize it on a private link,
// OAuth return, arbitrary query string or project token (even after SPA navigation).
export function metaEligiblePage(address) {
  const url = publicPage(address)
  if (!url || (url.hash && !anchors.has(url.hash))) return null
  const seen = new Set()
  for (const [key, value] of url.searchParams) {
    if (seen.has(key)) return null
    seen.add(key)
    if (key === 'fbclid' && clickPattern.test(value)) continue
    if (/^utm_(source|medium|campaign|content|term|id)$/.test(key) && /^[\p{L}\d ._~-]{1,150}$/u.test(value)) continue
    if (key === 'pacote' && url.pathname === '/aitotokens' && /^\d{1,8}$/.test(value)) continue
    if (key === 'comprar' && url.pathname === '/whatsapp-solucoes' && value === '1') continue
    if (key === 'tab' && /^(ai|scenes|storyboard|voice|code|ferramentas|gifs|reels)$/.test(value)) continue
    if (key === 'modo' && value === 'ugc-creator') continue
    if (key === 'ferramenta' && /^(reels|gifs)$/.test(value)) continue
    return null
  }
  return url
}

function storage(browser, key, value) {
  try {
    if (value === undefined) return browser?.localStorage.getItem(key)
    if (value === null) browser.localStorage.removeItem(key)
    else browser.localStorage.setItem(key, value)
    return true
  } catch { /* Storage can be blocked. Fail closed on the next visit. */ }
}

function cookie(browser, name) {
  try {
    return browser.document.cookie.split(/;\s*/).find(part => part.startsWith(name + '='))?.slice(name.length + 1)
  } catch { return undefined }
}

function loadPixel(browser) {
  if (browser.fbq) return Promise.resolve(browser.fbq)
  const fbq = function (...args) {
    if (fbq.callMethod) fbq.callMethod(...args)
    else fbq.queue.push(args)
  }
  Object.assign(fbq, { push: fbq, loaded: true, version: '2.0', queue: [], disablePushState: true })
  browser.fbq = browser._fbq = fbq
  fbq('consent', 'revoke')
  return new Promise((resolve, reject) => {
    const script = browser.document.createElement('script')
    script.async = true
    script.referrerPolicy = 'no-referrer'
    script.src = 'https://connect.facebook.net/en_US/fbevents.js'
    script.onload = () => resolve(fbq)
    script.onerror = () => {
      if (browser.fbq === fbq) delete browser.fbq
      if (browser._fbq === fbq) delete browser._fbq
      script.remove()
      reject(new Error('Meta Pixel unavailable'))
    }
    browser.document.head.append(script)
  })
}

export function createMetaPixel(browser, { id = '', load = loadPixel, now = Date.now } = {}) {
  const pixelId = String(id).trim()
  const configured = /^[1-9]\d{4,23}$/.test(pixelId) && tiktokMeasurementHost(browser?.location.href)
  const preference = () => {
    const value = storage(browser, consentKey)
    return ['accepted', 'rejected'].includes(value) ? value : null
  }
  let consent = preference()
  let rejectionPending = false
  const enabled = () => configured && consent === 'accepted' && tiktokMeasurementHost(browser?.location.href)
  const eligible = () => enabled() && metaEligiblePage(browser.location.href)
  let loading, sdk, lastPage
  let paused = true
  let navigation = 0
  const sent = new Set()

  function pause() {
    navigation++
    lastPage = null
    if (!paused) {
      try { sdk('consent', 'revoke') } catch { /* A blocker must not interrupt navigation. */ }
    }
    paused = true
  }

  function forget() {
    pause()
    sent.clear()
    storage(browser, clickKey, null)
    if (!configured) return
    try {
      const domain = browser.location.hostname.replace(/^www\./, '')
      for (const name of ['_fbc', '_fbp']) {
        const remove = name + '=; Max-Age=0; Path=/; Secure'
        browser.document.cookie = remove
        browser.document.cookie = remove + '; Domain=' + domain
      }
    } catch { /* Cookies may be disabled. */ }
  }

  function applyConsent(value) {
    if (consent === value) return
    consent = value
    if (enabled()) void trackPage()
    else forget()
    browser?.dispatchEvent?.(new Event('aito:meta-consent-change'))
  }

  function setConsent(value) {
    if (!configured || !['accepted', 'rejected'].includes(value)) return
    const persisted = storage(browser, consentKey, value)
    // If storage is full, remove any stale opt-in. Do not re-grant on a
    // storage refresh if writes and removals are both blocked in this tab.
    rejectionPending = !persisted && value === 'rejected'
    if (rejectionPending) storage(browser, consentKey, null)
    applyConsent(value)
  }

  function syncConsent(event) {
    if (configured && !rejectionPending && (event?.key == null || event.key === consentKey)) applyConsent(preference())
    return consent
  }

  function captureClick() {
    const page = publicPage(browser.location.href)
    const clicks = page?.searchParams.getAll('fbclid')
    if (clicks?.length !== 1 || !clickPattern.test(clicks[0])) return
    const old = storage(browser, clickKey)
    if (fbcPattern.test(old) && old.split('.').slice(3).join('.') === clicks[0]) return
    storage(browser, clickKey, 'fb.1.' + now() + '.' + clicks[0])
  }

  // No browser SDK on private pages. The API only receives a fixed public URL.
  function attribution(path = '/aitotokens') {
    if (!enabled()) return {}
    const fbp = cookie(browser, '_fbp')
    const fbc = storage(browser, clickKey) || cookie(browser, '_fbc')
    const age = now() - Number(fbc?.split('.')[2])
    const validClick = fbcPattern.test(fbc) && age >= 0 && age < clickLifetime
    if (!validClick && fbc) storage(browser, clickKey, null)
    return { metaAttribution: {
      consent: true,
      sourceUrl: browser.location.origin + (path === '/links' ? '/links' : '/aitotokens'),
      ...(fbpPattern.test(fbp) && { fbp }),
      ...(validClick && { fbc }),
    } }
  }

  function send(event, data = {}) {
    sdk(standardEvents.has(event) ? 'trackSingle' : 'trackSingleCustom', pixelId, event, data)
  }

  async function trackPage() {
    if (enabled()) captureClick()
    const page = eligible()
    if (!page) { pause(); return false }
    const current = navigation
    try {
      loading ||= load(browser)
      const fbq = await loading
      if (navigation !== current || !eligible() || browser.location.href !== page.href) return false
      if (!sdk) {
        fbq('set', 'autoConfig', false, pixelId)
        fbq('init', pixelId)
        sdk = fbq
      }
      if (paused) { sdk('consent', 'grant'); paused = false }
      // Changing a tab or a section in the same studio is not a new page.
      if (lastPage !== page.pathname) {
        send('PageView')
        const product = publicPages.get(page.pathname)
        if (product && product !== 'demo') send('ViewContent', { content_ids: [product], content_type: 'product' })
        if (openEvents[product]) send(openEvents[product])
        lastPage = page.pathname
      }
      return true
    } catch { loading = null; return false }
  }

  async function report(event, key, data) {
    const unique = key && event + ':' + key
    if (!eligible() || (unique && sent.has(unique))) return false
    const address = browser.location.href
    if (!await trackPage() || paused || !eligible() || browser.location.href !== address || (unique && sent.has(unique))) return false
    try {
      send(event, data)
      if (unique) sent.add(unique)
      return true
    } catch { return false }
  }

  function track(event, key) {
    if (!namedEvents.has(event)) return false
    return report(event, typeof key === 'string' ? key : '')
  }

  function trackCheckout({ orderNsu, brlCents } = {}) {
    if (!Number.isSafeInteger(brlCents) || brlCents <= 0 || typeof orderNsu !== 'string' || !orderNsu) return false
    return report('InitiateCheckout', orderNsu, { value: brlCents / 100, currency: 'BRL', content_ids: ['aitotokens'] })
  }

  function pauseBeforeNavigation(fullPath) {
    if (!configured) return
    if (!metaEligiblePage(new URL(fullPath, browser.location.href).href)) pause()
  }

  // Private project links can request consent for server events only.
  function canOffer(address) {
    return configured && tiktokMeasurementHost(address) &&
      (new URL(address).pathname === '/recarga/projeto' || Boolean(publicPage(address)))
  }

  return { configured, enabled, consent: () => consent, setConsent, syncConsent, trackPage, track, trackCheckout,
    pauseBeforeNavigation, attribution, canOffer }
}

export const metaPixel = createMetaPixel(typeof window === 'undefined' ? null : window, { id: import.meta.env?.VITE_META_PIXEL_ID })
