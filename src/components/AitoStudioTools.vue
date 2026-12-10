<script setup>
import { computed, ref, watch } from 'vue'
import AitoReelDownloader from './AitoReelDownloader.vue'
import AitoStickerWorkshop from './AitoStickerWorkshop.vue'
import AitoStudioAudioTool from './AitoStudioAudioTool.vue'
import AitoMediaMetadataTool from './AitoMediaMetadataTool.vue'

const props = defineProps({
  studio: { type: String, required: true },
  signedIn: Boolean,
  adminMode: Boolean,
  accountId: String,
  walletId: String,
  access: { type: Function, required: true },
  sources: { type: Array, default: () => [] },
  stickerSource: Object,
  audioSources: { type: Array, default: () => [] },
  saveAudio: Function,
  audioDisabled: Boolean,
  sceneDisabled: Boolean,
  section: String,
  dark: Boolean,
  active: Boolean,
})
const emit = defineEmits(['login', 'wallet', 'balance', 'busy', 'edit-reel', 'scene', 'reference'])
const marketing = computed(() => props.studio === 'marketing')
const reelsOpen = ref(true)
const cropOpen = ref(true)
const adjustOpen = ref(true)
const audioOpen = ref(true)
const creating = ref(false)
const audioWorking = ref(false)
const metadataWorking = ref(false)
const busy = computed(() => creating.value || audioWorking.value || metadataWorking.value)
watch(busy, value => emit('busy', value), { flush: 'sync' })
watch(() => props.section, section => {
  if (section === 'reels') reelsOpen.value = true
  if (section === 'recortar') cropOpen.value = true
  if (section === 'audio') audioOpen.value = true
}, { immediate: true })

function editReel(reel) {
  if (!creating.value && !marketing.value) emit('edit-reel', reel)
}
function creatingChanged(value) {
  creating.value = value
}
function audioBusyChanged(value) {
  audioWorking.value = value
}
</script>

<template>
  <section class="studio-tools" aria-label="Ferramentas do estúdio">
    <slot name="project" />
    <div class="studio-tools__panels" :class="{ 'studio-tools__panels--marketing': marketing }">
      <q-expansion-item v-if="!marketing" v-model="reelsOpen" class="studio-tools__panel studio-tools__panel--instagram" :dark="dark" :inert="audioWorking || creating">
        <template #header>
          <q-item-section avatar>
            <span class="studio-tools__instagram-brand" role="img" aria-label="Instagram"><span /></span>
          </q-item-section>
          <q-item-section>
            <q-item-label class="studio-tools__brand-title">Baixar Reels</q-item-label>
            <q-item-label caption>Vídeos do Instagram</q-item-label>
          </q-item-section>
        </template>
        <AitoReelDownloader v-if="reelsOpen && active" :signed-in="signedIn" :account-id="accountId" :wallet-id="walletId" :access="access"
          edit-label="Analisar, recortar ou salvar no projeto" @edit-reel="editReel"
          @login="emit('login')" @wallet="emit('wallet')" @balance="emit('balance')" />
      </q-expansion-item>
      <div class="studio-tools__workshop" :inert="audioWorking || metadataWorking">
        <AitoStickerWorkshop :studio="studio" :sources="sources" :signed-in="signedIn"
          :initial="stickerSource"
          :account-id="accountId" :wallet-id="walletId" :access="access" :admin-mode="adminMode" :dark="dark"
          :scene-disabled="sceneDisabled || audioWorking"
          @login="emit('login')" @wallet="emit('wallet')" @charged="emit('balance')" @busy="creatingChanged"
          @scene="emit('scene', $event)" @reference="emit('reference', $event)" />
      </div>
        <q-expansion-item v-if="!marketing" v-model="adjustOpen" class="studio-tools__panel studio-tools__panel--crop" :dark="dark" :inert="audioWorking || creating"
          icon="mdi-crop" label="Ajustar MP4" caption="Zoom, pinça e enquadramento">
          <slot name="adjust" />
        </q-expansion-item>
        <q-expansion-item v-model="cropOpen" class="studio-tools__panel studio-tools__panel--crop" :dark="dark" :inert="busy"
          :icon="marketing ? 'mdi-crop' : 'mdi-content-cut'" :label="marketing ? 'Recortar uma imagem' : 'Recortar MP4'"
          :caption="marketing ? undefined : 'Selecione trechos do vídeo para salvar como cenas'">
          <slot name="crop" />
        </q-expansion-item>
      <q-expansion-item v-if="marketing" class="studio-tools__panel" :dark="dark" :inert="creating" icon="mdi-tag-off-outline"
        label="Remover tags de IA" caption="Converter imagens e vídeos sem os metadados opcionais">
        <AitoMediaMetadataTool :access="access" :signed-in="signedIn" :wallet-id="walletId" :disabled="creating"
          @login="emit('login')" @wallet="emit('wallet')" @balance="emit('balance')" @busy="metadataWorking = $event" />
      </q-expansion-item>
      <q-expansion-item v-if="!marketing && saveAudio" v-model="audioOpen" class="studio-tools__panel studio-tools__audio" :dark="dark" :inert="creating" icon="mdi-music-note-outline"
        label="Extrair áudio" caption="Recortar áudio de vídeos ou arquivos sonoros">
        <AitoStudioAudioTool :sources="audioSources" :signed-in="signedIn" :disabled="creating || audioDisabled"
          :active="active && audioOpen" :dark="dark" :save-audio="saveAudio" @login="emit('login')" @busy="audioBusyChanged" />
      </q-expansion-item>
    </div>
  </section>
