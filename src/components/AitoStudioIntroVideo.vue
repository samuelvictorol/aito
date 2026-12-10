<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const videos = ['/video-studio-intros/estudio-demonstracao', '/video-studio-intros/estudio-capa']
const props = defineProps({ variant: { type: Number, required: true } })
const selected = videos[props.variant] || videos[0]
const banner = ref(null)
const player = ref(null)
const requested = ref(false)
const visible = ref(false)
const paused = ref(false)
const playing = ref(false)
const failed = ref(false)
let observer

onMounted(() => {
  paused.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!('IntersectionObserver' in window)) {
    requested.value = visible.value = true
    return
  }
  observer = new IntersectionObserver(([entry]) => {
    visible.value = entry.isIntersecting
    if (entry.isIntersecting) requested.value = true
  }, { threshold: 0.1 })
  observer.observe(banner.value)
})

watch([player, visible, paused], ([video, inViewport, userPaused]) => {
  if (!video) return
  if (!inViewport || userPaused) video.pause()
  else video.play().catch(error => {
    if (error.name === 'NotAllowedError') paused.value = true
  })
}, { flush: 'post' })

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <section ref="banner" class="studio-intro" aria-label="Demonstração do Estúdio de Vídeo">
    <img v-if="!requested || failed" :src="`${selected}.webp`" alt="" decoding="async" fetchpriority="high" />
    <video v-else ref="player" :src="`${selected}.mp4`" :poster="`${selected}.webp`" preload="none" muted loop playsinline
      aria-hidden="true" @play="playing = true" @pause="playing = false" @error="failed = true" />
    <q-btn v-if="requested && !failed" class="studio-intro__control" round unelevated
      :icon="playing ? 'mdi-pause' : 'mdi-play'" :aria-label="playing ? 'Pausar demonstração' : 'Reproduzir demonstração'"
      @click="paused = playing">
      <q-tooltip>{{ playing ? 'Pausar vídeo' : 'Reproduzir vídeo' }}</q-tooltip>
    </q-btn>
  </section>
</template>

<style scoped>
.studio-intro {
  position: relative;
  margin-block: 0 1rem;
  border-radius: 18px;
  overflow: hidden;
  background: #0c1518;
  aspect-ratio: 16 / 9;
  max-height: 390px;
}
.studio-intro :is(video, img) { width: 100%; height: 100%; display: block; object-fit: contain; }
.studio-intro__control {
  position: absolute;
  bottom: clamp(8px, 2vw, 16px);
  right: clamp(8px, 2vw, 16px);
  background: #101718dd;
  color: #fff;
  border: 1px solid #ffffff66;
}
</style>
