import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectStudioAudio, isStudioAudioSource, maxStudioAudioSeconds, soundComponentType, studioAudioRange, studioAudioScope } from '../src/services/aitoiaStudioAudio.js'
import { exportMarketingProject, readStudioProject } from '../src/services/aitoiaStudioArchive.js'
import { readAitoProjectZip, zipAitoIAFiles } from '../src/services/aitoiaArchive.js'

function wav() {
  const dataLength = 32000
  const bytes = Buffer.alloc(44 + dataLength)
  bytes.write('RIFF'); bytes.writeUInt32LE(bytes.length - 8, 4); bytes.write('WAVEfmt ', 8)
  bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(1, 22)
  bytes.writeUInt32LE(16000, 24); bytes.writeUInt32LE(32000, 28)
  bytes.writeUInt16LE(2, 32); bytes.writeUInt16LE(16, 34)
  bytes.write('data', 36); bytes.writeUInt32LE(dataLength, 40)
  return new File([bytes], 'amostra.wav', { type: 'audio/wav' })
}
function m4a() {
  const bytes = Buffer.alloc(20)
  bytes.writeUInt32BE(20, 0); bytes.write('ftyp', 4); bytes.write('isom', 8); bytes.write('mp42', 16)
  return new File([bytes], 'trilha.m4a', { type: 'audio/mp4' })
}

test('audio inspector measures a locally supplied WAV and rejects unrelated media', async () => {
  assert.deepEqual(await inspectStudioAudio(wav()), { start: 0, end: 1, isVideo: false })
  assert(isStudioAudioSource(new File(['video'], 'cena.mp4')))
  assert(!isStudioAudioSource(new File(['image'], 'foto.jpg', { type: 'image/jpeg' })))
  await assert.rejects(inspectStudioAudio(new File(['image'], 'foto.jpg')), /áudio ou vídeo/)
})

test('audio cut observes the project scene range and a ten-minute output bound', () => {
  assert.deepEqual(studioAudioScope({ start: 1, end: 14 }, { start: 5, duration: 3 }), { start: 5, end: 8 })
  assert.deepEqual(studioAudioScope({ start: 1, end: 4 }, { start: 2, duration: 8 }), { start: 2, end: 4 })
  assert.throws(() => studioAudioScope({ start: 5, end: 9 }, { start: 0, duration: 3 }), /trecho/)
  assert.deepEqual(studioAudioRange({ start: 5, end: 8 }, 5.2, 7.5), { start: 5.2, end: 7.5 })
  assert.throws(() => studioAudioRange({ start: 5, end: 8 }, 4, 6), /intervalo válido/)
  assert.throws(() => studioAudioRange({ start: 0, end: 800 }, 0, maxStudioAudioSeconds + 1), /10 minutos/)
})

test('marketing ZIP saves M4A and WAV separately from visual components and never restores sounds as selected references', async () => {
  const audio = [wav(), m4a()]
  const zip = await exportMarketingProject({ title: 'Campanha', formatId: 'feed', prompt: '', selectedKit: ['som'], references: [], images: [] },
    [{ id: 'som', type: soundComponentType, label: 'Trilha', text: 'Som do projeto', files: audio }])
  const entries = await readAitoProjectZip(zip)
  const manifest = JSON.parse(await entries.get('projeto.json').text())
  assert.equal(manifest.version, 3); assert.deepEqual(manifest.components, []); assert.equal(manifest.sounds.length, 1)
  const copy = await readStudioProject(zip, 'marketing')
  assert.deepEqual(copy.selectedKit, [])
  assert.equal(copy.projectKit[0].type, 'Sons')
  assert.deepEqual(copy.projectKit[0].files.map(file => [file.name, file.type]), [['Trilha-1.wav', 'audio/wav'], ['Trilha-2.m4a', 'audio/mp4']])
  for (let index = 0; index < audio.length; index++) assert.deepEqual(await copy.projectKit[0].files[index].arrayBuffer(), await audio[index].arrayBuffer())
})

test('video ZIP v7 restores the Sons group and the audio component within the expanded group limit', async () => {
  const groups = ['Personagens','Cenas','Objetos da cena','Cenários','Roteiros','Storyboard','Vozes','Sons', ...Array.from({ length: 14 }, (_, index) => 'Tipo ' + index)]
  const metadata = { format: 'aitoia-video', version: 7, aspectRatio: '16:9', scenes: [{}], componentTypes: groups,
    components: [{ id: 'som', type: 'Sons', title: 'Trilha', media: ['midias/som'], mediaTypes: ['audio/mp4'] }] }
  const blob = await zipAitoIAFiles([{ name: 'projeto.json', blob: new Blob([JSON.stringify(metadata)]) }, { name: 'midias/som', blob: m4a() }])
  const restored = await readStudioProject(blob, 'video')
  assert.deepEqual(restored.componentTypes, groups)
  assert.equal(restored.components[0].type, 'Sons')
  assert.equal(restored.components[0].file.type, 'audio/mp4')
  assert.equal(restored.components[0].file.name, 'Trilha.m4a')
})
