import test from 'node:test'
import assert from 'node:assert/strict'
import { studioMasterFormat, drawStudioFrame, cutStudioScene, parseStudioScript, splitStudioClip, studioFrame, studioRenderSize, studioSubtitles, studioTimeline, videoFormats } from '../src/services/aitoiaVideo.js'
import { cleanSceneScript, normalizeVoiceReference, parseVideoPlan } from '../src/services/aitoiaVideoPlan.js'

test('automatic master uses the first available video and keeps the native composition ratio', () => {
  const video = (videoWidth, videoHeight) => ({ media: { isVideo: true, element: { videoWidth, videoHeight } } })
  const image = { media: { isVideo: false, element: { naturalWidth: 900, naturalHeight: 900 } } }
  const scenes = [{}, image, video(1080, 1920), video(1920, 1080)]
  assert.equal(studioMasterFormat('auto', []).id, 'landscape')
  assert.equal(studioMasterFormat('auto', [image]).id, 'square')
  assert.equal(studioMasterFormat('auto', scenes).label, '9:16')
  assert.equal(studioMasterFormat('landscape', scenes).label, '16:9')
  assert.equal(studioMasterFormat('auto', scenes.reverse()).label, '16:9')
  const classic = studioMasterFormat('auto', [video(640, 480)])
  assert.equal(classic.label, '4:3')
  assert.deepEqual(studioRenderSize(classic, 'high'), { width: 1920, height: 1440 })
})

test('automatic composition fits a portrait clip inside a wide canvas without cropping', () => {
  const frames = []
  const context = { fillRect() {}, drawImage(...args) { frames.push(args.slice(1)) } }
  const canvas = { width: 1280, height: 720, getContext: () => context }
  const portrait = { media: { isVideo: true, element: { videoWidth: 720, videoHeight: 1280, readyState: 3 } } }
  drawStudioFrame(canvas, portrait, true)
  assert.equal(context.fillStyle, '#000')
  assert.deepEqual(frames[0], [437.5, 0, 405, 720])
  drawStudioFrame(canvas, portrait)
  assert.ok(frames[1][1] < 0)
})

test('generated narration can produce a three-second character sample without relaxing uploaded voice limits', async t => {
  const original = globalThis.OfflineAudioContext
  t.after(() => { globalThis.OfflineAudioContext = original })
  const samples = new Float32Array(96000).fill(.25)
  globalThis.OfflineAudioContext = class {
    async decodeAudioData() { return { length: samples.length, numberOfChannels: 1, getChannelData: () => samples } }
  }
  const narration = new File(['generated audio'], 'Locução.mp3', { type: 'audio/mpeg' })
  await assert.rejects(normalizeVoiceReference(narration), /3 segundos/)
  const sample = await normalizeVoiceReference(narration, { takeSample: true })
  assert.equal(sample.name, 'Locução.wav')
  assert.equal(sample.size, 44 + 24000 * 3 * 2)
  assert.equal(new DataView(await sample.arrayBuffer()).getUint32(40, true), 24000 * 3 * 2)
})

test('studio timeline switches at boundaries and ends on the final frame', () => {
  const first = { id: 'first', duration: 3 }
  const second = { id: 'second', duration: 99 }
  const timeline = studioTimeline([first, second])
  assert.equal(timeline.duration, 33)
  assert.deepEqual(studioFrame(timeline, 2.5), { scene: first, time: 2.5 })
  assert.deepEqual(studioFrame(timeline, 3), { scene: second, time: 0 })
  assert.deepEqual(studioFrame(timeline, 34), { scene: second, time: 30 })
})

test('studio imports only bounded, typed model-generated scenes and narration', () => {
  const script = parseStudioScript('```json\n' + JSON.stringify({ title: ' Projeto ', scenes: [{ heading: 'Gancho', caption: '', duration: 0 }], narration: 'Olá' }) + '\n```')
  assert.deepEqual(script, { title: 'Projeto', scenes: [{ heading: 'Gancho', caption: '', duration: 1 }], narration: 'Olá' })
  assert.throws(() => parseStudioScript('{"scenes":[{"heading":17,"caption":""}]}'), /cenas válidas/)
  assert.throws(() => parseStudioScript('roteiro sem JSON'), /roteiro legível/)
})

test('long generated scenes retain their duration in scripts and video master', () => {
  for (const duration of [10, 15, 20, 30]) {
    assert.equal(cleanSceneScript({ duration }).duration, duration)
    assert.equal(studioTimeline(splitStudioClip(duration)).duration, duration)
  }
})

test('studio splits long video clips into contiguous scene offsets', () => {
  assert.deepEqual(splitStudioClip(30), [{ offset: 0, duration: 30 }])
  const precise = splitStudioClip(31.1)
  assert.equal(precise[1].offset, 30)
  assert.ok(Math.abs(precise[1].duration - 1.1) < 1e-9)
  assert.deepEqual(splitStudioClip(Infinity), [])
})

test('master timeline preserves non-destructive cuts at fractional seconds and outputs the selected dimensions', () => {
  const original = { id: 'clip', duration: 8, offset: 0, media: { element: { duration: 8 } } }
  const edited = cutStudioScene(original, 1.5, 6.75)
  assert.equal(original.offset, 0)
  assert.equal(edited.offset, 1.5)
  assert.equal(studioTimeline([edited]).duration, 5.25)
  assert.equal(cutStudioScene(edited, 0, 99).duration, 8)
  assert.deepEqual(studioRenderSize(videoFormats[0], 'high'), { width: 1920, height: 1080 })
  assert.deepEqual(studioRenderSize(videoFormats[1], 'medium'), { width: 720, height: 1280 })
})

test('studio exports timed SRT cues from the assembled sequence', () => {
  const timeline = studioTimeline([{ duration: 3, caption: ' ' }, { duration: 12, caption: 'Uma legenda' }])
  assert.equal(studioSubtitles(timeline), '1\r\n00:00:03,000 --> 00:00:15,000\r\nUma legenda\r\n')
})

test('scene and master prompts preserve twenty thousand characters across generated plans', () => {
  const prompt = 'a'.repeat(20000)
  assert.equal(cleanSceneScript({ prompt }).prompt, prompt)
  assert.equal(cleanSceneScript({ prompt: prompt + 'extra' }).prompt, prompt)
  const plan = parseVideoPlan(JSON.stringify({ master: prompt, scenes: [{ prompt, duration: 5 }] }), new Set())
  assert.equal(plan.master, prompt)
  assert.equal(plan.scenes[0].prompt, prompt)
})
