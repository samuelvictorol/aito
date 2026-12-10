const guestRoutes = new Set(['aito-ia', 'aito-ia-video-studio', 'aito-ia-gifs', 'aito-ia-marketing-studio'])

export const GUEST_RECHARGE_DELAY = 12 * 60 * 1000

// The navigation clock survives client-side route changes and resets on reload.
export function guestRechargeDelayRemaining(elapsed = performance.now()) {
  return Math.max(0, GUEST_RECHARGE_DELAY - elapsed)
}

export function shouldOfferGuestRecharge(routeName, { userToken, adminToken } = {}) {
  return guestRoutes.has(routeName) && !userToken && !adminToken
}
