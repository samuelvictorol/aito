<script setup>
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import AitoReelDownloader from './AitoReelDownloader.vue'
import AitoStickerWorkshop from './AitoStickerWorkshop.vue'

const props = defineProps({
  studio: { type: String, required: true },
  signedIn: Boolean,
  adminMode: Boolean,
  accountId: String,
  walletId: String,
  access: { type: Function, required: true },
  sources: { type: Array, default: () => [] },
  section: String,
  dark: Boolean,
  active: Boolean,
})
const emit = defineEmits(['login', 'wallet', 'balance', 'busy', 'edit-reel', 'scene', 'reference'])
const marketing = computed(() => props.studio === 'marketing')
const reelsOpen = ref(true)
const cropOpen = ref(true)
const workshop = ref(null)
const reelSource = shallowRef(null)
const creating = ref(false)
watch(() => props.section, section => {
  if (section === 'reels') reelsOpen.value = true
  if (section === 'recortar') cropOpen.value = true
}, { immediate: true })

function editReel(reel) {
  if (creating.value) return
  if (!marketing.value) { emit('edit-reel', reel); return }
  reelSource.value = reel
  nextTick(() => workshop.value?.scrollIntoView({ block: 'start' }))
}
function creatingChanged(value) {
  creating.value = value
  emit('busy', value)
}
</script>

<template>
  <section class="studio-tools" aria-label="Ferramentas do estúdio">
    <slot name="project" />
    <div class="studio-tools__panels" :inert="creating">
      <q-expansion-item v-model="reelsOpen" class="studio-tools__panel" :dark="dark" icon="mdi-instagram" label="Baixar Reels">
        <AitoReelDownloader v-if="reelsOpen && active" :signed-in="signedIn" :account-id="accountId" :wallet-id="walletId" :access="access"
          :edit-label="marketing ? 'Usar em figurinha' : 'Recortar no Estúdio'" @edit-reel="editReel"
          @login="emit('login')" @wallet="emit('wallet')" @balance="emit('balance')" />
      </q-expansion-item>
      <q-expansion-item v-model="cropOpen" class="studio-tools__panel" :dark="dark"
        :icon="marketing ? 'mdi-crop' : 'mdi-content-cut'" :label="marketing ? 'Recortar uma imagem' : 'Recortar um MP4'">
        <slot name="crop" />
      </q-expansion-item>
    </div>
    <div ref="workshop" class="studio-tools__workshop">
      <AitoStickerWorkshop :studio="studio" :sources="sources" :initial="reelSource" :signed-in="signedIn"
        :account-id="accountId" :wallet-id="walletId" :access="access" :admin-mode="adminMode" :dark="dark"
        @login="emit('login')" @wallet="emit('wallet')" @charged="emit('balance')" @busy="creatingChanged"
        @scene="emit('scene', $event)" @reference="emit('reference', $event)" />
    </div>
  </section>
</template>

<style scoped>
.studio-tools { display: grid; gap: 1rem; min-width: 0; grid-column: 1 / -1; }
.studio-tools__panels { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: .85rem; }
.studio-tools__panel { min-width: 0; overflow: hidden; background: var(--aito-ai-panel); border: 1px solid var(--aito-ai-line); border-radius: .85rem; color: var(--aito-ai-text); }
.studio-tools__panel :deep(.q-item) { min-height: 54px; font-weight: 680; }
.studio-tools__panel :deep(.q-item__section--avatar) { min-width: 36px; color: var(--aito-ai-accent); }
.studio-tools__panel :deep(.q-expansion-item__content) { padding: .35rem clamp(.85rem, 2vw, 1.35rem) 1.1rem; }
.studio-tools__workshop { min-width: 0; scroll-margin-top: calc(var(--video-header-height, 58px) + var(--video-tabs-height, 0px) + 1rem); }
@media (max-width: 650px) { .studio-tools__panels { grid-template-columns: minmax(0, 1fr); gap: .6rem; } }
</style>
