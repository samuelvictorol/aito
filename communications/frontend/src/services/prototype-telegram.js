// The showroom never connects to a bot, a payment provider or an external API.
export const demoTelegram = {
  active: false, revision: 1, pendingChanges: true, issues: [],
  draft: {
    name: 'Atendimento da loja', command: 'atendimento',
    nodes: [
      { id: 'start', type: 'start', x: 0, y: 120, next: 'menu' },
      { id: 'menu', type: 'menu', x: 308, y: 120, text: 'Olá, {{nome}}! Como podemos ajudar?', keyboard: 'inline', buttons: [
        { label: 'Ver horários', row: 1, action: 'goto', next: 'hours' },
        { label: 'Pedir orçamento', row: 2, action: 'goto', next: 'quote' },
      ] },
      { id: 'hours', type: 'end', x: 616, y: 0, text: 'Abrimos de segunda a sexta, das 9h às 18h.' },
      { id: 'quote', type: 'input', x: 616, y: 240, text: 'Qual produto você procura?', variable: 'produto', input: 'text', next: 'confirm' },
      { id: 'confirm', type: 'end', x: 924, y: 240, text: 'Vamos preparar seu orçamento de {{produto}}.' },
    ],
  },
}

export function simulateTelegram({ draft, events = [], simulateApiError }) {
  const nodes = new Map(draft.nodes.map(node => [node.id, node]))
  const variables = Object.assign(Object.create(null), { nome: 'Ana' })
  const messages = []
  let node = draft.nodes.find(item => item.type === 'start')
  let turn = 0
  const finish = (waiting, issues = []) => ({ current: node?.id, waiting, messages, variables, issues })
  const render = text => String(text || '').replace(/{{(\w+)}}/g, (_, key) => variables[key] ?? '')
  for (let step = 0; node && step < 150; step++) {
    let next = node.next
    if (node.type === 'condition') {
      const value = String(variables[node.variable] ?? '')
      const expected = render(node.value)
      const matches = { equals: value === expected, contains: value.includes(expected), gt: Number(value) > Number(expected), lt: Number(value) < Number(expected), exists: !!value }
      if (!matches[node.operator]) next = node.otherwise
    } else if (node.type === 'api') {
      if (simulateApiError) next = node.otherwise
      else variables[node.variable] = node.mock || ''
    } else if (node.type !== 'start') {
      if (node.text || node.type !== 'end') messages.push({ ...node, nodeId: node.id, text: render(node.text) })
      if (node.type === 'end') return finish('end')
      if (['menu', 'input', 'payment'].includes(node.type)) {
        const event = events[turn++]
        if (!event) return finish(node.type)
        if (node.type === 'menu') {
          const button = node.buttons[Number(event.value)]
          if (button?.action !== 'goto') return finish('menu')
          messages.push({ user: true, text: button.label })
          next = button.next
        } else if (node.type === 'payment') {
          if (event.value !== 'paid') next = node.otherwise
        } else {
          const answer = event.value || (event.type === 'contact' ? 'Contato de teste' : 'Localização de teste')
          variables[node.variable] = answer
          messages.push({ user: true, text: answer })
        }
      }
    }
    if (!nodes.has(next)) return finish('end', [{ nodeId: node.id, message: 'Conecte este bloco à próxima etapa.' }])
    node = nodes.get(next)
  }
  return finish('end', [{ nodeId: node?.id, message: 'Confira as conexões do fluxo e reinicie a simulação.' }])
}
