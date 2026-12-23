<script setup>
import PagedResults from 'src/components/PagedResults.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { componentMentionAt, componentMentionDraft, componentMentionLabel, filesForComponent, hasComponentMention } from 'src/services/aitoiaComponentReferences'
import { studioPromptUsesAttachment } from 'src/services/aitoiaStudioPrompt'
import { useAitoIATheme } from 'src/composables/useAitoIATheme'

const props = defineProps({
  modelValue: { type: String, default: '' }, componentIds: { type: Array, default: () => [] },
  components: { type: Array, default: () => [] }, disabled: Boolean, label: String, placeholder: String,
  rows: { type: [Number, String], default: 4 }, maxlength: { type: [Number, String], default: 20000 }, inputId: String,
  longPromptAttachment: Boolean,
})
const emit = defineEmits(['update:modelValue', 'update:componentIds', 'selectComponents', 'input', 'blur', 'focus'])
const { isDark } = useAitoIATheme()
const input = ref(null)
const mirror = ref(null)
const open = ref(false)
const query = ref('')
const selected = ref([])
const expandedGroups = ref([])
const mentionMenu = ref(null)
const mentionPanel = ref(null)
const mentionList = ref(null)
const mentionDraft = shallowRef(null)
const inlineFilter = ref('')
const activeIndex = ref(-1)
const known = shallowRef(new Set(props.componentIds))
const assets = shallowRef(new Map())
const hover = shallowRef(null)
const composition = ref(false)
const id = props.inputId || `aito-component-prompt-${crypto.randomUUID()}`
let cursor = { start: props.modelValue.length, end: props.modelValue.length }
let hoverTimer
let frame
let resizeObserver
let insertingComponents = false

const limit = computed(() => Number(props.maxlength) || 20000)
const showAttachmentHint = computed(() => props.longPromptAttachment && studioPromptUsesAttachment(props.modelValue))
const candidateIds = computed(() => new Set([...props.componentIds, ...known.value]))
const mentioned = computed(() => props.components.filter(component => candidateIds.value.has(component.id)))
const normalizeSearch = value => String(value || '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
const cleanQuery = computed(() => normalizeSearch(query.value))
const searchableComponents = computed(() => props.components.map(component => ({
  component,
  search: normalizeSearch(`${component.title || ''} ${component.type || ''} ${component.prompt || ''}`),
})))
const filterComponents = search => searchableComponents.value.filter(entry => entry.search.includes(search)).map(entry => entry.component)
const choices = computed(() => filterComponents(cleanQuery.value))
const mentionPageSize = 8
const mentionPage = ref(1)
const inlineChoices = computed(() => mentionDraft.value ? filterComponents(normalizeSearch(inlineFilter.value)) : [])
const mentionOpen = computed({
  get: () => Boolean(mentionDraft.value) && !props.disabled && Boolean(props.components.length),
  set: value => { if (!value) closeInlineMention() },
})
const choiceGroups = computed(() => {
  const groups = new Map()
  for (const component of choices.value) {
    const type = component.type?.trim() || 'Outros'
    if (!groups.has(type)) groups.set(type, [])
    groups.get(type).push(component)
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b, 'pt-BR')).map(([type, items]) => ({ type, items }))
})
watch(cleanQuery, value => { expandedGroups.value = value ? choiceGroups.value.map(group => group.type) : [] }, { flush: 'sync' })
function toggleGroup(type) {
  expandedGroups.value = expandedGroups.value.includes(type) ? expandedGroups.value.filter(item => item !== type) : [...expandedGroups.value, type]
}
const byId = computed(() => new Map(props.components.map(component => [component.id, component])))
const parts = computed(() => {
  const candidates = mentioned.value.map(component => ({ id: component.id, label: componentMentionLabel(component) }))
    .sort((a, b) => b.label.length - a.label.length)
  const text = props.modelValue || ''
  if (!candidates.length) return [{ text }]
  const result = []
  let plainStart = 0, offset = 0
  while (offset < text.length) {
    const match = text[offset] === '@' && candidates.find(item => componentMentionAt(text, item.label, offset))
    if (!match) { offset++; continue }
    if (offset > plainStart) result.push({ text: text.slice(plainStart, offset) })
    result.push({ text: match.label, id: match.id })
    offset += match.label.length; plainStart = offset
  }
  if (plainStart < text.length) result.push({ text: text.slice(plainStart) })
  return result
})

