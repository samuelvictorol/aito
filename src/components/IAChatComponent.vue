<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from 'boot/axios'
import { MESSAGE_LIMIT, useSiteAssistant } from 'src/utils/siteAssistant'

const emit = defineEmits(['close'])
const {
  messages, suggestions, currentMessage, commercialUrl, form, formOpen, contactSaved, loading, error,
  sendMessage, askForContact, closeForm, submitContact, resetChat
} = useSiteAssistant(api, useRoute().path)
const scrollArea = ref(null)
const nameInput = ref(null)
const contactButton = ref(null)
const icons = {
  'Criar com IA': 'mdi-creation-outline', 'Soluções WhatsApp': 'mdi-whatsapp',
  'Planos e créditos': 'mdi-wallet-outline', 'Projeto sob medida': 'mdi-code-tags',
  'Voltar ao início': 'mdi-arrow-left'
}

watch(formOpen, open => {
  if (open) nameInput.value?.focus()
  else contactButton.value?.focus()
}, { flush: 'post' })
watch([messages, formOpen], () => {
  const area = scrollArea.value
  if (area) area.scrollTop = area.scrollHeight
}, { flush: 'post' })
onBeforeUnmount(closeForm)
</script>

<template>
  <div class="assistant" @wheel.stop @touchmove.stop>
    <header class="assistant__header">
      <img src="/ia.gif" width="44" height="44" alt="" />
      <div><h2>Assistente AITO</h2><span>Sem gastar AitoTokens</span></div>
      <q-btn v-if="!formOpen" flat round dense icon="mdi-restart" aria-label="Recomeçar conversa" @click="resetChat">
        <q-tooltip>Recomeçar conversa</q-tooltip>
      </q-btn>
      <q-btn flat round dense icon="mdi-close" aria-label="Fechar assistente" @click="emit('close')" />
    </header>

    <form v-if="formOpen" class="assistant__form" data-native-scroll @submit.prevent="submitContact">
      <button type="button" class="assistant__back" :disabled="loading" @click="closeForm">
        <q-icon name="mdi-arrow-left" /> Voltar à conversa
      </button>
      <h3>Como podemos falar com você?</h3>
      <label>Seu nome
        <input ref="nameInput" v-model="form.name" autocomplete="name" required maxlength="100" :disabled="loading" />
      </label>
      <label>E-mail ou telefone com DDD
        <input v-model="form.contact" placeholder="E-mail ou (11) 90000-0000" required maxlength="400" :disabled="loading" />
      </label>
      <label>O que você precisa?
        <textarea v-model="form.interest" rows="3" required :maxlength="MESSAGE_LIMIT" :disabled="loading"></textarea>
      </label>
      <label class="assistant__consent">
        <input v-model="form.consent" type="checkbox" required :disabled="loading" />
        <span>Autorizo a AitoSoftwares a entrar em contato sobre este pedido.</span>
      </label>
      <a class="assistant__policy" href="/politica-privacidade" target="_blank" rel="noopener noreferrer">Política de privacidade</a>
      <p v-if="error" role="alert">{{ error }}</p>
      <q-btn type="submit" class="assistant__primary" no-caps unelevated :loading="loading" :disable="!form.consent"
        label="Enviar pedido de contato" icon-right="mdi-send-outline" />
      <a v-if="error" class="assistant__link" :href="commercialUrl" target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a>
    </form>

    <template v-else>
      <div ref="scrollArea" class="assistant__messages" data-native-scroll tabindex="0" aria-label="Histórico da conversa">
        <div role="log" aria-live="polite">
          <div v-for="(message, index) in messages" :key="index" class="assistant__bubble" :class="{ mine: message.from === 'user' }">
            {{ message.text }}
            <router-link v-if="message.link" class="assistant__link" :to="message.link.url" @click="emit('close')">
              {{ message.link.label }} <q-icon name="mdi-arrow-right" />
            </router-link>
          </div>
        </div>
        <div class="assistant__topics">
          <button v-for="option in suggestions" :key="option" type="button" @click="sendMessage(option)">
            <q-icon :name="icons[option] || 'mdi-chevron-right'" /> {{ option }}
          </button>
        </div>
      </div>
      <div class="assistant__footer">
        <form class="assistant__question" @submit.prevent="sendMessage()">
          <input v-model="currentMessage" aria-label="Mensagem para o Assistente AITO"
            placeholder="Qual é a sua dúvida?" :maxlength="MESSAGE_LIMIT" autocomplete="off" />
          <q-btn type="submit" class="assistant__primary" round dense unelevated icon="mdi-send"
            aria-label="Enviar pergunta" :disable="!currentMessage.trim()" />
        </form>
        <div class="assistant__actions">
          <button v-if="!contactSaved" ref="contactButton" type="button" class="assistant__primary" @click="askForContact">
            <q-icon name="mdi-account-voice" /> Pedir contato
          </button>
          <span v-else role="status"><q-icon name="mdi-check-circle-outline" /> Pedido enviado</span>
          <a :href="commercialUrl" target="_blank" rel="noopener noreferrer"><q-icon name="mdi-whatsapp" /> WhatsApp</a>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.assistant {
  --mint: #80f8d6;
  display: flex;
  flex-direction: column;
  width: min(94vw, 28rem);
  height: min(88vh, 37rem);
  height: min(90dvh, 37rem);
  overflow: hidden;
  border: 1px solid #3a766d;
  border-radius: 22px;
  color: #effffb;
  background: radial-gradient(circle at 10% 0%, #15483f, transparent 52%), #061717;
  box-shadow: 0 24px 80px #0008;
  font-size: 14px;
  line-height: 1.5;
  --inset: clamp(12px, 4vw, 20px);
}
.assistant__header, .assistant__actions, .assistant__question, .assistant__back {
  display: flex;
  align-items: center;
  gap: 8px;
}
.assistant__header { flex: none; border-bottom: 1px solid #b2fff12b; padding: 14px var(--inset); }
.assistant__header img { flex: none; border-radius: 50%; background: #80f8d6; object-fit: contain; }
.assistant__header div { flex: 1; }
.assistant h2, .assistant h3 { margin: 0; line-height: 1.25; font-size: 18px; font-weight: 760; letter-spacing: -.02em; }
.assistant__header span { display: block; color: #addecf; font-size: 11px; }
.assistant__messages, .assistant__form { flex: 1; min-height: 0; padding: var(--inset); overflow-y: auto; overscroll-behavior: contain; scrollbar-color: #329b83 #071d20; scrollbar-width: thin; }
.assistant__bubble { width: fit-content; max-width: 94%; margin-bottom: 12px; border-radius: 16px 16px 16px 4px; padding: 11px 14px; background: #19413c; overflow-wrap: anywhere; }
.assistant__bubble.mine { margin-left: auto; border-radius: 16px 16px 4px 16px; color: #062f28; background: #c4f8eb; }
.assistant__link, .assistant__policy { display: block; color: var(--mint); }
.assistant__link { margin-top: 8px; font-weight: 700; text-underline-offset: 3px; }
.assistant__topics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.assistant__topics button, .assistant__actions a, .assistant__actions button, .assistant__actions span {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  gap: 6px;
  padding: 8px;
  border: 1px solid #489384a8;
  border-radius: 12px;
  font: inherit;
  font-weight: 650;
  font-size: 13px;
  background: #82ead90a;
  color: #edfff9;
  text-decoration: none;
}
.assistant__topics button { justify-content: flex-start; text-align: left; }
.assistant__topics button:last-child:nth-child(odd) { grid-column: 1 / -1; }
.assistant__topics .q-icon, .assistant__actions .q-icon { flex: none; font-size: 18px; color: var(--mint); }
.assistant__footer { flex: none; padding: 10px var(--inset) var(--inset); border-top: 1px solid #b2fff12b; }
.assistant__question, .assistant__form input:not([type=checkbox]), .assistant__form textarea {
  width: 100%;
  border: 1px solid #79ac9e99;
  border-radius: 12px;
  padding: 10px 12px;
  background: #03131191;
  color: #fff;
  font-size: 16px;
}
.assistant__question { padding: 6px 8px 6px 12px; }
.assistant__question input { flex: 1; color: inherit; background: transparent; border: 0; outline: none; min-width: 0; }
.assistant input::placeholder { color: #aacdc5; }
.assistant__actions { margin-top: 10px; align-items: stretch; }
.assistant__actions > * { flex: 1; }
.assistant .assistant__primary { background: var(--mint); color: #00271e; font-weight: 750; }
.assistant__actions .assistant__primary .q-icon { color: inherit; }
.assistant__back { background: transparent; border: none; color: var(--mint); padding: 0; font-size: 13px; min-height: 32px; }
.assistant__form h3 { margin: 12px 0 16px; }
.assistant__form label { display: block; font-size: 13px; margin-bottom: 12px; }
.assistant__form textarea, .assistant__form input { margin-top: 4px; }
.assistant__form textarea { display: block; resize: vertical; }
.assistant__form .assistant__consent { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 4px; }
.assistant__consent input { flex: none; width: 19px; height: 19px; margin: 0; accent-color: var(--mint); }
.assistant__policy { margin: 0 0 12px 29px; font-size: 12px; }
.assistant__form p { color: #ffbfb7; }
.assistant__form .assistant__primary { width: 100%; min-height: 44px; border-radius: 12px; }
.assistant button { cursor: pointer; }
.assistant__topics button:hover, .assistant__actions a:hover { background: #82ead91c; }
.assistant button:focus-visible, .assistant__question:focus-within, .assistant__form input:focus-visible, .assistant__form textarea:focus-visible { outline: 2px solid var(--mint); outline-offset: 2px; }
@media (max-width: 370px) {
  .assistant__header { gap: 4px; padding-block: 10px; }
  .assistant__header img { width: 34px; height: 34px; }
  .assistant__header h2 { font-size: 15px; }
  .assistant__actions a, .assistant__actions button { padding-inline: 4px; font-size: 12px; gap: 4px; }
}
@media (max-height: 450px) {
  .assistant__header, .assistant__footer { padding-block: 6px; }
  .assistant__actions { margin-top: 6px; }
}
</style>
