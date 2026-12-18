import { asList, http, unwrap } from './http.js'
import { getStoredUser } from './tokens.js'
import { canArea } from './access.js'

export const optionId = item => item?.id || item?._id
export const contactOptionLabel = item => item.displayName || item.name || item.email || item.phone || item.telegramUsername || 'Contato sem nome'

export async function fetchOptions(path, params, signal) {
  const area = path.startsWith('/contact') ? 'contacts' : path.startsWith('/template') ? 'templates' : path === '/invites' ? 'invites' : null
  if (area && !canArea(getStoredUser(), area)) return { items: [], pages: 0 }
  if (area === 'contacts') params = { match: 'contains', ...params }
  const data = unwrap(await http.get(path, { params, signal }))
  return { items: asList(data), pages: data.pages ?? Math.ceil(data.total / params.limit) }
}

// Resolve references for the current page, a draft, or an existing selection only.
export async function fetchByIds(path, ids, params = {}, signal) {
  const keys = [...new Set(ids.filter(Boolean).map(String))]
  const rows = []
  for (let i = 0; i < keys.length; i += 100) {
    const batch = keys.slice(i, i + 100)
    const { items } = await fetchOptions(path, { ...params, ids: batch.join(','), page: 1, limit: batch.length }, signal)
    const wanted = new Set(batch)
    rows.push(...items.filter(item => wanted.has(String(optionId(item)))))
  }
  return rows
}
