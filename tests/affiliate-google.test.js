import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'
import { createGoogleChallenge, takeGoogleExchange, googleReturnPath, saveGoogleIntent, takeGoogleIntent, persistGoogleSession, googleFailurePath, googleSuccessPath } from '../src/services/googleAuthSession.js'
import { createHash } from 'node:crypto'
import { isGmail, isAffiliatePhone, isCpf, isCnpj, isPixKey } from '../src/services/affiliateIdentity.js'

const origin = 'https://aitosoftwares.com'
function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial))
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key) }
}

test('Google login uses a separate verifier per tab and never retries a failed exchange with a shared cookie', async () => {
  const a = memoryStorage(), b = memoryStorage()
  const [first, second] = await Promise.all([createGoogleChallenge(a), createGoogleChallenge(b)])
  assert.notEqual(first, second)
  const { code, verifier } = takeGoogleExchange(a, 'single-use')
  assert.equal(code, 'single-use')
  assert.equal(createHash('sha256').update(verifier).digest('base64url'), first)
  assert.throws(() => takeGoogleExchange(a, 'single-use'))
  assert.throws(() => takeGoogleExchange(b, null))
  assert.deepEqual(takeGoogleExchange(memoryStorage(), null), {})
})

test('OAuth audience and redirect stay scoped to the initiating account type', () => {
  const storage = memoryStorage()
  assert.equal(saveGoogleIntent(storage, '/affiliate', 'affiliate', origin), 'affiliate')
  assert.deepEqual(takeGoogleIntent(storage, 'user', origin), { audience: 'affiliate', target: '/affiliate', matches: false })
  assert.deepEqual(takeGoogleIntent(storage, 'user', origin), { audience: 'user', target: '', matches: true })
  saveGoogleIntent(storage, '/produto/acesso', 'user', origin)
  assert.deepEqual(takeGoogleIntent(storage, 'user', origin), { audience: 'user', target: '/produto/acesso', matches: true })
  assert.equal(googleReturnPath('/affiliate?tab=coupons', 'user', origin), '')
  assert.equal(googleReturnPath('/admin', 'user', origin), '')
  assert.equal(googleReturnPath('/%61ffiliate', 'user', origin), '')
  assert.equal(googleReturnPath('//example.net', 'user', origin), '')
  assert.equal(googleReturnPath('/auth/google/callback', 'user', origin), '')
  assert.equal(googleSuccessPath('affiliate', '/app'), '/affiliate')
  assert.equal(googleSuccessPath('user', '/customer'), '/app')
  assert.equal(googleFailurePath('affiliate'), '/affiliate/login')
})

test('affiliate Google session only stores its own credentials and omits payout data', () => {
  const storage = memoryStorage({ aito_user_token: 'user-test', aito_user: '{"role":"user"}' })
  const affiliate = { token: 'affiliate-test', user: { role: 'affiliate', id: 'partner', email: 'affiliate@gmail.com', pixKey: 'private', cpf: 'private', cnpj: 'private' } }
  assert.throws(() => persistGoogleSession(storage, affiliate, 'user'))
  assert.equal(storage.getItem('aito_affiliate_token'), null)
  assert.equal(persistGoogleSession(storage, affiliate, 'affiliate'), 'affiliate')
  assert.equal(storage.getItem('aito_user_token'), 'user-test')
  assert.equal(storage.getItem('aito_affiliate_token'), 'affiliate-test')
  assert.deepEqual(JSON.parse(storage.getItem('aito_affiliate_user')), { id: 'partner', email: 'affiliate@gmail.com', role: 'affiliate' })
  assert.throws(() => persistGoogleSession(storage, { token: 'invalid', user: { role: 'user' } }, 'affiliate'))
  assert.equal(persistGoogleSession(storage, { token: 'new-user', user: { role: 'user' } }, 'user'), 'user')
  assert.equal(storage.getItem('aito_affiliate_token'), 'affiliate-test')
})

test('affiliate profile form checks contact, payout and legal document formats', () => {
  assert.equal(isGmail('partner@gmail.com'), true)
  assert.equal(isGmail('partner@example.com'), false)
  assert.equal(isAffiliatePhone('(11) 99999-9999'), true)
  assert.equal(isAffiliatePhone('+5511999999999'), true)
  assert.equal(isAffiliatePhone('1234'), false)
  assert.equal(isCpf('529.982.247-25'), true)
  assert.equal(isCpf('111.111.111-11'), false)
  assert.equal(isCnpj('04.252.011/0001-10'), true)
  assert.equal(isCnpj('04.252.011/0001-11'), false)
  assert.equal(isPixKey('529.982.247-25', '52998224725', ''), true)
  assert.equal(isPixKey('529.982.247-25', '12345678900', ''), false)
  assert.equal(isPixKey('111.111.111-11', '', ''), false)
  assert.equal(isPixKey('11111111111', '', ''), false)
  assert.equal(isPixKey('04.252.011/0001-10', '', '04252011000110'), true)
  assert.equal(isPixKey('+5511999999999', '', ''), true)
  assert.equal(isPixKey('00000000-aaaa-bbbb-cccc-dddddddddddd', '', ''), true)
  assert.equal(isPixKey('bad', '', ''), false)
})

test('affiliate Google-only login and profile forms compile without legacy MFA', () => {
  const files = ['pages/AffiliateLoginPage.vue', 'pages/GoogleAuthCallbackPage.vue', 'pages/AffiliateHomePage.vue', 'pages/AitoAffiliateLandingPage.vue', 'components/AuthDialog.vue', 'components/AffiliateManager.vue']
  for (const file of files) {
    const source = readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')
    const { descriptor, errors } = parse(source, { filename: file })
    assert.deepEqual(errors, [], file)
    const script = compileScript(descriptor, { id: file })
    assert.deepEqual(compileTemplate({ id: file, filename: file, source: descriptor.template.content, compilerOptions: { bindingMetadata: script.bindings } }).errors, [], file)
    if (file.includes('AffiliateLoginPage') || file.includes('AuthDialog')) {
      assert.doesNotMatch(source, /LoginMfaDialog|\/auth\/affiliate\/login/)
    }
  }
})
