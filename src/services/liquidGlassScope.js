// The appearance is scoped to a route, not to a global Quasar theme. This also
// covers teleported dialogs without changing the institutional or embedded apps.
const studioRoutes = new Set(['aito-ia', 'aito-ia-video-studio', 'aito-ia-gifs', 'aito-ia-marketing-studio', 'video-studio-tester'])
const darkPublicRoutes = new Set(['user-app', 'customer-login', 'whatsapp-solutions-product', 'aito-home', 'bio-links',
  'aitolearn-catalog', 'course-preview', 'course-learning', 'course-payment', 'certificate-verification',
  'privacy-policy', 'terms-of-service', 'dance-surprise', 'notification-generator', 'whatsapp-moved', 'communication-demo',
  'google-auth-callback'])

export function liquidGlassScope(route) {
  if (!route || (Array.isArray(route.matched) && !route.matched.length)) return null
  const path = String(route.path || '').replace(/\/+$/, '') || '/'
  const name = route.name
  if (name === 'landing-3d' || ['/sobre', '/quem-somos'].includes(path) ||
      name === 'communication-admin' || name === 'communication-system' ||
      /^\/admin\/comunicacao(?:\/|$)/.test(path) || /^\/comunicacao\/app(?:\/|$)/.test(path) ||
      /^\/d(?:\/|$)/.test(path)) return null
  if (studioRoutes.has(name)) return { scope: 'studio', tone: 'theme' }
  if (name === 'admin-panel' || name === 'admin-login' || /^\/admin(?:\/|$)/.test(path)) return { scope: 'admin', tone: 'dark' }
  return { scope: 'public', tone: darkPublicRoutes.has(name) ? 'dark' : 'light' }
}

export function applyLiquidGlassScope(root, route) {
  if (!root?.dataset) return
  const appearance = liquidGlassScope(route)
  if (appearance) {
    root.dataset.aitoGlass = appearance.scope
    root.dataset.aitoGlassTone = appearance.tone
  } else {
    delete root.dataset.aitoGlass
    delete root.dataset.aitoGlassTone
  }
}
