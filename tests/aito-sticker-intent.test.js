import test from 'node:test'
import assert from 'node:assert/strict'
import { stickerRequestId } from '../src/services/aitoStickerIntent.js'

test('the same sticker can retrieve its paid receipt after reselecting files, while other compositions and wallets have distinct IDs', async () => {
  const bytes = new Uint8Array([1, 2, 3, 4])
  const composition = { accountId: 'customer', walletId: 'web', format: 'sticker', start: 0, duration: 5, file: new Blob([bytes]) }
  const original = await stickerRequestId(composition)
  assert.match(original, /^[\da-f]{8}-[\da-f]{4}-8[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/)
  assert.equal(await stickerRequestId({ ...composition, file: new Blob([bytes]), audioStart: 7 }), original)

  const withAudio = { ...composition, format: 'sticker-audio', audio: new Blob(['track-a']), audioStart: 1 }
  const variants = [
    { ...composition, accountId: 'another-customer' }, { ...composition, walletId: 'another-wallet' },
    { ...composition, file: new Blob(['different']) }, { ...composition, start: 2 }, { ...composition, duration: 4 },
    { ...composition, format: 'sticker-audio' }, withAudio, { ...withAudio, audioStart: 0 }, { ...withAudio, audio: new Blob(['track-b']) },
  ]
  const ids = await Promise.all(variants.map(stickerRequestId))
  assert.equal(new Set([original, ...ids]).size, variants.length + 1)
  assert.equal(await stickerRequestId({ ...withAudio, file: new Blob([bytes]), audio: new Blob(['track-a']) }), ids[6])
})
