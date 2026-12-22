import { describe, expect, it } from 'vitest'
import { prototypeRequest } from '../src/services/prototype-api.js'

const endpoint = '/telegram-builder'
const get = () => prototypeRequest({ url: endpoint, method: 'get' }).data.draft
const simulate = (draft, events = []) => prototypeRequest({
  method: 'post', url: endpoint + '/simulate', data: JSON.stringify({ draft, events }),
}).data
const button = value => ({ type: 'button', value })

describe('Telegram Bot Builder na demonstração', () => {
  it('simula decisões e captura respostas sem alterar o fluxo inicial', () => {
    const draft = get()
    expect(simulate(draft).waiting).toBe('menu')
    expect(simulate(draft, [button('0')]).messages.at(-1).text).toContain('18h')
    expect(simulate(draft, [button('1')]).waiting).toBe('input')
    const result = simulate(draft, [button('1'), { type: 'text', value: 'camisetas' }])
    expect(result.waiting).toBe('end')
    expect(result.messages.at(-1).text).toContain('camisetas')
    draft.nodes[0].next = 'start'
    expect(simulate(draft).issues).toHaveLength(1)
    expect(get().nodes[0].next).toBe('menu')
  })

  it('continua bloqueando persistência, publicação, configuração e requisições externas', () => {
    for (const [method, suffix] of [['put', ''], ['post', '/publish'], ['post', '/disable']]) {
      expect(() => prototypeRequest({ url: endpoint + suffix, method, data: {} })).toThrow('Demonstração')
    }
    expect(() => prototypeRequest({ baseURL: '/api/whatsapp-web', url: endpoint + '/simulate', method: 'post' })).toThrow('Demonstração')
  })
})
