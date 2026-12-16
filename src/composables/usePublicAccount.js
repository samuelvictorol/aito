import { onBeforeUnmount, onMounted, ref } from 'vue'

function readAccountPath() {
  try {
    if (window.localStorage.getItem('aito_user_token')) return '/app'
    if (window.localStorage.getItem('aito_admin_token')) return '/admin'
    if (window.localStorage.getItem('aito_affiliate_token')) return '/affiliate'
  } catch { /* Public pages also work when browser storage is unavailable. */ }
  return null
}

function useSessionValue(read) {
  const value = ref(read())
  const sync = () => { value.value = read() }
  const events = ['storage', 'aito:session-changed', 'aito:session-expired', 'pageshow', 'focus']
  onMounted(() => {
    sync()
    for (const event of events) window.addEventListener(event, sync)
  })
  onBeforeUnmount(() => {
    for (const event of events) window.removeEventListener(event, sync)
  })
  return value
}

export function usePublicAccount() {
  return useSessionValue(readAccountPath)
}

export function readUserBadge(storage) {
  let user
  try {
    storage ??= window.localStorage
    if (!storage.getItem('aito_user_token')) return null
    user = JSON.parse(storage.getItem('aito_user'))
  } catch {
    return null
  }
  const name = String(user?.name || user?.email?.[0] || 'A').trim()
  const initials = name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase() || 'A'
  const url = user?.googlePicture
  const picture = typeof url === 'string' && /^https:\/\/lh\d+\.googleusercontent\.com\/[^\s\\]+$/.test(url) ? url : ''
  return { initials, picture }
}

export function useUserBadge() {
  return useSessionValue(readUserBadge)
}
