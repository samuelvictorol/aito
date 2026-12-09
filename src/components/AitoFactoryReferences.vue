<script setup>
import { computed, ref, onMounted } from 'vue'
import { factoryReferences } from 'src/services/aitoContentFactory'
import { loadStudioCatalog } from 'src/services/studioMediaCatalog'
import { vGrabScroll } from 'src/directives/grabScroll'

const props = defineProps({ modelValue: { type: String, default: '' }, disabled: Boolean })
const emit = defineEmits(['update:modelValue'])
const catalog = ref(factoryReferences)
onMounted(async () => {
  try { catalog.value = (await loadStudioCatalog('factory')).items } catch { /* Keep bundled examples when offline. */ }
})
const selected = computed(() => catalog.value.find(item => item.id === props.modelValue))
const expanded = ref(false)
const preview = ref(null)
const previewError = ref(false)
const previewOpen = ref(false)
function openPreview(item) { previewError.value = false; preview.value = item; previewOpen.value = true }
function choose(item) { if (!props.disabled) emit('update:modelValue', item?.id || '') }
</script>

<template>
  <section class="factory-references" aria-label="Exemplos de direção visual">
    <div class="factory-references__heading">
      <div><strong><q-icon name="mdi-movie-open-star-outline" size="20px" /> Exemplos e estilos</strong>
        <p>Inspire-se na linguagem visual. O roteiro e a copy continuarão sendo os seus.</p></div>
      <q-btn flat no-caps dense :icon="expanded ? 'mdi-view-carousel-outline' : 'mdi-view-grid-outline'" :label="expanded ? 'Carrossel' : 'Ver todos'" @click="expanded = !expanded" />
    </div>
    <div v-if="selected" class="factory-references__state">
      <q-icon name="mdi-check-circle-outline" size="21px" />
      <div><strong>{{ selected.title }}</strong><span>{{ selected.direction }}</span></div>
      <q-btn flat round dense icon="mdi-close" aria-label="Remover referência visual" :disable="disabled" @click="choose(null)" />
    </div>
    <div v-grab-scroll class="factory-references__gallery" :class="{ 'factory-references__gallery--all': expanded }" @dragstart.prevent>
      <article v-for="item in catalog" :key="item.id" class="factory-references__card" :class="{ 'factory-references__card--selected': selected?.id === item.id }">
        <button type="button" class="factory-references__media" :aria-label="`Ver exemplo: ${item.title}`" @click="openPreview(item)">
          <img v-if="item.poster" :src="item.poster" alt="" loading="lazy" width="220" height="391" draggable="false" />
          <span class="factory-references__play"><q-icon name="mdi-play" size="25px" /></span>
        </button>
        <div class="factory-references__content"><strong>{{ item.title }}</strong>
          <button type="button" class="factory-references__select" :aria-pressed="selected?.id === item.id" :disabled="disabled" @click="choose(selected?.id === item.id ? null : item)">
            <q-icon :name="selected?.id === item.id ? 'mdi-check' : 'mdi-plus'" size="17px" /> {{ selected?.id === item.id ? 'Selecionada' : 'Usar estilo' }}
          </button>
        </div>
      </article>
    </div>
  </section>
  <q-dialog v-model="previewOpen" @hide="preview = null">
    <q-card v-if="preview" class="aito-ai-theme factory-references__dialog">
      <q-card-section class="row items-center justify-between no-wrap q-gutter-sm"><strong>{{ preview.title }}</strong><q-btn v-close-popup flat round dense icon="mdi-close" aria-label="Fechar exemplo" /></q-card-section>
      <iframe v-if="preview.player?.kind === 'embed'" :src="preview.player.src" :title="preview.title" allowfullscreen style="width:100%;aspect-ratio:16/9;border:0" />
      <audio v-else-if="preview.player?.kind === 'audio'" :src="preview.video" controls />
      <video v-else-if="previewOpen && !previewError" :src="preview.video" :poster="preview.poster" controls playsinline preload="metadata" autoplay @error="previewError = true" />
      <div v-else class="factory-references__fallback"><img :src="preview.poster" alt="" /><p>Não foi possível reproduzir o exemplo no momento. Você ainda pode usar sua direção visual.</p></div>
      <q-card-section><p>{{ preview.direction }}</p><small>Apenas referência de estilo. O conteúdo original não será reproduzido.</small></q-card-section>
      <q-card-actions align="right"><q-btn v-close-popup flat no-caps label="Fechar" /><q-btn v-close-popup unelevated no-caps color="teal-8" icon="mdi-check" label="Usar estilo" :disable="disabled" @click="choose(preview)" /></q-card-actions>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.factory-references { display:grid; gap:10px; min-width:0; border-radius:16px; padding:12px; background:var(--aito-ai-panel); border:1px solid var(--aito-ai-line); }
