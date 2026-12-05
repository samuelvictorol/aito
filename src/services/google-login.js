import { apiBaseURL } from 'boot/axios'
import { saveGoogleIntent, takeGoogleIntent } from './googleAuthSession'

export function beginGoogleLogin(returnPath = '', audience = 'user') {
  const type = saveGoogleIntent(sessionStorage, returnPath, audience, window.location.origin)
  window.location.assign(`${apiBaseURL.replace(/\/$/, '')}/auth/google?audience=${encodeURIComponent(type)}`)
}

export function takeGoogleLoginIntent(callbackAudience) {
  return takeGoogleIntent(sessionStorage, callbackAudience, window.location.origin)
}
