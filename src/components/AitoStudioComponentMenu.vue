<script setup>
defineProps({
  types: { type: Array, required: true },
  icons: { type: Object, required: true },
  dark: Boolean,
  disabled: Boolean,
})

const name = defineModel({ type: String, required: true })
const emit = defineEmits(['open', 'add'])
</script>

<template>
  <div class="studio-component-menu">
    <slot name="heading" />
    <q-list :dark="dark" bordered separator class="video-studio__drawer-list">
      <q-item v-for="type in types" :key="type" tag="button" type="button" clickable :disable="disabled" @click="emit('open', type)">
        <q-item-section avatar><q-icon :name="icons[type] || 'mdi-folder-outline'" size="20px" /></q-item-section>
        <q-item-section>{{ type }}</q-item-section>
        <q-item-section side><q-icon name="mdi-chevron-right" size="18px" /></q-item-section>
      </q-item>
    </q-list>
    <q-form class="video-studio__drawer-add" @submit.prevent="emit('add')">
      <q-input v-model.trim="name" :dark="dark" outlined dense label="Novo tipo" maxlength="32" :disable="disabled" />
      <q-btn outline class="video-studio__accent-btn" type="submit" round dense icon="mdi-plus"
        aria-label="Criar tipo de componente" :disable="disabled || !name" />
    </q-form>
  </div>
</template>

<style scoped>
.studio-component-menu { display: grid; gap: 12px; align-content: start; min-width: 0; }
.video-studio__drawer-list { overflow: hidden; border-radius: 10px; border-color: var(--aito-ai-line); background: var(--aito-ai-panel); }
.video-studio__drawer-list :deep(.q-item) {
  width: 100%;
  min-height: 44px;
  padding: 7px 10px;
  text-align: start;
  border: 0;
  background: transparent;
  color: inherit;
}
.video-studio__drawer-list :deep(.q-item__section--avatar) { min-width: 33px; color: var(--aito-ai-accent); }
.video-studio__drawer-add { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 9px; }
.video-studio__drawer-add .q-btn { color: var(--aito-ai-accent); }
</style>
