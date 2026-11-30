<script setup>
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { aitoLinks } from 'src/data/aitoLinks.js'

const frames = reactive({})
const paused = ref(false)
const hoveredCard = ref('')
const focusedCard = ref('')
const help = ref('')
let pinned = ''
let tick = 0
let timer
let motion

function updateMotion() {
  paused.value = motion.matches
}

onMounted(() => {
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  updateMotion()
  motion.addEventListener('change', updateMotion)
  timer = window.setInterval(() => {
    if (paused.value || document.hidden) return
    // Offset each pair of previews so the entire honeycomb never changes at once.
    aitoLinks.forEach((card, i) => {
      if (i % 4 === tick && ![hoveredCard.value, focusedCard.value, help.value].includes(card.id)) {
        frames[card.id] = ((frames[card.id] || 0) + 1) % card.images
      }
    })
    tick = (tick + 1) % 4
  }, 1800)
})

onBeforeUnmount(() => {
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
      <router-link class="links-brand" to="/sobre" aria-label="Conheça a AitoSoftwares">
        <img src="/aito-logo-restored.png" width="39" height="39" alt="">
        <span>Aito<strong>Softwares</strong></span>
      </router-link>
      <router-link class="links-register" :to="{ name: 'aito-ia-video-studio', query: { auth: 'register' } }">
        Criar conta <q-icon name="mdi-arrow-top-right" aria-hidden="true" />
      </router-link>
    </header>

    <section class="links-content" aria-labelledby="links-title">
      <div class="links-heading">
        <h1 id="links-title">Produtos <em>e soluções</em></h1>
        <button class="links-motion" type="button" :aria-label="paused ? 'Reproduzir prévias' : 'Pausar prévias'"
          @click="paused = !paused">
          <q-icon :name="paused ? 'mdi-play' : 'mdi-pause'" aria-hidden="true" />
          <span>{{ paused ? 'Reproduzir prévias' : 'Pausar prévias' }}</span>
        </button>
      </div>

      <nav class="links-hive" aria-label="Produtos e soluções da AitoSoftwares">
        <article v-for="card in aitoLinks" :key="card.id" class="link-cell" :data-tone="card.tone"
          :class="{ 'link-cell--help': help === card.id }"
          @pointerenter="hoveredCard = $event.pointerType === 'mouse' ? card.id : ''"
          @pointerleave="hoveredCard = ''" @focusin="focusedCard = card.id" @focusout="leaveCard($event, card.id)">
          <router-link class="link-cell__link" :to="card.path" :aria-label="card.category + ' · ' + card.title">
            <div class="link-cell__surface">
              <div class="link-cell__media" aria-hidden="true">
                <img v-for="n in card.images" :key="n" :src="'/links-studio/' + card.id + '-' + n + '.webp'"
                  :class="{ 'is-current': (frames[card.id] || 0) === n - 1 }" alt="" width="640" height="360"
                  decoding="async" :loading="n === 1 ? 'eager' : 'lazy'">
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
    </section>

    <footer class="links-footer">
      <slot name="install-aitoia" />
      <a href="https://lembr.it/" target="_blank" rel="noopener noreferrer">
        <img src="/lembrit-link-icon.svg" width="21" height="21" alt=""> Lembr.it
        <q-icon name="mdi-arrow-top-right" aria-hidden="true" />
      </a>
    </footer>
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
.links-bar, .links-content, .links-footer { width: 100%; max-width: 1420px; margin-inline: auto; }
.links-bar { display: flex; align-items: center; justify-content: space-between; min-height: 78px; border-bottom: 1px solid var(--line); }
.links-brand, .links-register, .links-footer a { display: inline-flex; align-items: center; text-decoration: none; color: var(--ink); }
.links-brand { gap: 9px; font-size: 21px; font-weight: 800; letter-spacing: -.075em; }
.links-brand strong { color: #16775d; font-weight: 700; }
.links-brand img, .links-footer img { object-fit: contain; }
.links-register { gap: 8px; min-height: 38px; border: 1px solid #91c6af; border-radius: 30px; padding-inline: 17px; font-size: 13px; font-weight: 700; background: #ffffff75; }
.links-register:hover { background: #fff; }
.links-heading { display: flex; align-items: end; justify-content: space-between; gap: 18px; padding-block: clamp(26px, 4vh, 52px) 12px; }
.links-heading h1 { margin: 0; font-size: clamp(31px, 4.6vw, 68px); font-weight: 720; letter-spacing: -.07em; line-height: 1.03; color: var(--ink); }
.links-heading h1 em { font-weight: 500; font-style: normal; color: #17745c; }
.links-motion { display: inline-flex; flex-shrink: 0; align-items: center; gap: 7px; padding: 7px 10px; background: #ffffff85; border: 1px solid var(--line); border-radius: 24px; color: #245a48; font: inherit; font-size: 12px; font-weight: 650; cursor: pointer; }
.links-motion i { font-size: 18px; }
.links-register:focus-visible, .links-motion:focus-visible, .links-brand:focus-visible, .links-footer a:focus-visible { outline: 3px solid #0c735d; outline-offset: 3px; }
.links-hive {
  display: grid; grid-template-columns: repeat(9, minmax(0, 1fr));
  gap: 0 clamp(5px, .7vw, 12px);
  padding-block: clamp(14px, 2vw, 24px) clamp(20px, 3vw, 42px);
}
.link-cell {
  --cell-stroke: #98c7b7; --top: #d6eadd; --paper: #fbfff9; --accent: #25634b;
  --hex: polygon(50% 0%, 100% 17%, 100% 83%, 50% 100%, 0 83%, 0 17%);
  grid-column: span 2; min-width: 0; aspect-ratio: 1.05;
  position: relative; isolation: isolate;
  filter: drop-shadow(0 3px 3px #2355410d);
}
.link-cell:nth-child(5) { grid-column: 2 / span 2; }
.link-cell:nth-child(n+5) { margin-top: -13%; }
.link-cell[data-tone="aqua"] { --top: #c9e8e6; --paper: #f6fdfc; --accent: #195a5e; }
.link-cell[data-tone="lilac"] { --top: #e4e2ee; --paper: #fcfaff; --accent: #59486f; }
.link-cell[data-tone="mint"] { --top: #c5ebdc; --paper: #f7fffb; --accent: #176750; }
.link-cell[data-tone="gold"] { --top: #f4e6c6; --paper: #fffdf5; --accent: #775723; }
.link-cell--help, .link-cell:focus-within { z-index: 2; }
.link-cell__link, .link-cell__surface { position: absolute; inset: 0; display: block; clip-path: var(--hex); }
.link-cell__link { background: var(--cell-stroke); color: var(--ink); text-decoration: none; }
.link-cell__surface { inset: 1px; background: linear-gradient(140deg, #fff, var(--paper) 66%, var(--top)); }
.link-cell__link:hover, .link-cell__link:focus-visible { background: #27775b; }
.link-cell__link:focus-visible { outline: 0; }
.link-cell__link:focus-visible .link-cell__surface { inset: 4px; }
.link-cell__media { position: absolute; inset: 0 0 46%; overflow: hidden; border-bottom: 1px solid #163d2a20; background: radial-gradient(ellipse at 50% 75%, #ffffffb0, transparent 64%), var(--top); }
.link-cell__media img { position: absolute; left: 9%; top: 20%; width: 82%; height: 80%; object-fit: contain; object-position: center bottom; filter: drop-shadow(0 3px 5px #0b382735); opacity: 0; transition: opacity 450ms ease; }
.link-cell__media img.is-current { opacity: 1; }
.link-cell__caption { position: absolute; inset: 54% 4% 15%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; text-align: center; }
.link-cell__category { display: inline-flex; align-items: center; justify-content: center; gap: 5px; color: var(--accent); font-size: clamp(10px, 1.05vw, 14px); line-height: 1.1; font-weight: 650; }
.link-cell__category i { font-size: 1.2em; }
.link-cell__category img { height: 1.45em; width: 1.45em; object-fit: contain; }
.link-cell__caption h2 { margin: 0; font-size: clamp(17px, 1.72vw, 27px); line-height: 1.08; font-weight: 750; letter-spacing: -.055em; color: #0e3229; text-wrap: balance; }
.link-cell__arrow { display: grid; place-items: center; position: absolute; left: 50%; bottom: 5%; transform: translateX(-50%); border: 1px solid #729b83; border-radius: 50%; height: clamp(20px, 1.8vw, 28px); aspect-ratio: 1; color: var(--ink); font-size: clamp(12px, 1.1vw, 17px); transition: background-color .2s, color .2s; }
.link-cell__link:hover .link-cell__arrow, .link-cell__link:focus-visible .link-cell__arrow { color: #fff; background: #165e48; border-color: #165e48; }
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
  .links-heading { align-items: center; padding-block: 25px 8px; }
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
@media (pointer: coarse) {
  .link-cell__help button::after { content: ''; position: absolute; inset: -7px; border-radius: 50%; }
}
</style>
