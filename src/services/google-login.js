import { apiBaseURL } from 'boot/axios'
import { Notify } from 'quasar'
import { createGoogleChallenge, saveGoogleIntent, takeGoogleIntent } from './googleAuthSession'

export async function beginGoogleLogin(returnPath = '', audience = 'user') {
  try {
    const origin = window.location.origin
    const type = saveGoogleIntent(sessionStorage, returnPath, audience, origin)
    const challenge = await createGoogleChallenge(sessionStorage)
    const params = new URLSearchParams({ audience: type, challenge, origin })
    window.location.assign(`${apiBaseURL.replace(/\/$/, '')}/auth/google?${params}`)
  } catch {
    Notify.create({ type: 'negative', message: 'Para entrar com o Google, abra o site em HTTPS e permita o armazenamento nesta aba.' })
  }
}

export function takeGoogleLoginIntent(callbackAudience) {
  return takeGoogleIntent(sessionStorage, callbackAudience, window.location.origin)
}
