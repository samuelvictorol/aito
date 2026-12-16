import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { compileScript, parse } from '@vue/compiler-sfc'
import { readUserBadge } from '../src/composables/usePublicAccount.js'
import { googleSuccessPath, persistGoogleSession, saveGoogleIntent, takeGoogleIntent } from '../src/services/googleAuthSession.js'

function storage() {
  const items = new Map()
  return {
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: key => items.delete(key),
  }
}

test('a vitrine inicia o Google diretamente e abre a conta no mesmo domínio', () => {
  const source = readFileSync(new URL('../src/components/AitoHomeAccount.vue', import.meta.url), 'utf8')
  const { descriptor } = parse(source)
  compileScript(descriptor, { id: 'home-account', inlineTemplate: true })
  assert.match(source, /beginGoogleLogin\('\/apps'\)/)
  assert.match(source, /<RouterLink v-if="user" to="\/apps"/)
  for (const origin of ['https://aitoia.app', 'https://aitosoftwares.com']) {
    const session = storage()
    saveGoogleIntent(session, '/apps', 'user', origin)
    const intent = takeGoogleIntent(session, 'user', origin)
    assert.equal(googleSuccessPath('user', intent.target), '/apps')
  }
})

test('a vitrine usa foto Google ou iniciais apenas na sessão do usuário', () => {
  const local = storage()
  const user = { role: 'user', name: 'Clara Lima', googlePicture: 'https://lh3.googleusercontent.com/a/test=s96-c' }
  local.setItem('aito_user', JSON.stringify(user))
  local.setItem('aito_admin_token', 'admin')
  local.setItem('aito_affiliate_token', 'affiliate')
  assert.equal(readUserBadge(local), null)
  persistGoogleSession(local, { token: 'user', user }, 'user')
  assert.deepEqual(readUserBadge(local), { initials: 'CL', picture: user.googlePicture })
  for (const googlePicture of [undefined, 'http://lh3.googleusercontent.com/photo', 'https://lh3.googleusercontent.com.evil.test/photo']) {
    local.setItem('aito_user', JSON.stringify({ ...user, googlePicture }))
    assert.deepEqual(readUserBadge(local), { initials: 'CL', picture: '' })
  }
  local.removeItem('aito_user_token')
  assert.equal(readUserBadge(local), null)
})
