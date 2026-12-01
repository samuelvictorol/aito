import { onBeforeUnmount, onMounted, ref } from 'vue'

function readAccountPath() {
  try {
    if (window.localStorage.getItem('aito_user_token')) return '/app'
    if (window.localStorage.getItem('aito_admin_token')) return '/admin'
    if (window.localStorage.getItem('aito_affiliate_token')) return '/affiliate'
  } catch { /* Public pages also work when browser storage is unavailable. */ }
  return null
}

export function usePublicAccount() {
  const path = ref(readAccountPath())
  const sync = () => { path.value = readAccountPath() }
  const events = ['storage', 'aito:session-changed', 'pageshow', 'focus']
  onMounted(() => {
    sync()
    for (const event of events) window.addEventListener(event, sync)
  })
  onBeforeUnmount(() => {
    for (const event of events) window.removeEventListener(event, sync)
  })
  return path
}
