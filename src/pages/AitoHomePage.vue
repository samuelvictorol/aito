<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { aitoHomeCards } from 'src/data/aitoHome.js'

const home = ref(null)
const tokenLink = ref(null)
const helpCard = ref(null)
const fullscreenCard = ref(null)
const position = ref(null)
const dragging = ref(false)
const tokenStyle = computed(() => position.value && { left: `${position.value.x}px`, top: `${position.value.y}px` })
const imageUrl = card => `/home-banners/${card.id}.webp`
const arrows = { ArrowUp: [0, -16], ArrowDown: [0, 16], ArrowLeft: [-16, 0], ArrowRight: [16, 0] }
let scenes = []
let motion
let frame = 0
let gesture
let skipClick = false

function positionToken(x, y) {
  const rect = tokenLink.value?.getBoundingClientRect()
  if (!rect) return
  const margin = 8
  position.value = {
    x: Math.max(margin, Math.min(x, window.innerWidth - rect.width - margin)),
    y: Math.max(margin, Math.min(y, window.innerHeight - rect.height - margin)),
  }
}

function startDrag(event) {
  if (!event.isPrimary || event.button !== 0) return
  const { left, top } = event.currentTarget.getBoundingClientRect()
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, left, top }
  skipClick = false
}

function moveDrag(event) {
  if (gesture?.id !== event.pointerId) return
  const x = event.clientX - gesture.x
  const y = event.clientY - gesture.y
  if (!dragging.value && Math.hypot(x, y) < 7) return
  if (!dragging.value) {
    event.currentTarget.setPointerCapture(event.pointerId)
    dragging.value = true
  }
  positionToken(gesture.left + x, gesture.top + y)
}

function stopDrag(event) {
  if (gesture?.id !== event.pointerId) return
  skipClick = dragging.value
  dragging.value = false
  gesture = null
}

function followToken(event, navigate) {
  if (event.detail !== 0 && skipClick) {
    skipClick = false
    event.preventDefault()
    return
  }
  navigate(event)
}

function moveWithKeyboard(event) {
  const arrow = arrows[event.key]
  if (!arrow) return
  event.preventDefault()
  const { left, top } = event.currentTarget.getBoundingClientRect()
  positionToken(left + arrow[0], top + arrow[1])
}

function updateParallax() {
  frame = 0
  const height = window.innerHeight
  const offsets = scenes.map(scene => {
    if (motion.matches) return 0
    const bounds = scene.getBoundingClientRect()
    const distance = (bounds.top + bounds.height / 2 - height / 2) / height
    return Math.max(-16, Math.min(16, distance * -26))
  })
  scenes.forEach((scene, index) => scene.style.setProperty('--home-offset', `${offsets[index]}px`))
}

function requestParallax() {
  if (!frame) frame = window.requestAnimationFrame(updateParallax)
}

function handleResize() {
  if (position.value) positionToken(position.value.x, position.value.y)
  requestParallax()
}

onMounted(() => {
  scenes = Array.from(home.value.querySelectorAll('.home-card__art'))
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener('change', requestParallax)
  window.addEventListener('scroll', requestParallax, { passive: true })
  window.addEventListener('resize', handleResize)
  requestParallax()
})

onBeforeUnmount(() => {
  window.cancelAnimationFrame(frame)
  window.removeEventListener('scroll', requestParallax)
  window.removeEventListener('resize', handleResize)
  motion?.removeEventListener('change', requestParallax)
})
</script>

