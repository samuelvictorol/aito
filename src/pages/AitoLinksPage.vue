<script setup>
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { aitoLinks } from 'src/data/aitoLinks.js'
import RevealImage from 'components/RevealImage.vue'
import { usePublicAccount } from 'src/composables/usePublicAccount'

const accountPath = usePublicAccount()
const frames = reactive({})
const paused = ref(false)
const hoveredCard = ref('')
const focusedCard = ref('')
const help = ref('')
const viewer = ref(null)
const imageNumber = ref(1)
const hive = ref(null)
const accountButton = ref(null)
const accountPosition = ref(null)
const accountDragging = ref(false)
const stars = Array.from({ length: 84 }, (_, index) => ({
  left: ((index * 37.19 + Math.sin(index * 19) * 23) % 100 + 100) % 100 + '%',
  top: ((index * 61.73 + Math.cos(index * 11) * 29) % 100 + 100) % 100 + '%',
  '--star-size': (index % 9 === 0 ? 3 : index % 3 === 0 ? 2 : 1) + 'px',
  '--star-opacity': (.15 + (index % 7) * .085).toFixed(2),
  '--star-delay': -(index % 17) * .6 + 's',
}))
const visibleCards = new Set()
let observer
let pinned = ''
let tick = 0
let timer
let motion
let accountStart
let suppressAccountClick = false

function clampAccount(x, y) {
  const element = accountButton.value?.$el || accountButton.value
  if (!element) return
  const margin = 10
  accountPosition.value = {
    left: Math.max(margin, Math.min(x, window.innerWidth - element.offsetWidth - margin)) + 'px',
    top: Math.max(margin, Math.min(y, window.innerHeight - element.offsetHeight - margin)) + 'px',
  }
}
function startAccountDrag(event) {
  if (!event.isPrimary || event.button !== 0) return
  const rect = event.currentTarget.getBoundingClientRect()
  accountStart = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top }
  suppressAccountClick = false
}
function moveAccount(event) {
  if (accountStart?.id !== event.pointerId) return
  const dx = event.clientX - accountStart.x, dy = event.clientY - accountStart.y
  if (!accountDragging.value && Math.hypot(dx, dy) < 7) return
  if (!accountDragging.value) {
    accountDragging.value = true
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  event.preventDefault()
  clampAccount(accountStart.left + dx, accountStart.top + dy)
}
function stopAccountDrag(event) {
  if (accountStart?.id !== event.pointerId) return
  suppressAccountClick = accountDragging.value
  accountDragging.value = false
  accountStart = undefined
}
function skipAccountDrag(event) {
  if (suppressAccountClick && event.detail !== 0) {
    event.preventDefault()
    event.stopImmediatePropagation()
    suppressAccountClick = false
  }
}
function resizeAccount() {
  if (accountPosition.value) clampAccount(parseFloat(accountPosition.value.left), parseFloat(accountPosition.value.top))
}

function updateMotion() {
  paused.value = motion.matches
}

const previewUrl = (card, number) => `/links-studio/${card.id}-${number}.webp`
function viewImages(card) {
  closeHelp()
  imageNumber.value = (frames[card.id] || 0) + 1
  viewer.value = card
}
function changeImage(step) {
  const card = viewer.value
  if (!card) return
  imageNumber.value = (imageNumber.value - 1 + step + card.images) % card.images + 1
  frames[card.id] = imageNumber.value - 1
}

onMounted(() => {
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  updateMotion()
  motion.addEventListener('change', updateMotion)
  window.addEventListener('resize', resizeAccount)
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const id = entry.target.dataset.card
        if (entry.isIntersecting) visibleCards.add(id)
        else visibleCards.delete(id)
      }
    })
    for (const card of hive.value.children) observer.observe(card)
  }
  timer = window.setInterval(() => {
    if (paused.value || document.hidden || viewer.value) return
    // Offset each pair of previews so the entire honeycomb never changes at once.
    aitoLinks.forEach((card, i) => {
      if (card.images > 1 && i % 4 === tick && (!observer || visibleCards.has(card.id)) && ![hoveredCard.value, focusedCard.value, help.value].includes(card.id)) {
        frames[card.id] = ((frames[card.id] || 0) + 1) % card.images
      }
    })
    tick = (tick + 1) % 4
  }, 1800)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  window.clearInterval(timer)
  motion?.removeEventListener('change', updateMotion)
  window.removeEventListener('resize', resizeAccount)
})

