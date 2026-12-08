<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  groups: { type: Array, required: true },
  title: String,
  signedIn: Boolean,
  disabled: Boolean,
  dark: Boolean,
  darkBanner: Boolean,
  allowDownloads: Boolean,
  label: { type: String, default: 'Projeto' },
  initialOpen: Boolean,
})
const emit = defineEmits(['login', 'create', 'open', 'use', 'edit', 'remove', 'download'])
const expanded = ref(props.initialOpen)
const detailId = ref(null)
const detail = computed(() => props.groups.flatMap(group => group.items).find(item => item.id === detailId.value))
watch(detail, item => { if (!item) detailId.value = null })

function act(event, value) {
  if (!props.signedIn) { emit('login'); return }
  if (!props.disabled) emit(event, value)
}
</script>

<template>
  <q-expansion-item v-model="expanded" :dark="dark || darkBanner" class="project-library" :class="{ 'project-library--night': darkBanner }" :aria-label="label">
    <template #header>
      <q-item-section avatar><q-icon name="mdi-folder-multiple-outline" size="26px" /></q-item-section>
      <q-item-section><q-item-label class="project-library__title">{{ label }}</q-item-label>
        <q-item-label v-if="title" caption>{{ title }}</q-item-label></q-item-section>
      <q-item-section side><span class="project-library__count">{{ groups.reduce((sum, group) => sum + group.items.length, 0) }} componentes</span></q-item-section>
    </template>
    <div class="project-library__body">
      <div v-if="$slots.actions" class="project-library__tools"><slot name="actions" /></div>
      <div v-if="!signedIn" class="project-library__notice">
        <q-icon name="mdi-folder-lock-outline" size="20px" /> Entre para criar e organizar os componentes do seu projeto.
        <q-btn flat dense no-caps label="Entrar" @click="emit('login')" />
      </div>
      <q-expansion-item v-for="group in groups" :key="group.name" default-opened :dark="dark || darkBanner" class="project-library__group">
        <template #header>
          <q-item-section avatar><q-icon :name="group.icon || 'mdi-folder-outline'" size="23px" /></q-item-section>
          <q-item-section><q-item-label>{{ group.name }}</q-item-label></q-item-section>
          <q-item-section side><span>{{ group.items.length }}</span></q-item-section>
        </template>
        <div class="project-library__section">
          <div class="project-library__tools">
            <q-btn outline dense no-caps icon="mdi-plus" :label="'Criar ' + (group.singular || 'componente')"
              :disable="disabled || (signedIn && group.canCreate === false)" @click="act('create', group.name)" />
            <q-btn v-if="group.manageable" flat dense no-caps icon="mdi-folder-cog-outline" label="Gerenciar tipo"
              :disable="disabled" @click="act('open', group.name)" />
          </div>
          <p v-if="!group.items.length" class="project-library__empty">Nenhum componente cadastrado.</p>
          <div v-else class="project-library__cards">
            <article v-for="item in group.items" :key="item.id" class="project-library__card">
              <button type="button" class="project-library__preview" :aria-label="'Visualizar ' + item.title" @click="detailId = item.id">
                <img v-if="item.previews[0]?.type?.startsWith('image/')" :src="item.previews[0].url" alt="" loading="lazy" decoding="async" />
                <video v-else-if="item.previews[0]?.type?.startsWith('video/')" :src="item.previews[0].url" preload="metadata" muted playsinline />
                <q-icon v-else :name="item.previews[0]?.type?.startsWith('audio/') ? 'mdi-waveform' : (group.icon || 'mdi-text-box-outline')" size="32px" />
                <span v-if="item.previews.length > 1" class="project-library__attachments">{{ item.previews.length }}</span>
              </button>
              <div class="project-library__copy"><strong :title="item.title">{{ item.title }}</strong>
                <small>{{ item.previews.length ? item.previews.length + ' anexo(s)' : 'Texto' }}</small>
                <small v-if="item.description" class="project-library__description">{{ item.description }}</small></div>
              <div class="project-library__actions">
                <q-btn flat dense round icon="mdi-eye-outline" :aria-label="'Visualizar ' + item.title" @click="detailId = item.id"><q-tooltip>Visualizar</q-tooltip></q-btn>
                <q-btn v-if="group.canUse !== false" flat dense round icon="mdi-plus-circle-outline" :aria-label="'Usar ' + item.title" :disable="disabled" @click="act('use', item.id)"><q-tooltip>Usar no projeto</q-tooltip></q-btn>
                <q-btn v-if="allowDownloads && ['Cenas', 'Vozes', 'Sons'].includes(group.name) && item.previews.length" flat dense round icon="mdi-download-outline" :aria-label="'Baixar ' + item.title" @click="emit('download', { id: item.id, index: 0 })"><q-tooltip>Baixar no dispositivo</q-tooltip></q-btn>
                <q-btn flat dense round icon="mdi-pencil-outline" :aria-label="'Editar ' + item.title" :disable="disabled" @click="act('edit', item.id)"><q-tooltip>Editar</q-tooltip></q-btn>
                <q-btn flat dense round color="negative" icon="mdi-delete-outline" :aria-label="'Remover ' + item.title" :disable="disabled" @click="act('remove', item.id)"><q-tooltip>Remover</q-tooltip></q-btn>
              </div>
            </article>
          </div>
        </div>
      </q-expansion-item>
    </div>
  </q-expansion-item>
  <q-dialog :model-value="Boolean(detail)" @update:model-value="open => { if (!open) detailId = null }">
    <q-card v-if="detail" :dark="dark" class="aito-ai-theme project-library__detail">
      <q-card-section class="row items-center justify-between no-wrap">
        <h3>{{ detail.title }}</h3><q-btn flat dense round icon="mdi-close" v-close-popup aria-label="Fechar prévia" />
      </q-card-section>
      <q-card-section class="project-library__detail-body">
        <p v-if="detail.description">{{ detail.description }}</p>
        <figure v-for="(asset, index) in detail.previews" :key="index">
          <img v-if="asset.type?.startsWith('image/')" :src="asset.url" :alt="asset.label || detail.title" />
          <video v-else-if="asset.type?.startsWith('video/')" :src="asset.url" controls playsinline preload="metadata" :aria-label="asset.label || detail.title" />
          <audio v-else-if="asset.type?.startsWith('audio/')" :src="asset.url" controls preload="metadata" :aria-label="asset.label || detail.title" />
          <figcaption>{{ asset.label || ('Anexo ' + (index + 1)) }}</figcaption>
          <q-btn v-if="allowDownloads && ['video/', 'audio/'].some(type => asset.type?.startsWith(type))" outline dense no-caps icon="mdi-download-outline" label="Baixar no dispositivo" @click="emit('download', { id: detail.id, index })" />
        </figure>
        <p v-if="!detail.description && !detail.previews.length">Sem descrição ou anexos.</p>
      </q-card-section>
      <q-card-actions align="right">
        <q-btn flat no-caps label="Fechar" v-close-popup />
        <q-btn unelevated no-caps color="teal-8" icon="mdi-pencil-outline" label="Editar" :disable="disabled"
          @click="act('edit', detail.id); detailId = null" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<style scoped>
