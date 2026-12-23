<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { aitoHomeCards } from 'src/data/aitoHome.js'
import { useFloatingShortcut } from 'src/composables/useFloatingShortcut'
import AitoHomeAccount from 'components/AitoHomeAccount.vue'
import SiteAssistantFloat from 'components/SiteAssistantFloat.vue'

const cardLink = card => card.id === 'aito-ia' ? { href: 'https://aitoia.app/' } : { to: card.path }
const helpCard = ref(null)
const fullscreenCard = ref(null)
const { trigger, position, dragging, activate, listeners } = useFloatingShortcut()
const imageUrl = card => `/home-banners/${card.id}.webp`
const grid = ref(null)
const ready = ref(false)
let timeout
onMounted(async () => {
  // A stalled image must never block access to the links.
  timeout = setTimeout(() => { ready.value = true }, 8000)
  await Promise.allSettled([...grid.value.querySelectorAll('img')].map(image => image.decode()))
  clearTimeout(timeout)
  ready.value = true
})
onBeforeUnmount(() => clearTimeout(timeout))

function showContact() {
  const footer = document.getElementById('redes-sociais')
  footer?.focus({ preventScroll: true })
  footer?.scrollIntoView({ block: 'end', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}
</script>

<template>
  <main id="vitrine" class="aito-home" aria-labelledby="home-brand" tabindex="-1">
    <header class="home-bar">
      <h1 id="home-brand"><img src="/aito-logo-restored.png" alt="" width="52" height="52" /><span>Aito<span>Softwares</span></span></h1>
      <AitoHomeAccount class="home-login" />
    </header>

    <div v-if="!ready" class="home-loading" role="status" aria-label="Carregando banners"><q-spinner size="44px" /></div>
    <section ref="grid" class="home-grid" :class="{ 'is-ready': ready }" :aria-busy="!ready" :inert="!ready" aria-label="Explore a AitoSoftwares">
      <article v-for="(card, index) in aitoHomeCards" :key="card.id" class="home-card" :style="{ '--delay': index * 85 + 'ms' }"
        :class="`home-card--${card.id}`" :aria-labelledby="`${card.id}-title`">
        <h2 :id="`${card.id}-title`" class="home-card__title">
          <q-icon :name="card.icon" aria-hidden="true" /> {{ card.title }}
        </h2>
        <div class="home-card__tools">
          <q-btn flat round dense icon="mdi-help-circle-outline" :aria-label="`Sobre ${card.title}`" @click="helpCard = card">
            <q-tooltip>Sobre {{ card.title }}</q-tooltip>
          </q-btn>
          <q-btn flat round dense icon="mdi-fullscreen" :aria-label="`Ver imagem de ${card.title} em tela cheia`" @click="fullscreenCard = card">
            <q-tooltip>Ver imagem em tela cheia</q-tooltip>
          </q-btn>
        </div>
        <div class="home-card__art">
          <img :src="imageUrl(card)" :alt="card.imageAlt" width="2172" height="724" decoding="async" />
        </div>
        <ul class="home-card__badges" :aria-label="`Recursos de ${card.title}`">
          <li v-for="badge in card.badges" :key="badge">{{ badge }}</li>
        </ul>
        <component :is="card.id === 'aito-ia' ? 'a' : 'RouterLink'" class="home-card__go" v-bind="cardLink(card)" :aria-label="`Ir para ${card.title}`">
          Ir <q-icon name="mdi-arrow-right" aria-hidden="true" />
        </component>
      </article>
    </section>

    <div class="home-edge">
      <a href="#redes-sociais" class="home-contact" @click.prevent="showContact">
        Redes e contato <q-icon name="mdi-chevron-down" aria-hidden="true" />
      </a>
    </div>
    <RouterLink to="/aitotokens" custom v-slot="{ href, navigate }">
      <a ref="trigger" class="home-tokens" :class="{ 'home-tokens--dragging': dragging }"
        :style="position" :href="href" aria-label="Conhecer ou recarregar AitoTokens" draggable="false"
        v-on="listeners" @click="activate($event, navigate)" @dragstart.prevent>
        <img src="/aitotokens.svg" alt="" width="34" height="34" draggable="false" />
        <q-tooltip v-if="!dragging">AitoTokens · arraste para mover</q-tooltip>
      </a>
    </RouterLink>
    <SiteAssistantFloat />

    <q-dialog :model-value="!!helpCard" aria-labelledby="home-help-title" @hide="helpCard = null">
      <q-card v-if="helpCard" class="home-dialog home-dialog--help">
        <q-card-section class="home-dialog__header">
          <h2 id="home-help-title"><q-icon :name="helpCard.icon" /> {{ helpCard.title }}</h2>
          <q-btn v-close-popup flat round icon="mdi-close" aria-label="Fechar ajuda" />
        </q-card-section>
        <q-card-section><p>{{ helpCard.help }}</p></q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup unelevated no-caps label="Ir" icon-right="mdi-arrow-right" v-bind="cardLink(helpCard)" :aria-label="`Ir para ${helpCard.title}`" />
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
  --gutter: clamp(18px, 3.3vw, 80px);
  --gap: clamp(12px, 2vmin, 24px);
  --bar: clamp(60px, 8.6vh, 90px);
  --assistant-size: clamp(44px, 6.1vmin, 58px);
  --assistant-bottom: max(10px, env(safe-area-inset-bottom));
  --assistant-right: max(var(--gutter), env(safe-area-inset-right));
  display: grid;
  grid-template-rows: calc(var(--bar) + env(safe-area-inset-top)) minmax(0, 1fr) calc(var(--assistant-size) + 2 * var(--assistant-bottom));
  height: 100vh;
  height: 100dvh;
  min-height: 440px;
  padding: 0 max(var(--gutter), env(safe-area-inset-right)) 0 max(var(--gutter), env(safe-area-inset-left));
  color: #f6fbff;
  background:
    radial-gradient(ellipse at 5% 0%, #10404294, transparent 42%),
    radial-gradient(ellipse at 94% 46%, #083831a1, transparent 54%),
    linear-gradient(150deg, #09151c, #050b12 54%, #081517);
  outline: none;
}
.home-bar, .home-edge, .home-contact, .home-card__title, .home-card__tools, .home-card__go, #home-brand {
  display: flex;
  align-items: center;
}
.home-bar { padding-top: env(safe-area-inset-top); }
#home-brand {
  margin: 0;
  font-size: clamp(21px, 2vw, 32px);
  font-weight: 780;
  line-height: 1;
  letter-spacing: -.055em;
  gap: 6px;
}
#home-brand img { width: 1.85em; height: 1.85em; margin-left: -.22em; }
#home-brand span span { font-weight: 550; color: #88f2e2; }
.home-login {
  position: fixed;
  right: var(--assistant-right);
  top: calc(env(safe-area-inset-top) + var(--bar) / 2);
  transform: translateY(-50%);
  z-index: 40;
}
.home-loading { position:absolute; inset:0; display:grid; place-items:center; color:#7cf5bc; pointer-events:none; }
.home-grid:not(.is-ready) { visibility:hidden; }
@media (prefers-reduced-motion: no-preference) {
  .home-grid.is-ready .home-card { animation: home-arrive .52s cubic-bezier(.2,.75,.2,1) var(--delay) backwards; }
  @keyframes home-arrive { from { opacity:0; transform:translateY(26px) scale(.98); } }
}
.home-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: var(--gap);
}
.home-card {
  --rgb: 105 198 255;
  --accent: #93daff;
  --inset: clamp(12px, 1.6vw, 32px);
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-areas: 'title tools' 'art art' 'badges go';
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: auto minmax(0, 1fr) auto;
  align-items: center;
  row-gap: clamp(5px, 1.25vh, 17px);
  padding: clamp(9px, 1.55vh, 22px) var(--inset);
  border-radius: clamp(18px, 2.6vmin, 34px);
  border: 1px solid rgb(var(--rgb) / .26);
  background: radial-gradient(ellipse at 0 0, rgb(var(--rgb) / .135), transparent 65%),
    linear-gradient(145deg, #11212b 0%, #081219 60%, rgb(var(--rgb) / .085));
  box-shadow: inset 0 1px #e7ffff12, 0 10px 28px #01070d40;
  transition: border-color .25s, box-shadow .25s;
}
.home-card--whatsapp { --rgb: 72 245 162; --accent: #7cf5bc; }
.home-card--quem-somos { --rgb: 184 152 255; --accent: #d2bdff; }
.home-card--servicos { --rgb: 255 191 104; --accent: #ffd592; }
.home-card__title {
  grid-area: title;
  margin: 0;
  gap: .38em;
  font-weight: 720;
  font-size: clamp(19px, min(2.2vw, 3.65vh), 40px);
  letter-spacing: -.045em;
  line-height: 1.12;
}
.home-card__title .q-icon { font-size: 1em; color: var(--accent); }
.home-card--whatsapp .home-card__title { font-size:clamp(15px, 2vw, 34px); overflow-wrap:anywhere; }
.home-card__tools {
  position: relative;
  z-index: 2;
  grid-area: tools;
  justify-self: end;
  gap: 6px;
}
.home-card__tools .q-btn {
  min-width: 36px;
  min-height: 36px;
  color: #eaf5ff;
  border: 1px solid #e2f5ff30;
  background: #e2f5ff08;
}
.home-card__tools :deep(.q-icon) { font-size: 21px; }
.home-card__art {
  grid-area: art;
  width: 100%;
  height: 100%;
  min-height: 0;
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  place-items: center;
  container-type: size;
}
.home-card__art img {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 0;
  object-fit: contain;
  border-radius: clamp(8px, 1.5vmin, 18px);
  transition: transform .4s cubic-bezier(.2,.75,.3,1);
}
@supports (width: 1cqh) {
  .home-card__art img { width: min(100cqw, 300cqh); height: min(100cqh, 33.3333cqw); }
}
.home-card__badges {
  grid-area: badges;
  display: flex;
  flex-wrap: wrap;
  list-style: none;
  margin: 0;
  padding: 0;
  gap: 6px;
}
.home-card__badges li {
  border: 1px solid rgb(var(--rgb) / .25);
  border-radius: 99px;
  padding: .27em .8em;
  background: rgb(var(--rgb) / .075);
  color: var(--accent);
  font-size: clamp(11px, .9vw, 15px);
  line-height: 1.4;
  font-weight: 600;
}
.home-card__go {
  grid-area: go;
  justify-self: end;
  justify-content: center;
  gap: 12px;
  min-width: 90px;
  min-height: 40px;
  padding: 0 16px;
  color: #081724;
  background: var(--accent);
  box-shadow: inset 0 1px #ffffff90, 0 3px 22px rgb(var(--rgb) / .14);
  font-size: 16px;
  font-weight: 780;
  border-radius: 99px;
  text-decoration: none;
}
.home-card__go::after { content: ''; position: absolute; z-index: 1; inset: 0; border-radius: clamp(14px, 2.6vmin, 34px); }
.home-card__go .q-icon { font-size: 1.3em; transition: transform .22s; }
.home-card__go:focus-visible, .home-tokens:focus-visible, .home-contact:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
.home-edge { justify-content: center; padding-bottom: env(safe-area-inset-bottom); }
.home-contact {
  min-height: 44px;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #b8d7d8;
  text-decoration: none;
}
.home-contact .q-icon { color: #75f4e0; font-size: 20px; }
.home-tokens {
  position: fixed;
  z-index: 45;
  bottom: var(--assistant-bottom);
  left: max(var(--gutter), env(safe-area-inset-left));
  display: grid;
  place-items: center;
  width: var(--assistant-size);
  height: var(--assistant-size);
  border: 1px solid #ffecb8a6;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 20%, #695c34, #171815 72%);
  box-shadow: 0 5px 22px #0008, inset 0 1px #ffecb86b;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.home-tokens--dragging { cursor: grabbing; }
.home-tokens img { width: 76%; height: 76%; pointer-events: none; }
.home-dialog { color: #f2f7fa; background: #0d1b23; }
.home-dialog--help { width: min(480px, 100%); border: 1px solid #80ebd756; border-radius: 20px; padding: 6px; }
.home-dialog--help p { margin: 0; font-size: 1rem; line-height: 1.65; }
.home-dialog--help .q-card__actions .q-btn { background: #7af3da; color: #0b171c; border-radius: 99px; font-weight: 700; }
.home-dialog--image { display: grid; grid-template-rows: auto minmax(0, 1fr); background: #05080d; }
.home-dialog--image img { width: 100%; height: 100%; object-fit: contain; }
.home-dialog__header { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
.home-dialog__header h2 { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 1.25rem; font-weight: 700; line-height: 1.2; }

@media (hover: hover) {
  .home-card:hover { border-color: rgb(var(--rgb) / .74); box-shadow: inset 0 1px #e7ffff25, 0 6px 40px rgb(var(--rgb) / .09); }
  .home-card:hover .home-card__go .q-icon { transform: translateX(4px); }
  .home-card:hover img { transform: translateY(-2px); }
  .home-contact:hover { color: #fff; }
}
@media (max-width: 990px) {
  .home-card__badges { gap: 4px; }
  .home-card__badges li { font-size: 10px; padding-inline: 6px; }
  .home-card__go { min-width: 60px; gap: 5px; min-height: 34px; padding-inline: 10px; font-size: 14px; }
}
/* Four full-width strips on phones, with the actions beside the title to
   reserve the rest of each row for the entire panoramic image. */
@media (max-aspect-ratio: 4/5), (max-width: 700px), (max-height: 585px) {
  .aito-home {
    --gutter: clamp(8px, 2.6vw, 24px);
    --bar: clamp(48px, 6.7vh, 68px);
    --gap: clamp(6px, 1vh, 12px);
    --assistant-size: 42px;
    --assistant-bottom: max(7px, env(safe-area-inset-bottom));
    min-height: 310px;
  }
  .home-card {
    --inset: clamp(6px, 2vw, 16px);
    grid-template-areas: 'title tools go' 'badges tools go' 'art art art';
    grid-template-columns: minmax(0, 1fr) auto auto;
    grid-template-rows: auto auto minmax(0, 1fr);
    column-gap: 8px;
    row-gap: 0;
    padding: 5px var(--inset) 7px;
    border-radius: 15px;
  }
  .home-card__title { font-size: clamp(16px, 4.6vw, 24px); gap: 6px; }
  .home-card__tools { gap: 2px; }
  .home-card__tools .q-btn { min-width: 34px; min-height: 34px; border: 0; background: transparent; }
  .home-card__badges { margin-top: 3px; }
  .home-card__badges li { padding: 0 5px; font-size: clamp(9px, 2.55vw, 12px); }
  .home-card__art { padding-top: 5px; }
  .home-card__go { min-width: 50px; gap: 3px; padding: 0 8px; }
  .home-contact { font-size: 13px; min-height: 38px; }
  #home-brand { font-size: clamp(16px, 4.8vw, 24px); gap: 3px; }
}
@media (max-aspect-ratio: 4/5), (max-width: 700px) and (orientation: portrait) {
  .home-grid { grid-template-columns: minmax(0, 1fr); grid-template-rows: repeat(4, minmax(0, 1fr)); }
  .aito-home { min-height: 510px; }
}
@media (max-height: 760px) and (max-width: 700px), (max-height: 585px), (max-width: 370px) {
  .home-card { grid-template-areas: 'title tools go' 'art art art'; grid-template-rows: auto minmax(0, 1fr); }
  .home-card__badges { display: none; }
  .home-card__art { padding-top: 2px; }
  .home-card__title { font-size: clamp(14px, 4.2vw, 18px); }
}
@media (max-width: 620px) and (orientation: landscape) {
  .home-card { column-gap: 2px; }
  .home-card__title { font-size: 14px; }
  .home-card__title .q-icon { display: none; }
  .home-card__tools .q-btn { min-width: 30px; }
  .home-card__go { min-width: 42px; padding-inline: 5px; }
}
@media (prefers-reduced-motion: no-preference) {
  :global(html:has(.aito-home)) { scroll-behavior: smooth; }
  @supports (animation-timeline: scroll()) {
    .home-card__art { animation: home-parallax linear both; animation-timeline: scroll(root); }
    @keyframes home-parallax { to { transform: translateY(4px); } }
  }
}
@media (prefers-reduced-motion: reduce) {
  .home-card, .home-card__art img, .home-card__go .q-icon { transition: none; }
  .home-card:hover img, .home-card:hover .home-card__go .q-icon { transform: none; }
}
</style>
