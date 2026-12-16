import test from 'node:test'
import assert from 'node:assert/strict'
import { MESSAGE_LIMIT, useSiteAssistant } from '../src/utils/siteAssistant.js'
import { assistantMenu, guidedAssistantReply } from '../src/utils/siteAssistantFlow.js'

function fixture(path = '/links') {
  const requests = []
  const chat = useSiteAssistant({
    post(url, payload, options) {
      return new Promise((resolve, reject) => {
        requests.push({ url, payload, options, resolve, reject })
      })
    }
  }, path)
  return { chat, requests }
}

function fillContact(chat, extra = {}) {
  chat.askForContact()
  Object.assign(chat.form, {
    name: 'Visitante QA', contact: 'visitante@example.test', interest: 'Integrar meu sistema',
    consent: true, ...extra
  })
}

test('public FAQ covers the studios, wallet, services and AitoZap without an API call', () => {
  const { chat, requests } = fixture()
  assert.deepEqual(chat.suggestions.value, [...assistantMenu])
  for (const [message, url] of [
    ['Quero criar vídeos', '/videostudio'], ['Quero um post para o feed', '/marketing-studio'],
    ['Abrir o Chat', '/chat'], ['Quanto custa criar com IA?', '/aitotokens'],
    ['Como montar um chatbot?', '/whatsapp-solucoes/teste-gratis'],
    ['Posso enviar campanhas?', '/whatsapp-solucoes'], ['500 por semana', '/whatsapp-solucoes'],
    ['AitoCodex', '/aito-codex'], ['Serviços', '/links-servicos'], ['Quem somos?', '/sobre'],
    ['Projeto sob medida', '/sobre'], ['Reels', '/videostudio?tab=ferramentas']
  ]) {
    chat.sendMessage(message)
    assert.equal(chat.messages.value.at(-1).link.url, url, message)
  }
  chat.sendMessage('Posso ter colaboradores no Desktop?')
  assert.match(chat.messages.value.at(-1).text, /acesso é único/)
  chat.sendMessage('Quanto custa?')
  assert.match(chat.messages.value.at(-1).text, /mensal, semestral ou anual/)
  assert.equal(requests.length, 0)
})

test('every visible choice has a scripted answer and can return to the menu', () => {
  const options = new Set(assistantMenu)
  for (const option of options) {
    const reply = guidedAssistantReply(option)
    assert.doesNotMatch(reply.text, /não tenho uma resposta/, option)
    for (const next of reply.suggestions) options.add(next)
  }
  assert.deepEqual(guidedAssistantReply('Voltar ao início').suggestions, [...assistantMenu])
})

test('links and WhatsApp drafts never include arbitrary chat content or private contact fields', () => {
  const { chat } = fixture()
  chat.sendMessage('https://visitor.example.test/secret')
  assert.equal(chat.messages.value.at(-1).link.url, '/links-servicos')
  chat.sendMessage('Quero vídeos sobre secret')
  fillContact(chat)
  const url = new URL(chat.commercialUrl.value)
  assert.equal(url.origin, 'https://wa.me')
  assert.equal(url.pathname, '/5561982637685')
  assert.match(url.searchParams.get('text'), /vídeo com IA/)
  assert.doesNotMatch(url.searchParams.get('text'), /secret|Visitante|Integrar|example/)
})

test('the reviewed form is sent once with consent and without FAQ history', async () => {
  for (const path of ['/links', '/sobre']) {
    const { chat, requests } = fixture(path)
    chat.sendMessage('Quero criar imagens')
    chat.askForContact()
    assert.match(chat.form.interest, /marketing com IA/)
    fillContact(chat, { contact: 'visitante@example.test e (62) 99999-1234' })
    const pending = chat.submitContact()
    await chat.submitContact()
    assert.equal(requests.length, 1)
    const [request] = requests
    assert.equal(request.url, '/site-assistant/start')
    assert.deepEqual(request.payload, {
      name: 'Visitante QA', email: 'visitante@example.test', phone: '62999991234', pagePath: path,
      contactRequest: { interest: 'Integrar meu sistema', consent: true }
    })
    assert.equal(chat.contactSaved.value, false)
    request.resolve({ data: { contactSaved: true } })
    await pending
    assert.equal(chat.contactSaved.value, true)
    assert.equal(chat.formOpen.value, false)
    assert.equal(chat.form.name, '')
    assert.equal(chat.form.contact, '')
    assert.equal(chat.form.consent, false)
    assert.match(chat.messages.value.at(-1).text, /Recebemos seu pedido/)
    chat.askForContact()
    assert.equal(chat.formOpen.value, false)
    chat.sendMessage('Como abrir o Chat?')
    assert.equal(chat.messages.value.at(-1).link.url, '/chat')
    assert.equal(requests.length, 1)
  }
})

