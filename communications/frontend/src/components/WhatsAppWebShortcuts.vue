<script setup>
import { computed } from 'vue'
import { routeAllowed } from '../services/access.js'
import { inPrototype } from '../services/prototype-runtime.js'
import { whatsappWebNavigation } from '../modules/whatsapp-web/navigation.js'
import { vGrabScroll } from '../services/grab-scroll.js'
import { communicationStudioTarget, usesCommunicationStudios } from '../services/communication-studios.js'

const props = defineProps({ user: { type: Object, required: true }, compact: Boolean })
const base = inPrototype() ? '/prototype/whatsapp-web' : '/whatsapp-web'
const centralized = usesCommunicationStudios() && props.user?.role === 'admin'
const visible = computed(() => whatsappWebNavigation.filter(item => routeAllowed('/whatsapp-web' + item.path, props.user)))

function destination(item) {
  if (!centralized) return base + item.path
  const studio = communicationStudioTarget('/whatsapp-web' + item.path)
  return { ...studio, path: (inPrototype() ? '/prototype' : '') + studio.path }
}
</script>

<template>
  <nav v-if="visible.length" v-grab-scroll class="whatsapp-shortcuts" :class="{ 'whatsapp-shortcuts--compact': compact }" aria-label="Atalhos do WhatsApp Web">
    <q-btn v-for="item in visible" :key="item.path" flat no-caps :icon="item.icon" :label="item.label" :to="destination(item)" />
  </nav>
</template>

<style scoped>
.whatsapp-shortcuts{display:flex;align-items:center;min-width:0;max-width:100%;overflow-x:auto;overflow-y:hidden;overscroll-behavior-inline:contain;scrollbar-width:thin;user-select:none;gap:4px;padding:5px;margin:0 0 18px;border:1px solid #cce7dc;border-radius:13px;background:#fafffc;color:#1b5743}
.whatsapp-shortcuts>.q-btn{flex:0 0 auto;min-height:40px;font-size:12px;white-space:nowrap}
.whatsapp-shortcuts--compact{flex:none;margin:0;padding:3px 12px;border-width:0 0 1px;border-radius:0;background:var(--aito-panel,#fafffc)}
.whatsapp-shortcuts--compact>.q-btn{font-size:11px}
@media(pointer:fine){.whatsapp-shortcuts{cursor:grab}.whatsapp-shortcuts.is-grab-scrolling,.whatsapp-shortcuts.is-grab-scrolling :deep(*){cursor:grabbing}}
@media(max-width:600px){.whatsapp-shortcuts>.q-btn{font-size:11px;min-height:44px}}
</style>
