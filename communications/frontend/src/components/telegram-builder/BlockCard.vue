<template>
  <article class="block" :style="{ '--color': info.color }" :class="{ current: data.current, active: data.active, invalid: data.invalid }">
    <Handle v-if="node.type !== 'start'" type="target" :position="Position.Left" />
    <header>
      <q-icon :name="info.icon" size="18px" />
      <b class="ellipsis">{{ node.label || info.name }}</b>
      <q-icon v-if="data.invalid" name="error_outline" color="deep-orange-8"><q-tooltip>{{ data.invalid }}</q-tooltip></q-icon>
      <q-icon v-else-if="data.current" name="play_circle" color="teal-7"><q-tooltip>Em simulação</q-tooltip></q-icon>
      <q-icon v-else name="drag_indicator" size="17px" />
    </header>
    <p>{{ summary(node, data.command) }}</p>
    <div v-for="port in ports" :key="port.id" class="port" :class="{ missing: !port.target }">
      <span class="ellipsis">{{ port.name }}</span>
      <button v-if="!port.target" type="button" class="nodrag nopan" :aria-label="'Adicionar após ' + port.name"
        @click.stop="emit('add', node.id, port.id)"><q-icon name="add" size="15px" /><q-tooltip>Adicionar e conectar</q-tooltip></button>
      <q-icon v-else name="arrow_forward" />
      <Handle :id="port.id" type="source" :position="Position.Right" />
    </div>
  </article>
</template>

<script setup>
import { computed, nextTick, watch } from 'vue'
import { Handle, Position, useVueFlow } from '@vue-flow/core'
import { blocks, outputs, summary } from './flow.js'

const props = defineProps({ data: { type: Object, required: true } })
const emit = defineEmits(['add'])
const node = computed(() => props.data.node)
const info = computed(() => blocks[node.value.type])
const ports = computed(() => outputs(node.value))
const { updateNodeInternals } = useVueFlow()
watch(() => ports.value.map(p => p.id).join(','), async () => {
  await nextTick()
  updateNodeInternals([node.value.id])
})
</script>

<style scoped>
.block {
  width: 224px;
  color: #203754;
  border: 1px solid color-mix(in srgb, var(--color) 28%, white);
  border-radius: 15px;
  background: white;
  box-shadow: 0 5px 14px #20435f12, 0 1px 2px #0c2c4710;
  font-size: 13px;
  transition: box-shadow .15s;
}
.block:hover, .block.active { box-shadow: 0 0 0 2px var(--color), 0 8px 16px #1c598820; }
.block.current { box-shadow: 0 0 0 3px #14b397, 0 0 0 8px #14b39721; }
.block.invalid { border-color: #ff9859; }
header, .port { display: flex; align-items: center; gap: 8px; padding: 0 13px; color: var(--color); }
header { height: 42px; border-radius: 14px 14px 0 0; background: color-mix(in srgb, var(--color) 8%, white); }
header b, .port span { flex: 1; }
p { margin: 12px 13px; line-height: 19px; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-line; }
.port { position: relative; height: 32px; border-top: 1px solid #ebeff7; font-size: 12px; font-weight: 650; }
.port.missing { color: #706154; }
button { border: none; background: #ebf4ff; color: #1664a1; border-radius: 50%; cursor: pointer; width: 23px; height: 23px; display: grid; place-content: center; }
.block :deep(.vue-flow__handle) { background: var(--color); height: 14px; width: 14px; border: 2px solid white; box-shadow: 0 0 0 1px var(--color); }
.block :deep(.vue-flow__handle:hover) { box-shadow: 0 0 0 5px color-mix(in srgb, var(--color) 20%, transparent); }
</style>