test('rejects invalid, incomplete and unconsented leads locally', async () => {
  const { chat, requests } = fixture()
  for (const invalid of [{ name: '123' }, { contact: 'telefone' }, { consent: false }, { interest: ' ' }, { interest: 'x'.repeat(MESSAGE_LIMIT + 1) }]) {
    fillContact(chat, invalid)
    await chat.submitContact()
    assert.ok(chat.error.value)
    assert.equal(requests.length, 0)
  }
})

test('network failure leaves data editable and reset aborts late submissions', async () => {
  const { chat, requests } = fixture()
  fillContact(chat)
  const pending = chat.submitContact()
  requests[0].reject(new Error('offline'))
  await pending
  assert.equal(chat.contactSaved.value, false)
  assert.equal(chat.form.contact, 'visitante@example.test')
  assert.match(chat.error.value, /confirmar/)
  const retry = chat.submitContact()
  chat.resetChat()
  assert.equal(requests[1].options.signal.aborted, true)
  requests[1].resolve({ data: { contactSaved: true } })
  await retry
  assert.equal(chat.contactSaved.value, false)
  assert.equal(chat.messages.value.length, 1)
  assert.equal(chat.form.contact, '')
})

test('unsuccessful responses do not claim success and legacy servers only confirm contact', async () => {
  const { chat, requests } = fixture()
  fillContact(chat)
  const pending = chat.submitContact()
  requests[0].resolve({ data: {} })
  await pending
  assert.equal(chat.contactSaved.value, false)
  const retry = chat.submitContact()
  requests[1].resolve({ data: { conversationToken: 'v'.repeat(43) } })
  await retry
  assert.match(chat.messages.value.at(-1).text, /dados de contato/)
  assert.doesNotMatch(chat.messages.value.at(-1).text, /Recebemos seu pedido/)
})

test('scripted chat bounds manual input and the transient message list', () => {
  const { chat } = fixture()
  for (let count = 0; count < 80; count++) chat.sendMessage('x'.repeat(2500))
  assert.equal(chat.messages.value.at(-2).text.length, MESSAGE_LIMIT)
  assert.ok(chat.messages.value.length <= 40)
  chat.resetChat()
  assert.equal(chat.messages.value.length, 1)
  assert.deepEqual(chat.suggestions.value, [...assistantMenu])
})

test('distinguishes Aito IA, Codex and AitoZap installation and respects WhatsApp product context', () => {
  const { chat } = fixture('/whatsapp-solucoes')
  assert.ok(chat.suggestions.value.includes('Como testar o AitoZap?'))
  chat.sendMessage('Quanto custa?')
  assert.equal(chat.messages.value.at(-1).link.url, '/whatsapp-solucoes#planos')
  chat.sendMessage('Como testar o AitoZap?')
  assert.match(chat.messages.value.at(-1).text, /elegíveis/)
  chat.sendMessage('Como instalar?')
  assert.match(chat.messages.value.at(-1).text, /AitoKey/)
  chat.sendMessage('Como instalar Aito IA no iPhone?')
  assert.equal(chat.messages.value.at(-1).link.url, '/videostudio')
  assert.match(chat.messages.value.at(-1).text, /Safari/)
  chat.sendMessage('Instalar o AitoCodex')
  assert.equal(chat.messages.value.at(-1).link.url, '/aito-codex')
  assert.ok(guidedAssistantReply('Como instalar?').suggestions.includes('Instalar Aito IA'))
  chat.resetChat()
  assert.ok(chat.suggestions.value.includes('Instalar o AitoZap'))
})

test('notification lab gives device-specific test help and distinguishes real campaigns', () => {
  for (const path of ['/gn', '/generate-notifications']) {
    const { chat, requests } = fixture(path)
    assert.ok(chat.suggestions.value.includes('Testar no celular'))
    chat.sendMessage('Testar no celular')
    assert.match(chat.messages.value.at(-1).text, /só para este navegador/)
    chat.sendMessage('Como instalar?')
    assert.match(chat.messages.value.at(-1).text, /Notification Lab/)
    chat.sendMessage('Salvar template de teste')
    assert.match(chat.messages.value.at(-1).text, /três espaços/)
    chat.sendMessage('Campanhas no WhatsApp')
    assert.match(chat.messages.value.at(-1).text, /API oficial/)
    assert.equal(requests.length, 0)
  }
})
