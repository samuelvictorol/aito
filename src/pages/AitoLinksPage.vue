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
const visibleCards = new Set()
let observer
let pinned = ''
let tick = 0
let timer
let motion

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
      if (i % 4 === tick && (!observer || visibleCards.has(card.id)) && ![hoveredCard.value, focusedCard.value, help.value].includes(card.id)) {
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
    <header class="links-bar">
      <h1 class="links-identity">
        <router-link class="links-brand" to="/sobre" aria-label="Conheça a AitoSoftwares">
          <img src="/aito-logo-restored.png" width="39" height="39" alt="">
          <span>Aito<strong>Softwares</strong></span>
        </router-link>
      </h1>
      <div class="links-actions">
        <button class="links-motion" type="button" :aria-label="paused ? 'Reproduzir prévias' : 'Pausar prévias'"
          @click="paused = !paused">
          <q-icon :name="paused ? 'mdi-play' : 'mdi-pause'" aria-hidden="true" />
          <span>{{ paused ? 'Reproduzir prévias' : 'Pausar prévias' }}</span>
        </button>
        <router-link class="links-register" :to="accountPath || { name: 'aito-ia-video-studio', query: { auth: 'register' } }">
          {{ accountPath ? 'Minha conta' : 'Criar conta' }} <q-icon name="mdi-arrow-top-right" aria-hidden="true" />
        </router-link>
      </div>
    </header>

      <nav ref="hive" class="links-hive" aria-label="Links da AitoSoftwares">
        <article v-for="card in aitoLinks" :key="card.id" class="link-cell" :data-card="card.id" :data-tone="card.tone"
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

    <footer class="links-footer">
      <slot name="install-aitoia" />
    </footer>
    <q-dialog :model-value="Boolean(viewer)" maximized transition-show="fade" transition-hide="fade"
      @update:model-value="!$event && (viewer = null)">
      <div v-if="viewer" class="links-viewer" :aria-label="'Imagens de ' + viewer.title"
        @keydown.left.prevent="changeImage(-1)" @keydown.right.prevent="changeImage(1)">
        <header><h2>{{ viewer.title }}</h2><q-btn v-close-popup autofocus flat round icon="mdi-close" aria-label="Fechar imagens" /></header>
        <div class="links-viewer__image"><img :src="previewUrl(viewer, imageNumber)" :alt="`${viewer.title}, imagem ${imageNumber} de ${viewer.images}`" /></div>
        <footer><q-btn flat round icon="mdi-chevron-left" aria-label="Imagem anterior" @click="changeImage(-1)" />
          <span aria-live="polite">{{ imageNumber }} de {{ viewer.images }}</span>
          <q-btn flat round icon="mdi-chevron-right" aria-label="Próxima imagem" @click="changeImage(1)" /></footer>
      </div>
    </q-dialog>
  </main>
</template>

<style scoped>
.links-page {
  --ink: #10382e;
  --line: #b6dace;
  min-height: 100dvh;
  padding: 0 clamp(15px, 4.8vw, 84px) max(20px, env(safe-area-inset-bottom));
  color: var(--ink);
  background: radial-gradient(ellipse at 97% 18%, #d5f4e6 0%, transparent 45%),
    radial-gradient(ellipse at 2% 85%, #c6ecdf 0%, transparent 52%), linear-gradient(140deg, #fbfdf9, #edf8f0 58%, #effbf4);
  font-family: 'Montserrat', system-ui, sans-serif;
  color-scheme: light;
}
.links-bar, .links-hive, .links-footer { width: 100%; max-width: 1420px; margin-inline: auto; }
.links-bar { display: flex; align-items: center; justify-content: space-between; min-height: 78px; border-bottom: 1px solid var(--line); }
.links-identity { margin: 0; font: inherit; line-height: 1; }
.links-actions { display: flex; align-items: center; gap: clamp(6px, 1.2vw, 16px); }
.links-brand, .links-register, .links-footer a { display: inline-flex; align-items: center; text-decoration: none; color: var(--ink); }
.links-brand { gap: 9px; font-size: 21px; font-weight: 800; letter-spacing: -.075em; }
.links-brand strong { color: #16775d; font-weight: 700; }
.links-brand img, .links-footer img { object-fit: contain; }
.links-register { gap: 8px; min-height: 38px; border: 1px solid #91c6af; border-radius: 30px; padding-inline: 17px; font-size: 13px; font-weight: 700; background: #ffffff75; }
.links-register:hover { background: #fff; }
.links-motion { display: inline-flex; flex-shrink: 0; align-items: center; gap: 7px; padding: 7px 10px; background: #ffffff85; border: 1px solid var(--line); border-radius: 24px; color: #245a48; font: inherit; font-size: 12px; font-weight: 650; cursor: pointer; }
.links-motion i { font-size: 18px; }
.links-register:focus-visible, .links-motion:focus-visible, .links-brand:focus-visible, .links-footer a:focus-visible { outline: 3px solid #0c735d; outline-offset: 3px; }
.links-hive {
  display: grid; grid-template-columns: repeat(9, minmax(0, 1fr));
  gap: 0 clamp(5px, .7vw, 12px);
  padding-block: clamp(14px, 2vw, 24px) clamp(20px, 3vw, 42px);
}
.link-cell {
  --glint: #fff; --media-glow: #ffffffb0; --action-ink: #fff;
  --hex: polygon(50% 0%, 100% 17%, 100% 83%, 50% 100%, 0 83%, 0 17%);
  grid-column: span 2; min-width: 0; aspect-ratio: 1.05;
  position: relative; isolation: isolate;
  filter: drop-shadow(0 3px 3px #2355410d);
}
.link-cell:nth-child(5) { grid-column: 2 / span 2; }
.link-cell:nth-child(n+5) { margin-top: -13%; }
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
.link-cell[data-tone="gold"] { --top: #f4e6c6; --paper: #fffdf5; --accent: #775723; --cell-stroke: #bda572; }
.link-cell--help, .link-cell:focus-within { z-index: 2; }
.link-cell__link, .link-cell__surface { position: absolute; inset: 0; display: block; clip-path: var(--hex); }
.link-cell__link { background: var(--cell-stroke); color: var(--ink); text-decoration: none; }
.link-cell__surface { inset: 1px; background: linear-gradient(140deg, var(--glint), var(--paper) 66%, var(--top)); }
.link-cell__link:hover, .link-cell__link:focus-visible { background: var(--accent); }
.link-cell__link:focus-visible { outline: 0; }
.link-cell__link:focus-visible .link-cell__surface { inset: 4px; }
.link-cell__media { position: absolute; inset: 0 0 46%; overflow: hidden; border-bottom: 1px solid #163d2a20; background: radial-gradient(ellipse at 50% 75%, var(--media-glow), transparent 64%), var(--top); }
.link-cell__media img { position: absolute; left: 9%; top: 20%; width: 82%; height: 80%; object-fit: contain; object-position: center bottom; filter: drop-shadow(0 3px 5px #0b382735); }
.link-cell__zoom { position: absolute; inset: 14% 9% 46%; display: flex; align-items: flex-end; justify-content: flex-start; padding: 0 0 3px; border: 0; background: transparent; cursor: zoom-in; }
.link-cell__zoom i { padding: 5px; border: 1px solid #b1c9c1; background: #fbfffc; border-radius: 50%; color: #184738; font-size: clamp(12px, 1vw, 16px); }
.link-cell__zoom:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.links-viewer { width: 100%; height: 100dvh; display: grid; grid-template-rows: auto minmax(0,1fr) auto; color: #f4fbf7; background: #101b1a; }
.links-viewer header,.links-viewer footer { display: flex; align-items: center; padding: .6rem max(1rem,env(safe-area-inset-right)) .6rem max(1rem,env(safe-area-inset-left)); }
.links-viewer header { justify-content: space-between; padding-top: max(.6rem,env(safe-area-inset-top)); }
.links-viewer h2 { font: 650 clamp(1rem,2vw,1.4rem)/1.25 'Montserrat',sans-serif; margin: 0; }
.links-viewer footer { justify-content: center; gap: 1rem; padding-bottom: max(.6rem,env(safe-area-inset-bottom)); }
.links-viewer__image { min-height: 0; padding: 0 clamp(.6rem,2vw,2rem); }
.links-viewer__image img { width: 100%; height: 100%; object-fit: contain; }
.link-cell__caption { position: absolute; inset: 54% 4% 15%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; text-align: center; }
.link-cell__category { display: inline-flex; align-items: center; justify-content: center; gap: 5px; color: var(--accent); font-size: clamp(10px, 1.05vw, 14px); line-height: 1.1; font-weight: 650; }
.link-cell__category i { font-size: 1.2em; }
.link-cell__category img { height: 1.45em; width: 1.45em; object-fit: contain; }
.link-cell[data-tone="blue"] .link-cell__category img { width: 1.85em; height: 1.85em; transform: scale(1.22); }
.link-cell__caption h2 { margin: 0; font-size: clamp(17px, 1.72vw, 27px); line-height: 1.08; font-weight: 750; letter-spacing: -.055em; color: var(--ink); text-wrap: balance; }
.link-cell__arrow { display: grid; place-items: center; position: absolute; left: 50%; bottom: 5%; transform: translateX(-50%); border: 1px solid var(--accent); border-radius: 50%; height: clamp(20px, 1.8vw, 28px); aspect-ratio: 1; color: var(--ink); font-size: clamp(12px, 1.1vw, 17px); transition: background-color .2s, color .2s; }
.link-cell__link:hover .link-cell__arrow, .link-cell__link:focus-visible .link-cell__arrow { color: var(--action-ink); background: var(--accent); border-color: var(--accent); }
.link-cell__help { position: absolute; top: 19%; right: 5%; }
.link-cell__help button { display: grid; place-items: center; padding: 0; width: clamp(26px, 2vw, 32px); aspect-ratio: 1; color: #184738; border-radius: 50%; border: 1px solid #8cb5a1; background: #fefffc; box-shadow: 0 2px 8px #103c2926; cursor: pointer; font-size: 15px; }
.link-cell__help button:hover, .link-cell__help button:focus-visible, .link-cell__help button[aria-expanded="true"] { color: #fff; background: #205e49; outline-offset: 2px; }
.link-cell__help p { position: absolute; z-index: 3; top: 100%; right: -2px; margin: 0; min-width: 148px; width: clamp(148px, 17vw, 235px); border: 1px solid #2b6856; padding: 12px; border-radius: 10px; color: #fff; background: #133e32; box-shadow: 0 5px 18px #113a3029; font-size: 12px; line-height: 1.5; font-weight: 500; }
.links-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; border-top: 1px solid var(--line); padding-top: 14px; }
.links-footer a { margin-left: auto; gap: 7px; font-size: 12px; font-weight: 650; }

@media (min-width: 641px) and (max-width: 1000px) {
  .links-hive { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .link-cell:nth-child(n+4) { margin-top: -13%; }
  .link-cell:nth-child(4) { grid-column: 2 / span 2; }
  .link-cell:nth-child(5) { grid-column: span 2; }
  .link-cell:nth-child(6) { grid-column: 1 / span 2; }
  .link-cell__caption h2 { font-size: clamp(17px, 2.4vw, 24px); }
  .link-cell__help p { width: min(22vw, 190px); }
}
@media (max-width: 640px) {
  .links-page { padding-inline: clamp(10px, 3.5vw, 21px); }
  .links-bar { min-height: 64px; }
  .links-register { padding-inline: 10px; }
  .links-motion { width: 38px; height: 38px; justify-content: center; }
  .links-motion span { display: none; }
  .links-hive { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0 5px; }
  .link-cell:nth-child(n+3) { margin-top: -13%; }
  .link-cell:nth-child(3n) { grid-column: 2 / span 2; }
  .link-cell:nth-child(3n+1) { grid-column: 1 / span 2; }
  .link-cell:nth-child(5) { grid-column: span 2; }
  .link-cell__category { font-size: clamp(10px, 2.6vw, 13px); }
  .link-cell__caption h2 { font-size: clamp(15px, 3.9vw, 23px); }
  .link-cell__help p { min-width: 0; width: min(43vw, 210px); padding: 10px; }
}
@media (prefers-reduced-motion: reduce) {
  .link-cell__media img, .link-cell__arrow { transition: none; }
}
@media (max-width: 360px) {
  .links-brand { gap: 5px; font-size: 18px; }
  .links-brand img { width: 31px; height: 31px; }
  .links-register { gap: 4px; padding-inline: 8px; }
}
@media (pointer: coarse) {
  .link-cell__help button::after { content: ''; position: absolute; inset: -7px; border-radius: 50%; }
}
</style>