<template>
  <main ref="home" class="aito-home" aria-label="AitoSoftwares">
    <section v-for="(card, index) in aitoHomeCards" :key="card.id" class="home-card"
      :class="`home-card--${card.id}`" :aria-labelledby="`${card.id}-title`">
      <div class="home-card__content">
        <header class="home-card__header">
          <div>
            <component :is="index === 0 ? 'h1' : 'h2'" :id="`${card.id}-title`" class="home-card__title">
              <q-icon :name="card.icon" aria-hidden="true" /> {{ card.title }}
            </component>
            <ul class="home-card__badges" :aria-label="`Recursos de ${card.title}`">
              <li v-for="badge in card.badges" :key="badge">{{ badge }}</li>
            </ul>
          </div>
          <div class="home-card__tools">
            <q-btn unelevated round icon="mdi-help-circle-outline" :aria-label="`Sobre ${card.title}`" @click="helpCard = card">
              <q-tooltip>Sobre {{ card.title }}</q-tooltip>
            </q-btn>
            <q-btn unelevated round icon="mdi-fullscreen" :aria-label="`Ver imagem de ${card.title} em tela cheia`" @click="fullscreenCard = card">
              <q-tooltip>Ver imagem em tela cheia</q-tooltip>
            </q-btn>
          </div>
        </header>
        <div class="home-card__art">
          <img :src="imageUrl(card)" :alt="card.imageAlt" :loading="index === 0 ? 'eager' : 'lazy'"
            :fetchpriority="index === 0 ? 'high' : 'auto'" width="2172" height="724" decoding="async" />
        </div>
        <RouterLink class="home-card__go" :to="card.path" :aria-label="`Ir para ${card.title}`">
          Ir <q-icon name="mdi-arrow-right" aria-hidden="true" />
        </RouterLink>
      </div>
    </section>

    <RouterLink to="/aitotokens" custom v-slot="{ href, navigate }">
      <a ref="tokenLink" class="home-tokens" :class="{ 'home-tokens--dragging': dragging, 'home-tokens--moved': position }"
        :style="tokenStyle" :href="href" aria-label="Conhecer ou recarregar AitoTokens" draggable="false"
        @click="followToken($event, navigate)" @dragstart.prevent @pointerdown="startDrag" @pointermove="moveDrag"
        @pointerup="stopDrag" @pointercancel="stopDrag" @lostpointercapture="stopDrag" @keydown="moveWithKeyboard">
        <img src="/aitotokens.svg" alt="" width="34" height="34" draggable="false" />
        <q-tooltip>AitoTokens · arraste para mover</q-tooltip>
      </a>
    </RouterLink>

    <q-dialog :model-value="!!helpCard" aria-labelledby="home-help-title" @hide="helpCard = null">
      <q-card v-if="helpCard" class="home-dialog home-dialog--help">
        <q-card-section class="home-dialog__header">
          <h2 id="home-help-title"><q-icon :name="helpCard.icon" /> {{ helpCard.title }}</h2>
          <q-btn v-close-popup flat round icon="mdi-close" aria-label="Fechar ajuda" />
        </q-card-section>
        <q-card-section><p>{{ helpCard.help }}</p></q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat no-caps label="Ir" icon-right="mdi-arrow-right" :to="helpCard.path" :aria-label="`Ir para ${helpCard.title}`" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <q-dialog :model-value="!!fullscreenCard" maximized aria-labelledby="home-image-title" @hide="fullscreenCard = null">
      <q-card v-if="fullscreenCard" class="home-dialog home-dialog--image">
        <q-card-section class="home-dialog__header">
          <h2 id="home-image-title">{{ fullscreenCard.title }}</h2>
          <q-btn v-close-popup flat round icon="mdi-close" aria-label="Fechar imagem em tela cheia" />
        </q-card-section>
        <img :src="imageUrl(fullscreenCard)" :alt="fullscreenCard.imageAlt" />
      </q-card>
    </q-dialog>
  </main>
</template>

