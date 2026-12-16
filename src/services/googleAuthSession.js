const returnKey = 'aito_auth_return_path'
const audienceKey = 'aito_auth_google_audience'
const verifierKey = 'aito_google_verifier'

const base64url = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')

// The private verifier stays in this tab on the site that started the login.
export async function createGoogleChallenge(storage) {
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)))
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  storage.setItem(verifierKey, verifier)
  return base64url(new Uint8Array(digest))
}

export function takeGoogleExchange(storage, code) {
  const verifier = storage.getItem(verifierKey)
  storage.removeItem(verifierKey)
  if (code === null && !verifier) return {} // Legacy login already in flight.
  if (!verifier || !code) throw new Error('Reinicie o acesso com o Google nesta aba.')
  return { code, verifier }
}

export function googleAudience(value) {
  return ['affiliate', 'customer', 'user'].includes(value) ? value : 'user'
}

export function googleReturnPath(value, audience, origin) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return ''
  try {
    const target = new URL(value, origin)
    const pathname = decodeURIComponent(target.pathname).toLowerCase()
    if (target.origin !== origin || pathname.startsWith('/auth/google/callback')) return ''
    if (audience === 'affiliate') return '/affiliate'
    if (/^\/(affiliate|admin)(\/|$)/.test(pathname)) return ''
    return target.pathname + target.search + target.hash
  } catch { return '' }
}

export function saveGoogleIntent(storage, returnPath, audience, origin) {
  const type = googleAudience(audience)
  const target = googleReturnPath(returnPath, type, origin)
  storage.setItem(audienceKey, type)
  if (target) storage.setItem(returnKey, target)
  else storage.removeItem(returnKey)
  return type
}

export function takeGoogleIntent(storage, callbackAudience, origin) {
  const saved = storage.getItem(audienceKey)
  const target = storage.getItem(returnKey)
  storage.removeItem(audienceKey)
  storage.removeItem(returnKey)
  const audience = googleAudience(saved || callbackAudience)
  const matches = !callbackAudience || callbackAudience === audience
    || (audience !== 'affiliate' && ['user', 'customer'].includes(callbackAudience))
  return { audience, target: googleReturnPath(target, audience, origin), matches }
}

export function persistGoogleSession(storage, data, audience) {
  const role = data?.user?.role
  if (!data?.token || (audience === 'affiliate' ? role !== 'affiliate' : !['user', 'customer'].includes(role))) {
    throw new Error('A conta Google não corresponde ao perfil solicitado.')
  }
  if (role === 'affiliate') {
    // Only session identity, not payment details, belongs in browser storage.
    const user = Object.fromEntries(['id', '_id', 'name', 'email', 'role'].filter(key => key in data.user).map(key => [key, data.user[key]]))
    storage.setItem('aito_affiliate_token', data.token)
    storage.setItem('aito_affiliate_user', JSON.stringify(user))
  } else {
    for (const key of ['aito_admin_token', 'aito_admin_user', 'aito_user_token', 'aito_user', 'aito_seller_token', 'aito_seller_user']) storage.removeItem(key)
    storage.setItem('aito_user_token', data.token)
    storage.setItem('aito_user', JSON.stringify(data.user))
  }
  return role
}

export function googleSuccessPath(role, target) {
  if (role === 'affiliate') return '/affiliate'
  if (target && (!/^\/customer(?:\/|[?#]|$)/i.test(target) || role === 'customer')) return target
  return role === 'customer' ? '/customer' : '/app'
}

export function desktopActivationId(target) {
  return typeof target === 'string'
    ? /^\/produto\/ativar-aitozap\?activation=([a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12})&google=1$/i.exec(target)?.[1] || ''
    : ''
}

export function desktopActivationSessionKey(id) {
  return 'aito_desktop_activation:' + id
}

export function googleFailurePath(audience, target) {
  if (audience === 'affiliate') return '/affiliate/login'
  if (audience === 'customer') return '/customer/login'
  const activation = desktopActivationId(target)
  if (activation) return '/produto/ativar-aitozap?activation=' + activation
  return target === '/produto/acesso' ? target : '/chat?auth=login'
}
