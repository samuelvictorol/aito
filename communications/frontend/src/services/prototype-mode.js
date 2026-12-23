export const isPrototypePath = path => /^\/prototype(?:\/|$)/.test(String(path || '').replace(/^\/comunicacao\/app(?=\/|$)/, '').split(/[?#]/)[0])

// The desktop edition does not have the hosted panel's team accounts or mobile inbox.
const hostedOnly = /^\/(?:app-mobile|mobile-app|app|login|colaborador|colaboradores|collaborators|administrators|logins|whatsapp-web\/(?:atendente|colaboradores))(?:\/|$)/i
export function desktopDemoSupports(path) {
  return !hostedOnly.test(String(path || '').split(/[?#]/)[0])
}

export function prototypeRedirect({ path, query }) {
  const localPath = path.replace(/^\/prototype(?=\/|$)/, '')
  if (!desktopDemoSupports(localPath)) return '/prototype/agent-ai'
  if (localPath === '/agent-ai/chatbot' && query?.tab === 'team') {
    return '/prototype/agent-ai/chatbot?tab=conversations'
  }
}

export function prototypeDestination(target) {
  if(isPrototypePath(target.path))return {path:target.path,query:target.query,hash:target.hash}
  const path=target.path==='/'?'/agent-ai':target.path==='/whitelabel'&&target.hash==='#storage'?'/backup':target.path
  return {path:'/prototype'+path,query:target.query,hash:target.hash}
}
