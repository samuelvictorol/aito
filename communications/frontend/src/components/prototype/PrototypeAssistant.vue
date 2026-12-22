<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { prototypeAuth } from '../../services/prototype-runtime.js'
import { prototypeSection } from '../../services/prototype-data.js'
import WhatsAppWebShortcuts from '../WhatsAppWebShortcuts.vue'

const route = useRoute()
const coinIcon = import.meta.env.BASE_URL + 'aitotokens.svg'
import { createAssistantComposerKeys } from '../../services/assistant-composer-keys.js'
const dialog=ref(false),draft=ref(''),files=ref([]),thread=ref(null),messages=ref([]),preview=ref('')
const studio = computed(() => {
  if (route.path === '/prototype/telegram') return 'telegram'
  if (route.path.startsWith('/prototype/agent-ai/campaigns')) return 'campaign'
  if (route.path.startsWith('/prototype/agent-ai/chatbot')) return 'flow'
  return ''
})
const showFloat = computed(() => (!studio.value || studio.value === 'telegram') && prototypeSection(route.path)?.key !== 'agent-ai')
watch(studio, () => {
  dialog.value = false
  draft.value = ''
  messages.value = []
  files.value = []
  preview.value = ''
})
const capabilities=[
  {icon:'dashboard_customize',title:'Templates a partir de prints',text:'Interpreta idioma, categoria, variáveis e botões; prepara clones e sites para revisão.',prompt:'Como você cria e clona templates a partir dos prints oficiais da Meta?'},
  {icon:'account_tree',title:'Fluxogramas completos',text:'Desenha jornadas, decisões, IA e transferência para a equipe; gera JSON compatível.',prompt:'Como você cria um fluxograma completo e sugere melhorias para o atendimento?'},
  {icon:'campaign',title:'Campanhas e e-mails',text:'Ajuda a selecionar contatos, grupos, canal e conteúdo antes da confirmação do envio.',prompt:'Como você prepara campanhas, notificações e emails em HTML?'},
  {icon:'settings_suggest',title:'Configurar os canais',text:'Explica campos, orienta as integrações e prepara alterações nas áreas autorizadas.',prompt:'Como você ajuda a configurar canais, tokens e segurança?'},
  {icon:'manage_search',title:'Consultar e organizar',text:'Consulta registros, contatos e histórico conforme as permissões do perfil.',prompt:'Como você consulta contatos, histórico, logs e permissões?'},
  {icon:'mic',title:'Texto, áudio e arquivos',text:'No app real, usa áudio, prints e documentos para entender pedidos e gerar conteúdos.',prompt:'Como funcionam áudio, imagens, documentos, geração de arquivos e o consumo de tokens?'},
]
const studioCapabilities = computed(() => studio.value === 'campaign'
  ? [capabilities[2], capabilities[0], {icon:'hub',title:'Conferir Webhook',text:'Veja como acompanhar os eventos que chegam pela API oficial.',prompt:'O que eu verifico na aba Webhook?'}]
  : studio.value === 'flow'
    ? [capabilities[1], {icon:'qr_code_2',title:'Conectar por QR Code',text:'Entenda onde conectar o aparelho para usar o chatbot.',prompt:'Onde conecto o aparelho pelo QR Code?'}, {icon:'forum',title:'Passar para a equipe',text:'Veja como uma conversa chega a um atendente.',prompt:'Como passo a conversa do bot para um atendente?'}]
    : studio.value === 'telegram'
      ? [
          { icon: 'account_tree', title: 'Criar menu', text: 'Organize o atendimento em opções.', prompt: 'Como faço um menu para meu bot?' },
          { icon: 'play_arrow', title: 'Simular fluxo', text: 'Confira o que seu cliente verá no Telegram.', prompt: 'Como testar um fluxo?' },
          { icon: 'webhook', title: 'Conferir Webhook', text: 'Acompanhe as atualizações do bot.', prompt: 'Onde vejo eventos de webhook?' },
        ]
      : capabilities)
