<template>
  <q-card class="config">
    <q-card-section class="row no-wrap items-center">
      <strong class="col text-subtitle1 text-weight-bold">Configurar bot</strong>
      <q-btn v-close-popup flat dense round icon="close" aria-label="Fechar" :disable="busy" />
    </q-card-section>
    <q-separator />
    <q-card-section class="fields">
      <q-input v-model="name" outlined dense maxlength="80" label="Nome do fluxo" />
      <q-input v-model.trim="command" outlined dense prefix="/" maxlength="32" label="Comando para iniciar no chat privado" hint="Use letras minúsculas, números e _" />
      <div class="info">
        <strong>Vincular ao Telegram</strong>
        <p>Configure o bot e registre o webhook no canal. Você pode testar o rascunho sem conectar uma conta.</p>
        <q-btn flat no-caps icon="webhook" label="Abrir Webhook" @click="emit('webhook')" />
      </div>
      <template v-if="!demo">
        <strong>Credenciais opcionais</strong>
        <small>Salvas com o rascunho, separadas do fluxo enviado à IA. Para manter uma chave, deixe o campo vazio. Ao publicar, as novas credenciais passam a valer no bot.</small>
        <q-input v-if="!removeProvider" v-model.trim="provider" outlined dense type="password" autocomplete="new-password"
          maxlength="2048" label="Token do provedor para cobranças em reais" :placeholder="status.hasProviderToken ? 'Já configurado' : 'Obtido no BotFather'" />
        <q-checkbox v-if="status.hasProviderToken" v-model="removeProvider" dense label="Remover token de pagamento" />
        <template v-if="!removeApi">
          <q-input v-model.trim="origin" outlined dense maxlength="2048" label="Origem permitida da API" placeholder="https://api.exemplo.com" />
          <q-input v-model.trim="api" outlined dense type="password" autocomplete="new-password" maxlength="2048" label="Token Bearer da API" :placeholder="status.hasApiToken ? 'Já configurado' : 'Somente o token'" />
          <small v-if="missing">Informe o token e a origem juntos, sem caminhos após o domínio.</small>
        </template>
        <q-checkbox v-if="status.hasApiToken" v-model="removeApi" dense label="Remover token de API" />
      </template>
    </q-card-section>
    <q-separator />
    <q-card-actions align="right" class="q-pa-md">
      <q-btn v-close-popup flat no-caps label="Cancelar" :disable="busy" />
      <q-btn unelevated no-caps color="blue-8" icon="save" label="Salvar rascunho" :loading="busy" :disable="demo || missing" @click="save" />
    </q-card-actions>
  </q-card>
</template>

<script setup>
import { computed, ref } from 'vue'
import { inPrototype } from '../../services/prototype-runtime.js'

const demo = inPrototype()

const props = defineProps({ draft: Object, status: Object, busy: Boolean })
const emit = defineEmits(['save', 'webhook'])
const name = ref(props.draft.name)
const command = ref(props.draft.command)
const provider = ref('')
const api = ref('')
const origin = ref(props.status.apiOrigin || '')
const removeApi = ref(false)
const removeProvider = ref(false)
const missing = computed(() => !removeApi.value && (api.value ? !origin.value : origin.value !== (props.status.apiOrigin || '')))

function save() {
  const secrets = {}
  if (removeProvider.value || provider.value) secrets.providerToken = removeProvider.value ? null : provider.value
  if (removeApi.value) secrets.apiToken = null
  else if (api.value) {
    secrets.apiToken = api.value
    secrets.apiOrigin = origin.value
  }
  emit('save', secrets, { ...props.draft, name: name.value, command: command.value })
}
</script>

<style scoped>
.config { width: 490px; max-width: 96vw; max-height: 90dvh; border-radius: 20px; color: #1e3c58; display: flex; flex-direction: column; }
.fields { display: grid; gap: 14px; overflow: auto; overscroll-behavior: contain; }
.info { border-radius: 12px; background: #eff7ff; padding: 15px; color: #194f7e; }
.info p { margin: 4px 0; font-size: 13px; }
small { color: #4b6983; line-height: 1.5; }
</style>