function rememberCursor() {
  if (input.value) cursor = { start: input.value.selectionStart, end: input.value.selectionEnd }
}
function syncScroll() {
  if (!input.value || !mirror.value) return
  mirror.value.style.width = input.value.clientWidth + 'px'
  mirror.value.style.height = input.value.clientHeight + 'px'
  mirror.value.scrollTop = input.value.scrollTop
  mirror.value.scrollLeft = input.value.scrollLeft
}
function inputChanged(event) {
  const value = event.target.value
  emit('update:modelValue', value)
  if (!insertingComponents) {
    const ids = mentioned.value.filter(component => hasComponentMention(value, component) ||
      (props.componentIds.includes(component.id) && !hasComponentMention(props.modelValue, component))).map(component => component.id)
    if (ids.length !== props.componentIds.length || ids.some((item, index) => item !== props.componentIds[index])) emit('update:componentIds', ids)
  }
  emit('input', event)
  rememberCursor()
  if (!insertingComponents && !composition.value) updateInlineMention(event)
  nextTick(syncScroll)
}
function closeInlineMention() {
  mentionDraft.value = null
  activeIndex.value = -1
}
function updateInlineMention(event) {
  if (props.disabled || !props.components.length || event.isComposing) return
  const value = event.target.value
  const typedAt = (!event.inputType || event.inputType === 'insertText') && value[cursor.start - 1] === '@'
  if (!mentionDraft.value && !typedAt) return
  const draft = componentMentionDraft(value, cursor.start, cursor.end)
  if (!draft) return closeInlineMention()
  mentionDraft.value = draft
  inlineFilter.value = draft.query
  activeIndex.value = -1
  clearHover()
}
function onCompositionEnd(event) {
  composition.value = false
  rememberCursor()
  updateInlineMention(event)
}
function onPromptKeyup() {
  rememberCursor()
  if (!input.value || !mentionDraft.value || composition.value) return
  const draft = componentMentionDraft(input.value.value, cursor.start, cursor.end)
  if (!draft || draft.start !== mentionDraft.value.start) return closeInlineMention()
  if (draft.query !== mentionDraft.value.query) {
    mentionDraft.value = draft
    inlineFilter.value = draft.query
  }
}
function onPromptBlur(event) {
  rememberCursor()
  clearHover()
  if (event.relatedTarget && !mentionPanel.value?.contains(event.relatedTarget)) closeInlineMention()
  emit('blur', event)
}
function closeOnOutsidePointer(event) {
  if (event.target !== input.value && !mentionPanel.value?.contains(event.target)) closeInlineMention()
}
function onPickerBlur(event) {
  if (event.relatedTarget && event.relatedTarget !== input.value && !mentionPanel.value?.contains(event.relatedTarget)) closeInlineMention()
}
function onMentionKeydown(event, inFilter = false) {
  if (!mentionOpen.value || event.isComposing || composition.value || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    closeInlineMention()
    input.value?.focus({ preventScroll: true })
    return
  }
  const options = inlineChoices.value
  if (!options.length) return
  if (event.key === 'Enter' && (inFilter || activeIndex.value >= 0) && !event.shiftKey) {
    event.preventDefault()
    event.stopPropagation()
    selectInline(options[activeIndex.value] || options[0])
    return
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  if (event.shiftKey) return
  event.preventDefault()
  const step = event.key === 'ArrowDown' ? 1 : -1
  const start = activeIndex.value < 0 && step < 0 ? 0 : activeIndex.value
  activeIndex.value = (start + options.length + step) % options.length
  mentionPage.value = 1 + Math.floor(activeIndex.value / mentionPageSize)
  nextTick(scrollActiveMention)
}
function scrollActiveMention() {
  const list = mentionList.value
  const option = list?.children[activeIndex.value % mentionPageSize]
  if (!option) return
  if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop
  else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) {
    list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight
  }
}
function selectInline(component) {
  const range = mentionDraft.value
  if (!range || !component) return
  if (insertComponents([component], range, true)) closeInlineMention()
}
function showChoices() {
  if (props.disabled) return
  closeInlineMention()
  rememberCursor(); query.value = ''; expandedGroups.value = []; selected.value = [...props.componentIds]; open.value = true
}
function toggle(id) { selected.value = selected.value.includes(id) ? selected.value.filter(item => item !== id) : [...selected.value, id] }
async function addSelected() {
  const components = selected.value.map(id => byId.value.get(id)).filter(Boolean)
  const range = cursor
  if (!components.length || props.disabled || !componentInsertion(components, range)) return
  open.value = false
  await nextTick()
  insertComponents(components, range)
}
function componentInsertion(components, range, inline = false) {
  const before = props.modelValue.slice(0, range.start), after = props.modelValue.slice(range.end)
  const prefix = !inline && before && !/\s$/.test(before) ? ' ' : ''
  const suffix = after && (inline ? /^[\s,.;:!?)}\]]/.test(after) : /^\s/.test(after)) ? '' : ' '
  const insertion = prefix + components.map(componentMentionLabel).join(' ') + suffix
  return props.modelValue.length - (range.end - range.start) + insertion.length <= limit.value ? insertion : ''
}
function insertComponents(components, range, inline = false) {
  const insertion = componentInsertion(components, range, inline)
  if (!insertion || !input.value || props.disabled) return false
  const previous = props.modelValue
  const previousIds = props.componentIds
  known.value = new Set([...known.value, ...components.map(component => component.id)])
  input.value.focus({ preventScroll: true })
  input.value.setSelectionRange(range.start, range.end)
  insertingComponents = true
  try {
    let native = false
    try { native = document.execCommand('insertText', false, insertion) } catch { /* Fall back to the textarea's range API. */ }
    if (!native) {
      input.value.setRangeText(insertion, range.start, range.end, 'end')
      input.value.dispatchEvent(new Event('input', { bubbles: true }))
    }
  } finally {
    insertingComponents = false
  }
  const current = input.value.value
  emit('update:modelValue', current)
  const ids = [...new Set([...previousIds, ...components.map(component => component.id)])]
    .filter(id => { const component = byId.value.get(id); return component && (hasComponentMention(current, component) ||
      (previousIds.includes(id) && !hasComponentMention(previous, component))) })
  emit('update:componentIds', ids)
  emit('selectComponents', ids)
  rememberCursor(); nextTick(syncScroll)
  return true
}
function clearHover() { clearTimeout(hoverTimer); hover.value = null }
function hoverAt(event) {
  if (mentionOpen.value || composition.value || !mirror.value) return
  const { clientX: x, clientY: y } = event
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    const token = [...mirror.value.querySelectorAll('[data-component-id]')].find(element => [...element.getClientRects()]
      .some(rect => x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom))
    const component = token && byId.value.get(token.dataset.componentId)
    if (!component) return clearHover()
    clearTimeout(hoverTimer)
    const rect = token.getBoundingClientRect()
    hoverTimer = setTimeout(() => { hover.value = { component, left: Math.max(12, Math.min(rect.left, window.innerWidth - 338)),
      top: Math.max(12, Math.min(rect.bottom + 8, window.innerHeight - 268)) } }, 130)
  })
}
function previewAssets(component) { return assets.value.get(component.id) || [] }
function firstPreview(component) { return previewAssets(component)[0] }
const mentionStart = computed(() => (mentionPage.value - 1) * mentionPageSize)
const mentionItems = computed(() => inlineChoices.value.slice(mentionStart.value, mentionStart.value + mentionPageSize))
function changeMentionPage(page) {
  mentionPage.value = page
  activeIndex.value = mentionStart.value
  nextTick(scrollActiveMention)
}
watch(inlineChoices, () => {
  mentionPage.value = 1
  activeIndex.value = -1
  if (mentionList.value) mentionList.value.scrollTop = 0
  if (mentionOpen.value) nextTick(() => mentionMenu.value?.updatePosition())
})
watch(() => props.componentIds, ids => { known.value = new Set([...known.value, ...ids]) }, { deep: true })
watch(() => props.disabled || !props.components.length, blocked => { if (blocked) closeInlineMention() })
watch(mentionOpen, open => {
  if (open) document.addEventListener('pointerdown', closeOnOutsidePointer, true)
  else document.removeEventListener('pointerdown', closeOnOutsidePointer, true)
})
watch(() => props.components.map(component => ({ id: component.id, files: filesForComponent(component) })), components => {
  const previous = assets.value, next = new Map()
  components.forEach(({ id, files }) => next.set(id, files.map(file => {
    const cached = previous.get(id)?.find(asset => asset.file === file)
    return cached || { file, url: URL.createObjectURL(file), type: file.type || '' }
  })))
  previous.forEach((list, id) => list.forEach(asset => { if (!next.get(id)?.includes(asset)) URL.revokeObjectURL(asset.url) }))
  assets.value = next
}, { immediate: true })
watch(open, value => { if (!value) nextTick(() => { input.value?.focus(); input.value?.setSelectionRange(cursor.start, cursor.end) }) })
watch(() => props.modelValue, value => {
  if (mentionDraft.value && value !== input.value?.value) closeInlineMention()
  nextTick(syncScroll)
})
onMounted(() => { syncScroll(); if (typeof ResizeObserver !== 'undefined' && input.value) { resizeObserver = new ResizeObserver(syncScroll); resizeObserver.observe(input.value) } })
onBeforeUnmount(() => {
  clearHover()
  cancelAnimationFrame(frame)
  resizeObserver?.disconnect()
  document.removeEventListener('pointerdown', closeOnOutsidePointer, true)
  assets.value.forEach(list => list.forEach(asset => URL.revokeObjectURL(asset.url)))
})
defineExpose({ focus: () => input.value?.focus(), textarea: input })
</script>

