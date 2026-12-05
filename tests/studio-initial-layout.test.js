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