function closeHelp() {
  help.value = ''
  pinned = ''
}
function previewHelp(id) {
  if (pinned !== id) pinned = ''
  help.value = id
}
function toggleHelp(id) {
  if (pinned === id) return closeHelp()
  pinned = id
  help.value = id
}
function leaveCard(event, id) {
  if (event.currentTarget.contains(event.relatedTarget)) return
  focusedCard.value = ''
  if (help.value === id) closeHelp()
}
</script>

<template>
  <main class="links-page" @keydown.esc="closeHelp" @pointerdown="!$event.target.closest('.link-cell__help') && closeHelp()">
    <h1 class="links-heading">Serviços da AitoSoftwares</h1>
    <router-link class="links-back" to="/links" aria-label="Voltar à página inicial da AitoSoftwares">
      <q-icon name="mdi-arrow-left" aria-hidden="true" /> AitoSoftwares
    </router-link>
    <div class="links-stars" aria-hidden="true"><i v-for="(star, index) in stars" :key="index" :style="star" /></div>
    <router-link ref="accountButton" class="links-register links-account-float" :class="{ 'links-account-float--dragging': accountDragging }"
      :style="accountPosition" :to="accountPath || { name: 'aito-ia-video-studio', query: { auth: 'register' } }"
      draggable="false" @dragstart.prevent
      @pointerdown="startAccountDrag" @pointermove="moveAccount" @pointerup="stopAccountDrag" @pointercancel="stopAccountDrag"
      @click.capture="skipAccountDrag">
      <q-icon name="mdi-drag" aria-hidden="true" /> {{ accountPath ? 'Minha conta' : 'Cadastrar' }} <q-icon name="mdi-arrow-top-right" aria-hidden="true" />
    </router-link>

      <nav ref="hive" class="links-hive" aria-label="Links da AitoSoftwares">
        <article v-for="(card, index) in aitoLinks" :key="card.id" class="link-cell" :data-card="card.id" :data-tone="card.tone" :style="{ '--cell-delay': index * 90 + 'ms' }"
          :class="{ 'link-cell--help': help === card.id }"
          @pointerenter="hoveredCard = $event.pointerType === 'mouse' ? card.id : ''"
          @pointerleave="hoveredCard = ''" @focusin="focusedCard = card.id" @focusout="leaveCard($event, card.id)">
          <router-link class="link-cell__link" :to="card.path" :aria-label="card.category + ' · ' + card.title">
            <div class="link-cell__surface">
              <div class="link-cell__media" aria-hidden="true">
                <RevealImage :src="previewUrl(card, (frames[card.id] || 0) + 1)" alt="" width="640" height="360" />
              </div>
              <div class="link-cell__caption">
                <span class="link-cell__category">
                  <img v-if="card.logo" :src="card.logo" width="20" height="20" alt="">
                  <q-icon v-else :name="card.icon" aria-hidden="true" />
                  {{ card.category }}
                </span>
                <h2>{{ card.title }}</h2>
              </div>
              <span class="link-cell__arrow" aria-hidden="true"><q-icon name="mdi-arrow-top-right" /></span>
            </div>
          </router-link>
          <button class="link-cell__zoom" type="button" :aria-label="'Ampliar imagens de ' + card.title" @click="viewImages(card)">
            <q-icon name="mdi-arrow-expand" aria-hidden="true" />
          </button>

          <div class="link-cell__help" @pointerenter="$event.pointerType === 'mouse' && previewHelp(card.id)"
            @pointerleave="pinned !== card.id && help === card.id && $event.pointerType === 'mouse' && closeHelp()">
            <button type="button" :aria-label="'Saiba mais sobre ' + card.category + ' · ' + card.title"
              :aria-expanded="help === card.id" :aria-controls="'help-' + card.id"
              :aria-describedby="help === card.id ? 'help-' + card.id : undefined"
              @focus="previewHelp(card.id)" @blur="help === card.id && closeHelp()" @click="toggleHelp(card.id)">
              <q-icon name="mdi-help" aria-hidden="true" />
            </button>
            <p v-show="help === card.id" :id="'help-' + card.id" role="tooltip">{{ card.help }}</p>
          </div>
        </article>
      </nav>

    <a class="links-contact" href="https://wa.me/5561982637685" target="_blank" rel="noopener noreferrer" aria-label="Fale conosco pelo WhatsApp">
      <img src="/brands/whatsapp.svg" width="23" height="23" alt="" /> Fale conosco
    </a>
    <footer class="links-footer">
      <slot name="install-aitoia" />
    </footer>
    <q-dialog :model-value="Boolean(viewer)" maximized transition-show="fade" transition-hide="fade"
      @update:model-value="!$event && (viewer = null)">
      <div v-if="viewer" class="links-viewer" :aria-label="'Imagens de ' + viewer.title"
        @keydown.left.prevent="changeImage(-1)" @keydown.right.prevent="changeImage(1)">
        <header><h2>{{ viewer.title }}</h2><q-btn v-close-popup autofocus flat round icon="mdi-close" aria-label="Fechar imagens" /></header>
        <div class="links-viewer__image"><img :src="previewUrl(viewer, imageNumber)" :alt="`${viewer.title}, imagem ${imageNumber} de ${viewer.images}`" /></div>
        <footer><q-btn v-if="viewer.images > 1" flat round icon="mdi-chevron-left" aria-label="Imagem anterior" @click="changeImage(-1)" />
          <span aria-live="polite">{{ imageNumber }} de {{ viewer.images }}</span>
          <q-btn v-if="viewer.images > 1" flat round icon="mdi-chevron-right" aria-label="Próxima imagem" @click="changeImage(1)" /></footer>
      </div>
    </q-dialog>
  </main>