<template>
  <div class="component-prompt">
    <header>
      <label v-if="label" :for="id">{{ label }}</label><q-space />
      <span class="component-prompt__mention-anchor" :tabindex="!components.length ? 0 : undefined"
        :aria-label="!components.length ? 'Mencionar componente. Nenhum componente disponível neste projeto.' : undefined">
        <q-btn unelevated no-caps size="sm" class="component-prompt__mention" icon="mdi-at" label="Mencionar componente"
          :disable="disabled || !components.length" @click="showChoices" />
        <q-tooltip v-if="!components.length">Nenhum componente disponível neste projeto.</q-tooltip>
      </span>
      <slot name="prompt-actions" />
    </header>
    <div class="component-prompt__field" :class="{ 'is-disabled': disabled }">
      <div ref="mirror" class="component-prompt__mirror" aria-hidden="true"><template v-for="(part, index) in parts" :key="index"><strong v-if="part.id" :data-component-id="part.id">{{ part.text }}</strong><template v-else>{{ part.text }}</template></template>{{ '\n' }}</div>
      <textarea :id="id" ref="input" :value="modelValue" :rows="Number(rows)" :maxlength="limit" :placeholder="placeholder" :disabled="disabled" :aria-label="label || 'Prompt'"
        aria-autocomplete="list" :aria-describedby="showAttachmentHint ? `${id}-attachment` : undefined"
        :aria-controls="mentionOpen ? `${id}-mentions` : undefined"
        :aria-activedescendant="mentionOpen && activeIndex >= 0 ? `${id}-mention-${activeIndex}` : undefined"
        @input="inputChanged" @scroll="syncScroll" @click="onPromptKeyup" @keydown="onMentionKeydown($event)" @keyup="onPromptKeyup"
        @select="rememberCursor" @focus="emit('focus', $event)" @blur="onPromptBlur"
        @compositionstart="composition = true" @compositionend="onCompositionEnd" @mousemove="hoverAt" @mouseleave="clearHover" />
      <q-menu v-model="mentionOpen" ref="mentionMenu" persistent no-parent-event no-focus no-refocus :dark="isDark" :offset="[0, 6]"
        :anchor="$q.screen.lt.sm ? 'top start' : 'bottom start'" :self="$q.screen.lt.sm ? 'bottom start' : 'top start'"
        role="dialog" aria-label="Mencionar componente" class="component-prompt__picker aito-ai-theme">
        <div ref="mentionPanel" class="component-prompt__picker-panel" @focusout="onPickerBlur">
          <div class="component-prompt__picker-banner"><q-icon name="mdi-at" /><strong>Componentes do projeto</strong></div>
          <label class="component-prompt__picker-search">
            <q-icon name="mdi-magnify" aria-hidden="true" />
            <input v-model="inlineFilter" type="search" placeholder="Buscar componente" aria-label="Buscar componente" autocomplete="off"
              :aria-controls="`${id}-mentions`" :aria-activedescendant="activeIndex >= 0 ? `${id}-mention-${activeIndex}` : undefined"
              @keydown="onMentionKeydown($event, true)" />
          </label>
          <div :id="`${id}-mentions`" ref="mentionList" role="listbox" aria-label="Componentes encontrados" class="component-prompt__picker-list">
            <button v-for="(component, index) in mentionItems" :id="`${id}-mention-${mentionStart + index}`" :key="component.id"
              type="button" role="option" tabindex="-1" :aria-selected="activeIndex === mentionStart + index" class="component-prompt__picker-item"
              @mousedown.prevent @click="selectInline(component)">
              <span class="component-prompt__picker-thumb" aria-hidden="true">
                <img v-if="component.poster || firstPreview(component)?.type.startsWith('image/')" :src="component.poster || firstPreview(component).url" alt="" loading="lazy" />
                <video v-else-if="firstPreview(component)?.type.startsWith('video/')" :src="firstPreview(component).url" muted playsinline preload="metadata" />
                <q-icon v-else :name="firstPreview(component)?.type.startsWith('audio/') ? 'mdi-file-music-outline' : 'mdi-shape-outline'" size="21px" />
              </span>
              <span class="component-prompt__picker-label">
                <strong>{{ component.title || 'Componente' }}</strong>
                <small v-if="component.type">{{ component.type }}</small>
              </span>
            </button>
          </div>
          <q-pagination v-if="inlineChoices.length > mentionPageSize" :model-value="mentionPage"
            :max="Math.ceil(inlineChoices.length / mentionPageSize)" :max-pages="3" direction-links
            :boundary-numbers="false" :ellipses="false" color="current" active-color="teal-8"
            @mousedown.prevent @update:model-value="changeMentionPage" />
          <p v-if="!inlineChoices.length" class="component-prompt__picker-empty" role="status">Nenhum componente encontrado. O texto digitado será preservado.</p>
        </div>
      </q-menu>
    </div>
    <small v-if="showAttachmentHint" :id="`${id}-attachment`" class="component-prompt__attachment"><q-icon name="mdi-paperclip" /> prompt.txt · Texto da geração</small>
    <q-dialog v-model="open">
      <q-card class="component-prompt__dialog aito-ai-theme">
        <header><h2>Mencionar componentes</h2><q-btn v-close-popup flat round dense icon="mdi-close" aria-label="Fechar componentes" /></header>
        <q-input v-model="query" :dark="isDark" outlined dense clearable label="Buscar objeto ou tipo de componente"><template #prepend><q-icon name="mdi-magnify" /></template></q-input>
        <div class="component-prompt__groups">
          <section v-for="(group, index) in choiceGroups" :key="group.type" class="component-prompt__group">
            <button type="button" class="component-prompt__group-toggle" :aria-expanded="expandedGroups.includes(group.type)" :aria-controls="`${id}-group-${index}`" @click="toggleGroup(group.type)">
              <q-icon name="mdi-folder-multiple-outline" size="21px" /><strong>{{ group.type }}</strong><span class="component-prompt__group-count">{{ group.items.length }} {{ group.items.length === 1 ? 'item' : 'itens' }}</span><q-icon :name="expandedGroups.includes(group.type) ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="21px" />
            </button>
            <div :id="`${id}-group-${index}`" v-show="expandedGroups.includes(group.type)">
              <PagedResults v-if="expandedGroups.includes(group.type)" :items="group.items" :filter-key="cleanQuery" v-slot="{ items: pageItems }">
                <div class="component-prompt__choices">
                  <button v-for="component in pageItems" :key="component.id" type="button" class="component-prompt__choice" :aria-pressed="selected.includes(component.id)" @click="toggle(component.id)">
                    <span class="component-prompt__choice-media"><template v-for="(asset, assetIndex) in previewAssets(component).slice(0, 3)" :key="assetIndex"><img v-if="asset.type.startsWith('image/')" :src="asset.url" alt="" /><video v-else-if="asset.type.startsWith('video/')" :src="asset.url" muted playsinline preload="metadata" /><q-icon v-else name="mdi-file-music-outline" size="28px" /></template><q-icon v-if="!previewAssets(component).length" name="mdi-shape-outline" size="30px" /></span>
                    <span class="component-prompt__choice-text"><small>{{ component.type }}</small><strong>{{ component.title || 'Componente' }}</strong><span>{{ previewAssets(component).length }} referência{{ previewAssets(component).length === 1 ? '' : 's' }}</span></span>
                    <q-icon :name="selected.includes(component.id) ? 'mdi-checkbox-marked-circle' : 'mdi-checkbox-blank-circle-outline'" size="23px" />
                  </button>
                </div>
              </PagedResults>
            </div>
          </section>
          <p v-if="!choices.length" class="component-prompt__empty">Nenhum componente encontrado.</p>
        </div>
        <footer><span>{{ selected.length }} selecionado{{ selected.length === 1 ? '' : 's' }}</span><q-btn v-close-popup flat no-caps label="Cancelar" /><q-btn unelevated no-caps class="component-prompt__add" icon="mdi-plus" label="Adicionar" :disable="!selected.length || disabled" @click="addSelected" /></footer>
      </q-card>
    </q-dialog>
    <Teleport to="body"><aside v-if="hover" class="component-prompt__quick aito-ai-theme" role="tooltip" :style="{ left: `${hover.left}px`, top: `${hover.top}px` }"><header><small>{{ hover.component.type }}</small><strong>{{ hover.component.title }}</strong></header><div v-if="previewAssets(hover.component).length" class="component-prompt__quick-media"><template v-for="(asset, index) in previewAssets(hover.component).slice(0, 4)" :key="index"><img v-if="asset.type.startsWith('image/')" :src="asset.url" alt="" /><video v-else-if="asset.type.startsWith('video/')" :src="asset.url" muted playsinline preload="metadata" /><span v-else><q-icon name="mdi-file-music-outline" size="30px" />{{ asset.file.name }}</span></template></div><p v-if="hover.component.prompt">{{ hover.component.prompt }}</p></aside></Teleport>
  </div>
