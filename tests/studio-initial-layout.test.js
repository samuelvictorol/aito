import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { parse, compileTemplate } from '@vue/compiler-sfc'

const read = name => readFile(new URL('../src/pages/' + name + '.vue', import.meta.url), 'utf8')
test('both studios mount with their drawers closed and do not automatically open them', async () => {
  const video = await read('AitoIAVideoStudioPage')
  const marketing = await read('AitoIAMarketingStudioPage')
  assert.match(video, /const projectsOpen = ref\(false\)/)
  assert.match(marketing, /const drawerOpen = ref\(false\)/)
  assert.doesNotMatch(video + marketing, /useStudioDrawerAutoOpen/)
})
test('scene and transition composer starts closed and allows explicit manual opening', async () => {
  const video = await read('AitoIAVideoStudioPage')
  assert.match(video, /const composerOpen = ref\(false\)/)
  assert.doesNotMatch(video, /scheduleInitialPanelCollapse|cancelComposerCollapse/)
  assert.match(video, /function openGenerationComposer\(\) \{\s*composerOpen.value = true/)
})

test('explicit selection of a new tool closes its fixed composer', async () => {
  const video = await read('AitoIAVideoStudioPage')
  assert.match(video, /function closeComposerForSelectedTool\(previousTool\)[\s\S]*?if \(previousTool === activeTool.value\) return\s+composerFullscreen.value = false\s+composerOpen.value = false/)
  assert.match(video, /function selectEditorTab\(value\)\s*\{\s*const previousTool = activeTool.value/)
  assert.match(video, /function selectStudioTool\(id\)\s*\{\s*const previousTool = activeTool.value/)
  assert.match(video, /@update:model-value="selectEditorTab"/)
  assert.match(video, /<AitoStudioToolRail[^>]*@select="selectStudioTool"/)
})

test('navigation stays sticky above reference galleries at every viewport and toolbar uses footer material', async () => {
  const video = await read('AitoIAVideoStudioPage')
  const theme = await readFile(new URL('../src/css/aitoia-theme.css', import.meta.url), 'utf8')
  assert.match(video, /'video-studio__grid--references': referenceGalleriesVisible/)
  assert.doesNotMatch(video, /\.video-studio__grid--references[^\n]*position: static/)
  assert.match(video, /\.video-studio__tabs\s*\{[^}]*position: sticky;[^}]*z-index: 32/)
  assert.match(video, /\.video-studio__generation-toolbar\s*\{[^}]*position: sticky;[^}]*z-index: 31/)
  assert.match(video, /class="video-studio__generation-toolbar aito-ai-theme-inverse"/)
  assert.match(theme, /\.video-studio__generation-toolbar\s*\{[^}]*--aito-glass-float: var\(--aito-glass-footer, var\(--aito-ai-surface\)\)/)
  assert.match(video, /<label>Descrição<textarea :value="componentForm.prompt"/)
  assert.doesNotMatch(video, /Descrição ou prompt/)
})

test('fullscreen composer and remake share the tool rail; the half-open composer does not duplicate it', async () => {
  const video = await read('AitoIAVideoStudioPage')
  const footer = await readFile(new URL('../src/components/AitoStudioGenerationFooter.vue', import.meta.url), 'utf8')
  const remake = await readFile(new URL('../src/components/AitoStudioVideoRemake.vue', import.meta.url), 'utf8')
  const rail = await readFile(new URL('../src/components/AitoStudioToolRail.vue', import.meta.url), 'utf8')
  assert.match(footer, /v-if="fullscreen && \$slots.navigation"[\s\S]*?<slot name="navigation"/)
  assert.match(remake, /<template #navigation><slot name="navigation"/)
  assert.equal((video.match(/@select="selectFullscreenStudioTool"/g) || []).length, 2)
  assert.match(video, /async function selectFullscreenStudioTool\(id\)[\s\S]*?await nextTick\(\)[\s\S]*?composerOpen.value = true\s+composerFullscreen.value = true/)
  assert.match(rail, /v-grab-scroll/)
  assert.match(rail, /element.scrollBy\(\{ left: distance/)
})

test('video master and both remake panels start expanded and expose accessible manual collapse controls', async () => {
  const video = await read('AitoIAVideoStudioPage')
  const remake = await readFile(new URL('../src/components/AitoStudioVideoRemake.vue', import.meta.url), 'utf8')
  for (const [text, state] of [[video, 'masterOverviewOpen'], [remake, 'sourcePanelOpen'], [remake, 'resultsPanelOpen']]) {
    assert.match(text, new RegExp(`const ${state} = ref\\(true\\)`))
    assert.ok(text.includes(`:aria-expanded="${state}"`))
    assert.ok(text.includes(`v-show="${state}"`))
  }
  assert.match(video, /\.video-studio__master-overview\s*\{[^}]*position: sticky/)
  for (const source of [video, remake]) {
    const { descriptor, errors } = parse(source)
    assert.deepEqual(errors, [])
    assert.deepEqual(compileTemplate({ source: descriptor.template.content, filename: 'studio.vue', id: 'studio' }).errors, [])
  }
})