</template>

<style scoped>
.links-page {
  --ink: #ecfff9;
  --line: #23403b;
  min-height: 100dvh;
  padding: 0 clamp(15px, 4.8vw, 84px) max(20px, env(safe-area-inset-bottom));
  color: var(--ink);
  background: radial-gradient(ellipse at 14% 26%, #247c6b66, transparent 47%),
    radial-gradient(ellipse at 79% 42%, #60538a4d, transparent 58%),
    radial-gradient(ellipse at 48% 26%, #082122 0%, #080e10 48%, #030506 83%);
  font-family: 'Montserrat', system-ui, sans-serif;
  color-scheme: dark;
  position: relative;
  isolation: isolate;
}
.links-stars { position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; }
.links-stars i { position: absolute; width: var(--star-size); height: var(--star-size); border-radius: 50%; background: #e5fff8; opacity: var(--star-opacity); box-shadow: 0 0 6px #9cf9de90; animation: star-twinkle 5s var(--star-delay) ease-in-out infinite alternate; }
@keyframes star-twinkle { 50% { opacity: .12; } 100% { opacity: var(--star-opacity); } }
.links-heading { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.links-back { display: inline-flex; align-items: center; gap: 8px; margin-top: max(8px, env(safe-area-inset-top)); min-height: 42px; font-size: 14px; font-weight: 650; color: #beffee; text-decoration: none; }
.links-back .q-icon { font-size: 19px; }
.links-back:hover { color: white; }
.links-hive, .links-footer { width: 100%; max-width: 1420px; margin-inline: auto; }
.links-register, .links-footer a { display: inline-flex; align-items: center; text-decoration: none; color: var(--ink); }
.links-footer img { object-fit: contain; }
.links-register { gap: 8px; min-height: 38px; border: 1px solid #91c6af; border-radius: 30px; padding-inline: 17px; font-size: 13px; font-weight: 700; background: #ffffff75; }
.links-register:hover { background: #fff; }
.links-account-float { position: fixed; right: max(18px, env(safe-area-inset-right)); bottom: max(18px, env(safe-area-inset-bottom)); z-index: 5; width: max-content; max-width: calc(100vw - 20px); height: 46px; padding-inline: 15px; color: #d5fff6; background: linear-gradient(145deg, #79debe44, #153f35b3 52%, #152b25e6); border: 1px solid #b8ffde91; backdrop-filter: blur(18px) saturate(155%); box-shadow: inset 0 1px 1px #e5fff696, inset 0 -1px 2px #78cead40, 0 10px 32px #0009; touch-action: none; cursor: grab; user-select: none; }
.links-account-float:hover, .links-account-float--dragging { background: linear-gradient(145deg,#73dfb77a,#1d5548e0); }
.links-account-float--dragging { cursor: grabbing; }
.links-register:focus-visible, .links-footer a:focus-visible { outline: 3px solid #0c735d; outline-offset: 3px; }
.links-hive {
  display: grid; grid-template-columns: repeat(9, minmax(0, 1fr));
  gap: 0 clamp(5px, .7vw, 12px);
  padding-block: 8px clamp(72px, 7vw, 96px);
}
.link-cell {
  --glint: #fff; --media-glow: #ffffffb0; --action-ink: #fff;
  --hex: polygon(50% 0%, 100% 17%, 100% 83%, 50% 100%, 0 83%, 0 17%);
  --hex-rim: polygon(evenodd, 50% 0%, 100% 17%, 100% 83%, 50% 100%, 0 83%, 0 17%, 50% 0%,
    50% 1.1%, .75% 17.75%, .75% 82.25%, 50% 98.9%, 99.25% 82.25%, 99.25% 17.75%, 50% 1.1%);
  grid-column: span 2; min-width: 0; aspect-ratio: 1.05;
  position: relative; isolation: isolate;
  animation: hex-arrive .64s var(--cell-delay) cubic-bezier(.18,.72,.23,1) both;
}
.link-cell::before {
  content: ''; position: absolute; inset: 0 -4% -9%; z-index: -1; pointer-events: none;
  background: radial-gradient(ellipse at 50% 66%, #0009 6%, transparent 70%);
}
@keyframes hex-arrive { from { opacity: 0; transform: translateY(28px) scale(.82); } to { opacity: 1; transform: none; } }
.link-cell:nth-child(5) { grid-column: 2 / span 2; }
.link-cell:nth-child(n+5) { margin-top: -13%; }
@media (min-width: 1001px) { .link-cell:nth-child(9) { grid-column: 3 / span 2; } }
.link-cell[data-tone="forest"] {
  --top: #093b35; --paper: #072622; --glint: #113e34; --media-glow: #196353;
  --ink: #f2fffa; --accent: #a5ead3; --cell-stroke: #3f8374; --action-ink: #082a23;
}
.link-cell[data-tone="blue"] {
  --top: #97c6ef; --paper: #e0efff; --glint: #f2f8ff;
  --ink: #102f50; --accent: #214e79; --cell-stroke: #81abcf;
}
.link-cell[data-tone="purple"] {
  --top: #b395ed; --paper: #e6d9fb; --glint: #f6f0ff;
  --ink: #30194f; --accent: #503068; --cell-stroke: #a48ac4;
}
.link-cell[data-tone="green"] {
  --top: #9ce1b7; --paper: #e1f8e7; --glint: #f3fff4;
  --ink: #103d26; --accent: #20583a; --cell-stroke: #77b68b;
}
.link-cell[data-tone="gold"] {
  --top: #f1d79f; --paper: #fff9e7; --glint: #fffdf5; --media-glow: #fff7d8;
  --ink: #38270c; --accent: #68450a; --cell-stroke: #bda572; --action-ink: #fffdf5;
}
.link-cell--help, .link-cell:focus-within { z-index: 2; }
.link-cell__link, .link-cell__surface { position: absolute; inset: 0; display: block; clip-path: var(--hex); }
.link-cell__link {
  color: var(--ink); text-decoration: none;
  -webkit-backdrop-filter: blur(15px) saturate(150%);
  backdrop-filter: blur(15px) saturate(150%);
}
.link-cell__link::before {
  content: ''; position: absolute; inset: 0; z-index: 2; pointer-events: none;
  clip-path: var(--hex-rim);
  background: linear-gradient(155deg, #fff 4%, #ffffffa8 24%, var(--cell-stroke) 47%, #ffffff45 62%, #ffffffc7 86%, #e5fff5);
}
.link-cell__surface {
  background: linear-gradient(150deg, color-mix(in srgb, var(--glint) 62%, transparent),
    color-mix(in srgb, var(--paper) 90%, transparent) 57%, color-mix(in srgb, var(--top) 75%, transparent));
}
.link-cell__surface::after {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(ellipse 108% 76% at 48% -18%, #ffffff48, transparent 68%),
    radial-gradient(ellipse 115% 88% at 100% 125%, #ffffff47, transparent 68%),
    linear-gradient(145deg, #ffffff48, #ffffff11 24%, transparent 42%);
}
.link-cell__link:hover::before, .link-cell__link:focus-visible::before { background: linear-gradient(145deg, #fff 10%, var(--accent) 49%, #fff 85%); }
.link-cell__link:focus-visible { outline: 0; }
.link-cell__link:focus-visible .link-cell__surface { inset: 4px; box-shadow: inset 0 0 0 4px var(--accent); }
.link-cell__media {
  position: absolute; inset: 0 0 46%; overflow: hidden; border-bottom: 1px solid #ffffff63;
  background: radial-gradient(ellipse at 51% 72%, var(--media-glow), transparent 68%),
    linear-gradient(170deg, color-mix(in srgb, var(--top) 65%, transparent), transparent);
}
.link-cell__media img { position: absolute; left: 9%; top: 20%; width: 82%; height: 80%; object-fit: contain; object-position: center bottom; filter: drop-shadow(0 3px 5px #0b382735); }
.link-cell[data-card="affiliate"] .link-cell__media img { inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 45%; filter: none; }
.link-cell__zoom { position: absolute; inset: 14% 9% 46%; display: flex; align-items: flex-end; justify-content: flex-start; padding: 0 0 3px; border: 0; background: transparent; cursor: zoom-in; }
.link-cell__zoom i { padding: 5px; border: 1px solid #fafffcd9; background: linear-gradient(140deg,#ffffffed,#c3eee3cb); box-shadow: inset 0 1px 1px #fffc, 0 3px 8px #07261f45; backdrop-filter: blur(12px); border-radius: 50%; color: #184738; font-size: clamp(12px, 1vw, 16px); }
.link-cell__zoom:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.links-viewer { width: 100%; height: 100dvh; display: grid; grid-template-rows: auto minmax(0,1fr) auto; color: #f4fbf7; background: #101b1a; }
.links-viewer header,.links-viewer footer { display: flex; align-items: center; padding: .6rem max(1rem,env(safe-area-inset-right)) .6rem max(1rem,env(safe-area-inset-left)); }
.links-viewer header { justify-content: space-between; padding-top: max(.6rem,env(safe-area-inset-top)); }
.links-viewer h2 { font: 650 clamp(1rem,2vw,1.4rem)/1.25 'Montserrat',sans-serif; margin: 0; }
.links-viewer footer { justify-content: center; gap: 1rem; padding-bottom: max(.6rem,env(safe-area-inset-bottom)); }
.links-viewer__image { min-height: 0; padding: 0 clamp(.6rem,2vw,2rem); }
.links-viewer__image img { width: 100%; height: 100%; object-fit: contain; }
.link-cell__caption { position: absolute; z-index: 1; inset: 54% 4% 15%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; text-align: center; }
.link-cell__category { display: inline-flex; align-items: center; justify-content: center; gap: 5px; color: var(--accent); font-size: clamp(10px, 1.05vw, 14px); line-height: 1.1; font-weight: 650; }
.link-cell__category i { font-size: 1.2em; }
.link-cell__category img { height: 1.45em; width: 1.45em; object-fit: contain; }
.link-cell[data-tone="blue"] .link-cell__category img { width: 1.85em; height: 1.85em; transform: scale(1.22); }
.link-cell__caption h2 { margin: 0; font-size: clamp(17px, 1.72vw, 27px); line-height: 1.08; font-weight: 750; letter-spacing: -.055em; color: var(--ink); text-wrap: balance; }
.link-cell__arrow { display: grid; place-items: center; position: absolute; z-index: 1; left: 50%; bottom: 5%; transform: translateX(-50%); border: 1px solid color-mix(in srgb,var(--accent) 55%,white); border-radius: 50%; height: clamp(20px, 1.8vw, 28px); aspect-ratio: 1; color: var(--ink); background: linear-gradient(145deg,#ffffff5c,#ffffff0d); box-shadow: inset 0 1px 1px #ffffff80, 0 2px 6px #112d272e; font-size: clamp(12px, 1.1vw, 17px); transition: background-color .2s, color .2s; }
.link-cell__link:hover .link-cell__arrow, .link-cell__link:focus-visible .link-cell__arrow { color: var(--action-ink); background: var(--accent); border-color: var(--accent); }
.link-cell__help { position: absolute; top: 19%; right: 5%; }
.link-cell__help button { display: grid; place-items: center; padding: 0; width: clamp(26px, 2vw, 32px); aspect-ratio: 1; color: #184738; border-radius: 50%; border: 1px solid #f5fffbda; backdrop-filter: blur(12px); background: linear-gradient(140deg,#fffef0,#ceeee4be); box-shadow: inset 0 1px 1px #fff, 0 2px 8px #103c293e; cursor: pointer; font-size: 15px; }
.link-cell__help button:hover, .link-cell__help button:focus-visible, .link-cell__help button[aria-expanded="true"] { color: #fff; background: #205e49; outline-offset: 2px; }
.link-cell__help p { position: absolute; z-index: 3; top: 100%; right: -2px; margin: 0; min-width: 148px; width: clamp(148px, 17vw, 235px); border: 1px solid #b1ead05c; padding: 12px; border-radius: 10px; color: #fff; background: linear-gradient(145deg,#214c40ec,#0e2725ed); backdrop-filter: blur(18px); box-shadow: inset 0 1px 1px #acffdf50, 0 5px 18px #113a3060; font-size: 12px; line-height: 1.5; font-weight: 500; }
.links-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; border-top: 1px solid var(--line); padding-top: 14px; }
.links-footer a { margin-left: auto; gap: 7px; font-size: 12px; font-weight: 650; }

@media (min-width: 641px) and (max-width: 1000px) {
  .links-hive { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .link-cell:nth-child(n+4) { margin-top: -13%; }
  .link-cell:nth-child(4) { grid-column: 2 / span 2; }
  .link-cell:nth-child(5) { grid-column: span 2; }
  .link-cell:nth-child(6) { grid-column: 1 / span 2; }
  .link-cell:nth-child(9) { grid-column: 2 / span 2; }
  .link-cell:nth-child(11):last-child { grid-column: 3 / span 2; }
  .link-cell__caption h2 { font-size: clamp(17px, 2.4vw, 24px); }
  .link-cell__help p { width: min(22vw, 190px); }
}
@media (max-width: 640px) {
  .links-page { padding-inline: clamp(10px, 3.5vw, 21px); }
  .links-register { padding-inline: 10px; }
  .links-hive { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0 5px; }
  .link-cell:nth-child(n+3) { margin-top: -13%; }
  .link-cell:nth-child(3n) { grid-column: 2 / span 2; }
  .link-cell:nth-child(3n+1) { grid-column: 1 / span 2; }
  .link-cell:nth-child(5) { grid-column: span 2; }
  .link-cell:nth-child(3n+1):last-child { grid-column: 2 / span 2; }
  .link-cell__link { -webkit-backdrop-filter: blur(8px) saturate(140%); backdrop-filter: blur(8px) saturate(140%); }
  .link-cell__category { font-size: clamp(10px, 2.6vw, 13px); }
  .link-cell__caption h2 { font-size: clamp(15px, 3.9vw, 23px); }
  .link-cell__help p { min-width: 0; width: min(43vw, 210px); padding: 10px; }
}
@media (prefers-reduced-transparency: reduce) {
  .link-cell__link { -webkit-backdrop-filter: none; backdrop-filter: none; }
  .link-cell__surface { background: var(--paper); }
}
@media (prefers-reduced-motion: reduce) {
  .link-cell__media img, .link-cell__arrow { transition: none; }
  .link-cell, .links-stars i { animation: none; }
}
@media (max-width: 360px) {
  .links-register { gap: 4px; padding-inline: 8px; }
}
@media (pointer: coarse) {
  .link-cell__help button::after { content: ''; position: absolute; inset: -7px; border-radius: 50%; }
}
.links-contact { position:fixed; bottom:max(18px,env(safe-area-inset-bottom)); left:max(12px,env(safe-area-inset-left)); z-index:5; display:flex; align-items:center; gap:7px; border-radius:24px; border:1px solid #89e7be; min-height:46px; padding:8px 13px; color:#fff; background:#0f483a; text-decoration:none; font-weight:700; box-shadow:0 5px 18px #0005; }
.links-contact:focus-visible { outline:3px solid white; outline-offset:2px; }
</style>
