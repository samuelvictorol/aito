import assert from 'node:assert/strict'
import test from 'node:test'
import { GUEST_RECHARGE_DELAY, guestRechargeDelayRemaining, shouldOfferGuestRecharge } from '../src/services/aitoGuestRecharge.js'

test('the twelve-minute delay counts from page load across SPA navigation and resets on reload', () => {
  assert.equal(GUEST_RECHARGE_DELAY, 720000)
  assert.equal(guestRechargeDelayRemaining(0), 720000)
  assert.equal(guestRechargeDelayRemaining(5 * 60 * 1000), 420000)
  assert.equal(guestRechargeDelayRemaining(719999), 1)
  assert.equal(guestRechargeDelayRemaining(720000), 0)
  assert.equal(guestRechargeDelayRemaining(800000), 0)
})

test('guest recharge is only offered on the public AI workspaces', () => {
  for (const route of ['aito-ia', 'aito-ia-video-studio', 'aito-ia-marketing-studio', 'aito-ia-gifs']) {
    assert.equal(shouldOfferGuestRecharge(route), true)
    assert.equal(shouldOfferGuestRecharge(route, { userToken: 'user-session' }), false)
    assert.equal(shouldOfferGuestRecharge(route, { adminToken: 'admin-session' }), false)
  }
  for (const route of ['aito-help', 'user-app', 'video-studio-tester', 'admin-dashboard', 'bio-links', '', undefined]) {
    assert.equal(shouldOfferGuestRecharge(route), false)
  }
})
