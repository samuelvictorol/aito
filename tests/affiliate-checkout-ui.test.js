import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'

const read = file => readFile(new URL('../src/' + file, import.meta.url), 'utf8')
test('customer wallet uses server quote and saved coupon exclusively on recharge', async () => {
  const wallet = await read('components/AitoIAWallet.vue')
  const state = await read('composables/useAitoIA.js')
  assert.match(wallet, /access\.get\('\/aitoia\/recharge-coupon'/)
  assert.match(wallet, /access\.put\('\/aitoia\/recharge-coupon'/)
  assert.match(wallet, /access\.post\('\/aitoia\/checkout\/quote'/)
  assert.match(wallet, /couponNeedsValidation/)
  assert.match(wallet, /checkout\(selected\.value, usedQuote\)/)
  assert.match(state, /const expectedBrlCents = couponQuote\?\.brlCents \?\? plan\.brlCents/)
  assert.match(state, /post\('\/aitoia\/checkout', \{[^\n]+expectedBrlCents/)
  assert.doesNotMatch(await read('components/KitProductCart.vue'), /KitCouponInput|couponCode/)
  assert.doesNotMatch(await read('pages/CoursePreviewPage.vue'), /couponCode|validateCoupon|isAffiliate/)
})
test('project recharge submits the displayed total and refreshes it when the quote changes', async () => {
  const project = await read('pages/ProjectRechargePage.vue')
  assert.match(project, /'checkout', \{[^\n]+expectedBrlCents: plan\.brlCents/)
  assert.match(project, /AITO_RECHARGE_QUOTE_CHANGED[\s\S]*?call\(current, 'offers'\)/)
})
test('affiliate landing uses official contacts and a dynamic approved video slot, without signup', async () => {
  const landing = await read('pages/AitoAffiliateLandingPage.vue')
  assert.match(landing, /video-slot="affiliate-presentation"/)
  assert.match(landing, /https:\/\/wa\.me\/5561982637685/)
  assert.match(landing, /https:\/\/www\.instagram\.com\/aitosoftwares\//)
  assert.match(landing, /\/public\/affiliate-campaign/)
  assert.doesNotMatch(landing, /affiliate\/applications|affiliate\/register/)
})
