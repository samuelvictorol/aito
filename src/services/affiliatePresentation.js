const real = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const count = new Intl.NumberFormat('pt-BR')
const timeZone = 'America/Sao_Paulo'

export const asCents = value => Number.isFinite(Number(value)) ? Math.round(Number(value)) : 0
export const reais = value => real.format(Number(value || 0))
export const brl = value => reais(asCents(value) / 100)
export const integer = value => count.format(asCents(value))
export const formatDate = value => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isFinite(+date) ? date.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone }) : '—'
}
export const formatMonth = value => {
  const match = /^(\d{4})-(\d{2})$/.exec(String(value || ''))
  if (!match || +match[2] > 12 || +match[2] < 1) return String(value || '')
  return new Intl.DateTimeFormat('pt-BR', { month: 'short', year: '2-digit', timeZone: 'UTC' })
    .format(new Date(Date.UTC(+match[1], +match[2] - 1)))
}
export function currentAffiliatePeriod(now = new Date(), months = 6) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: 'numeric', day: 'numeric',
  }).formatToParts(now).map(part => [part.type, part.value]))
  const start = new Date(Date.UTC(+parts.year, +parts.month - Math.max(1, months), 1))
  return { from: start.toISOString().slice(0, 10), to: '' }
}

export function netPayment(row = {}) {
  return Math.max(0, asCents(row.netAmountCents ?? (asCents(row.amountCents) - asCents(row.refundedCents))))
}
export function netCommission(row = {}) {
  return Math.max(0, asCents(row.netCommissionCents ?? (asCents(row.commissionCents) - asCents(row.reversedCommissionCents))))
}
export function aitoShare(row = {}) {
  return asCents(row.aitoShareCents ?? netPayment(row) - netCommission(row))
}
export function affiliateState(row = {}) {
  if (row.state === 'reversed') return 'Estornado'
  if (netCommission(row) === 0) return 'Sem comissão'
  if (row.state === 'held' || row.state === 'pending') return 'Em carência'
  if (row.state === 'available') return 'Liberada'
  if (row.state === 'paid') return 'Confirmada'
  if (row.state === 'blocked') return 'Sem comissão'
  return row.state || '—'
}
export const affiliateKind = value => ({ acquisition: 'Aquisição · até 30%', recurring: 'Recorrência · até 1%' })[value] || '—'

export function campaignDateInput(value) {
  if (!value) return ''
  const date = new Date(value)
  if (!Number.isFinite(+date)) return ''
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const { year, month, day, hour, minute } = Object.fromEntries(parts.map(part => [part.type, part.value]))
  return `${year}-${month}-${day}T${hour}:${minute}`
}
export const campaignDateIso = value => {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(String(value || ''))) return null
  const date = new Date(value + ':00-03:00')
  return Number.isFinite(+date) ? date.toISOString() : null
}
