<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { cutDuration } from 'src/services/aitoiaVideo'
import { filmstripFractions, readFilmstrip } from 'src/services/aitoiaMasterFilmstrip'

const props = defineProps({
  scene: { type: Object, required: true },
  width: { type: Number, required: true },
})
const strip = ref(null)
const visible = ref(false)
const frames = shallowRef([])
const media = computed(() => props.scene.media)
const poster = computed(() => media.value?.isVideo ? media.value.poster : media.value?.url)
const tiles = computed(() => {
  const source = media.value?.element
  const portrait = source?.videoHeight > source?.videoWidth || source?.naturalHeight > source?.naturalWidth
  return Math.max(1, Math.min(96, Math.ceil(props.width / (portrait ? 44 : 62))))
})
const count = computed(() => Math.min(24, tiles.value))
const pictures = computed(() => Array.from({ length: tiles.value }, (_, index) => {
  const nearest = Math.floor((index + .5) * frames.value.length / tiles.value)
  return frames.value[nearest] || poster.value
}))

let observer
onMounted(() => {
  if (!window.IntersectionObserver) { visible.value = true; return }
  observer = new IntersectionObserver(([entry]) => { visible.value = entry.isIntersecting })
  observer.observe(strip.value)
})
onBeforeUnmount(() => observer?.disconnect())

const source = [
  () => media.value?.isVideo && media.value.file,
  () => Number(props.scene.offset) || 0,
  () => cutDuration(props.scene),
  () => media.value?.element?.duration,
]
watch(source, () => { frames.value = [] })
watch([...source, count, visible], ([file, offset, seconds, duration, size, active], _, onCleanup) => {
  if (!active || !file || frames.value.length === size) return
  const fractions = filmstripFractions(offset, seconds, duration, size)
  if (!fractions.length) return
  const controller = new AbortController()
  // Keep existing pictures during zoom; decode only after the slider settles.
  const timer = setTimeout(async () => {
    try {
      const urls = await readFilmstrip(file, fractions, controller.signal)
      if (!controller.signal.aborted) frames.value = urls
    } catch { /* The poster stays visible if the browser cannot decode a frame. */ }
  }, 120)
  onCleanup(() => { clearTimeout(timer); controller.abort() })
})
</script>

<template>
  <span ref="strip" class="master-filmstrip" aria-hidden="true">
    <template v-if="poster || frames.length">
      <img v-for="(url, index) in pictures" :key="index" :src="url" alt="" draggable="false" decoding="async" loading="lazy" />
    </template>
  </span>
</template>

<style scoped>
.master-filmstrip {
  position: absolute;
  inset: 0;
  display: flex;
  overflow: hidden;
  pointer-events: none;
  user-select: none;
  background: radial-gradient(ellipse at 80% 0%, #286b67, #0b3136 55%, #07131d);
}
.master-filmstrip img {
  flex: 1 1 0;
  min-width: 0;
  height: 100%;
  object-fit: cover;
}
</style>
