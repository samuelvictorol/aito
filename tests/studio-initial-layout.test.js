import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'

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
