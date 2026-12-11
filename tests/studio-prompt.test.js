import test from 'node:test'
import assert from 'node:assert/strict'
import { studioPromptRequest, studioPromptUsesAttachment } from '../src/services/aitoiaStudioPrompt.js'
import { newStoryboardScene } from '../src/services/aitoiaStoryboard.js'
import { normalizeUgcDraft } from '../src/services/aitoUgcCreator.js'

test('studio prompts stay inline up to 5,000 characters, including Unicode', () => {
  const request = { prompt: '🎬'.repeat(5000), walletId: 'wallet' }
  assert.equal(studioPromptUsesAttachment(request.prompt), false)
  assert.equal(studioPromptRequest(request), request)
})

test('long prompts are sent as plain text while drafts and other fields stay intact', () => {
  const prompt = '🎬'.repeat(5000) + '\nDivulgue @aitosoftwares.'
  const request = { prompt, scenePrompt: 'Use luz natural.', master: prompt, generateAudio: true }
  const attachment = { name: 'prompt.txt', type: 'text/plain', text: prompt }
  assert.deepEqual(studioPromptRequest(request, ['prompt', 'master', 'scenePrompt']), {
    ...request, prompt: '', promptAttachment: attachment, master: '', masterAttachment: attachment,
  })
  assert.equal(request.prompt, prompt)
  assert.equal(newStoryboardScene({ prompt }).prompt, prompt)
  assert.equal(normalizeUgcDraft({ description: prompt }).description, prompt)
})
