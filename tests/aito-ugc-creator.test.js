import test from 'node:test'
import assert from 'node:assert/strict'
import { maxUgcLines, normalizeUgcDraft, ugcRenderPrompt, ugcVideoModels } from '../src/services/aitoUgcCreator.js'

const options = [{ id: 'h', format: '16:9', seconds: 5 }, { id: 'v', format: '9:16', seconds: 5 }]
const catalog = {
  videoModels: [
    { id: 'mute', maxImageReferences: 0, options },
    { id: 'audio', generateAudio: true, maxImageReferences: 0, options },
  ],
  referenceModels: [
    { id: 'image', mode: 'reference', generateAudio: true, maxImageReferences: 1, minImageReferences: 1, options },
    { id: 'video', mode: 'reference', generateAudio: true, supportsVideo: true, audioReference: true, maxImageReferences: 3, options },
    { id: 'edit', mode: 'edit', generateAudio: true, supportsVideo: true, audioReference: true, maxImageReferences: 3, options },
  ],
}

test('UGC preserves an audio-capable model for speech and prefers portrait format', () => {
  const videoOnly = { maxSeconds: 15, requiresVoice: true, imageCount: 0 }
  const [audio] = ugcVideoModels(catalog, videoOnly)
  assert.deepEqual(ugcVideoModels(catalog, videoOnly).map(model => model.id), ['audio'])
  assert.deepEqual(audio.options.map(option => option.format), ['9:16', '16:9'])
  assert.deepEqual(ugcVideoModels(catalog, { ...videoOnly, hasVideo: true, hasAudio: true }).map(model => model.id), ['video'])
  assert.deepEqual(ugcVideoModels(catalog, { ...videoOnly, imageCount: 1 }).map(model => model.id), ['image', 'video'])
})

test('UGC translates toward the selected language and keeps the chosen voice and scene direction', () => {
  const draft = { description: 'Mostre o produto.', lines: ['Ready?', '', 'Order today.'], customLanguage: 'Italiano', language: 'other', voice: 'soft' }
  const prompt = ugcRenderPrompt(draft, { reference: { prompt: 'Olhe para a lente.' }, projectVoice: true, hasExampleVideo: true })
  assert.match(prompt, /Italiano/)
  assert.match(prompt, /"Ready\?"\n"Order today\."/)
  assert.match(prompt, /Olhe para a lente/)
  assert.match(prompt, /vídeo de referência para cadência/)
  assert.match(prompt, /áudio de referência/)
  assert.match(ugcRenderPrompt({ ...draft, language: 'original' }), /Mantenha o idioma/)
  assert.equal(normalizeUgcDraft({ lines: Array(20).fill('Boa!') }).lines.length, maxUgcLines)
})
