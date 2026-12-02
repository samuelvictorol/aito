export function scheduleInitialPanelCollapse(close, {
  setTimer = globalThis.setTimeout,
  clearTimer = globalThis.clearTimeout,
} = {}) {
  let pending = true
  const timer = setTimer(() => {
    if (!pending) return
    pending = false
    close()
  }, 3000)
  return () => {
    pending = false
    if (timer !== undefined) clearTimer(timer)
  }
}
