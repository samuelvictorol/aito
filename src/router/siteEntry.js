import { landing3dSections } from '../data/landing3dSections.js'

export const companyHosts = ['aitosoftwares.com', 'www.aitosoftwares.com']
const legacyVideoQuery = ['tab', 'ferramenta', 'draft', 'modo', 'auth', 'maintenance', 'recortarReel', 'adicionarGeracao']

export function siteEntryRedirect({ path, query, hash }, hostname) {
  const company = companyHosts.includes(hostname.toLowerCase())
  // Netlify may have already redirected a legacy root link to the company hub.
  if (path !== '/' && !(company && path === '/links')) return
  if (hash && landing3dSections.some(section => '#' + section.id === hash)) {
    return { name: 'landing-3d', query, hash }
  }
  if (!company) return
  if (legacyVideoQuery.some(key => Object.hasOwn(query, key))) {
    return { name: 'aito-ia-video-studio', query, hash }
  }
  if (path === '/') return { name: 'aito-home', query, hash }
}
