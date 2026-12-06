<script setup>
import { ref } from 'vue'
import AitoGiphyGallery from './AitoGiphyGallery.vue'

defineProps({
  access: { type: Function, required: true },
  signedIn: Boolean,
  disabled: Boolean,
  disabledReason: String,
  sceneDisabled: Boolean,
  preserveAnimation: Boolean,
  format: { type: String, default: 'image', validator: value => ['image', 'video'].includes(value) },
})
const emit = defineEmits(['login', 'source', 'open', 'scene'])
const galleryActive = ref(true)
</script>

<template>
  <details class="giphy-references" open @toggle="galleryActive = $event.currentTarget.open">
    <summary>
      <q-icon name="mdi-file-gif-box" size="25px" aria-hidden="true" />
      <span>GIFs de referência</span>
      <img class="giphy-references__brand" src="/giphy-attribution-horizontal.png" alt="Powered by GIPHY" width="76" height="16" />
      <button class="giphy-references__explore" type="button" @click.stop.prevent="emit('open')">Ver Tudo <q-icon name="mdi-arrow-top-right" size="16px" aria-hidden="true" /></button>
      <q-icon class="giphy-references__chevron" name="mdi-chevron-down" size="22px" aria-hidden="true" />
    </summary>
    <AitoGiphyGallery :access="access" :signed-in="signedIn" :reference-format="format" :preserve-animation="preserveAnimation"
      :disabled="disabled" :disabled-reason="disabledReason" :active="galleryActive" save-scenes :scene-disabled="sceneDisabled"
      @login="emit('login')" @source="emit('source', $event)" @scene="emit('scene', $event)" />
  </details>
</template>

<style scoped>
.giphy-references { grid-column: 1 / -1; min-width: 0; margin-block-start: 1rem; color: var(--aito-ai-text); background: var(--aito-ai-surface); border: 1px solid var(--aito-ai-line); border-radius: 14px; overflow: hidden; }
.giphy-references summary { display: flex; align-items: center; gap: .65rem; min-height: 56px; padding: .9rem clamp(12px, 2.3vw, 22px); list-style: none; font-size: 1rem; font-weight: 730; cursor: pointer; background: #050505; color: #fff; }
.giphy-references summary > span { flex: 1 1 0; min-width: 0; }
.giphy-references summary::-webkit-details-marker { display: none; }
.giphy-references summary:focus-visible { outline: 2px solid var(--aito-ai-accent); outline-offset: -4px; border-radius: 14px; }
.giphy-references summary .q-icon { flex-shrink: 0; color: #fff; }
.giphy-references__brand { flex: 0 1 auto; width: min(76px, 20vw); height: auto; object-fit: contain; }
.giphy-references__explore { display: inline-flex; align-items: center; flex-shrink: 0; gap: .2rem; border: 1px solid #ffffff60; border-radius: 999px; background: #ffffff1c; color: #fff; padding: .42rem .64rem; cursor: pointer; font: 700 .8rem/1.2 var(--aito-ai-font); white-space: nowrap; }
.giphy-references__explore:hover { background: #ffffff35; }
.giphy-references__explore:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.giphy-references[open] .giphy-references__chevron { transform: rotate(180deg); }
.giphy-gallery { padding: .85rem clamp(14px, 2.3vw, 22px) 1rem; }
@media(max-width:440px) { .giphy-references summary { gap: .42rem; font-size: .91rem; } .giphy-references summary > .q-icon:first-child { display: none; } .giphy-references__brand { width: min(68px, 17vw); } .giphy-references__explore{padding:.42rem .45rem} }
</style>
