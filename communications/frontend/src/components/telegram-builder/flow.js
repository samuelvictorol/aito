// Keep the server's flat draft as the sole source of truth. Vue Flow handles are
// projections of next / otherwise and the original (not row-sorted) button index.
export const blocks = {
  start: { name: 'Início', icon: 'play_arrow', color: '#0c856d' },
  message: { name: 'Mensagem', icon: 'chat_bubble_outline', color: '#177ac5', hint: 'Envie um texto personalizado.' },
  menu: { name: 'Menu e botões', icon: 'grid_view', color: '#6950ca', hint: 'Ofereça escolhas, links e Mini Apps.' },
  input: { name: 'Pergunta', icon: 'keyboard', color: '#027e9f', hint: 'Colete respostas, contato ou localização.' },
  media: { name: 'Mídia', icon: 'perm_media', color: '#b13c80', hint: 'Exiba uma foto, vídeo, áudio ou arquivo.' },
  condition: { name: 'Condição', icon: 'alt_route', color: '#99610a', hint: 'Escolha o caminho conforme a resposta.' },
  api: { name: 'API externa', icon: 'code', color: '#415cb5', hint: 'Consulte dados ou envie informações.' },
  payment: { name: 'Pagamento', icon: 'payments', color: '#008168', hint: 'Cobre em Estrelas do Telegram ou reais.' },
  contact: { name: 'Cartão de contato', icon: 'contact_phone', color: '#1d699c', hint: 'Compartilhe o telefone da sua equipe.' },
  location: { name: 'Localização', icon: 'place', color: '#bc4a32', hint: 'Mostre onde fica o seu negócio no mapa.' },
  end: { name: 'Encerrar', icon: 'flag', color: '#58677f', hint: 'Finalize o atendimento com uma despedida.' },
}
export const media = { photo: 'Foto', video: 'Vídeo', audio: 'Áudio', document: 'Documento', animation: 'Animação' }
export const inputs = { text: 'Texto', email: 'E-mail', number: 'Número', contact: 'Compartilhar contato', location: 'Compartilhar localização' }
export const operators = { equals: 'É igual a', contains: 'Contém', gt: 'É maior que', lt: 'É menor que', exists: 'Foi preenchida' }
export const actions = { goto: 'Ir para um bloco', url: 'Abrir link', web_app: 'Abrir Mini App', copy: 'Copiar texto' }
export const options = map => Object.entries(map).map(([value, label]) => ({ label, value }))

export function newNode(type, x, y) {
  const defaults = {
    message: { text: '' },
    menu: { text: 'O que você gostaria de fazer?', keyboard: 'inline', buttons: [{ label: 'Continuar', action: 'goto', row: 1 }] },
    input: { input: 'text', text: '', variable: 'resposta' },
    condition: { variable: 'resposta', operator: 'equals', value: '' },
    media: { media: 'photo', text: '', url: '' },
    api: { url: '', method: 'GET', variable: 'resultado', mock: '', auth: false },
    payment: { text: '', label: 'Meu produto', amount: 100, currency: 'XTR' },
    contact: { phone: '', firstName: '', lastName: '' },
    location: { latitude: null, longitude: null },
    end: { text: 'Até a próxima, {{nome}}!' },
  }
  return { id: crypto.randomUUID(), type, x: Math.round(x), y: Math.round(y), ...defaults[type] }
}

export function outputs(node) {
  if (node.type === 'end') return []
  if (node.type === 'menu') return node.buttons.flatMap((b, i) => b.action === 'goto'
    ? [{ id: 'button-' + i, name: b.label || 'Opção ' + (i + 1), target: b.next }] : [])
  const names = { api: ['Sucesso', 'Erro'], condition: ['Sim', 'Não'], payment: ['Pago', 'Falha'] }[node.type]
  return names
    ? [{ id: 'next', name: names[0], target: node.next }, { id: 'otherwise', name: names[1], target: node.otherwise }]
    : [{ id: 'next', name: node.type === 'input' ? 'Após responder' : 'Continuar', target: node.next }]
}

export function link(node, output, target) {
  if (!node || !outputs(node).some(o => o.id === output)) return
  const button = output.startsWith('button-')
  const source = button ? node.buttons[Number(output.slice(7))] : node
  const field = button ? 'next' : output
  if (target) source[field] = target
  else delete source[field]
}

export function removeNode(draft, id) {
  draft.nodes = draft.nodes.filter(n => n.id !== id || n.type === 'start')
  for (const n of draft.nodes) {
    for (const o of outputs(n)) if (o.target === id) link(n, o.id, null)
  }
}

// Layer from the command outwards. Cycles terminate at a visited node.
// Keep the original array order (also used by the block picker).
export function arrange(nodes) {
  const byId = new Map(nodes.map(n => [n.id, n]))
  const visited = new Set()
  const levels = []
  let pending = nodes.filter(n => n.type === 'start')
  while (pending.length) {
    const row = []
    const next = []
    for (const n of pending) {
      if (!n || visited.has(n.id)) continue
      visited.add(n.id)
      row.push(n)
      for (const o of outputs(n)) if (o.target) next.push(byId.get(o.target))
    }
    if (row.length) levels.push(row)
    pending = next
  }
  const loose = nodes.filter(n => !visited.has(n.id))
  if (loose.length) levels.push(loose)
  const height = n => 195 + outputs(n).length * 32
  const heights = levels.map(row => row.reduce((h, n) => h + height(n), 0))
  levels.forEach((row, x) => {
    let y = (Math.max(...heights) - heights[x]) / 2
    for (const n of row) {
      n.x = x * 326
      n.y = Math.round(y)
      y += height(n)
    }
  })
}

export function amountText({ amount, currency }) {
  return currency === 'XTR'
    ? '⭐ ' + amount
    : (Number(amount) / 100).toLocaleString('pt-BR', { currency: 'BRL', style: 'currency' })
}

export function summary(node, command) {
  switch (node.type) {
    case 'start': return '/' + command
    case 'condition': return [node.variable, operators[node.operator], node.operator === 'exists' ? '' : node.value].join(' ')
    case 'media': return media[node.media] + ' · ' + (node.text || node.url || 'Adicione uma URL')
    case 'api': return node.method + ' ' + (node.url || 'Adicione uma URL')
    case 'payment': return amountText(node) + ' · ' + node.text
    case 'contact': return [node.firstName, node.lastName, node.phone].filter(Boolean).join(' ') || 'Informe o contato'
    case 'location': return node.latitude == null || node.longitude == null ? 'Informe as coordenadas' : node.latitude + ', ' + node.longitude
    case 'menu': return (node.keyboard === 'inline' ? 'Na mensagem' : 'Teclado') + ' · ' + node.buttons.length + ' · ' + node.text
    case 'input': return inputs[node.input] + ' → ' + node.variable + ' · ' + node.text
    default: return node.text || (node.type === 'end' ? 'Fim da conversa' : 'Escreva a mensagem')
  }
}

export function buttonRows(buttons) {
  const grouped = {}
  buttons.forEach((b, index) => { (grouped[b.row || index + 1] ??= []).push({ ...b, index }) })
  return Object.values(grouped)
}
