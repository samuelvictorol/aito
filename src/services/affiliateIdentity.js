export const cleanText = value => String(value || '').trim()
const digits = value => cleanText(value).replace(/\D/g, '')
const cpfDocument = value => cleanText(value).replace(/[.-]/g, '')
const cnpjDocument = value => cleanText(value).toUpperCase().replace(/[.\/-]/g, '')

export function isGmail(value) {
  const email = cleanText(value)
  return email.length <= 254 && /^[a-z0-9][a-z0-9.+_-]*@gmail\.com$/i.test(email)
}

export function isAffiliatePhone(value) {
  const number = cleanText(value)
  if (!/^\+?[\d()\s.-]+$/.test(number)) return false
  const phone = digits(number)
  return /^[1-9]\d{9,14}$/.test(phone)
}

export function isCpf(value) {
  const code = cpfDocument(value)
  if (!/^\d{11}$/.test(code) || /^(\d)\1+$/.test(code)) return false
  for (let i = 9; i <= 10; i++) {
    const total = [...code.slice(0, i)].reduce((sum, digit, index) => sum + Number(digit) * (i + 1 - index), 0)
    const check = (total * 10) % 11
    if (Number(code[i]) !== (check === 10 ? 0 : check)) return false
  }
  return true
}

export function isCnpj(value) {
  const code = cnpjDocument(value)
  if (!/^[A-Z0-9]{12}\d{2}$/.test(code) || /^(.)\1+$/.test(code)) return false
  for (let i = 12; i <= 13; i++) {
    const total = [...code.slice(0, i)].reduce((sum, char, index) => sum + (char.charCodeAt(0) - 48) * ((i - 1 - index) % 8 + 2), 0)
    const remainder = total % 11
    if (Number(code[i]) !== (remainder < 2 ? 0 : 11 - remainder)) return false
  }
  return true
}

export function isPixKey(value, cpf, cnpj) {
  const key = cleanText(value)
  if (!key || key.length > 254) return false
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key) || /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(key)) return true
  if (isCpf(key)) return cpfDocument(key) === cpfDocument(cpf)
  if (isCnpj(key)) return cnpjDocument(key) === cnpjDocument(cnpj)
  if (/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(key) || /^\d{11}$/.test(key)) return false
  return (key.startsWith('+') || /^[\d().\s-]+$/.test(key) && cpfDocument(key).length < 12) && isAffiliatePhone(key)
}
