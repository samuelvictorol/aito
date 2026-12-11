import { readonly, shallowRef } from 'vue'
import { safeReceiptUrl } from './purchase-history.js'

const notice = shallowRef(null)
let sequence = 0

export const paymentCheckout = readonly(notice)

export function openPaymentCheckout(value) {
  const url = safeReceiptUrl(value)
  if (!url) return false
  notice.value = { id: ++sequence, url }
  return true
}

export function closePaymentCheckout(id) {
  if (notice.value?.id === id) notice.value = null
}

export function navigateToPaymentCheckout(url, page = window) {
  let target = page
  try {
    // The embedded NotifyFlow app shares the site's origin. Checkout needs a top-level page.
    if (page.top !== page && page.top.location.origin === page.location.origin) target = page.top
  } catch {
    // Access to the top window is unavailable when hosted by a different site.
  }
  target.location.assign(url)
}