.project-library { min-width: 0; grid-column: 1/-1; overflow: hidden; border: 1px solid var(--aito-ai-line); border-radius: 14px; color: var(--aito-ai-text); background: var(--aito-ai-panel); }
.project-library :deep(.q-item) { min-height: 56px; }
.project-library :deep(.q-item__section--avatar) { min-width: 38px; color: var(--aito-ai-accent); }
.project-library__title { font-size: 1.25rem; font-weight: 800; }
.project-library__count, .project-library__empty { color: var(--aito-ai-muted); font-size: .82rem; }
.project-library__body { display: grid; gap: .7rem; padding: 0 clamp(.65rem, 2vw, 1.2rem) 1.2rem; }
.project-library__notice { display: flex; flex-wrap: wrap; align-items: center; gap: .45rem; padding: .75rem; border-radius: .6rem; background: var(--aito-ai-accent-soft); }
.project-library__group { overflow: hidden; border: 1px solid var(--aito-ai-line); border-radius: 10px; background: var(--aito-ai-surface); }
.project-library__group :deep(.q-item) { font-weight: 650; }
.project-library__section { display: grid; gap: .6rem; padding: 0 .8rem .8rem; }
.project-library__tools { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; }
.project-library__tools .q-btn { color: var(--aito-ai-accent-strong); }
.project-library__empty { margin: .25rem 0; }
.project-library__cards { display: grid; grid-template-columns: repeat(auto-fill,minmax(min(100%,180px),1fr)); gap: .55rem; }
.project-library__card { min-width: 0; display: grid; grid-template-rows: auto 1fr auto; border: 1px solid var(--aito-ai-line); border-radius: .65rem; overflow: hidden; }
.project-library__preview { position: relative; background: var(--aito-ai-accent-soft); color: var(--aito-ai-accent-strong); border: 0; padding: 0; width: 100%; aspect-ratio: 16/9; display: grid; place-items: center; cursor: pointer; overflow: hidden; }
.project-library__preview img, .project-library__preview video { width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
.project-library__attachments { position: absolute; right: .4rem; bottom: .4rem; background: #102b27de; color: #fff; border-radius: 1rem; padding: .1rem .5rem; }
.project-library__copy { display: grid; align-content: start; gap: .15rem; padding: .6rem .65rem; overflow: hidden; }
.project-library__copy strong { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.project-library__copy small { color: var(--aito-ai-muted); }
.project-library__description { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; white-space: normal; }
.project-library__actions { display: flex; justify-content: space-around; align-items: center; padding: .1rem .25rem .45rem; }
.project-library__detail { width: min(760px, 95vw); max-width: 95vw; background: var(--aito-ai-panel); color: var(--aito-ai-text); }
.project-library__detail h3 { font-size: 1.2rem; font-weight: 700; margin: 0; overflow-wrap: anywhere; }
.project-library__detail-body { display: grid; gap: .6rem; max-height: 65vh; overflow: auto; }
.project-library__detail-body p { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.project-library__detail-body figure { margin: 0; display: grid; gap: .25rem; }
.project-library__detail-body img,.project-library__detail-body video { width: 100%; max-height: 45vh; object-fit: contain; background: var(--aito-ai-surface); border-radius: .45rem; }
.project-library__detail-body audio { width: 100%; }
.project-library__detail-body figcaption { font-size: .78rem; color: var(--aito-ai-muted); overflow-wrap: anywhere; }
@media (max-width: 480px) { .project-library__cards { grid-template-columns: repeat(2,minmax(0,1fr)); }.project-library__copy strong{font-size:.88rem}.project-library__count{font-size:.7rem} }
html[data-aito-glass='studio'][data-aito-ia-theme] .project-library.project-library--night {
  --aito-ai-text:#f1f7f6; --aito-ai-muted:#b7c8c8; --aito-ai-panel:#18252b; --aito-ai-surface:#223138;
  --aito-ai-line:#47606a; --aito-ai-accent:#92e4ca; --aito-ai-accent-strong:#a5edd7; --aito-ai-accent-soft:#28443e;
  --aito-glass-card:#223138; --aito-glass-stroke:#47606a;
  color:var(--aito-ai-text); background:linear-gradient(115deg,#19272e,#20232e);
}
.project-library--night :deep(.q-item__label--caption), .project-library--night :deep(.q-expansion-item__toggle-icon) { color:#bdcecf; }
</style>