<style scoped>
.aito-home {
  color: #f2f7fa;
  background: #060c12;
}
.home-card {
  --rgb: 94 210 255;
  --accent: #b1eeff;
  --base: #0c1931;
  --art-focus: center;
  position: relative;
  display: grid;
  align-items: center;
  min-height: 100vh;
  min-height: 100svh;
  padding: clamp(24px, 4.6vmin, 66px) clamp(16px, 5vw, 104px);
  border-bottom: 1px solid rgb(var(--rgb) / .22);
  overflow: clip;
  background:
    radial-gradient(ellipse at 2% 6%, rgb(var(--rgb) / .16), transparent 46%),
    radial-gradient(ellipse at 100% 95%, rgb(var(--rgb) / .14), transparent 47%),
    linear-gradient(145deg, var(--base), #060b11 64%);
}
.home-card--whatsapp { --rgb: 73 244 186; --accent: #a9f7d7; --base: #0b2823; }
.home-card--quem-somos { --rgb: 163 155 251; --accent: #e0d7ff; --base: #1e1832; --art-focus: 35% center; }
.home-card--servicos { --rgb: 250 194 101; --accent: #ffe1a8; --base: #2b2019; --art-focus: 77% center; }
.home-card__content {
  width: min(100%, 1940px);
  display: grid;
  gap: clamp(16px, 2.8vmin, 36px);
  margin-inline: auto;
}
.home-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}
.home-card__title {
  display: flex;
  align-items: center;
  gap: .22em;
  margin: 0;
  font-size: clamp(2rem, 5.4vw, 6.8rem);
  line-height: 1;
  font-weight: 820;
  letter-spacing: -.055em;
  text-wrap: balance;
}
.home-card__title .q-icon { flex: none; font-size: .6em; color: var(--accent); }
.home-card__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin: 13px 0 0;
  padding: 0;
  list-style: none;
}
.home-card__badges li {
  padding: 4px 11px;
  border: 1px solid rgb(var(--rgb) / .36);
  border-radius: 100px;
  background: rgb(var(--rgb) / .115);
  color: var(--accent);
  font-size: .82rem;
  font-weight: 650;
}
.home-card__tools { display: flex; flex: none; gap: 6px; }
.home-card__tools .q-btn {
  min-width: 44px;
  min-height: 44px;
  border: 1px solid rgb(var(--rgb) / .32);
  background: rgb(var(--rgb) / .09);
  color: var(--accent);
}
.home-card__art {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  aspect-ratio: 3 / 1;
  max-height: 63svh;
  border: 1px solid rgb(var(--rgb) / .58);
  border-radius: clamp(16px, 2vw, 32px);
  background: var(--base);
  box-shadow: 0 0 55px -14px rgb(var(--rgb) / .42), 0 24px 48px #0008;
}
.home-card__art img {
  position: absolute;
  inset: -16px 0;
  width: 100%;
  height: calc(100% + 32px);
  object-fit: cover;
  object-position: var(--art-focus);
  transform: translate3d(0, var(--home-offset, 0px), 0);
}
.home-card__go {
  justify-self: end;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  min-width: 104px;
  min-height: 48px;
  padding: 12px 22px;
  border-radius: 100px;
  background: var(--accent);
  color: #101a20;
  box-shadow: 0 6px 28px rgb(var(--rgb) / .24), inset 0 1px #fff;
  font-size: .96rem;
  font-weight: 780;
  text-decoration: none;
}
.home-card__go:hover { background: #f5fcff; }
.home-card__go:focus-visible, .home-tokens:focus-visible { outline: 2px solid #fff; outline-offset: 5px; }
.home-tokens {
  position: fixed;
  z-index: 45;
  bottom: max(16px, env(safe-area-inset-bottom));
  left: max(16px, env(safe-area-inset-left));
  display: grid;
  place-items: center;
  width: 54px;
  height: 54px;
  border: 1px solid #ffecb8a6;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 20%, #695c34, #171815 72%);
  box-shadow: 0 8px 26px #0009, inset 0 1px #ffecb871;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}
.home-tokens--moved { bottom: auto; }
.home-tokens--dragging { cursor: grabbing; }
.home-tokens img { display: block; pointer-events: none; }
.home-dialog { color: #f2f7fa; background: #0d1721; }
.home-dialog--help { width: min(480px, 100%); border-radius: 20px; }
.home-dialog--help p { margin: 0; line-height: 1.65; }
.home-dialog--image { display: grid; grid-template-rows: auto minmax(0, 1fr); background: #05080d; }
.home-dialog--image img { width: 100%; height: 100%; object-fit: contain; }
.home-dialog__header { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
.home-dialog__header h2 { margin: 0; font-size: 1.25rem; font-weight: 700; line-height: 1.2; }
@media (max-width: 600px) {
  .home-card__header { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; }
  .home-card__tools { gap: 4px; }
  .home-card__badges li { font-size: .75rem; padding-inline: 8px; }
  .home-card__art { aspect-ratio: auto; height: clamp(185px, 40svh, 380px); }
}
@media (prefers-reduced-motion: reduce) {
  .home-card__art img { inset: 0; height: 100%; transform: none; }
}
</style>
