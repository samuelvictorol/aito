import { computed, reactive, ref } from 'vue'
import { assistantEntry, assistantCommercialUrl, guidedAssistantReply } from './siteAssistantFlow.js'
import { parseVisitorName, parseVisitorContact } from './siteAssistantIdentity.js'

export const MESSAGE_LIMIT = 600

const emptyForm = () => ({ name: '', contact: '', interest: '', consent: false })

export function useSiteAssistant(api, pagePath) {
  const entry = assistantEntry(pagePath)
  const messages = ref([{ from: 'ia', text: entry.text }])
  const suggestions = ref(entry.suggestions)
  const topic = ref(entry.topic)
  const commercialUrl = computed(() => assistantCommercialUrl(topic.value))
  const currentMessage = ref('')
  const form = reactive(emptyForm())
  const formOpen = ref(false)
  const contactSaved = ref(false)
  const loading = ref(false)
  const error = ref('')
  let request

  // Keep FAQ questions local. Only the reviewed contact form can leave this component.
  function sendMessage(preset = '') {
    const message = (preset || currentMessage.value).trim().slice(0, MESSAGE_LIMIT)
    if (!message || formOpen.value) return
    const reply = guidedAssistantReply(message, topic.value, pagePath)
    messages.value = [...messages.value.slice(-38), { from: 'user', text: message }, { from: 'ia', text: reply.text, link: reply.link }]
    topic.value = reply.topic
    suggestions.value = reply.suggestions
    currentMessage.value = ''
  }

  function askForContact() {
    if (contactSaved.value || formOpen.value) return
    const previousQuestion = [...messages.value].reverse().find(message => message.from === 'user')?.text
    form.interest = currentMessage.value.trim() || (topic.value ? 'Tenho interesse em ' + topic.value + '.' : previousQuestion || '')
    formOpen.value = true
  }

  function closeForm() {
    request?.abort()
    request = null
    formOpen.value = loading.value = false
    error.value = ''
    Object.assign(form, emptyForm())
  }

  async function submitContact() {
    if (!formOpen.value || loading.value) return
    const name = parseVisitorName(form.name)
    const contact = parseVisitorContact(form.contact)
    const interest = form.interest.trim()
    error.value = ''
    if (!name) error.value = 'Confira seu nome.'
    else if (!contact) error.value = 'Informe um e-mail válido ou telefone com DDD.'
    else if (!interest || interest.length > MESSAGE_LIMIT) error.value = 'Descreva o que você precisa em até 600 caracteres.'
    else if (form.consent !== true) error.value = 'Autorize o contato para enviar seu pedido.'
    if (error.value) return
    loading.value = true
    const controller = new AbortController()
    request = controller
    try {
      const { data } = await api.post('/site-assistant/start', {
        name, ...contact, pagePath, contactRequest: { interest, consent: true }
      }, { timeout: 14000, signal: controller.signal })
      if (controller.signal.aborted) return
      // During rollout an older server may save just the contact and return its legacy session.
      const legacy = /^[\w-]{43}$/.test(data?.conversationToken || '')
      if (data?.contactSaved !== true && !legacy) throw new Error('Contact not saved')
      messages.value.push({ from: 'ia', text: legacy
        ? 'Recebemos seus dados de contato. Para compartilhar os detalhes do pedido agora, fale conosco pelo WhatsApp.'
        : 'Recebemos seu pedido! A equipe pode retornar pelo contato que você informou. Se quiser, continue tirando dúvidas por aqui.' })
      contactSaved.value = true
      closeForm()
      currentMessage.value = ''
    } catch (e) {
      if (controller.signal.aborted) return
      error.value = e.response?.status === 429
        ? 'Aguarde alguns minutos antes de tentar novamente ou fale conosco pelo WhatsApp.'
        : 'Não foi possível confirmar seu pedido. Confira os dados e tente novamente ou fale conosco pelo WhatsApp.'
    } finally {
      if (request === controller) {
        loading.value = false
        request = null
      }
    }
  }

  function resetChat() {
    closeForm()
    messages.value = [{ from: 'ia', text: entry.text }]
    suggestions.value = entry.suggestions
    topic.value = entry.topic
    currentMessage.value = ''
    contactSaved.value = false
  }

  return {
    messages, suggestions, currentMessage, commercialUrl, form, formOpen, contactSaved, loading, error,
    sendMessage, askForContact, closeForm, submitContact, resetChat
  }
}
