<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  src: { type: String, required: true },
  alt: { type: String, default: '' },
  srcset: String,
  eager: Boolean,
})
const element = ref(null)
const near = ref(props.eager)
const loaded = ref(false)
let observer

watch(() => props.src, () => { loaded.value = false })
onMounted(() => {
  if (near.value) return
  if (!('IntersectionObserver' in window)) { near.value = true; return }
  observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      near.value = true
      observer.disconnect()
    }
  }, { rootMargin: '240px' })
  observer.observe(element.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <img ref="element" class="reveal-image" :srcset="near ? srcset : undefined" :src="near ? src : undefined" :alt="alt" decoding="async"
    :data-loaded="loaded" @load="loaded = true" @error="loaded = true" />
</template>

<style scoped>
.reveal-image[data-loaded="false"] { opacity: 0; }
@media (prefers-reduced-motion: no-preference) {
  .reveal-image[data-loaded="true"] { animation: image-reveal .3s ease-out; }
  @keyframes image-reveal { from { opacity: 0; } }
}
</style>
