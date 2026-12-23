import assert from 'node:assert/strict'
import test from 'node:test'
import { zipAitoIAFiles } from '../src/services/aitoiaArchive.js'
import { exportMarketingProject, readStudioProject } from '../src/services/aitoiaStudioArchive.js'

test('restores animated GIFs as components and as the code-scene background', async () => {
  const path = 'midias/arte.gif'
  const gif = new Blob([Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64')], { type: 'image/gif' })
  const archive = await zip({ format: 'aitoia-video', version: 5, aspectRatio: '9:16', scenes: [{}],
    components: [{ type: 'Cenários', title: 'Arte', media: path }], references: { codeBackground: path } }, [{ name: path, blob: gif }])
  const project = await readStudioProject(archive, 'video')
  assert.equal(project.codeBackground.type, 'image/gif')
  assert.equal(project.components[0].file.type, 'image/gif')
  assert.deepEqual(await project.codeBackground.arrayBuffer(), await gif.arrayBuffer())
})

const png = new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+rLf0AAAAASUVORK5CYII=', 'base64')], { type: 'image/png' })
const zip = (project, files = []) => zipAitoIAFiles([{ name: 'projeto.json', blob: new Blob([JSON.stringify(project)]) }, ...files])

test('a video project can be exported and restored before adding its first scene', async () => {
  const draft = { format: 'aitoia-video', version: 8, title: 'Meu rascunho', aspectRatio: '9:16', scenes: [] }
  const restored = await readStudioProject(await zip(draft), 'video')
  assert.deepEqual(restored.scenes, [])
  assert.equal(restored.sceneId, '')
  assert.equal(restored.title, draft.title)
  const automatic = await readStudioProject(await zip({ ...draft, aspectRatio: 'auto', version: 9,
    storyboards: { boards: [{ id: 'test', draft: {} }] } }), 'video')
  assert.equal(automatic.formatId, 'auto')
  assert.deepEqual(automatic.scenes, [])
  await assert.rejects(readStudioProject(await zip({ ...draft, scenes: null }), 'video'), /ZIP precisa conter/)
})

test('two scenes sharing a source retain independent download names after restoring a ZIP', async () => {
  const path = 'midias/original.png'
  const manifest = { format: 'aitoia-video', version: 8, aspectRatio: '16:9', recordingStem: 'Prévia final.mp4',
    scenes: [{ media: path, fileStem: 'Flor roxa.png' }, { media: path, fileStem: 'Pétalas/azuis' }, { media: path }] }
  const project = await readStudioProject(await zip(manifest, [{ name: path, blob: png }]), 'video')
  assert.deepEqual(project.scenes.map(scene => scene.fileStem), ['Flor roxa', 'Pétalas_azuis', ''])
  assert.equal(project.recordingStem, 'Prévia final')
  for (const scene of project.scenes) assert.deepEqual(await scene.file.arrayBuffer(), await png.arrayBuffer())
})

test('video archives v8 retain scene aspect, mute/gain and linked audio timing', async () => {
  const path = 'midias/audio.wav'
  const wav = new Blob(['RIFF0000WAVEfmt '], { type: 'audio/wav' })
  const manifest = { format: 'aitoia-video', version: 8, aspectRatio: '16:9', scenes: [{ id: 'scene-1', formatId: 'portrait', volume: .3, muted: true }],
    audioTracks: [{ sceneId: 'scene-1', media: path, duration: 4, position: 1, offset: .5, volume: .6 },
      { sceneId: null, media: path, duration: 4, position: 2, offset: 0, muted: true }] }
  const project = await readStudioProject(await zip(manifest, [{ name: path, blob: wav }]), 'video')
  assert.equal(project.scenes[0].formatId, 'portrait')
  assert.equal(project.scenes[0].volume, .3)
  assert.equal(project.scenes[0].muted, true)
  assert.equal(project.masterAudioTracks[0].sceneId, project.scenes[0].id)
  assert.equal(project.masterAudioTracks[0].offset, .5)
  assert.equal(project.masterAudioTracks[1].sceneId, null)
  assert.equal(project.masterAudioTracks[1].muted, true)
})

test('a detached original and linked voice-over restore with the new scene identifiers', async () => {
  const path = 'midias/locucao.wav'
  const wav = new Blob(['RIFF0000WAVEfmt '], { type: 'audio/wav' })
  const manifest = { format: 'aitoia-video', version: 9, aspectRatio: '16:9',
    storyboards: { boards: [{ id: 'test', draft: {} }] },
    scenes: [{ id: 'a', audioPosition: 3.5 }, { id: 'b' }],
    narration: { media: path, mix: { sceneId: 'b', volume: .6, offset: .1, muted: true, position: 1 } } }
  const project = await readStudioProject(await zip(manifest, [{ name: path, blob: wav }]), 'video')
  assert.equal(project.scenes[0].audioPosition, 3.5)
  assert.equal(project.scenes[1].audioPosition, null)
  assert.deepEqual(project.narrationMix, { sceneId: project.scenes[1].id, volume: .6, offset: .1, muted: true, position: 1 })
})

test('video archives default to generated audio and preserve explicit silent scene and composer preferences', async () => {
  const manifest = { format: 'aitoia-video', version: 7, aspectRatio: '9:16', scenes: [{}],
    remake: { scenes: [{ index: 0, start: 0, duration: 5, generateAudio: false }, { index: 1, start: 5, duration: 5 }] } }
  const oldProject = await readStudioProject(await zip(manifest), 'video')
  assert.equal(oldProject.generateAudio, true)
  assert.deepEqual(oldProject.remake.scenes.map(scene => scene.generateAudio), [false, true])
  const newer = await readStudioProject(await zip({ ...manifest, configuration: { generateAudio: false } }), 'video')
  assert.equal(newer.generateAudio, false)
})

test('video archives preserve GIPHY scene attribution without trusting foreign links', async () => {
  const attribution = { provider: 'GIPHY', creator: 'Autor QA', title: 'GIF QA', href: 'https://giphy.com/gifs/example' }
  const project = await readStudioProject(await zip({ format: 'aitoia-video', version: 7, aspectRatio: '9:16',
    scenes: [{ attribution }, { attribution: { ...attribution, href: 'javascript:alert(1)' } }, { attribution: { ...attribution, provider: 'other' } }] }), 'video')
  assert.deepEqual(project.scenes[0].attribution, attribution)
  assert.equal(project.scenes[1].attribution.href, 'https://giphy.com/')
  assert.equal(project.scenes[2].attribution, null)
})

test('linked GIPHY scenes restore selected IDs without embedding a copied asset', async () => {
  const attribution = { provider: 'GIPHY', creator: 'Autor QA', title: 'GIF QA', href: 'https://giphy.com/gifs/example', id: 'example123', type: 'gif' }
  const file = 'midias/cena.png'
  const project = await readStudioProject(await zip({ format: 'aitoia-video', version: 7, aspectRatio: '9:16',
    scenes: [{ media: file, attribution }] }, [{ name: file, blob: png }]), 'video')
  assert.deepEqual(project.scenes[0].attribution, attribution)
  assert.equal(project.scenes[0].file, undefined)
})

test('a ZIP keeps deleted clips out of the library while retaining master and component copies', async () => {
  const attribution = { provider: 'GIPHY', creator: 'Autor', title: 'Recorte', id: 'example123', type: 'gif' }
  const project = await readStudioProject(await zip({ format: 'aitoia-video', version: 8, aspectRatio: '9:16',
    scenes: [{ clipId: 'removed', attribution }, { clipId: 'removed', attribution }, { attribution }],
    clips: [{ title: 'Entrada antiga sem identificador', kind: 'giphy', attribution }],
    components: [{ type: 'Cenas', title: 'Cópia salva', sourceClipId: 'removed', attribution }],
  }), 'video')
  assert.equal(project.clips.length, 1)
  const detached = project.scenes[0].clipId
  assert.ok(detached && detached !== 'removed' && detached !== project.clips[0].id)
  assert.equal(project.scenes[1].clipId, detached)
  assert.equal(project.components[0].sourceClipId, detached)
  assert.equal(project.scenes[2].clipId, undefined)
})

test('linked GIPHY clips and components survive a ZIP restore and retain the master clip relationship', async () => {
  const attribution = { provider: 'GIPHY', creator: 'Autor QA', title: 'GIF QA', href: 'https://giphy.com/gifs/example', id: 'example123', type: 'gif' }
  const path = 'midias/extra.png'
  const project = await readStudioProject(await zip({ format: 'aitoia-video', version: 7, aspectRatio: '9:16',
    scenes: [{ clipId: 'linked-clip', attribution }],
    clips: [{ id: 'linked-clip', title: 'GIF QA', kind: 'giphy', attribution, duration: 4, media: path }],
    components: [{ type: 'Cenas', title: 'GIF QA', sourceClipId: 'linked-clip', attribution, media: [path], mediaTypes: ['image/png'] }],
  }, [{ name: path, blob: png }]), 'video')
  assert.equal(project.clips.length, 1)
  assert.equal(project.clips[0].file, undefined)
  assert.equal(project.clips[0].duration, 4)
  assert.deepEqual(project.clips[0].attribution, attribution)
  assert.equal(project.scenes[0].clipId, project.clips[0].id)
  assert.equal(project.components[0].sourceClipId, project.clips[0].id)
  assert.deepEqual(project.components[0].attribution, attribution)
  assert.equal(project.components[0].files.length, 1)
  assert.equal(project.components[0].file.type, 'image/png')
})

test('video restores all three legacy manifest versions and resets retention for recovered media', async () => {
  for (const version of [1, 2, 3]) {
    const file = 'midias/cena-1-referência.png'
    const blob = await zip({ format: 'aitoia-video', version, title: 'Legado', aspectRatio: '9:16', expiresAt: 1,
      scenes: [{ heading: 'Introdução', duration: 8, media: file, expiresAt: 1 }] }, [{ name: file, blob: png }])
    const project = await readStudioProject(blob, 'video', { expiresAt: Date.now() + 1000 })
    assert.equal(project.formatId, 'portrait')
    assert.equal(project.scenes[0].heading, 'Introdução')
    assert.equal(project.scenes[0].duration, 8)
    assert.equal(project.scenes[0].file.type, 'image/png')
    assert.equal(project.scenes[0].expiresAt, undefined)
    assert.equal(project.expiresAt, undefined)
    await assert.rejects(readStudioProject(blob, 'marketing'), /ZIP precisa conter/)
  }
})

test('version four preserves the project script and remaps reusable component and scene links', async () => {
  const blob = await zip({ format: 'aitoia-video', version: 4, aspectRatio: '9:16', projectColor: '#FEAD33',
    scenes: [{ heading: 'Entrada', duration: 3, scriptId: 'cena' }],
    plan: { master: 'Apresente a ideia', scenes: [{ id: 'cena', title: 'Entrada', prompt: 'Plano aberto', duration: 3,
      componentIds: ['personagem'] }] },
    components: [{ id: 'personagem', type: 'Personagens', title: 'Protagonista', voiceId: 'voz' },
      { id: 'voz', type: 'Vozes', title: 'Voz principal' }],
  })
  const project = await readStudioProject(blob, 'video')
  assert.equal(project.projectColor, '#FEAD33')
  assert.equal(project.masterScript, 'Apresente a ideia')
  assert.equal(project.sceneScripts[0].duration, 3)
  assert.equal(project.scenes[0].scriptId, project.sceneScripts[0].id)
  assert.equal(project.sceneScripts[0].componentIds[0], project.components[0].id)
  assert.equal(project.components[0].voiceId, project.components[1].id)
})

test('video archive restores original cuts and remake results linked to saved video components', async () => {
  const source = 'midias/cena-original.mp4'
  const result = 'midias/cena-refeita.mp4'
  const subtitleRegion = { x: .1, y: .75, width: .8, height: .15 }
  const mp4 = new Blob([Buffer.from([0, 0, 0, 12, 102, 116, 121, 112, 109, 112, 52, 50])], { type: 'video/mp4' })
  const blob = await zip({ format: 'aitoia-video', version: 5, aspectRatio: '16:9',
    scenes: [{ heading: 'Transição', duration: 3, clipId: 'clip', kind: 'transition', media: result }],
    clips: [{ id: 'clip', title: 'transition-1-2', kind: 'transition', media: result }],
    components: [{ id: 'component', title: 'transition-1-2', type: 'Cenas', sourceClipId: 'clip', kind: 'transition', media: result }],
    remake: { master: 'Preserve o ritmo', splitDuration: 10, scenes: [{ index: 1, start: 10, duration: 10, edit: 'Aproxime a câmera',
      dialogue: 'Ana: Chegamos cedo.', subtitleRegion,
      media: source, referenceIds: null, result: { id: 'clip', title: 'Cena 2 refeita', media: result } }] },
  }, [{ name: source, blob: mp4 }, { name: result, blob: mp4 }])
  const project = await readStudioProject(blob, 'video', { expiresAt: Date.now() + 10000 })
  assert.equal(project.clips[0].title, 'transition-1-2')
  assert.equal(project.components[0].file.type, 'video/mp4')
  assert.equal(project.components[0].sourceClipId, project.clips[0].id)
  assert.equal(project.remake.master, 'Preserve o ritmo')
  assert.equal(project.remake.splitDuration, 10)
  assert.equal(project.remake.scenes[0].start, 10)
  assert.equal(project.remake.scenes[0].duration, 10)
  assert.equal(project.remake.scenes[0].edit, 'Aproxime a câmera')
  assert.equal(project.remake.scenes[0].dialogue, 'Ana: Chegamos cedo.')
  assert.deepEqual(project.remake.scenes[0].subtitleRegion, subtitleRegion)
  assert.equal(project.remake.scenes[0].file.name, 'cena-original.mp4')
  assert.equal(project.remake.scenes[0].result.id, project.clips[0].id)
  assert.equal(project.remake.scenes[0].result.file.name, 'cena-refeita.mp4')
})

test('marketing ZIP restores palette, images, references and selected reusable components', async () => {
  const original = { title: 'Campanha', formatId: 'feed', prompt: 'Criar campanha', palette: ['#AABBCC'],
    selectedKit: ['logo'], references: [{ label: 'Referência', blob: png }],
    images: [{ id: 'image', label: 'Resultado', blob: png, format: { id: 'story' } },
      { id: 'crop', label: 'Recorte', blob: png, format: { id: 'recorte' } }], imageId: 'image' }
  const archive = await exportMarketingProject(original, [{ id: 'logo', label: 'Logo', text: 'Descrição', blob: png }])
  const copy = await readStudioProject(archive, 'marketing')
  assert.deepEqual(copy.palette, original.palette)
  assert.equal(copy.references[0].blob.size, png.size)
  assert.equal(copy.images[0].id, copy.imageId)
  assert.equal(copy.images[0].format.id, 'story')
  assert.deepEqual(copy.images[1].format, { id: 'recorte', label: 'Recorte', width: 1, height: 1 })
  assert.equal(copy.projectKit[0].id, copy.selectedKit[0])
  assert.equal(copy.projectKit[0].text, 'Descrição')
})

test('rejects invalid formats, missing media, altered ZIPs and unsafe paths', async () => {
  const project = { format: 'aitoia-video', version: 3, aspectRatio: '16:9', scenes: [{ duration: 4 }] }
  await assert.rejects(readStudioProject(await zip({ ...project, version: 999 }), 'video'), /ZIP precisa conter/)
  await assert.rejects(readStudioProject(await zip({ ...project, scenes: [{ media: 'midias/faltando.png' }] }), 'video'), /ZIP precisa conter/)
  await assert.rejects(readStudioProject(await zip(project, [{ name: '../evil.png', blob: png }]), 'video'), /ZIP precisa conter/)
  const bytes = new Uint8Array(await (await zip(project)).arrayBuffer())
  bytes[50] ^= 1
  await assert.rejects(readStudioProject(new Blob([bytes]), 'video'), /ZIP precisa conter/)
})
