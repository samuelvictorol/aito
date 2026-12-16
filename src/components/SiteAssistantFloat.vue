<script setup>
import { ref } from 'vue'
import { useFloatingShortcut } from 'src/composables/useFloatingShortcut'
import IAChatComponent from './IAChatComponent.vue'

const open = ref(false)
const { trigger, position, dragging, activate, listeners } = useFloatingShortcut()
</script>

<template>
  <div class="assistant-float">
    <button ref="trigger" class="assistant-float__trigger" :class="{ dragging }" :style="position" type="button"
      aria-label="Abrir Assistente AITO" aria-haspopup="dialog" :aria-expanded="open"
      v-on="listeners" @click="activate($event, () => open = true)">
      <img src="/ia.gif" alt="" draggable="false" />
      <q-tooltip v-if="!dragging && !$q.platform.has.touch">Assistente AITO · arraste para mover</q-tooltip>
    </button>
    <q-dialog v-model="open" aria-label="Assistente AITO">
      <IAChatComponent @close="open = false" />
    </q-dialog>
  </div>
</template>

<style scoped>
.assistant-float { display: contents; }
.assistant-float__trigger {
  position: fixed;
  z-index: 45;
  right: var(--assistant-right, max(16px, env(safe-area-inset-right)));
  bottom: var(--assistant-bottom, max(16px, env(safe-area-inset-bottom)));
  display: grid;
  place-items: center;
  width: var(--assistant-size, 56px);
  height: var(--assistant-size, 56px);
  padding: 0;
  border-radius: 50%;
  border: 1px solid #abfff2;
  background: radial-gradient(circle at 35% 20%, #afffee, #26dac0 55%, #077463);
  box-shadow: 0 5px 22px #002e36a6, inset 0 2px 4px #ffffff7a;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.assistant-float__trigger img { width: 83%; height: 83%; object-fit: contain; pointer-events: none; }
.assistant-float__trigger:hover { filter: brightness(1.08); }
.assistant-float__trigger:focus-visible { outline: 3px solid #fff; outline-offset: 4px; }
.assistant-float__trigger.dragging { cursor: grabbing; }
</style>
