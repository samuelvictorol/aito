const extensions = {
  'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/x-m4v': 'm4v', 'video/webm': 'webm',
  'image/gif': 'gif', 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/avif': 'avif',
  'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/wav': 'wav',
}

export function isAppleMobile(browser = globalThis.navigator) {
  return /iPhone|iPad|iPod/i.test(browser?.userAgent || '') ||
    (/Mac/i.test(browser?.platform || '') && Number(browser?.maxTouchPoints) > 1)
}

export function deviceMediaFile(blob, filename) {
  if (!(blob instanceof Blob) || !blob.size) throw Error('Não foi possível preparar o arquivo para baixar.')
  const type = String(blob.type || '').split(';')[0].trim().toLowerCase()
  const ext = extensions[type]
  const clean = String(filename || blob.name || 'midia-aito').replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, '_').trim().slice(0, 140) || 'midia-aito'
  const name = ext ? `${clean.replace(/\.[a-z0-9]{1,8}$/i, '') || 'midia-aito'}.${ext}` : clean
  return blob instanceof File && blob.name === name && blob.type === type ? blob : new File([blob], name, { type: type || blob.type })
}

export function canShareDeviceMedia(file, browser = globalThis.navigator) {
  if (!(file instanceof File) || typeof browser?.share !== 'function' || typeof browser?.canShare !== 'function') return false
  try { return browser.canShare({ files: [file] }) === true } catch { return false }
}

export function shareDeviceMedia(file, browser = globalThis.navigator) {
  if (!canShareDeviceMedia(file, browser)) throw Error('O navegador não permite compartilhar este arquivo.')
  // Must be invoked directly in the ready button's click, without awaiting
  // network activity first: Safari requires a fresh user activation.
  return browser.share({ files: [file] })
}