</template>

<style scoped>
.studio-tools { display: grid; gap: 1rem; min-width: 0; grid-column: 1 / -1; }
.studio-tools__panels { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 1rem; }
.studio-tools__panels--marketing { grid-template-columns: minmax(0, 1fr); }
.studio-tools__panel { min-width: 0; overflow: hidden; background: var(--aito-ai-panel); border: 1px solid var(--aito-ai-line); border-radius: .85rem; color: var(--aito-ai-text); }
.studio-tools__panel :deep(.q-expansion-item__container > .q-item) { min-height: 78px; font-weight: 680; padding: .9rem clamp(.85rem, 2vw, 1.35rem); }
.studio-tools__panel :deep(.q-item__section--avatar) { min-width: 36px; color: var(--aito-ai-accent); }
.studio-tools__panel :deep(.q-expansion-item__content) { padding: 1rem clamp(.85rem, 2vw, 1.35rem) 1.25rem; }
.studio-tools__panel--instagram :deep(.q-expansion-item__container > .q-item) { min-height: 98px; background: linear-gradient(112deg, #512185, #972167 58%, #ac3e30); color: #fff; }
.studio-tools__panel--instagram :deep(.q-item__section--side), .studio-tools__panel--instagram :deep(.q-item__label--caption) { color: #fff; }
.studio-tools__panel--instagram :deep(.q-item__label--caption) { margin-top: .3rem; font-size: .84rem; font-weight: 500; }
.studio-tools__brand-title { font-size: clamp(1.03rem, 2vw, 1.3rem); font-weight: 800; letter-spacing: -.02em; }
.studio-tools__instagram-brand { display: grid; place-items: center; width: 50px; height: 50px; border-radius: 14px; background: #fff; box-shadow: 0 4px 18px #29093557; }
.studio-tools__instagram-brand > span { display: block; width: 33px; height: 33px; background: radial-gradient(circle at 24% 93%, #f9ab36 0, #ed6637 26%, #d4298a 55%, #7f3dcc 90%); mask: url('/brands/instagram.svg') center/contain no-repeat; -webkit-mask: url('/brands/instagram.svg') center/contain no-repeat; }
.studio-tools__panel--crop :deep(.q-expansion-item__container > .q-item) { border-bottom: 1px solid transparent; }
.studio-tools__panel--crop.q-expansion-item--expanded :deep(.q-expansion-item__container > .q-item) { border-bottom-color: var(--aito-ai-line); }
.studio-tools__audio { grid-column: 1 / -1; }
.studio-tools__workshop { min-width: 0; }
.studio-tools__panels--marketing .studio-tools__workshop { order: 1; }
@media (max-width: 760px) { .studio-tools__panels { grid-template-columns: minmax(0, 1fr); gap: .8rem; } }
</style>
