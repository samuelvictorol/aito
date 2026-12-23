<script setup>
import PagedResults from 'src/components/PagedResults.vue'
import { computed, ref } from 'vue'
import { vGrabScroll } from 'src/directives/grabScroll'
import { filesForComponent } from 'src/services/aitoiaComponentReferences'

const props = defineProps({ rows: Array, components: Array, posters: Map, icons: { type: Object, default: () => ({}) }, disabled: Boolean, dark: Boolean })
const emit = defineEmits(['add', 'remove', 'role', 'open-menu'])
const open = ref(false)
const query = ref('')
const searchText = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR')
const byId = computed(() => new Map(props.rows.map(row => [row.component.id, row])))
const visible = computed(() => (props.components || []).filter(item => searchText(`${item.title} ${item.type}`).includes(searchText(query.value.trim()))))
const mediaFile = component => filesForComponent(component).find(file => /^(video|image)\//.test(file.type))
const image = component => component.poster || (mediaFile(component)?.type.startsWith('image/') && props.posters.get(mediaFile(component)))
const video = component => mediaFile(component)?.type.startsWith('video/') && props.posters.get(mediaFile(component))
function showAll() { query.value = ''; open.value = true }
</script>

<template>
  <section class="reference-cards" aria-label="Referências do projeto">
    <header>
      <h3>Referências do projeto</h3>
      <div class="reference-cards__actions">
        <q-btn outline dense no-caps icon="mdi-view-grid-outline" label="Ver todos" @click="showAll" />
        <q-btn unelevated dense no-caps icon="mdi-view-dashboard-edit-outline" label="Criar componente" :disable="disabled" @click="emit('open-menu')" />
      </div>
    </header>
    <div v-if="rows.length" v-grab-scroll class="reference-cards__rail" aria-label="Componentes selecionados" tabindex="0">
      <article v-for="row in rows" :key="row.component.id" class="reference-cards__card">
        <div class="reference-cards__identity">
          <div class="reference-cards__thumb">
            <img v-if="image(row.component)" :src="image(row.component)" alt="" loading="lazy" draggable="false" />
            <video v-else-if="video(row.component)" :src="video(row.component)" muted playsinline preload="metadata" aria-hidden="true" />
            <q-icon v-else :name="icons[row.component.type] || 'mdi-shape-outline'" size="21px" />
          </div>
          <div class="reference-cards__label"><strong :title="row.component.title">{{ row.component.title }}</strong><small>{{ row.component.type }}</small></div>
          <q-btn flat dense round icon="mdi-close" :aria-label="`Remover ${row.component.title} das referências`" :disable="disabled" @click="emit('remove', row.component.id)" />
        </div>
        <q-select :model-value="row.role" :options="row.options" emit-value map-options dense outlined :dark="dark" :disable="disabled" :readonly="row.options.length === 1"
          :aria-label="`Usar ${row.component.title} como`" @update:model-value="emit('role', row.component.id, $event)" />
      </article>
    </div>
    <p v-else>Escolha em <strong>Ver todos</strong> ou mencione um componente no prompt com <strong>@</strong>.</p>
    <q-dialog v-model="open">
      <q-card class="reference-cards__dialog aito-ai-theme">
        <header><h3>Componentes do projeto</h3><q-btn v-close-popup flat dense round icon="mdi-close" aria-label="Fechar componentes" /></header>
        <q-input v-model="query" outlined dense :dark="dark" label="Buscar componente"><template #prepend><q-icon name="mdi-magnify" /></template></q-input>
        <PagedResults :items="visible" :filter-key="query" v-slot="{ items: pageItems }">
          <div class="reference-cards__grid">
            <article v-for="component in pageItems" :key="component.id" class="reference-cards__card">
              <div class="reference-cards__identity">
                <div class="reference-cards__thumb">
                  <img v-if="image(component)" :src="image(component)" alt="" loading="lazy" />
                  <video v-else-if="video(component)" :src="video(component)" muted playsinline preload="metadata" aria-hidden="true" />
                  <q-icon v-else :name="icons[component.type] || 'mdi-shape-outline'" size="21px" />
                </div>
                <div class="reference-cards__label"><strong :title="component.title">{{ component.title }}</strong><small>{{ component.type }}</small></div>
              </div>
              <q-select v-if="byId.has(component.id)" :model-value="byId.get(component.id).role" :options="byId.get(component.id).options"
                emit-value map-options dense outlined :dark="dark" :disable="disabled" :readonly="byId.get(component.id).options.length === 1" :aria-label="`Usar ${component.title} como`"
                @update:model-value="emit('role', component.id, $event)" />
              <q-btn v-if="byId.has(component.id)" flat dense no-caps icon="mdi-close" label="Remover" :disable="disabled" @click="emit('remove', component.id)" />
              <q-btn v-else outline dense no-caps icon="mdi-plus" label="Usar componente" :disable="disabled" @click="emit('add', component.id)" />
            </article>
          </div>
        </PagedResults>
        <p v-if="!visible.length">{{ query ? 'Nenhum componente encontrado.' : 'Este projeto ainda não tem componentes.' }}</p>
      </q-card>
    </q-dialog>
  </section>
</template>

<style scoped>
.reference-cards,.reference-cards__card,.reference-cards__dialog { display:grid; gap:8px; min-width:0; }
.reference-cards header,.reference-cards__dialog header { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px 10px; }
.reference-cards h3,.reference-cards__dialog h3 { font-size:.98rem; line-height:1.3; font-weight:750; margin:0; }
.reference-cards p,.reference-cards__dialog p { color:var(--aito-ai-muted); font-size:.8rem; margin:0; }
.reference-cards__actions { display:flex; flex-wrap:wrap; gap:6px; }
.reference-cards__actions .q-btn { padding-inline:8px; color:var(--aito-ai-accent); }
.reference-cards__actions .q-btn:last-child { background:var(--aito-ai-accent-soft); }
.reference-cards__rail { display:flex; gap:8px; overflow-x:auto; padding:2px 2px 8px; cursor:grab; }
.reference-cards__rail.is-grabbing { cursor:grabbing; user-select:none; }
.reference-cards__rail .reference-cards__card { flex:0 0 180px; }
.reference-cards__card { background:var(--aito-ai-panel); border:1px solid var(--aito-ai-line); border-radius:10px; padding:7px; align-content:start; }
.reference-cards__identity { display:flex; align-items:center; gap:6px; min-width:0; }
.reference-cards__thumb { display:grid; place-items:center; width:34px; height:34px; flex:none; overflow:hidden; border-radius:6px; background:var(--aito-ai-media-bg); color:var(--aito-ai-accent); }
.reference-cards__thumb img,.reference-cards__thumb video { width:100%; height:100%; object-fit:cover; }
.reference-cards__label { display:grid; flex:1; min-width:0; }
.reference-cards__label strong,.reference-cards__label small { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:.76rem; }
.reference-cards__label small { font-size:.68rem; color:var(--aito-ai-muted); }
.reference-cards__card :deep(.q-field__native),.reference-cards__card :deep(.q-field__input) { font-size:.75rem; }
.reference-cards__dialog { width:min(720px,100%); max-width:94vw; padding:14px; color:var(--aito-ai-text); background:var(--aito-ai-surface); }
.reference-cards__grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(145px,100%),1fr)); gap:8px; overflow:auto; max-height:58dvh; }
</style>