.factory-references__heading { display:flex; align-items:flex-start; justify-content:space-between; gap:10px; }
.factory-references__heading strong { display:flex; align-items:center; gap:6px; font-size:.94rem; }
.factory-references__heading p, .factory-references__state span { margin:3px 0 0; color:var(--aito-ai-muted); font-size:.76rem; line-height:1.4; }
.factory-references__state { display:flex; align-items:center; gap:9px; border:1px solid var(--aito-ai-line); background:var(--aito-ai-bg); border-radius:10px; padding:9px 10px; }
.factory-references__state > div { flex:1; min-width:0; }
.factory-references__state strong,.factory-references__state span { display:block; }
.factory-references__state > .q-icon { color:var(--aito-ai-accent); }
.factory-references__gallery { display:flex; gap:10px; max-width:100%; overflow:auto hidden; padding:2px 2px 8px; cursor:grab; scroll-snap-type:x proximity; scrollbar-width:thin; }
.factory-references__gallery:not(.factory-references__gallery--all) { user-select:none; -webkit-user-select:none; }
.factory-references__gallery.is-grabbing { cursor:grabbing; scroll-snap-type:none; }
.factory-references__gallery.is-grabbing :is(button,img) { cursor:grabbing; }
.factory-references__gallery--all { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(140px,100%),1fr)); overflow:visible; cursor:default; }
.factory-references__card { flex:0 0 clamp(123px,18vw,166px); min-width:0; align-self:stretch; display:flex; flex-direction:column; overflow:hidden; border:1px solid var(--aito-ai-line); border-radius:12px; background:var(--aito-ai-bg); scroll-snap-align:start; transition:border-color .15s; }
.factory-references__card--selected { border:2px solid var(--aito-ai-accent-strong); box-shadow:0 0 0 1px var(--aito-ai-accent-strong); }
.factory-references__media { position:relative; width:100%; padding:0; border:0; background:#0c1519; aspect-ratio:9/14; display:block; overflow:hidden; cursor:pointer; }
.factory-references__gallery:not(.factory-references__gallery--all):not(.is-grabbing) .factory-references__media { cursor:grab; }
.factory-references__media img { width:100%; height:100%; display:block; object-fit:cover; }
.factory-references__play { position:absolute; inset:50% auto auto 50%; transform:translate(-50%,-50%); display:grid; place-items:center; width:38px; height:38px; border-radius:50%; background:#1119; border:1px solid #fff8; color:#fff; }
.factory-references__content { display:flex; flex:1; flex-direction:column; gap:8px; justify-content:space-between; padding:8px; }
.factory-references__content strong { font-size:.75rem; line-height:1.35; }
.factory-references__select { display:flex; align-items:center; justify-content:center; gap:3px; min-height:35px; border-radius:8px; border:1px solid var(--aito-ai-line); background:var(--aito-ai-panel); color:inherit; font:inherit; font-size:.72rem; font-weight:650; cursor:pointer; white-space:nowrap; }
.factory-references__select[aria-pressed=true] { color:var(--aito-ai-accent); background:var(--aito-ai-accent-soft); border-color:var(--aito-ai-accent-strong); }
.factory-references__select:disabled { opacity:.6; cursor:not-allowed; }
.factory-references__dialog { width:min(100%,440px); max-height:calc(100dvh - 24px); background:var(--aito-ai-bg); color:var(--aito-ai-text); border-radius:16px; overflow:auto; }
.factory-references__dialog video,.factory-references__fallback img { display:block; width:100%; max-height:min(58dvh,550px); object-fit:contain; background:#000; }
.factory-references__dialog p { font-size:.85rem; margin:0; }.factory-references__dialog small { color:var(--aito-ai-muted); }
.factory-references__fallback p { padding:12px; }
@media(max-width:500px) { .factory-references { padding:9px; }.factory-references__gallery--all { grid-template-columns:repeat(2,minmax(0,1fr)); }.factory-references__heading { gap:5px; } }
</style>
