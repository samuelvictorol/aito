import test from 'node:test'
import assert from 'node:assert/strict'
import {
  closePaymentCheckout,
  navigateToPaymentCheckout,
  openPaymentCheckout,
  paymentCheckout,
} from '../src/services/paymentCheckoutNotice.js'

test('checkout notices accept official HTTPS links and isolate dismissal to the same checkout', () => {
  for (const address of ['http://checkout.infinitepay.io/order', 'https://infinitepay.io.invalid.test/',
    'https://checkout.infinitepay.io@other.invalid/', 'https://other.invalid/', 'javascript:void(0)']) {
    assert.equal(openPaymentCheckout(address), false)
    assert.equal(paymentCheckout.value, null)
  }
  const url = 'https://checkout.infinitepay.io/order?order_nsu=order-1'
  assert.equal(openPaymentCheckout(url), true)
  const first = paymentCheckout.value
  assert.equal(first.url, url)
  assert.equal(openPaymentCheckout('https://buy.infinitepay.io/order-2'), true)
  const second = paymentCheckout.value
  closePaymentCheckout(first.id)
  assert.equal(paymentCheckout.value.id, second.id)
  closePaymentCheckout(second.id)
  assert.equal(paymentCheckout.value, null)
})

test('an embedded same-origin checkout leaves the frame using the top window', () => {
  const url = 'https://checkout.infinitepay.io/order'
  const navigation = []
  const location = { origin: 'https://aitoia.app', assign: address => navigation.push(['frame', address]) }
  const top = { location: { origin: location.origin, assign: address => navigation.push(['top', address]) } }
  navigateToPaymentCheckout(url, { top, location })
  assert.deepEqual(navigation.pop(), ['top', url])
  const external = { get location() { throw new Error('Cross-origin') } }
  navigateToPaymentCheckout(url, { top: external, location })
  assert.deepEqual(navigation.pop(), ['frame', url])
})