</template>

<style scoped>
.component-prompt { display: grid; gap: 6px; min-width: 0; }
.component-prompt > header { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; min-width: 0; }
.component-prompt > header > label { margin: 0; color: var(--aito-ai-muted); font-size: .84rem; font-weight: 620; }
.component-prompt__mention-anchor { display: inline-flex; border-radius: 7px; }
.component-prompt__mention-anchor:focus-visible { outline: 2px solid var(--aito-ai-accent-strong); }
.component-prompt__mention { min-height: 30px; padding: 3px 10px; border: 1px solid var(--aito-ai-accent-strong); border-radius: 7px; color: var(--aito-ai-on-accent); background: var(--aito-ai-gradient); font-weight: 700; }
.component-prompt__attachment { display: flex; align-items: center; gap: 5px; color: var(--aito-ai-muted); }
.component-prompt__picker-panel { display: grid; gap: 6px; width: min(300px, calc(100vw - 24px)); max-width: 100%; padding: 8px; color: var(--aito-ai-text); background: var(--aito-ai-surface); }
.component-prompt__picker-banner { display: flex; align-items: center; gap: 7px; padding: 3px 5px; color: var(--aito-ai-accent); font-size: .73rem; }
.component-prompt__picker-search { display: flex; align-items: center; gap: 6px; min-width: 0; padding: 4px 8px; border: 1px solid var(--aito-ai-line); border-radius: 8px; background: var(--aito-ai-panel); }
.component-prompt__picker-search:focus-within { outline: 2px solid var(--aito-ai-accent-strong); outline-offset: -2px; }
.component-prompt__picker-search > input { flex: 1; min-width: 0; border: 0; outline: none; background: transparent; color: inherit; font: inherit; }
.component-prompt__picker-search > input::placeholder { color: var(--aito-ai-muted); }
.component-prompt__picker-list { position: relative; display: grid; gap: 3px; max-height: min(215px, 36dvh); overflow: auto; overscroll-behavior: contain; }
.component-prompt__picker-list:empty { display: none; }
.component-prompt__picker-item { display: flex; align-items: center; gap: 8px; width: 100%; min-width: 0; padding: 4px 6px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: inherit; text-align: left; cursor: pointer; }
.component-prompt__picker-item:hover,.component-prompt__picker-item[aria-selected=true] { border-color: var(--aito-ai-line); background: var(--aito-ai-accent-soft); }
.component-prompt__picker-thumb { display: grid; flex: 0 0 34px; height: 34px; place-items: center; overflow: hidden; border-radius: 5px; background: var(--aito-ai-media-bg); color: var(--aito-ai-muted); }
.component-prompt__picker-thumb :is(img,video) { width: 100%; height: 100%; object-fit: cover; }
.component-prompt__picker-label { display: grid; min-width: 0; }
.component-prompt__picker-label strong { overflow: hidden; font-size: .8rem; text-overflow: ellipsis; white-space: nowrap; }
.component-prompt__picker-label small,.component-prompt__picker-empty { color: var(--aito-ai-muted); font-size: .72rem; }
.component-prompt__picker-empty { margin: 3px 5px 5px; }
.component-prompt__field { position: relative; min-width: 0; overflow: hidden; border: 1px solid var(--aito-ai-line); border-radius: 10px; background: var(--aito-ai-bg); }
.component-prompt__field:focus-within { outline: 2px solid var(--aito-ai-accent-strong); outline-offset: 2px; }
.component-prompt__mirror,.component-prompt__field textarea { box-sizing: border-box; width: 100%; margin: 0; padding: 11px 12px; font: 400 var(--component-prompt-size, 13px)/1.6 'Geist Mono', 'SFMono-Regular', Consolas, monospace !important; letter-spacing: 0; tab-size: 4; white-space: pre-wrap; overflow-wrap: break-word; word-break: normal; }
@media (pointer: coarse), (max-width: 900px) {
  .component-prompt__field { --component-prompt-size: max(16px, 1rem); }
  .component-prompt__picker-search > input { font-size: 16px; }
}
.component-prompt__mirror { position: absolute; z-index: 0; inset: 0; overflow: hidden; pointer-events: none; color: var(--aito-ai-text); }
.component-prompt__mirror strong { font-weight: 750; border-radius: 3px; color: var(--aito-ai-accent); background: var(--aito-ai-accent-soft); box-shadow: inset 0 -1px 0 var(--aito-ai-accent-strong); }
.component-prompt__field textarea { position: relative; z-index: 1; display: block; min-height: 84px; border: 0 !important; outline: none !important; resize: vertical; background: transparent !important; color: transparent !important; caret-color: var(--aito-ai-text); -webkit-text-fill-color: transparent; }
.component-prompt__field textarea::placeholder { color: var(--aito-ai-muted); -webkit-text-fill-color: var(--aito-ai-muted); opacity: .7; }
.component-prompt__field textarea::selection { color: transparent; background: #4892dd4a; }
.component-prompt__field.is-disabled { opacity: .6; }
.component-prompt__dialog { width: min(750px, calc(100vw - 28px)); max-width: 95vw !important; max-height: 92dvh; display: flex; flex-direction: column; gap: 15px; padding: 21px; border: 1px solid var(--aito-ai-line); border-radius: 19px; color: var(--aito-ai-text); background: var(--aito-ai-surface); }
.component-prompt__dialog > header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.component-prompt__dialog h2 { margin: 0; font-size: 1.2rem; font-weight: 750; line-height: 1.2; }
.component-prompt__dialog p { margin: 0; color: var(--aito-ai-muted); font-size: .8rem; line-height: 1.5; }
.component-prompt__groups { display: grid; flex: 0 1 auto; min-height: 0; overflow-y: auto; gap: 8px; padding: 2px; }
.component-prompt__group { min-width: 0; border: 1px solid var(--aito-ai-line); border-radius: 13px; background: var(--aito-ai-bg); overflow: hidden; }
.component-prompt__group-toggle { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 46px; padding: 10px 12px; border: 0; background: transparent; color: var(--aito-ai-text); font: inherit; text-align: left; cursor: pointer; }
.component-prompt__group-toggle strong { flex: 1; min-width: 0; overflow-wrap: anywhere; font-size: .87rem; }
.component-prompt__group-toggle .q-icon { flex: none; color: var(--aito-ai-accent); }
.component-prompt__group-toggle[aria-expanded=true] { background: var(--aito-ai-accent-soft); }
.component-prompt__group-toggle:focus-visible { outline: 2px solid var(--aito-ai-accent-strong); outline-offset: -2px; }
.component-prompt__group-count { flex: none; font-size: .72rem; color: var(--aito-ai-muted); }
.component-prompt__choices { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; padding: 9px; }
.component-prompt__choice { display: flex; align-items: center; gap: 11px; min-width: 0; padding: 11px; border: 1px solid var(--aito-ai-line); border-radius: 12px; color: var(--aito-ai-text); background: var(--aito-ai-panel); text-align: left; cursor: pointer; }
.component-prompt__choice[aria-pressed=true] { border-color: var(--aito-ai-accent-strong); background: var(--aito-ai-accent-soft); }
.component-prompt__choice > .q-icon { flex: none; color: var(--aito-ai-accent); }
.component-prompt__choice-media { flex: 0 0 63px; display: flex; align-items: center; justify-content: center; height: 61px; overflow: hidden; border-radius: 8px; background: var(--aito-ai-media-bg); color: var(--aito-ai-muted); }
.component-prompt__choice-media > img,.component-prompt__choice-media > video { min-width: 0; width: 100%; height: 100%; object-fit: cover; flex: 1; }
.component-prompt__choice-text { display: grid; flex: 1; gap: 4px; min-width: 0; }
.component-prompt__choice-text strong { font-size: .83rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.component-prompt__choice-text small,.component-prompt__choice-text > span { color: var(--aito-ai-muted); font-size: .68rem; }
.component-prompt__dialog > footer { display: flex; align-items: center; gap: 8px; border-top: 1px solid var(--aito-ai-line); padding-top: 13px; }
.component-prompt__dialog > footer > span { flex: 1; color: var(--aito-ai-muted); font-size: .77rem; }
.component-prompt__add { color: var(--aito-ai-on-accent); background: var(--aito-ai-gradient); }
.component-prompt__quick { position: fixed; z-index: 9500; width: min(320px, calc(100vw - 24px)); max-height: 250px; overflow: hidden; padding: 13px; pointer-events: none; border: 1px solid var(--aito-ai-line); border-radius: 12px; color: var(--aito-ai-text); background: var(--aito-ai-surface); box-shadow: 0 12px 38px var(--aito-ai-shadow); }
.component-prompt__quick > header { display: grid; gap: 3px; margin-bottom: 10px; }
.component-prompt__quick small { color: var(--aito-ai-muted); font-size: .65rem; }
.component-prompt__quick strong { font-size: .85rem; }
.component-prompt__quick-media { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; }
.component-prompt__quick-media > img,.component-prompt__quick-media > video { width: 100%; max-height: 115px; height: auto; object-fit: contain; background: var(--aito-ai-bg); border-radius: 5px; }
.component-prompt__quick-media > span { display: grid; place-items: center; gap: 5px; color: var(--aito-ai-muted); font-size: .6rem; overflow-wrap: anywhere; }
.component-prompt__quick p { margin: 9px 0 0; font-size: .72rem; line-height: 1.5; max-height: 48px; overflow: hidden; }
@media(max-width:560px) { .component-prompt > header { flex-wrap: wrap; gap: 3px; }.component-prompt__choices { grid-template-columns: minmax(0,1fr); }.component-prompt__dialog { padding: 16px; }.component-prompt__choice-media { flex-basis: 75px; }.component-prompt__dialog > footer { gap: 4px; }.component-prompt__dialog > footer > span { font-size: .66rem; } }
</style>
