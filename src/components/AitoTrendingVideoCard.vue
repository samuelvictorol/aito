<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  item: { type: Object, required: true },
  playing: Boolean,
  disabled: Boolean,
  importing: Boolean,
  actionLabel: { type: String, default: 'Recriar' },
  offerSelection: Boolean,
})
const emit = defineEmits(['preview', 'recreate', 'unavailable', 'fullscreen', 'download', 'select-reference'])

const card = ref(null)
const player = ref(null)
const loadVideo = ref(false)
const frameLoaded = ref(false)
const landscape = ref(false)
let observer
let disposed = false
let failed = false

function pauseAtStart(video) {
  if (!video) return
  video.pause()
  if (video.readyState < 1) return
  // Decode the first frame, or a representative frame when the intro is black.
  const cover = props.item.coverTime ?? .01
  const start = Number.isFinite(video.duration) ? Math.min(cover, Math.max(0, video.duration - .01)) : cover
  if (Math.abs(video.currentTime - start) > .001) video.currentTime = start
}

function syncPlayback() {
  const video = player.value
  if (!video || disposed || failed) return
  landscape.value = video.videoWidth > video.videoHeight
  if (!props.playing) {
    pauseAtStart(video)
    return
  }
  if (!video.paused) return
  if (props.item.coverTime && video.readyState >= 1) video.currentTime = 0
  video.muted = true
  // Muted inline playback is a preview only; rejection is not a media failure.
  void video.play().catch(error => {
    if (disposed || !props.playing || error.name === 'AbortError') return
    emit('preview', false)
  })
}

function showFrame() {
  if (player.value && player.value.readyState >= 2) frameLoaded.value = true
}

function unavailable() {
  if (disposed || failed) return
  failed = true
  if (props.playing) emit('preview', false)
  emit('unavailable')
}

function pointerEnter(event) {
  if (event.pointerType !== 'mouse') return
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  emit('preview', true)
}

function pointerLeave(event) {
  if (event.pointerType === 'mouse') emit('preview', false)
}

function togglePreview() {
  emit('preview', !props.playing)
}

watch(() => props.playing, playing => {
  if (playing) loadVideo.value = true
}, { immediate: true })
watch([() => props.playing, player], syncPlayback, { flush: 'post' })

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') {
    loadVideo.value = true
    return
  }
  observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) loadVideo.value = true
    else if (props.playing) emit('preview', false)
  }, { rootMargin: '80px', threshold: 0 })
  if (card.value) observer.observe(card.value)
})

onBeforeUnmount(() => {
  disposed = true
  observer?.disconnect()
  if (props.playing) emit('preview', false)
  if (player.value) {
    player.value.pause()
    player.value.removeAttribute('src')
    player.value.load()
  }
})
</script>

<template>
  <article ref="card" class="trending-card" :class="{ 'trending-card--landscape': landscape, 'trending-card--playing': playing }" @pointerenter="pointerEnter" @pointerleave="pointerLeave">
    <button
      type="button"
      class="trending-card__preview"
      :aria-label="(playing ? 'Pausar prévia de ' : 'Reproduzir prévia de ') + item.title"
      :aria-pressed="playing"
      @click="item.player && item.player.kind !== 'video' ? emit('fullscreen') : togglePreview()"
    >
      <span v-if="!frameLoaded" class="trending-card__skeleton" aria-hidden="true">
        <q-icon name="mdi-filmstrip" size="32px" />
      </span>
      <video
        v-if="loadVideo && (!item.player || item.player.kind === 'video')"
        ref="player"
        preload="metadata"
        muted
        loop
        playsinline
        :src="item.url"
        :class="{ 'trending-card__video--ready': frameLoaded }"
        aria-hidden="true"
        @loadedmetadata="syncPlayback"
        @loadeddata="showFrame"
        @seeked="showFrame"
        @canplay="showFrame"
        @error="unavailable"
      />
      <span class="trending-card__play" aria-hidden="true">
        <q-icon :name="playing ? 'mdi-pause' : 'mdi-play'" size="22px" />
      </span>
    </button>
    <button class="trending-card__fullscreen" type="button" :aria-label="'Tela cheia: ' + item.title" @click="emit('fullscreen')"><q-icon name="mdi-arrow-expand" size="18px" /></button>
    <div class="trending-card__overlay">
      <strong>{{ item.title }}</strong>
      <div v-if="!item.player || item.player.kind === 'video'" class="trending-card__actions">
      <button
        type="button"
        class="trending-card__recreate"
        :disabled="disabled || importing"
        :aria-busy="importing"
        :aria-label="actionLabel + ' ' + item.title"
        @click="emit('recreate')"
      >
        <q-spinner v-if="importing" size="18px" />
        <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="15" height="14" rx="2"/><path d="M3 9h15M8 5l3 4m2-4 3 4m5 3v6m-3-3h6"/></svg>
        {{ importing ? 'Importando…' : actionLabel }}
      </button>
      <button type="button" class="trending-card__download" :aria-label="'Baixar ' + item.title" @click="emit('download')">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></svg><q-tooltip>Baixar no dispositivo</q-tooltip>
      </button>
      </div>
      <button v-if="offerSelection" class="trending-card__recreate trending-card__select" type="button" @click="emit('select-reference')">
        <q-icon name="mdi-creation" size="18px" /> Usar no UGC
      </button>
    </div>
  </article>
