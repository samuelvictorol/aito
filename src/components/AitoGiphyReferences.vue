<script setup>
import AitoGiphyGallery from './AitoGiphyGallery.vue'

defineProps({
  access: { type: Function, required: true },
  signedIn: Boolean,
  disabled: Boolean,
  disabledReason: String,
  format: { type: String, default: 'image', validator: value => ['image', 'video'].includes(value) },
})
const emit = defineEmits(['login', 'source'])
</script>

<template>
  <details class="giphy-references" open>
    <summary>
      <q-icon name="mdi-file-gif-box" size="25px" aria-hidden="true" />
      <span>GIFs de referência</span>
      <img class="giphy-references__brand" src="/giphy-attribution.gif" alt="Powered by GIPHY" width="100" height="28" />
      <q-icon class="giphy-references__chevron" name="mdi-chevron-down" size="22px" aria-hidden="true" />
    </summary>
    <AitoGiphyGallery :access="access" :signed-in="signedIn" :reference-format="format"
      :disabled="disabled" :disabled-reason="disabledReason" @login="emit('login')" @source="emit('source', $event)" />
  </details>
</template>

<style scoped>
.giphy-references { grid-column: 1 / -1; min-width: 0; margin-block-start: 1rem; color: var(--aito-ai-text); background: var(--aito-ai-surface); border: 1px solid var(--aito-ai-line); border-radius: 14px; }
.giphy-references summary { display: flex; align-items: center; gap: .65rem; min-height: 56px; padding: .9rem clamp(14px, 2.3vw, 22px); list-style: none; font-size: 1rem; font-weight: 730; cursor: pointer; }
.giphy-references summary::-webkit-details-marker { display: none; }
.giphy-references summary:focus-visible { outline: 2px solid var(--aito-ai-accent); outline-offset: -4px; border-radius: 14px; }
.giphy-references summary .q-icon { flex-shrink: 0; color: var(--aito-ai-accent); }
.giphy-references__brand { max-width: 22vw; height: auto; object-fit: contain; margin-inline-start: auto; background: #101010; border-radius: 4px; }
.giphy-references[open] .giphy-references__chevron { transform: rotate(180deg); }
.giphy-gallery { padding: 0 clamp(14px, 2.3vw, 22px) 1rem; }
</style>
