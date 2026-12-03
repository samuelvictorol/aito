const digests = new WeakMap()
const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
async function fileDigest(file) {
  if (!file) return ''
  if (!digests.has(file)) {
    const digest = file.arrayBuffer().then(bytes => crypto.subtle.digest('SHA-256', bytes)).then(bytes => hex(new Uint8Array(bytes)))
    digests.set(file, digest)
  }
  return digests.get(file)
}

// The same composition can retrieve its receipt after a reload or on another device.
export async function stickerRequestId({ accountId, walletId, format, start, duration, file, audio, audioStart }) {
  const [source, track] = await Promise.all([fileDigest(file), fileDigest(audio)])
  const composition = JSON.stringify(['aito-whatsapp-sticker-v1', accountId || '', walletId, format,
    Number(start), Number(duration), source, track, track ? Number(audioStart) : 0])
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(composition))).slice(0, 16)
  hash[6] = (hash[6] & 15) | 128 // UUIDv8 with an application-defined SHA-256 payload
  hash[8] = (hash[8] & 63) | 128
  const id = hex(hash)
  return [id.slice(0, 8), id.slice(8, 12), id.slice(12, 16), id.slice(16, 20), id.slice(20)].join('-')
}
