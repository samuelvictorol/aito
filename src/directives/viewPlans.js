import { metaPixel } from 'src/services/metaPixel'

const views = new WeakMap()

// A list can enter the viewport before its prices load or before consent is given.
export const vViewPlans = {
  mounted(element, { value }) {
    if (!metaPixel.configured || typeof IntersectionObserver === 'undefined') return
    let ready = value
    let visible = false
    const observer = new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1]
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.05
      report()
    }, { threshold: 0.05 })
    function report() {
      if (!ready || !visible || document.hidden || !views.has(element) || !metaPixel.enabled()) return
      dispose()
      void metaPixel.track('ViewPlans')
    }
    function dispose() {
      views.delete(element)
      observer.disconnect()
      window.removeEventListener('aito:meta-consent-change', report)
      document.removeEventListener('visibilitychange', report)
    }
    views.set(element, {
      update(value) { ready = value; report() },
      dispose,
    })
    window.addEventListener('aito:meta-consent-change', report)
    document.addEventListener('visibilitychange', report)
    observer.observe(element)
  },
  updated(element, { value }) {
    views.get(element)?.update(value)
  },
  beforeUnmount(element) {
    views.get(element)?.dispose()
  },
}