</template>

<style scoped>
.trending-card__select { width: 100%; margin-block-start: 4px; }
.trending-card {
  position: relative;
  isolation: isolate;
  aspect-ratio: 9 / 15;
  min-width: 0;
  overflow: hidden;
  border-radius: 14px;
  background: #141616;
  border: 1px solid #ffffff24;
  color: #fff;
  scroll-snap-align: start;
}
.trending-card__preview {
  position: absolute;
  inset: 0;
  border: 0;
  padding: 0;
  cursor: pointer;
  color: inherit;
  background: none;
}
.trending-card__preview video, .trending-card__skeleton {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.trending-card__preview video {
  object-fit: cover;
  opacity: 0;
  transition: opacity .16s ease;
}
.trending-card__preview video.trending-card__video--ready { opacity: 1; }
.trending-card--landscape.trending-card--playing video { object-fit: contain; }
.trending-card__skeleton {
  display: grid;
  place-items: center;
  overflow: hidden;
  color: #ffffff70;
  background: linear-gradient(125deg, #161a19, #252d2b, #161a19);
  background-size: 200% 100%;
  animation: trending-loading 2s ease-in-out infinite alternate;
}
@keyframes trending-loading { to { background-position: 100% 0; } }
.trending-card__play {
  position: absolute;
  display: grid;
  place-items: center;
  top: 10px;
  right: 10px;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #080a0ab8;
  border: 1px solid #ffffff44;
}
.trending-card__fullscreen { position: absolute; top: 8px; left: 8px; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: #080a0ab8; color: white; border: 1px solid #ffffff44; cursor: pointer; }
.trending-card__overlay {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 30px 10px 10px;
  background: linear-gradient(transparent, #080a0ae3 60%, #080a0af5);
  pointer-events: none;
}
.trending-card__overlay strong {
  font-size: .88rem;
  line-height: 1.2;
  text-shadow: 0 1px 5px #000;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.trending-card__actions { display: flex; gap: 5px; min-width: 0; }
.trending-card__recreate {
  flex: 1 1 auto; min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 38px;
  padding: 7px 6px;
  border: 0;
  border-radius: 8px;
  color: #102520;
  background: #f1fffb;
  font: inherit;
  font-size: .79rem;
  font-weight: 700;
  cursor: pointer;
  pointer-events: auto;
}
.trending-card__recreate svg { display: block; flex: 0 0 18px; color: inherit; }
.trending-card__download { display: grid; place-items: center; flex: 0 0 40px; min-height: 38px; border-radius: 8px; border: 1px solid #c6fff2; background: #defaf1; color: #102520; cursor: pointer; pointer-events: auto; }
.trending-card__download:hover { background: #bfffe9; }
.trending-card__recreate:enabled:hover { background: #bfffe9; }
.trending-card__recreate:disabled { opacity: .72; cursor: default; }
.trending-card :is(button):focus-visible { outline: 2px solid #81fbd9; outline-offset: -3px; }
@media (max-width: 520px) {
  .trending-card { border-radius: 10px; }
  .trending-card__overlay { padding: 24px 7px 7px; gap: 5px; }
  .trending-card__play { top: 7px; right: 7px; }
  .trending-card__recreate { min-height: 36px; }
  .trending-card__download { flex-basis: 36px; min-height: 36px; }
}
@media (prefers-reduced-motion: reduce) {
  .trending-card__skeleton { animation: none; }
  .trending-card__preview video { transition: none; }
}
</style>
