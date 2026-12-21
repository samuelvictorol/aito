import { api } from '../boot/axios'
import { metaPixel } from 'src/services/metaPixel'

let current

function updateCampaign({ metaOnly = false } = {}) {
  const query = new URLSearchParams(location.search)
  const saved = JSON.parse(sessionStorage.getItem('aito.campaign') || '{}')
  if (!metaOnly) {
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'ttclid']) {
      if (query.has(key)) saved[key] = query.get(key).slice(0, 180)
    }
  }
  if (metaPixel.configured && !metaPixel.enabled()) delete saved.fbclid
  else if (query.has('fbclid')) saved.fbclid = query.get('fbclid').slice(0, 180)
  sessionStorage.setItem('aito.campaign', JSON.stringify(saved))
  return saved
}

function refreshMetaClick() {
  // Clear the in-memory copy even when the browser blocks session storage.
  if (current) delete current.fbclid
  try {
    const { fbclid } = updateCampaign({ metaOnly: true })
    if (current && fbclid) current.fbclid = fbclid
  } catch { /* Storage is optional. */ }
}

export function attribution() {
  if (current) return { ...current }
  try {
    const saved = updateCampaign()
    let visitorId = localStorage.getItem('aito.visitor')
    if (!visitorId) {
      visitorId = crypto.randomUUID()
      localStorage.setItem('aito.visitor', visitorId)
    }
    let sessionId = sessionStorage.getItem('aito.visit')
    if (!sessionId) {
      sessionId = crypto.randomUUID()
      sessionStorage.setItem('aito.visit', sessionId)
    }
    current = { visitorId, sessionId, ...saved, referrer: document.referrer.split(/[?#]/)[0] }
    return { ...current }
  } catch { return null }
}

export function trackJourney(path, event = 'page_view') {
  const value = attribution()
  if (!value || /^\/(admin|app|customer|affiliate|auth)(\/|$)/.test(path)) return
  return api.post('/leads/visit', { ...value, path: path.split(/[?#]/)[0], event }).catch(() => {})
}

export function installLeadAttribution(router) {
  if (metaPixel.configured) window.addEventListener('aito:meta-consent-change', refreshMetaClick)
  api.interceptors.request.use(config => {
    if (config.method === 'post' && config.url === '/leads' && config.data && typeof config.data === 'object') {
      config.data = { ...config.data, attribution: { ...attribution(), path: location.pathname } }
    }
    return config
  })
  api.interceptors.response.use(response => {
    const { config, status, data } = response
    if (config.method === 'post' && status === 201 && !config.signal?.aborted) {
      if (config.url === '/leads' && data?.data?.received === true && data.data.id) {
        void metaPixel.track('Lead', data.data.id)
      } else if (config.url === '/site-assistant/start' && data?.contactSaved === true) {
        void metaPixel.track('Lead')
      }
    }
    return response
  })
  router.afterEach(to => { trackJourney(to.path) })
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href],button[data-funnel]')
    if (!link) return
    const href = link.getAttribute('href') || ''
    const funnel = link.dataset.funnel
    if (!event.defaultPrevented && link.origin === 'https://wa.me' && link.pathname === '/5561982637685') {
      void metaPixel.track('Contact')
    }
    if (funnel || /wa.me|\/prototype|#planos/.test(href)) {
      const action = href.includes('prototype') ? 'demo_open' : href.includes('wa.me') ? 'whatsapp_open' : 'offer_open'
      trackJourney(location.pathname, funnel || action)
    }
  })
}
