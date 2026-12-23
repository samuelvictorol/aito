<script setup>
import { computed, nextTick, ref, watch } from 'vue'

const props = defineProps({
  items: { type: Array, required: true },
  size: { type: Number, default: 12 },
  filterKey: [String, Number],
})
const page = ref(1)
const nav = ref(null)
const pages = computed(() => Math.max(1, Math.ceil(props.items.length / props.size)))
const start = computed(() => (page.value - 1) * props.size)
const itemsOnPage = computed(() => props.items.slice(start.value, start.value + props.size))
watch(() => props.filterKey, () => { page.value = 1 })
watch(pages, count => { page.value = Math.min(page.value, count) })
async function changePage(value) {
  page.value = value
  await nextTick()
  const list = nav.value?.previousElementSibling
  if (!list) return
  list.scrollTop = 0
  list.scrollLeft = 0
  if (list.scrollHeight <= list.clientHeight && list.getBoundingClientRect().top < 0) {
    list.scrollIntoView({ block: 'start' })
  }
}
</script>

<template>
  <slot :items="itemsOnPage" :start="start" />
  <nav v-if="pages > 1" ref="nav" class="result-pages" aria-label="Paginação dos resultados">
    <span aria-live="polite">{{ start + 1 }}–{{ start + itemsOnPage.length }} de {{ items.length }}</span>
    <q-pagination :model-value="page" :max="pages" :max-pages="5" direction-links
      :boundary-numbers="false" :ellipses="false" color="current" active-color="teal-8" active-text-color="white"
      @update:model-value="changePage" />
  </nav>
</template>

<style scoped>
.result-pages { display: flex; align-items: center; justify-content: center; flex: none; flex-wrap: wrap; gap: 4px 14px; padding: 6px 0; font-size: .8rem; color: inherit; }
.result-pages :deep(.q-btn) { min-width: 32px; min-height: 32px; }
</style>