const heading = computed(() => ({
  campaign: 'Vamos preparar uma notificação?',
  flow: 'Como seu bot deve atender?',
  telegram: 'O que seu bot do Telegram vai fazer?',
})[studio.value] || 'Seu agente dentro da operação.')
const { keydown, reset } = createAssistantComposerKeys(answer)
function open(){dialog.value=true}
defineExpose({open})
function answer(){
  if(!draft.value.trim()&&!files.value.length)return
  reset()
  const text=draft.value.trim()||'Analise estes prints',names=files.value.map(file=>file.name)
  messages.value.push({role:'user',text,names})
  const lower=text.toLowerCase()
  preview.value=''
  let response='Sou o AitoIA, seu agente de atendimento e notificações. No aplicativo real posso ajudar a criar templates e sites, gerar fluxogramas em JSON, preparar campanhas e e-mails, consultar contatos e histórico, orientar integrações e configurar canais. Você revisa as ações antes da execução; as permissões do perfil e as limitações de cada canal continuam valendo. Nesta demonstração, minhas respostas são exemplos e não consomem créditos.'
  if (route.path === '/prototype/telegram' && /webhook/.test(lower)) {
    response = 'Na aba Webhook, confira a conexão e o histórico de atualizações. No painel de demonstração, o endereço e os eventos são exemplos.'
  } else if (route.path === '/prototype/telegram' && /menu|bot|fluxo/.test(lower)) {
    response = 'Em Bot Builder e simulador, conecte o início ao bloco Menu e botões. Ligue cada escolha a uma resposta e use Simular para testar as opções antes de publicar.'
  } else if(studio.value==='campaign'&&/webhook/.test(lower)){response='No Estúdio de Notificações, abra Webhook para conferir se a Meta está enviando eventos e se eles foram processados. Configurações e credenciais ficam na Central. Você pode explorar os eventos fictícios sem conectar uma conta.';preview.value='webhook'}
  else if(studio.value==='flow'&&/qr code|conect/.test(lower)){response='No Estúdio de Chatbot, abra Conexão. Em uma conta real, o WhatsApp do aparelho lê o QR Code pela opção Aparelhos conectados. Aqui você verá somente o estado fictício da sessão.';preview.value='connection'}
  else if(studio.value==='flow'&&/atendente|equipe/.test(lower)){response='No editor, use uma saída para atendimento humano quando o bot não puder continuar. Na aba Conversas, a equipe acompanha a triagem e pode assumir a conversa. Abra a conversa fictícia da Ana para experimentar.';preview.value='inbox'}
  else if(/template|print|modelo|clon/.test(lower)||names.length){response='Eu leria os prints e preservaria o nome oficial, idioma, categoria e ordem das variáveis. Se uma URL estiver cortada ou faltar informação, perguntaria antes de preparar o cadastro. Para clonar, criaria um novo registro sem alterar o original. Veja abaixo um exemplo fictício de revisão.';preview.value='template'}
  else if(/email|e-mail|campanha|disparo|notifica/.test(lower)){response='Primeiro eu confirmaria o canal, o público, o template e as variáveis. Antes do envio, verificaria as permissões e as limitações do canal. Depois mostraria destinatários e conteúdo para sua confirmação. Aqui não há envio nem consulta de contatos reais.';preview.value='campaign'}
  else if(/flux|bot/.test(lower)){response='Podemos desenhar boas-vindas → escolha → resposta com IA ou triagem humana. No app real eu gero um JSON compatível, valido conexões e preparo a importação para revisão. Nesta demonstração, abra Fluxos e simulador para conhecer os cards.';preview.value='flow'}
  else if(/configur|chave|canal|seguran|api token/.test(lower)){response='No app real eu explico cada campo e preparo alterações com confirmação. A chave da OpenAI fica protegida no servidor; colaboradores só usam as áreas liberadas. Nunca informe uma chave, senha ou dado pessoal nesta demonstração.';preview.value='settings'}
  else if(/consult|histor|log|permiss|contato/.test(lower)){response='No aplicativo real posso consultar contatos, grupos, templates, notificações e registros operacionais nas áreas autorizadas. Se houver pessoas com nomes parecidos, peço que você confirme o contato pelo nome, telefone ou e-mail antes de preparar uma ação. Alterações e remoções exigem revisão, e limpezas sensíveis têm confirmação reforçada. Aqui não leio dados reais.'}
  else if(/audio|áudio|voz|document|arquivo|imagem|consumo/.test(lower)){response='No aplicativo real, você pode escrever, gravar áudio para transcrição, colar prints e anexar vários arquivos. Conforme o modelo e a configuração, o agente interpreta o conteúdo e pode gerar imagens ou documentos. A configuração da OpenAI permanece salva; o contexto pode ser limpo separadamente. O painel apresenta logs, tokens e estimativas de custo quando há preços configurados. Na demonstração, não transcrevo, não envio anexos e não gasto tokens.'}
  messages.value.push({role:'assistant',text:response});draft.value='';files.value=[]
  nextTick(()=>thread.value?.scrollTo({top:thread.value.scrollHeight,behavior:'smooth'}))
}
function shortcut(value){draft.value=value}
function explainCapability(value){draft.value=value;answer()}
</script>
<template>
  <button v-if="showFloat" class="demo-ai-float" aria-label="Conhecer Aito I.A na demonstração" @click="open"><img src="/comunicacao/app/ia.gif" alt=""/><q-tooltip>Aito I.A · demonstração fictícia</q-tooltip></button>
  <q-dialog v-model="dialog" persistent :maximized="$q.screen.lt.md"><q-card class="demo-ai-dialog"><header><img src="/comunicacao/app/ia.gif" alt=""/><div><strong class="demo-ai-name">Aito IA <img :src="coinIcon" width="22" height="22" alt="" /></strong><small>AitoTokens de demonstração</small></div><q-space/><q-btn flat round dense icon="refresh" aria-label="Limpar conversa fictícia" @click="messages=[];preview=''"/><q-btn flat round dense icon="close" aria-label="Fechar agente demonstrativo" @click="dialog=false"/></header>
    <WhatsAppWebShortcuts v-if="route.path !== '/prototype/telegram'" :user="prototypeAuth.user" compact />
    <q-banner class="demo-ai-notice">Respostas de exemplo. Nenhuma ação é executada e nenhum arquivo é enviado.</q-banner>
    <div ref="thread" class="demo-ai-thread"><section v-if="!messages.length" class="demo-ai-welcome"><q-icon name="auto_awesome"/><h2>{{heading}}</h2><p>Conheça as principais funcionalidades do Aito I.A. No Desktop, ele usa os AitoTokens da licença para criar campanhas, preparar fluxos e investigar falhas. Você revisa as ações antes de executar.</p><div class="demo-ai-capabilities"><button v-for="item in studioCapabilities" :key="item.title" @click="explainCapability(item.prompt)"><q-icon :name="item.icon"/><strong>{{item.title}}</strong><span>{{item.text}}</span><small>Ver exemplo <q-icon name="arrow_forward"/></small></button></div></section><article v-for="(message,index) in messages" :key="index" :class="['demo-ai-message',message.role]"><small>{{message.role==='user'?'Você':'Aito I.A · exemplo'}}</small><p>{{message.text}}</p><span v-for="name in message.names||[]" :key="name" class="demo-ai-file"><q-icon name="attach_file"/> {{name}}</span></article>
      <section v-if="preview" class="demo-ai-preview"><q-badge outline color="primary">REVISÃO ILUSTRATIVA</q-badge><h3>{{({template:'Cadastrar template de confirmação',campaign:'Preparar campanha por grupo',flow:'Criar fluxo de atendimento',settings:'Configurar canal com segurança',webhook:'Ver eventos da API oficial',connection:'Conectar aparelho do chatbot',inbox:'Encaminhar para a equipe'})[preview]}}</h3><template v-if="preview==='template'"><p v-pre>Nome: appointment_reminder · pt_BR · Utilidade<br/>Cabeçalho: Seu agendamento<br/>Corpo: Olá {{1}}, seu atendimento será em {{2}}.<br/>Variáveis: nome e data, ambas dinâmicas.</p></template><p v-else-if="preview==='campaign'">Canal: WhatsApp Cloud · Grupo: Clientes<br/>Template: Lembrete de agendamento<br/>Público fictício: 120 contatos · sem envio real.</p><p v-else-if="preview==='webhook'">Evento de exemplo: status de mensagem recebido e processado pela integração.</p><p v-else-if="preview==='connection'">Canal de exemplo: aparelho conectado e pronto para simular o fluxo.</p><p v-else-if="preview==='inbox'">Ana Martins · triagem fictícia · aguardando atendente.</p><p v-else>Dados e ações seriam apresentados em um cartão de revisão, respeitando as permissões e validações da plataforma.</p><q-btn outline no-caps color="primary" label="Execução indisponível no protótipo" disable/></section>
    </div><section class="demo-ai-composer"><div class="demo-ai-shortcuts"><q-btn v-for="item in studioCapabilities.slice(0,3)" :key="item.title" flat dense no-caps :label="item.title" @click="shortcut(item.prompt)"/></div><q-input v-model="draft" outlined autogrow type="textarea" maxlength="1500" label="Pergunte sobre o agente (simulação)" @keydown="keydown" @blur="reset"/><div class="demo-ai-bottom"><q-file v-model="files" multiple outlined dense label="Ver anexos localmente" accept="image/*,.pdf,.txt" :max-files="8"/><q-btn round color="primary" icon="arrow_upward" aria-label="Ver resposta simulada" :disable="!draft.trim()&&!files.length" @click="answer"/></div><small>Não informe dados pessoais ou credenciais. Anexos ficam apenas neste dispositivo durante a simulação.</small></section>
  </q-card></q-dialog>
</template>
<style scoped>
.demo-ai-dialog>header .demo-ai-name { display: flex; align-items: center; gap: 6px; }
.demo-ai-float{position:fixed;bottom:24px;right:20px;z-index:2600;width:64px;height:64px;border:0;border-radius:19px;display:grid;place-items:center;background:linear-gradient(135deg,#12bca0,#0eaa82);box-shadow:0 12px 30px #12876444;cursor:pointer}.demo-ai-float>img{width:48px;height:48px}.demo-ai-dialog{width:980px;max-width:95vw;height:88dvh;max-height:95dvh;display:flex;flex-direction:column;border-radius:23px;background:#fbfffd;color:#193c32;overflow:hidden}.demo-ai-dialog>header{display:flex;align-items:center;gap:10px;padding:15px 20px;border-bottom:1px solid #deece5}.demo-ai-dialog>header>img{width:42px;height:42px}.demo-ai-dialog>header strong{display:block;font-size:17px}.demo-ai-dialog>header small{display:block;font-size:10px;color:#668074;margin-top:5px}.demo-ai-notice{background:#edf8f2;color:#477260;font-size:11px;min-height:0;padding:10px 22px}.demo-ai-thread{min-height:0;flex:1;overflow:auto;padding:25px clamp(18px,5vw,50px)}.demo-ai-welcome{text-align:center;max-width:550px;margin:20px auto 35px}.demo-ai-welcome>.q-icon{font-size:42px;color:#128b71}.demo-ai-welcome h2{font-size:30px;line-height:1.2;letter-spacing:-.04em}.demo-ai-welcome p{font-size:13px;color:#6a7f73;line-height:1.8}.demo-ai-message{padding:15px 0}.demo-ai-message.user{margin-left:8%;border-radius:16px;background:#eaf7ef;padding:15px 18px}.demo-ai-message small{font-size:9px;font-weight:700;letter-spacing:.05em;color:#22795d}.demo-ai-message p{font-size:13px;line-height:1.85;white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0 0}.demo-ai-file{display:inline-flex;align-items:center;font-size:10px;padding:6px;border-radius:6px;background:#ffffffaa;margin:8px 3px 0;overflow-wrap:anywhere;max-width:100%}.demo-ai-preview{padding:18px;background:white;border:1px solid #cde5d8;border-radius:15px}.demo-ai-preview h3{font-size:15px;line-height:1.4}.demo-ai-preview p{font-size:12px;line-height:1.9}.demo-ai-composer{padding:12px 22px 16px;border-top:1px solid #deece5}.demo-ai-shortcuts{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:8px}.demo-ai-shortcuts .q-btn{font-size:10px}.demo-ai-composer>small{display:block;font-size:9px;line-height:1.6;color:#6f8376;margin-top:9px}.demo-ai-bottom{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:8px}.demo-ai-bottom>.q-field{max-width:340px;flex:1}@media(max-width:1023px){.demo-ai-dialog{max-width:100vw;width:100vw;height:100dvh;max-height:100dvh;border-radius:0}.demo-ai-dialog>header{padding:9px 13px}.demo-ai-welcome h2{font-size:25px}.demo-ai-composer{padding:8px 13px 12px}.demo-ai-thread{padding:18px}.demo-ai-float{right:12px;bottom:18px;width:56px;height:56px}.demo-ai-float>img{width:43px;height:43px}}
</style>

<style scoped>.demo-ai-welcome{max-width:760px;margin:10px auto 25px}.demo-ai-capabilities{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;text-align:left;margin-top:24px}.demo-ai-capabilities button{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:18px;background:white;border:1px solid #d5e8df;border-radius:16px;color:#244b3e;cursor:pointer;text-align:left}.demo-ai-capabilities button:hover{background:#eefbf5;border-color:#76bfa5}.demo-ai-capabilities button>.q-icon{font-size:25px;color:#0a8c6d}.demo-ai-capabilities strong{font-size:13px}.demo-ai-capabilities span{font-size:11px;line-height:1.7;color:#687f73}.demo-ai-capabilities small{font-size:10px;color:#0c886a;margin-top:auto}@media(max-width:550px){.demo-ai-capabilities{grid-template-columns:1fr}.demo-ai-welcome h2{font-size:24px}.demo-ai-capabilities button{padding:14px}}
</style>
