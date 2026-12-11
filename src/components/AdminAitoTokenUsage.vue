<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'boot/axios'
import { financeHeaders } from 'src/services/purchase-history'
import { adminConfirmationHeaders } from 'src/services/adminConfirmation'
import AdminPasswordDialog from './AdminPasswordDialog.vue'
import AdminHiggsfieldUsageCheck from './AdminHiggsfieldUsageCheck.vue'

const props = defineProps({ mode: { type: String, default: 'overview' } })
const showLogs = computed(() => props.mode === 'logs')
const $q = useQuasar()

const dateKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })
const eventDate = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'medium' })
const clock = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', timeStyle: 'medium' })
const liveRefreshMs = 10000
function calendarDay(date) {
  const parts = Object.fromEntries(dateKey.formatToParts(date).map(({ type, value }) => [type, value]))
  return [parts.year, parts.month, parts.day].join('-')
}
const today = new Date()
const filters = reactive({
  from: calendarDay(new Date(today.getTime() - 29 * 86400000)),
  to: calendarDay(today),
  scope: 'all',
  projectId: null,
  productType: null,
  licenseId: '',
  clientId: null,
  model: '',
  feature: '',
  source: null,
  provider: null,
  state: null,
  requestId: '',
})
const scopes = [
  { label: 'Todos os usos', value: 'all' },
  { label: 'Projetos', value: 'project' },
  { label: 'Produtos', value: 'product' },
  { label: 'Carteiras AitoIA Web', value: 'web' },
  { label: 'Aito Comunicação', value: 'embedded' },
  { label: 'Uso administrativo', value: 'admin' },
]
const products = [
  { label: 'Desktop', value: 'desktop' },
  { label: 'Whitelabel', value: 'cloud' },
  { label: 'Legado', value: 'legacy' },
]
const sourceLabels = {
  desktop: 'Desktop (.exe)', whitelabel: 'Whitelabel', communication: 'Aito Comunicação', web: 'AitoIA Web',
  project: 'Integração de projeto', codex_openai: 'Codex · OpenAI', codex_higgsfield: 'Codex · Higgsfield',
  admin_aitoia: 'AitoIA · Admin',
  unknown: 'Origem não identificada',
}
const providerLabels = { openai: 'OpenAI', higgsfield: 'Higgsfield', elevenlabs: 'ElevenLabs', aito: 'Motor Aito' }
const providerIcons = { openai: 'mdi-message-text-outline', higgsfield: 'mdi-movie-open-play-outline', elevenlabs: 'mdi-waveform', aito: 'mdi-download-circle-outline' }
const providerBalanceKeys = { openai: 'openaiBalanceUsdCents', higgsfield: 'higgsfieldBalanceUsdCents', elevenlabs: 'elevenlabsBalanceUsdCents' }
const logStates = { applied: 'Concluída', reserved: 'Em processamento', released: 'Reserva liberada', reconciliation: 'Conciliação pendente' }
const featureLabels = { aitoia_video_remake: 'Refazer vídeos · Geração', aitoia_video_remake_plan: 'Refazer vídeos · Preparação', aitoia_marketing_prompt: 'Marketing · Otimização de prompt', aitoia_marketing_metadata: 'Marketing · Remover tags de IA', insta_downloader: 'Baixar Reels', whatsapp_stickers: 'Figurinhas do WhatsApp', aitoia_elevenlabs: 'Estúdio · ElevenLabs' }
const elevenlabsOperations = { tts: 'Texto para locução', sound_effects: 'Efeitos sonoros', music: 'Música', voice_clone: 'Clonagem de voz', video_generation: 'Geração de vídeo', elevenlabs_video: 'Geração de vídeo' }
const stateColors = { applied: 'teal-3', reserved: 'blue-3', released: 'grey-4', reconciliation: 'amber-4' }
const optionList = labels => Object.entries(labels).map(([value, label]) => ({ label, value }))
const sourceOptions = optionList(sourceLabels)
const providerOptions = optionList(providerLabels)
const stateOptions = optionList(logStates)
const loading = ref(false)
const error = ref('')
const liveEnabled = ref(true)
const liveError = ref(false)
const needsReview = ref(false)
const updatedAt = ref(null)
const summary = ref(null)
const exchangeRate = ref(null)
const funding = ref(null)
const treasury = ref(null)
const treasuryError = ref(false)
const promotionLog = ref({ rows: [], total: 0, limit: 50 })
const promotionOffset = ref(0)
const promotionLoading = ref(false)
const promotionError = ref('')
const promotionLabels = { welcome: 'Boas-vindas', first_recharge_reward: 'Primeira recarga', daily_reward: 'Campanha anterior' }
const promotionDate = value => value ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value)) : '—'
const promotionColumns = [
  { name: 'customer', label: 'Cliente', field: row => row.name || row.email || row.ownerId || 'Conta removida', align: 'left' },
  { name: 'email', label: 'E-mail', field: row => row.email || '—', align: 'left' },
  { name: 'kind', label: 'Benefício', field: row => promotionLabels[row.kind] || row.kind, align: 'left' },
  { name: 'tokens', label: 'AitoTokens', field: row => numbers.format(row.aitoTokens), align: 'right' },
  { name: 'date', label: 'Creditado em', field: row => promotionDate(row.grantedAt), align: 'left' },
  { name: 'order', label: 'Pedido', field: row => row.orderNsu || '—', align: 'left' },
]
async function loadPromotions(offset = 0) {
  if (promotionLoading.value) return
  promotionLoading.value = true
  promotionError.value = ''
  try {
    const { data } = await api.get('/aito-tokens/admin/promotions', { ...financeHeaders(true), params: { offset }, timeout: 10000 })
    promotionLog.value = data.data
    promotionOffset.value = offset
  } catch {
    promotionError.value = 'Não foi possível carregar os benefícios. Tente novamente.'
  } finally {
    promotionLoading.value = false
  }
}
const reportRevision = ref(0)
const fundingDraft = reactive({ openai: undefined, higgsfield: undefined, elevenlabs: undefined })
const higgsfieldObservedAt = ref('')
const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
const savingFunding = ref('')
const fundingPasswordOpen = ref(false)
let pendingFunding = null
const groups = ref([])
const logs = ref([])
const providerTotals = ref([])
const projects = ref([])
const clients = ref([])
const pagination = ref({ page: 1, rowsPerPage: 10, rowsNumber: 0 })
const simulatedCost = ref('')
const simulatedTariff = ref('openai')
const meteredTariffs = providerOptions.filter(option => option.value !== 'aito')
const simulationOptions = computed(() => Number.isFinite(funding.value?.codexMultiplier)
  ? [...meteredTariffs, { value: 'codex', label: 'Codex' }]
  : meteredTariffs)
const reconciliation = ref(null)
const reconciliationCost = ref('')
const reconciliationBusy = ref(false)
const reconciliationPasswordOpen = ref(false)
const selectedLog = ref(null)
const grant = ref(null)
const balanceAction = ref('grant')
const reclaimAll = ref(false)
const reclaiming = computed(() => balanceAction.value === 'reclaim')
const supportsClientFilter = computed(() => !['embedded', 'admin'].includes(filters.scope))
const grantTargets = ref([])
const grantTarget = ref(null)
const grantAmount = ref('')
const grantBusy = ref(false)
const grantLoading = ref(false)
const grantError = ref('')
const grantPasswordOpen = ref(false)
let controller
let liveController
let grantTargetController
let liveTimer
let fullUpdatedAt = 0
let submitted
let verifiedDecision
let pendingGrant

const numbers = new Intl.NumberFormat('pt-BR')
const dollars = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD', maximumFractionDigits: 6 })
const balanceDollars = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD' })
const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 6 })
const rates = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 6 })
const money = (value, format = dollars) => typeof value === 'number' && Number.isFinite(value) ? format.format(value / 100) : '—'
function usdCents(value) {
  const raw = String(value ?? '').trim()
  return /^\d+(?:[.,]\d{1,2})?$/.test(raw) ? Math.round(Number(raw.replace(',', '.')) * 100) : NaN
}
const formatEvent = value => value && Number.isFinite(Date.parse(value)) ? eventDate.format(new Date(value)) : '—'
const mediaUnits = { video: ['vídeo', 'vídeos'], image: ['imagem', 'imagens'], second: ['segundo', 'segundos'], audio: ['áudio', 'áudios'], voice: ['voz', 'vozes'], character: ['caractere', 'caracteres'], sticker: ['figurinha', 'figurinhas'] }
function formatProviderUsage(row) {
  const labels = mediaUnits[row.unit]
  if (labels && Number.isFinite(row.quantity)) return `${numbers.format(row.quantity)} ${labels[row.quantity === 1 ? 0 : 1]}`
  const tokens = (row.inputTokens || 0) + (row.outputTokens || 0)
  return tokens > 0 ? `${numbers.format(tokens)} tokens` : '—'
}
const productName = value => products.find(product => product.value === value)?.label || value || 'Produto'
const providerName = value => providerLabels[value] || '—'
const sourceName = value => sourceLabels[value] || sourceLabels.unknown
const pricingBasis = { token_usage: 'Uso medido em tokens', fixed_rate: 'Tarifa por unidade', quote: 'Cotação do provedor', reconciled: 'Conciliação confirmada', estimate: 'Estimativa' }
const adminUsage = row => row.source === 'admin_aitoia' || row.scope === 'admin'
const subject = row => row.title || (adminUsage(row) ? 'Plataforma AitoSoftwares' : row.scope === 'embedded' ? 'Aito Comunicação' : row.scope === 'project' ? 'Projeto' : productName(row.productType))
const requestReference = row => row.requestId || row.operation || row._id || '—'
const combinedColumns = [
  { name: 'source', label: 'Origem', field: row => sourceName(row.source), align: 'left' },
  { name: 'subject', label: 'Conta ou projeto', field: subject, align: 'left' },
  { name: 'client', label: 'Titular', field: row => (adminUsage(row) ? row.actorName || row.actorId : row.clientName) || '—', align: 'left' },
  { name: 'model', label: 'Provedor / modelo', field: row => [providerName(row.provider), row.model].filter(Boolean).join(' · '), align: 'left' },
]
const costColumns = [
  { name: 'billed', label: 'Consumo AitoTokens', field: 'billedUsdCents', brlField: 'billedBrlCents' },
  { name: 'provider', label: 'Custo do provedor', field: 'providerUsdCents', brlField: 'providerBrlCents' },
  { name: 'margin', label: 'Margem bruta', field: 'marginUsdCents', brlField: 'marginBrlCents' },
]
const groupColumns = [...combinedColumns, { name: 'requests', label: 'Chamadas', field: row => numbers.format(row.requests || 0) },
  { name: 'units', label: 'Uso do provedor', field: formatProviderUsage }, ...costColumns]
const logColumns = [
  { name: 'date', label: 'Horário (Brasília)', field: row => formatEvent(row.createdAt), align: 'left' },
  ...combinedColumns,
  { name: 'units', label: 'Uso do provedor', field: formatProviderUsage },
  { name: 'state', label: 'Estado', field: row => logStates[row.state] || row.state || '—', align: 'left' },
  ...costColumns,
  { name: 'details', label: 'Detalhes', field: requestReference, align: 'left' },
]
const metrics = computed(() => {
  const data = summary.value || {}
  return [
    { label: 'Consumo AitoTokens', usd: data.billedUsdCents, brl: data.billedBrlCents, icon: 'mdi-circle-multiple-outline' },
    { label: 'Custo dos provedores', usd: data.providerUsdCents, brl: data.providerBrlCents, icon: 'mdi-server-outline' },
    ...(data.internalProviderUsdCents == null ? [] : [{ label: 'Custo administrativo', usd: data.internalProviderUsdCents,
      brl: data.internalProviderBrlCents, icon: 'mdi-shield-account-outline', internal: true }]),
    { label: 'Margem bruta', usd: data.marginUsdCents, brl: data.marginBrlCents, icon: 'mdi-chart-line' },
    { label: 'Recargas confirmadas', usd: data.paidRechargeUsdCents, brl: data.paidRechargeBrlCents, icon: 'mdi-wallet-plus-outline' },
  ]
})
const coverageMetrics = computed(() => {
  const data = summary.value || {}
  const totalTopUp = funding.value?.totalTopUpUsdCents
  return [
    { label: 'Total estimado nos provedores', value: funding.value?.estimatedTotalUsdCents },
    { label: 'Crédito nas carteiras de clientes (US$)', value: data.outstandingUsdCents },
    { label: 'Custo estimado para cobrir esse saldo', value: data.projectedProviderUsdCents },
    { label: totalTopUp == null ? 'Diferença no total' : 'Recarga estimada nos provedores', value: totalTopUp ?? data.fundingGapUsdCents },
  ]
})
const providerBalances = computed(() => funding.value?.providers || [])
const balanceValue = row => fundingDraft[row.provider] ?? ''
const hasRecordedBalance = row => Boolean(row.asOf) && Number.isFinite(row.balanceUsdCents) &&
  (row.provider === 'higgsfield' ? ['manual', 'credential_changed'].includes(row.balanceSource) : row.balanceSource !== 'unverified')
const hasReference = row => hasRecordedBalance(row) && row.balanceSource !== 'credential_changed'
const alertLimitReached = row => hasReference(row) && Number.isFinite(row.estimatedBalanceUsdCents) && Number.isFinite(row.alertThresholdUsdCents) && row.estimatedBalanceUsdCents <= row.alertThresholdUsdCents
function validBalance(value) {
  const cents = usdCents(value)
  return Number.isSafeInteger(cents) && cents <= 100000000
}
function validObservation(value) {
  return !value || Date.parse(value) <= Date.now()
}
function validGrantAmount(value) {
  const cents = usdCents(value)
  return Number.isSafeInteger(cents) && cents >= 1 && cents <= 100000
}
const reclaimCents = computed(() => {
  const raw = String(grantAmount.value ?? '').trim()
  if (!/^\d+(?:[.,]\d{1,6})?$/.test(raw)) return 0
  return Math.round(Number(raw.replace(',', '.')) * 1000000) / 10000
})
const validBalanceAction = computed(() => reclaiming.value
  ? grantTarget.value?.balanceUsdCents > 0 && (reclaimAll.value || (reclaimCents.value > 0 && reclaimCents.value <= grantTarget.value.balanceUsdCents))
  : validGrantAmount(grantAmount.value))
const grantLabels = { user: 'Carteira', license: 'Licença', project: 'Projeto' }
const grantOptions = computed(() => grantTargets.value.filter(target => reclaiming.value ? target.balanceUsdCents > 0 : !target.reclaimOnly).map(target => ({
  ...target,
  value: `${target.kind}:${target.id}`,
  displayLabel: `${grantLabels[target.kind]} · ${target.label} · ${money(target.balanceUsdCents)}`,
})))
const providerShare = computed(() => {
  const { providerUsdCents, internalProviderUsdCents = 0, billedUsdCents, marginUsdCents } = summary.value || {}
  return billedUsdCents > 0 && marginUsdCents >= 0 ? 100 * (providerUsdCents - internalProviderUsdCents) / billedUsdCents : null
})
const simulatedCents = computed(() => {
  const cents = usdCents(simulatedCost.value)
  return Number.isSafeInteger(cents) && cents >= 0 && cents <= 1000000 ? cents : 0
})
const simulatedMultiplier = computed(() => ({
  openai: funding.value?.multiplier,
  codex: funding.value?.codexMultiplier,
  higgsfield: funding.value?.higgsfieldMultiplier,
  elevenlabs: funding.value?.elevenlabsMultiplier,
})[simulatedTariff.value])
const simulatedCharge = computed(() => Number.isFinite(simulatedMultiplier.value)
  ? Math.round(simulatedCents.value * simulatedMultiplier.value * 10000) / 10000 : null)
const liveStatus = computed(() => {
  if (!liveEnabled.value) return 'Atualização automática pausada'
  if (needsReview.value) return 'Revise a consulta para retomar'
  if (pagination.value.page > 1) return 'Atualização automática na primeira página'
  if (liveError.value) return 'Reconectando ao monitoramento'
  return 'Logs a cada 10 s · Totais a cada 30 s'
})
const selectedDetails = computed(() => {
  const row = selectedLog.value
  if (!row) return []
  return [
    { label: 'Requisição', value: requestReference(row) },
    { label: 'Figurinha', value: row.feature === 'whatsapp_stickers' && (row.operation === 'sticker_creation_audio' ? 'Com áudio' : 'Sem áudio') },
    { label: 'Operação', value: row.provider === 'elevenlabs' ? elevenlabsOperations[row.operation] || row.operation : row.operation !== requestReference(row) && row.operation },
    { label: 'ID do registro', value: row._id !== requestReference(row) && row._id },
    { label: 'Origem', value: sourceName(row.source) },
    { label: 'Conta ou projeto', value: subject(row) },
    { label: 'Titular / cliente', value: row.clientName || row.clientId },
    { label: 'Quem solicitou', value: row.actorName || row.actorId },
    { label: 'ID da licença', value: row.licenseId },
    { label: 'ID do projeto', value: row.projectId },
    { label: 'Provedor', value: providerName(row.provider) },
    { label: 'Requisição no provedor', value: row.providerRequestId },
    { label: 'Resposta no provedor', value: row.providerResponseId },
    { label: 'Geração no provedor', value: row.providerJobId },
    { label: 'Modelo', value: row.model },
    { label: 'Recurso', value: featureLabels[row.feature] || row.feature },
    { label: 'Solicitada em', value: formatEvent(row.submittedAt || row.createdAt) },
    { label: 'Finalizada em', value: row.settledAt && formatEvent(row.settledAt) },
    { label: 'Conciliada em', value: row.reconciledAt && formatEvent(row.reconciledAt) },
    { label: 'Cotação usada', value: typeof row.exchangeRate === 'number' && `US$ 1 = R$ ${rates.format(row.exchangeRate)}` },
    { label: 'Base do custo', value: pricingBasis[row.pricingBasis] },
    { label: 'Multiplicador aplicado', value: typeof row.billingMultiplier === 'number' && `${numbers.format(row.billingMultiplier)}×` },
    { label: 'Reserva', value: typeof row.reservedUsdCents === 'number' && money(row.reservedUsdCents) },
  ].filter(item => item.value)
})

function currentParams() {
  const { from, to, scope, projectId, productType, licenseId, clientId, model, feature, source, provider, state, requestId } = filters
  return {
    from, to, scope,
    projectId: scope === 'project' ? projectId || undefined : undefined,
    productType: scope === 'product' ? productType || undefined : undefined,
    licenseId: scope === 'product' ? licenseId?.trim() || undefined : undefined,
    clientId: supportsClientFilter.value ? clientId || undefined : undefined,
    model: model?.trim() || undefined,
    feature: feature?.trim() || undefined,
    source: source || undefined,
    provider: provider || undefined,
    state: state || undefined,
    requestId: requestId?.trim() || undefined,
  }
}

function updateLogs(result, page) {
  logs.value = result.logs.map(row => ({ ...row, rowKey: row._id || row.operation }))
  pagination.value = { page, rowsPerPage: result.limit, rowsNumber: result.total }
  if (selectedLog.value) {
    selectedLog.value = logs.value.find(row => row.rowKey === selectedLog.value.rowKey) || selectedLog.value
  }
  updatedAt.value = new Date()
  liveError.value = false
}

async function load(page = 1, applyFilters = false, background = false, rowsPerPage = pagination.value.rowsPerPage) {
  if (applyFilters || !submitted) {
    if (!filters.from || !filters.to || filters.from > filters.to) {
      error.value = 'Informe um período válido.'
      return
    }
    submitted = currentParams()
  }
  liveController?.abort()
  controller?.abort()
  const request = new AbortController()
  controller = request
  if (!background) {
    reportRevision.value++
    needsReview.value = false
    loading.value = true
    error.value = ''
  }
  try {
    if (!showLogs.value) refreshTreasury(request.signal)
    const { data } = await api.get('/aito-tokens/admin/usage', {
      ...financeHeaders(true), signal: request.signal, timeout: 12000,
      params: { ...submitted, offset: (page - 1) * rowsPerPage, limit: rowsPerPage },
    })
    if (request.signal.aborted || (background && !liveEnabled.value)) return
    const result = data.data
    summary.value = result.summary
    exchangeRate.value = result.exchangeRate
    funding.value = result.funding
    groups.value = result.groups.map((row, index) => ({ ...row, rowKey: index }))
    providerTotals.value = result.providerTotals || []
    updateLogs(result, page)
    error.value = ''
    fullUpdatedAt = Date.now()
    return true
  } catch (cause) {
    if (!request.signal.aborted) {
      const rejected = [400, 401, 403, 422].includes(cause.response?.status)
      if (rejected) needsReview.value = true
      if (background && !rejected) liveError.value = true
      else error.value = cause.response?.data?.message || 'Não foi possível consultar o consumo.'
    }
  } finally {
    if (controller === request) {
      controller = null
      loading.value = false
    }
  }
}

async function refreshTreasury(signal) {
  try {
    const { data } = await api.get('/aito-tokens/admin/treasury', { ...financeHeaders(true), timeout: 10000, signal })
    if (!signal.aborted) { treasury.value = data.data; treasuryError.value = false }
  } catch {
    if (!signal.aborted) {
      treasury.value = null
      treasuryError.value = true
    }
  }
}

async function pollLive() {
  if (!liveEnabled.value || document.hidden || pagination.value.page !== 1 || controller || liveController || !submitted || needsReview.value) return
  if (!showLogs.value || Date.now() - fullUpdatedAt >= 3 * liveRefreshMs) {
    await load(1, false, true)
    return
  }
  const request = new AbortController()
  liveController = request
  try {
    const { data } = await api.get('/aito-tokens/admin/usage/live', {
      ...financeHeaders(true), signal: request.signal, timeout: 8000, params: { ...submitted, limit: pagination.value.rowsPerPage },
    })
    if (!request.signal.aborted) updateLogs(data.data, 1)
  } catch (cause) {
    if (!request.signal.aborted) {
      if ([401, 403].includes(cause.response?.status)) {
        needsReview.value = true
        error.value = cause.response?.data?.message || 'A sessão administrativa precisa ser renovada.'
      } else {
        liveError.value = true
      }
    }
  } finally {
    if (liveController === request) liveController = null
  }
}

function setLive(value) {
  liveEnabled.value = value
  if (value) pollLive()
  else liveController?.abort()
}

async function loadOptions() {
  const result = await Promise.allSettled([
    api.get('/admin/projects', financeHeaders(true)),
    api.get('/admin/customers', financeHeaders(true)),
    api.get('/admin/users', financeHeaders(true)),
  ])
  if (result[0].status === 'fulfilled') {
    projects.value = result[0].value.data.data.map(item => ({ label: item.title, value: item._id }))
  }
  const available = result.slice(1).flatMap(item => item.status === 'fulfilled' ? item.value.data.data || [] : [])
  clients.value = [...new Map(available.map(item => [item._id, { label: [item.name, item.email].filter(Boolean).join(' · '), value: item._id }])).values()]
}

async function saveProviderBalance(row) {
  const key = providerBalanceKeys[row.provider]
  const amount = balanceValue(row)
  if (!key || savingFunding.value || fundingPasswordOpen.value || !validBalance(amount)) return
  const body = { [key]: usdCents(amount) }
  if (row.provider === 'higgsfield') {
    if (!validObservation(higgsfieldObservedAt.value)) return
    if (higgsfieldObservedAt.value) body.higgsfieldBalanceAsOf = new Date(higgsfieldObservedAt.value).toISOString()
    body.expectedHiggsfieldBalanceAsOf = row.asOf ?? null
  }
  pendingFunding = { provider: row.provider, body }
  fundingPasswordOpen.value = true
}

async function applyFunding(confirmation) {
  if (!confirmation?.confirmationToken || !pendingFunding || savingFunding.value) return
  const operation = pendingFunding
  pendingFunding = null
  savingFunding.value = operation.provider
  try {
    await api.put('/aito-tokens/admin/billing', operation.body, adminConfirmationHeaders(confirmation))
    fundingDraft[operation.provider] = undefined
    if (operation.provider === 'higgsfield') higgsfieldObservedAt.value = ''
    $q.notify({ type: 'positive', message: `Saldo de referência da ${providerName(operation.provider)} atualizado.` })
    await load(pagination.value.page)
  } catch (cause) {
    $q.notify({ type: 'negative', message: cause.response?.data?.message || 'Não foi possível atualizar o saldo de referência.' })
    if (cause.response?.status === 409) await load(pagination.value.page)
  } finally { savingFunding.value = '' }
}

watch(fundingPasswordOpen, open => { if (!open) pendingFunding = null })

async function openClientGrant(mode = 'grant') {
  const client = clients.value.find(item => item.value === filters.clientId)
  if (!client || !supportsClientFilter.value || grantLoading.value) return
  const preferredId = filters.scope === 'project' ? filters.projectId : filters.scope === 'product' ? filters.licenseId : client.value
  grant.value = client
  balanceAction.value = mode
  reclaimAll.value = false
  grantTargets.value = []
  grantTarget.value = null
  grantAmount.value = ''
  grantError.value = ''
  pendingGrant = null
  grantLoading.value = true
  grantTargetController?.abort()
  const request = new AbortController()
  grantTargetController = request
  try {
    const { data } = await api.get('/aito-tokens/admin/usage/credit-targets', {
      ...financeHeaders(true), signal: request.signal, params: { clientId: client.value },
    })
    if (request.signal.aborted) return
    grantTargets.value = Array.isArray(data.data) ? data.data : []
    grantTarget.value = grantOptions.value.find(target => target.id === preferredId) || (grantOptions.value.length === 1 ? grantOptions.value[0] : null)
  } catch (cause) {
    if (!request.signal.aborted) grantError.value = cause.response?.data?.message || 'Não foi possível consultar as carteiras do cliente.'
  } finally {
    if (grantTargetController === request) grantLoading.value = false
  }
}

function closeClientGrant() {
  grantTargetController?.abort()
  grantLoading.value = false
  grant.value = null
  pendingGrant = null
}

async function requestClientGrantConfirmation() {
  const target = grantTarget.value
  if (!grant.value || !target || !validBalanceAction.value || grantBusy.value || grantPasswordOpen.value) return
  const clientId = grant.value.value
  const destination = target.kind === 'user' ? { userId: target.id } : { clientId, [`${target.kind}Id`]: target.id }
  const amount = reclaiming.value && reclaimAll.value ? { all: true } : { usdCents: reclaiming.value ? reclaimCents.value : usdCents(grantAmount.value) }
  const signature = JSON.stringify([balanceAction.value, destination, amount])
  if (pendingGrant?.signature !== signature) {
    pendingGrant = { signature, reclaim: reclaiming.value, body: { ...destination, ...amount, requestId: crypto.randomUUID() } }
  }
  grantPasswordOpen.value = true
}

async function applyClientGrant(confirmation) {
  if (!confirmation?.confirmationToken || !pendingGrant || grantBusy.value) return
  grantBusy.value = true
  try {
    const reclaim = pendingGrant.reclaim
    await api.post('/aito-tokens/admin/' + (reclaim ? 'reclaims' : 'grants'), pendingGrant.body, adminConfirmationHeaders(confirmation))
    closeClientGrant()
    $q.notify({ type: 'positive', message: reclaim ? 'Saldo devolvido à plataforma.' : 'Saldo adicionado à carteira.' })
    await load(pagination.value.page)
  } catch (cause) {
    $q.notify({ type: 'negative', message: cause.response?.data?.message || 'Não foi possível movimentar o saldo.' })
  } finally {
    grantBusy.value = false
  }
}

function reviewReconciliation(row) {
  reconciliationCost.value = ''
  reconciliation.value = row
}

async function requestReconciliationConfirmation() {
  const value = String(reconciliationCost.value ?? '').trim()
  if (!reconciliation.value || !/^\d+(?:\.\d{1,6})?$/.test(value)) return
  const providerUsdMicros = Math.round(Number(value) * 1000000)
  if (!Number.isSafeInteger(providerUsdMicros) || providerUsdMicros > 1000000000) return
  const decision = { entryId: reconciliation.value._id, providerUsdMicros }
  verifiedDecision = decision
  reconciliationPasswordOpen.value = true
}

async function applyReconciliation(confirmation) {
  if (!confirmation?.confirmationToken || !verifiedDecision || reconciliationBusy.value) return
  reconciliationBusy.value = true
  try {
    await api.post('/aitoia/admin/reconcile', verifiedDecision, adminConfirmationHeaders(confirmation))
    reconciliation.value = null
    $q.notify({ type: 'positive', message: 'Conciliação registrada.' })
    await load(pagination.value.page)
  } catch (cause) {
    $q.notify({ type: 'negative', message: cause.response?.data?.message || 'Não foi possível concluir a conciliação.' })
  } finally {
    verifiedDecision = null
    reconciliationBusy.value = false
  }
}

onMounted(() => {
  load()
  loadOptions()
  liveTimer = window.setInterval(pollLive, liveRefreshMs)
  document.addEventListener('visibilitychange', pollLive)
})
onBeforeUnmount(() => {
  window.clearInterval(liveTimer)
  document.removeEventListener('visibilitychange', pollLive)
  controller?.abort()
  liveController?.abort()
  grantTargetController?.abort()
})
</script>

<template>
  <section class="token-usage" aria-labelledby="token-usage-title">
    <header class="token-usage__header">
      <div>
        <h3 id="token-usage-title">{{ showLogs ? 'Logs de consumo' : 'Consumo de IA' }}</h3>
        <p>Acompanhe chamadas, custos e margem por origem, cliente e provedor.</p>
      </div>
      <div class="token-usage__live">
        <q-toggle :model-value="liveEnabled" dark color="teal-4" label="Monitoramento ao vivo" @update:model-value="setLive" />
        <q-btn flat round dense color="teal-3" icon="mdi-refresh" aria-label="Atualizar consumo" :loading="loading" @click="load(pagination.page)" />
        <small class="token-usage__live-status">
          {{ liveStatus }}<template v-if="updatedAt"> · Consultado às {{ clock.format(updatedAt) }} (Brasília)</template>
        </small>
      </div>
    </header>
    <section v-if="!showLogs && treasury" class="token-usage__treasury token-usage__metrics" aria-label="Saldo geral da plataforma">
      <article class="token-usage__metric token-usage__treasury-main">
        <img src="/aitotokens.svg" alt="" width="38" height="38" />
        <h4>Capacidade livre estimada da plataforma</h4><strong>{{ money(treasury.balanceUsdCents) }}</strong>
        <small>{{ money(treasury.balanceBrlCents, reais) }}<template v-if="Number.isFinite(treasury.approximateTokens)"> · ≈ {{ numbers.format(treasury.approximateTokens) }} AitoTokens</template><template v-if="treasury.estimateModel"> · {{ treasury.estimateModel }}</template></small>
        <small v-if="treasury.providers?.some(row => !Number.isFinite(row.estimatedBalanceUsdCents))">A capacidade considera apenas os provedores com saldo estimável.</small>
        <small>{{ money(treasury.customerBalanceUsdCents) }} em carteiras · {{ money(treasury.reservedUsdCents) }} reservados</small>
        <small>{{ money(treasury.promoGrantedUsdCents) }} em promoções · {{ money(treasury.reclaimedUsdCents) }} devolvidos</small>
        <small>{{ money(treasury.welcomeGrantedUsdCents) }} em boas-vindas · {{ money(treasury.firstRechargeGrantedUsdCents) }} na primeira recarga</small>
        <small v-if="treasury.firstRechargePendingUsdCents > 0" class="text-orange-3">{{ money(treasury.firstRechargePendingUsdCents) }} em bônus de recarga aguardando lastro</small>
        <small v-if="treasury.unallocatedPaidUsdCents > 0" class="text-orange-3">{{ money(treasury.unallocatedPaidUsdCents) }} em recargas pagas sem carteira ativa</small>
      </article>
      <article v-if="treasury.adminBalanceUsdCents != null" class="token-usage__metric token-usage__metric--internal">
        <q-icon name="mdi-shield-account-outline" size="23px" />
        <h4>Saldo administrativo</h4><strong>{{ money(treasury.adminBalanceUsdCents) }}</strong>
        <small>{{ money(treasury.adminBalanceBrlCents, reais) }}<template v-if="Number.isFinite(treasury.adminApproximateTokens)"> · ≈ {{ numbers.format(treasury.adminApproximateTokens) }} AitoTokens</template></small>
        <small>Disponível para uso no AitoIA e nos estúdios.</small>
      </article>
      <article v-for="row in treasury.providers" :key="row.provider" class="token-usage__metric">
        <q-icon :name="providerIcons[row.provider]" size="23px" />
        <h4>{{ providerName(row.provider) }} · {{ row.balanceSource === 'credential_changed' ? 'referência da chave anterior' : 'última referência' }}</h4>
        <template v-if="hasRecordedBalance(row)">
          <strong>{{ money(row.balanceUsdCents, balanceDollars) }}</strong>
          <small>{{ formatEvent(row.asOf) }} (Brasília)</small>
          <small v-if="Number.isFinite(row.estimatedBalanceUsdCents)">Estimativa local de {{ money(row.estimatedBalanceUsdCents, balanceDollars) }}<template v-if="Number.isFinite(row.estimatedBalanceBrlCents)"> · {{ money(row.estimatedBalanceBrlCents, reais) }}</template></small>
          <small v-else>Estimativa local indisponível.</small>
          <small v-if="Number.isFinite(row.estimatedBalanceUsdCents) && Number.isFinite(row.coveredAitoTokens)">Capacidade estimada de {{ numbers.format(row.coveredAitoTokens) }} AitoTokens</small>
          <small v-if="row.provider === 'openai' && Number.isFinite(row.approximateTokens)">≈ {{ numbers.format(row.approximateTokens) }} tokens OpenAI de saída</small>
        </template>
        <small v-else>Sem referência confirmada.</small>
      </article>
    </section>
    <q-banner v-else-if="!showLogs && treasuryError" rounded class="bg-yellow-10 text-white" role="status">O saldo geral está indisponível. Atualize para tentar novamente.</q-banner>
    <q-expansion-item v-if="!showLogs" class="token-usage__box q-mb-md" icon="mdi-gift-outline" label="Logs de benefícios AitoTokens"
      caption="Créditos promocionais efetivamente recebidos" @show="loadPromotions()">
      <div class="row items-center justify-between q-mb-sm">
        <span>{{ numbers.format(promotionLog.total) }} benefícios registrados</span>
        <q-btn flat dense round icon="mdi-refresh" aria-label="Atualizar benefícios" :loading="promotionLoading" @click="loadPromotions(promotionOffset)" />
      </div>
      <p v-if="promotionError" role="alert">{{ promotionError }}</p>
      <q-table flat dense :rows="promotionLog.rows" :columns="promotionColumns" row-key="id" :loading="promotionLoading"
        :pagination="{ rowsPerPage: 0 }" hide-bottom no-data-label="Nenhum benefício registrado." wrap-cells />
      <div class="row items-center justify-end q-mt-sm">
        <q-btn flat no-caps label="Anterior" :disable="!promotionOffset || promotionLoading" @click="loadPromotions(Math.max(0, promotionOffset - promotionLog.limit))" />
        <q-btn flat no-caps label="Próxima" :disable="promotionOffset + promotionLog.limit >= promotionLog.total || promotionLoading" @click="loadPromotions(promotionOffset + promotionLog.limit)" />
      </div>
    </q-expansion-item>
    <section v-if="!showLogs && funding" class="token-usage__box token-usage__funding" aria-labelledby="token-forecast-title">
      <div class="token-usage__provider-head">
        <div>
          <h4 id="token-forecast-title">Caixa dos provedores</h4>
          <p>Informe o saldo que você consultou no provedor. O painel desconta dessa referência o consumo liquidado pela Aito. Usos por fora da Aito, recargas e estornos no provedor podem alterar o saldo real.</p>
        </div>
      </div>
      <div class="token-usage__funding-grid">
        <q-form v-for="row in providerBalances" :key="row.provider" class="token-usage__funding-provider" @submit.prevent="saveProviderBalance(row)">
          <header class="token-usage__provider-head">
            <h4><q-icon :name="providerIcons[row.provider]" color="teal-3" size="20px" /> {{ providerName(row.provider) }}</h4>
            <div class="token-usage__tariffs">
              <q-badge v-if="alertLimitReached(row)" outline color="amber-4" label="Saldo baixo" />
              <template v-if="row.provider === 'openai'">
                <q-badge outline color="teal-3" :label="`AitoIA web ${numbers.format(row.multiplier ?? funding.multiplier)}×`" />
                <q-badge v-if="Number.isFinite(funding.codexMultiplier)" outline color="teal-3" :label="`Codex ${numbers.format(funding.codexMultiplier)}×`" />
              </template>
              <q-badge v-else outline color="teal-3" :label="`${numbers.format(row.multiplier ?? funding.multiplier)}× sobre o custo`" />
            </div>
          </header>
          <dl class="token-usage__amounts">
            <div><dt>{{ row.balanceSource === 'credential_changed' ? 'Último saldo da chave anterior' : 'Último saldo informado' }}</dt><dd>{{ hasRecordedBalance(row) ? money(row.balanceUsdCents, balanceDollars) : 'Sem referência' }}</dd>
              <small v-if="hasRecordedBalance(row)">{{ formatEvent(row.asOf) }} (Brasília)</small></div>
            <div v-if="row.provider === 'higgsfield' || Number.isFinite(row.localSpendSinceReferenceUsdCents)"><dt>{{ row.unpricedLocalCount > 0 ? 'Consumo com custo conhecido após a referência' : 'Consumo local após a referência' }}</dt><dd>{{ hasReference(row) ? money(row.localSpendSinceReferenceUsdCents) : '—' }}</dd></div>
            <div><dt>Saldo estimado pela Aito</dt><dd>{{ hasReference(row) && Number.isFinite(row.estimatedBalanceUsdCents) ? money(row.estimatedBalanceUsdCents, balanceDollars) : 'Indisponível' }}</dd></div>
            <div v-if="row.alertThresholdUsdCents != null"><dt>Limite de alerta</dt><dd>{{ money(row.alertThresholdUsdCents, balanceDollars) }}</dd></div>
          </dl>
          <small v-if="row.balanceSource === 'credential_changed'" class="text-amber-3">A chave de {{ providerName(row.provider) }} mudou. Confira o saldo da organização no console e registre uma nova referência.</small>
          <small v-if="row.unpricedLocalCount > 0" class="text-amber-3">{{ numbers.format(row.unpricedLocalCount) }} {{ row.unpricedLocalCount === 1 ? 'operação sem custo conhecido' : 'operações sem custo conhecido' }} após a referência. Consulte o saldo do provedor e registre uma nova referência para retomar a estimativa.</small>
          <small v-if="row.crossingReferenceCount > 0">{{ money(row.crossingReferenceUsdCents) }} correspondem a pedidos enviados antes da referência e liquidados depois. A estimativa desconta esse valor por precaução. Confira no extrato se ele já estava incluído no saldo informado.</small>
          <div v-if="hasReference(row) && (row.prepaidReservedCount > 0 || row.prepaidSettledCount > 0)" class="token-usage__reconciled">
            <strong>Pedidos já concluídos quando o saldo foi consultado</strong>
            <span v-if="row.prepaidReservedCount > 0">{{ numbers.format(row.prepaidReservedCount) }} {{ row.prepaidReservedCount === 1 ? 'pedido com reserva em aberto' : 'pedidos com reserva em aberto' }} na Aito.</span>
            <dl class="token-usage__amounts">
              <div v-if="row.adminPrepaidReservedUsdCents > 0"><dt>Reserva administrativa</dt><dd>{{ money(row.adminPrepaidReservedUsdCents) }}</dd></div>
              <div v-if="row.customerPrepaidReservedUsdCents > 0"><dt>Reserva de clientes</dt><dd>{{ money(row.customerPrepaidReservedUsdCents) }}</dd></div>
              <div v-if="row.prepaidSettledCount > 0"><dt>Liquidação local posterior ({{ numbers.format(row.prepaidSettledCount) }} {{ row.prepaidSettledCount === 1 ? 'pedido' : 'pedidos' }})</dt><dd>{{ money(row.prepaidSettledSinceReferenceUsdCents) }}</dd></div>
            </dl>
            <small>O saldo observado já refletia esses pedidos. A estimativa evita um segundo desconto.<template v-if="row.prepaidReservedCount > 0"> As reservas mostram o limite previsto pela Aito.</template></small>
          </div>
          <dl class="token-usage__amounts">
            <div><dt>Capacidade estimada</dt><dd>{{ hasReference(row) && Number.isFinite(row.estimatedBalanceUsdCents) && Number.isFinite(row.coveredAitoTokens) ? numbers.format(row.coveredAitoTokens) + ' AitoTokens' : 'Indisponível' }}</dd></div>
            <div v-if="row.adminReservedUsdCents > 0"><dt>Reserva administrativa</dt><dd>{{ money(row.adminReservedUsdCents) }}</dd></div>
            <div v-if="row.customerReservedUsdCents > 0"><dt>Reserva de clientes no provedor</dt><dd>{{ money(row.customerReservedUsdCents) }}</dd></div>
            <div v-if="(row.customerReservedUsdCents > 0 || row.adminReservedUsdCents > 0) && Number.isFinite(row.uncommittedUsdCents)"><dt>Saldo estimado após reservas</dt><dd>{{ money(row.uncommittedUsdCents) }}</dd></div>
            <div v-if="row.projectedCostUsdCents != null"><dt>Custo projetado para cobrir as carteiras</dt><dd>{{ money(row.projectedCostUsdCents) }}</dd></div>
            <div v-if="hasReference(row) && row.topUpUsdCents != null"><dt>Recarga sugerida</dt><dd>{{ money(row.topUpUsdCents, balanceDollars) }}</dd></div>
          </dl>
          <small v-if="row.provider === 'openai' && Number.isFinite(row.capacityMultiplier)">AitoIA web e Codex consomem do mesmo saldo OpenAI, com tarifas próprias. A estimativa de capacidade usa a menor tarifa ({{ numbers.format(row.capacityMultiplier) }}×).</small>
          <a v-if="row.provider === 'higgsfield'" href="https://open.higgsfield.ai/billing" target="_blank" rel="noopener noreferrer" class="token-usage__billing-link">Consultar saldo na Higgsfield <q-icon name="mdi-open-in-new" /></a>
          <AdminHiggsfieldUsageCheck v-if="row.provider === 'higgsfield' && hasReference(row)" :key="`${row.asOf}-${reportRevision}`" />
          <q-input :model-value="balanceValue(row)" dark outlined dense label="Novo saldo observado no provedor" prefix="US$"
            inputmode="decimal" placeholder="0,00" required :disable="Boolean(savingFunding)"
            :rules="[value => validBalance(value) || 'Informe o saldo em dólares, com até duas casas decimais.']" lazy-rules hide-bottom-space
            @update:model-value="fundingDraft[row.provider] = $event ?? ''" />
          <q-input v-if="row.provider === 'higgsfield'" v-model="higgsfieldObservedAt" dark outlined dense stack-label type="datetime-local" step="1"
            label="Data e hora da consulta" :hint="`Horário de ${deviceTimeZone}. Em branco, usa a hora do servidor ao registrar.`"
            :rules="[value => validObservation(value) || 'A consulta deve ter ocorrido até agora.']" :disable="Boolean(savingFunding)" />
          <q-btn outline no-caps color="teal-3" type="submit" icon="mdi-content-save-outline" label="Registrar saldo observado"
            :loading="savingFunding === row.provider" :disable="Boolean(savingFunding) || !validBalance(balanceValue(row))" />
        </q-form>
      </div>
      <dl class="token-usage__forecast">
        <div v-for="item in coverageMetrics" :key="item.label">
          <dt>{{ item.label }}</dt>
          <dd>{{ money(item.value) }}</dd>
          <dd v-if="typeof item.value === 'number' && exchangeRate?.rate" class="token-usage__conversion">{{ money(item.value * exchangeRate.rate, reais) }}</dd>
        </div>
      </dl>
      <p class="token-usage__note">Os saldos dos provedores ficam em contas separadas e os clientes usam a mesma carteira AitoTokens. {{ funding.splitBasis === 'historical' ? 'A projeção por provedor usa a proporção de custos do período filtrado.' : 'A projeção por provedor aparece na consulta geral quando há histórico de custos.' }}</p>
      <details>
        <summary>Simular uma cobrança</summary>
        <div class="token-usage__reserve-input">
          <q-select v-model="simulatedTariff" :options="simulationOptions" label="Tarifa" emit-value map-options dark outlined dense />
          <q-input v-model="simulatedCost" dark outlined dense label="Custo do provedor" prefix="US$" type="number" min="0" max="10000" step="0.01" />
          <p v-if="simulatedCharge != null">Débito AitoTokens <strong>{{ money(simulatedCharge) }}</strong> · Margem bruta <strong>{{ money(simulatedCharge - simulatedCents) }}</strong></p>
          <p v-else>Tarifa indisponível.</p>
        </div>
      </details>
    </section>
    <q-form class="token-usage__filters" @submit.prevent="load(1, true)">
      <q-input v-model="filters.from" dark outlined dense stack-label label="De" type="date" required />
      <q-input v-model="filters.to" dark outlined dense stack-label label="Até" type="date" required />
      <q-select v-model="filters.source" dark outlined dense emit-value map-options clearable :options="sourceOptions" label="Origem do uso" />
      <q-select v-model="filters.provider" dark outlined dense emit-value map-options clearable :options="providerOptions" label="Provedor" />
      <q-select v-model="filters.state" dark outlined dense emit-value map-options clearable :options="stateOptions" label="Estado da chamada" />
      <q-select v-model="filters.scope" dark outlined dense emit-value map-options :options="scopes" label="Tipo de carteira" />
      <q-select v-if="filters.scope === 'project'" v-model="filters.projectId" dark outlined dense emit-value map-options clearable :options="projects" label="Projeto" />
      <q-select v-if="filters.scope === 'product'" v-model="filters.productType" dark outlined dense emit-value map-options clearable :options="products" label="Produto" />
      <q-input v-if="filters.scope === 'product'" v-model.trim="filters.licenseId" dark outlined dense clearable label="ID da licença" />
      <q-select v-if="supportsClientFilter" v-model="filters.clientId" dark outlined dense emit-value map-options clearable :options="clients" label="Cliente" />
      <q-input v-model.trim="filters.model" dark outlined dense clearable label="Modelo exato" />
      <q-input v-model.trim="filters.feature" dark outlined dense clearable label="Recurso" />
      <q-input v-model.trim="filters.requestId" dark outlined dense clearable maxlength="160" label="ID da requisição ou do provedor" />
      <q-btn unelevated no-caps type="submit" color="teal-7" icon="mdi-filter-variant" label="Aplicar filtros" :loading="loading" />
      <q-btn outline no-caps type="button" color="teal-3" icon="mdi-wallet-plus-outline" label="Adicionar saldo"
        :disable="!filters.clientId || !supportsClientFilter" @click="openClientGrant()" />
      <q-btn outline no-caps type="button" color="amber-4" icon="mdi-cash-refund" label="Devolver saldo"
        :disable="!filters.clientId || !supportsClientFilter" @click="openClientGrant('reclaim')" />
    </q-form>
    <q-banner v-if="error" rounded class="bg-red-10 text-white" role="alert">{{ error }}</q-banner>
    <template v-if="summary && !showLogs">
      <div class="token-usage__metrics">
        <article v-for="metric in metrics" :key="metric.label" class="token-usage__metric" :class="{ 'token-usage__metric--internal': metric.internal }">
          <q-icon :name="metric.icon" size="22px" aria-hidden="true" />
          <span>{{ metric.label }}</span>
          <strong>{{ money(metric.usd) }}</strong>
          <small>{{ money(metric.brl, reais) }}</small>
        </article>
      </div>
      <div v-if="providerShare !== null" class="token-usage__split">
        <div class="token-usage__split-track" aria-hidden="true"><span :style="{ width: providerShare + '%' }"></span></div>
        <div class="token-usage__split-labels"><span>Provedores {{ numbers.format(Math.round(providerShare)) }}%</span><span>Margem bruta {{ numbers.format(100 - Math.round(providerShare)) }}%</span></div>
      </div>
      <section v-if="providerTotals.length" class="token-usage__providers" aria-label="Consumo por provedor">
        <article v-for="row in providerTotals" :key="row.provider" class="token-usage__metric">
          <div class="token-usage__provider-head">
            <h4>{{ providerName(row.provider) }}</h4>
            <q-badge outline :color="row.provider === 'higgsfield' ? 'amber-4' : 'teal-3'" :label="`${numbers.format(row.requests || 0)} chamadas`" />
          </div>
          <dl class="token-usage__amounts">
            <div v-for="column in costColumns" :key="column.name">
              <dt>{{ column.label }}</dt>
              <dd>{{ money(row[column.field]) }}</dd>
              <dd>{{ money(row[column.brlField], reais) }}</dd>
            </div>
            <div v-if="row.internalProviderUsdCents > 0"><dt>Custo administrativo</dt><dd>{{ money(row.internalProviderUsdCents) }}</dd><dd>{{ money(row.internalProviderBrlCents, reais) }}</dd></div>
          </dl>
          <small v-if="row.provider === 'openai'">{{ numbers.format(row.inputTokens || 0) }} tokens de entrada · {{ numbers.format(row.outputTokens || 0) }} de saída · {{ numbers.format(row.cachedTokens || 0) }} de entrada em cache</small>
          <small v-if="row.provider === 'higgsfield'">{{ numbers.format(row.videoRequests || 0) }} gerações de vídeo · {{ numbers.format(row.videoSeconds || 0) }} segundos de vídeo</small>
        </article>
      </section>
      <p v-if="summary.estimatedRequests" class="token-usage__note">{{ numbers.format(summary.estimatedRequests) }} chamadas têm custo ou conversão em reais estimados.</p>
    </template>
    <template v-else-if="summary">
      <q-table v-model:pagination="pagination" flat bordered dark wrap-cells row-key="rowKey" :rows="logs" :columns="logColumns"
        :rows-per-page-options="[10, 25, 50, 100]" :loading="loading" class="token-usage__table" title="Logs por requisição"
        no-data-label="Nenhuma chamada encontrada." rows-per-page-label="Registros por página"
        @request="load($event.pagination.page, false, false, $event.pagination.rowsPerPage)"
      >
        <template #body-cell-source="props">
          <q-td :props="props"><q-badge v-if="adminUsage(props.row)" color="amber-4" text-color="dark" class="token-usage__admin-badge"><q-icon name="mdi-shield-account-outline" size="15px" /> Uso administrativo</q-badge><span v-else>{{ props.value }}</span></q-td>
        </template>
        <template #body-cell-state="props">
          <q-td :props="props"><q-badge outline :color="stateColors[props.row.state] || 'grey-4'" :label="props.value" /></q-td>
        </template>
        <template v-for="column in costColumns" :key="column.name" v-slot:[`body-cell-${column.name}`]="props">
          <q-td :props="props">
            <span class="token-usage__usd">{{ props.row.state === 'applied' ? money(props.value) : '—' }}</span>
            <small v-if="props.row.state === 'applied'" class="token-usage__brl">{{ money(props.row[column.brlField], reais) }}</small>
            <small v-if="column.name === 'billed' && props.row.estimatedAitoTokens != null" class="token-usage__brl">
              ≈ {{ numbers.format(props.row.estimatedAitoTokens) }} AitoTokens
            </small>
          </q-td>
        </template>
        <template #body-cell-details="props">
          <q-td :props="props">
            <q-btn flat dense no-caps color="teal-3" icon="mdi-text-box-search-outline" label="Abrir" @click="selectedLog = props.row" />
            <q-btn v-if="props.row.state === 'reconciliation'" flat dense no-caps color="amber-4" label="Conciliar" @click="reviewReconciliation(props.row)" />
          </q-td>
        </template>
      </q-table>
      <q-table flat bordered dark wrap-cells row-key="rowKey" :rows="groups" :columns="groupColumns"
        :rows-per-page-options="[10, 25, 50]" class="token-usage__table" title="Maiores custos por origem e modelo" no-data-label="Nenhum consumo no período."
      >
        <template v-for="column in costColumns" :key="column.name" v-slot:[`body-cell-${column.name}`]="props">
          <q-td :props="props">
            <span class="token-usage__usd">{{ money(props.value) }}</span>
            <small class="token-usage__brl">{{ money(props.row[column.brlField], reais) }}</small>
          </q-td>
        </template>
      </q-table>
    </template>
    <q-linear-progress v-else-if="loading" indeterminate color="teal-4" aria-label="Carregando consumo" />
    <q-dialog :model-value="Boolean(grant)" :persistent="grantBusy || grantPasswordOpen" @update:model-value="!$event && closeClientGrant()">
      <q-card v-if="grant" dark class="token-usage__grant">
        <q-form @submit.prevent="requestClientGrantConfirmation">
          <q-card-section class="token-usage__grant-fields">
            <h4>{{ reclaiming ? 'Devolver saldo à plataforma' : 'Adicionar saldo AitoTokens' }}</h4>
            <p>{{ grant.label }}</p>
            <q-banner v-if="grantError" rounded class="bg-red-10 text-white" role="alert">{{ grantError }}</q-banner>
            <q-select v-model="grantTarget" dark outlined :options="grantOptions" option-label="displayLabel" :label="reclaiming ? 'Carteira de origem' : 'Carteira de destino'"
              :loading="grantLoading" :disable="grantLoading || grantBusy || grantPasswordOpen" :rules="[value => !!value || 'Selecione a carteira.']">
              <template #no-option><q-item><q-item-section>Nenhuma carteira disponível para este cliente.</q-item-section></q-item></template>
            </q-select>
            <q-toggle v-if="reclaiming" v-model="reclaimAll" dark color="amber-6" label="Devolver todo o saldo disponível" :disable="grantBusy || grantPasswordOpen" />
            <q-input v-if="reclaiming && !reclaimAll" v-model="grantAmount" dark outlined label="Saldo a devolver" prefix="US$" inputmode="decimal"
              :disable="grantBusy || grantPasswordOpen" :rules="[() => validBalanceAction || 'Informe um valor dentro do saldo disponível.']" />
            <q-input v-else-if="!reclaiming" v-model="grantAmount" dark outlined label="Saldo a adicionar" prefix="US$" type="number" inputmode="decimal"
              min="0.01" max="1000" step="0.01" required :disable="grantBusy || grantPasswordOpen"
              :rules="[value => validGrantAmount(value) || 'Informe um valor entre US$ 0,01 e US$ 1.000.']" />
          </q-card-section>
          <q-card-actions align="right">
            <q-btn flat no-caps label="Cancelar" v-close-popup :disable="grantBusy || grantPasswordOpen" />
            <q-btn unelevated no-caps color="teal-7" type="submit" label="Continuar" :loading="grantBusy" :disable="!validBalanceAction || grantPasswordOpen" />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
    <AdminPasswordDialog v-model="grantPasswordOpen" @verified="applyClientGrant" />
    <q-dialog :model-value="Boolean(selectedLog)" @update:model-value="!$event && (selectedLog = null)">
      <q-card v-if="selectedLog" dark class="token-usage__details">
        <q-card-section class="token-usage__header">
          <div>
            <h4>Detalhes da requisição</h4>
            <q-badge v-if="adminUsage(selectedLog)" color="amber-4" text-color="dark" class="token-usage__admin-badge q-mr-xs"><q-icon name="mdi-shield-account-outline" size="15px" /> Uso administrativo</q-badge>
            <q-badge outline :color="stateColors[selectedLog.state] || 'grey-4'" :label="logStates[selectedLog.state] || selectedLog.state" />
          </div>
          <q-btn flat round dense icon="mdi-close" aria-label="Fechar detalhes" v-close-popup />
        </q-card-section>
        <q-card-section>
          <dl class="token-usage__metadata">
            <div v-for="item in selectedDetails" :key="item.label"><dt>{{ item.label }}</dt><dd>{{ item.value }}</dd></div>
            <template v-if="selectedLog.inputTokens || selectedLog.outputTokens">
              <div><dt>Tokens de entrada</dt><dd>{{ numbers.format(selectedLog.inputTokens || 0) }}</dd></div>
              <div><dt>Tokens de saída</dt><dd>{{ numbers.format(selectedLog.outputTokens || 0) }}</dd></div>
              <div><dt>Tokens de entrada em cache</dt><dd>{{ numbers.format(selectedLog.cachedTokens || 0) }}</dd></div>
            </template>
            <div v-if="selectedLog.quantity != null"><dt>Uso do provedor</dt><dd>{{ formatProviderUsage(selectedLog) }}</dd></div>
            <div v-if="selectedLog.billedAitoTokens != null">
              <dt>AitoTokens cobrados</dt><dd>{{ numbers.format(selectedLog.billedAitoTokens) }}</dd>
            </div>
            <div v-else-if="selectedLog.estimatedAitoTokens != null">
              <dt>AitoTokens consumidos</dt><dd>≈ {{ numbers.format(selectedLog.estimatedAitoTokens) }}</dd>
            </div>
          </dl>
          <dl v-if="selectedLog.state === 'applied'" class="token-usage__amounts">
            <div v-for="column in costColumns" :key="column.name">
              <dt>{{ column.label }}</dt>
              <dd>{{ money(selectedLog[column.field]) }}</dd>
              <dd>{{ money(selectedLog[column.brlField], reais) }}</dd>
            </div>
          </dl>
          <p v-if="selectedLog.providerCostEstimated" class="token-usage__note">Custo do provedor estimado.</p>
          <p v-if="selectedLog.fxEstimated" class="token-usage__note">Conversão para reais estimada pela cotação atual.</p>
        </q-card-section>
      </q-card>
    </q-dialog>
    <q-dialog :model-value="Boolean(reconciliation)" :persistent="reconciliationBusy" @update:model-value="!$event && (reconciliation = null)">
      <q-card dark class="token-usage__reconciliation">
        <q-form @submit.prevent="requestReconciliationConfirmation">
          <q-card-section>
            <h4>Conciliar reserva AitoIA</h4>
            <p>Reserva de {{ money(reconciliation?.reservedUsdCents) }}. Informe o custo confirmado com {{ providerName(reconciliation?.provider) }}. Use zero se o provedor confirmou que a chamada foi gratuita.</p>
            <q-input v-model="reconciliationCost" dark outlined label="Custo confirmado pelo provedor" prefix="US$" type="number" min="0" max="1000" step="0.000001" required />
          </q-card-section>
          <q-card-actions align="right">
            <q-btn flat no-caps label="Cancelar" v-close-popup :disable="reconciliationBusy" />
            <q-btn unelevated no-caps color="teal-7" type="submit" label="Continuar" :loading="reconciliationBusy" />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
    <AdminPasswordDialog v-model="reconciliationPasswordOpen" @verified="applyReconciliation" />
    <AdminPasswordDialog v-model="fundingPasswordOpen" @verified="applyFunding">
      <p v-if="pendingFunding">Registrar <strong>{{ money(pendingFunding.body[providerBalanceKeys[pendingFunding.provider]], balanceDollars) }}</strong>
        como referência de {{ providerName(pendingFunding.provider) }}<template v-if="pendingFunding.body.higgsfieldBalanceAsOf"> em {{ formatEvent(pendingFunding.body.higgsfieldBalanceAsOf) }} (Brasília)</template>.</p>
    </AdminPasswordDialog>
  </section>
</template>

<style scoped>
.token-usage { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
.token-usage__header, .token-usage__provider-head { display: flex; align-items: start; justify-content: space-between; flex-wrap: wrap; gap: .65rem 1rem; }
.token-usage__live { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 0 .4rem; }
.token-usage__live-status { flex-basis: 100%; text-align: right; color: #c2d9d3; }
.token-usage__reconciliation, .token-usage__grant { width: min(31rem, 94vw); }
.token-usage__grant { border: 1px solid #345857; background: #0c2022; }
.token-usage__grant-fields { display: grid; gap: .55rem; }
.token-usage__treasury { grid-template-columns: repeat(auto-fit, minmax(min(230px, 100%), 1fr)); margin: 0 0 1rem; }
.token-usage__treasury .token-usage__metric { align-content: start; }
.token-usage__treasury h4 { margin: 0; font-size: .9rem; line-height: 1.4; }
.token-usage__treasury .token-usage__treasury-main { border-color: #b48d4c; background: radial-gradient(ellipse at top right, #49391a, #192727 75%); }
.token-usage__details { width: min(48rem, 94vw); max-width: 94vw; border: 1px solid #345857; background: #0c2022; }
.token-usage h3, .token-usage h4 { margin: 0; color: #edfff8; font-weight: 700; line-height: 1.3; }
.token-usage__details h4 { margin-bottom: .45rem; }
.token-usage h3 { font-size: 1.3rem; }
.token-usage h4 { font-size: 1.1rem; }
.token-usage p { margin: .4rem 0; color: #c2d9d3; }
.token-usage__filters, .token-usage__metrics, .token-usage__forecast { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 175px), 1fr)); gap: .7rem; }
.token-usage__providers { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr)); gap: .7rem; }
.token-usage__metric, .token-usage__box, .token-usage__table { border: 1px solid #345857; background: #0c2022; }
.token-usage__table { max-width: 100%; }
.token-usage__admin-badge { gap: .3rem; padding: .3rem .45rem; font-weight: 730; }
.token-usage__metric--internal { border-color: #735b31; }
.token-usage__metric--internal > .q-icon { color: #ffcf78; }
.token-usage__metric, .token-usage__box { border-radius: .8rem; padding: 1rem; }
.token-usage__metric { display: grid; gap: .32rem; align-content: start; }
.token-usage__metric strong { overflow-wrap: anywhere; }
.token-usage__metric .q-icon { color: #91f4d6; }
.token-usage__metric span, .token-usage__forecast dt { color: #c2d9d3; }
.token-usage__metric strong, .token-usage__forecast dd { color: #edfff8; font-weight: 700; }
.token-usage__metric strong { font-size: clamp(1.13rem, 2.5vw, 1.6rem); }
.token-usage__metric small, .token-usage__note { color: #c2d9d3; font-size: .85rem; }
.token-usage__amounts, .token-usage__metadata { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 125px), 1fr)); gap: .65rem; margin: .55rem 0; }
.token-usage__metadata { grid-template-columns: repeat(auto-fit, minmax(min(100%, 175px), 1fr)); margin: 0 0 1rem; }
.token-usage__amounts div, .token-usage__metadata div { min-width: 0; }
.token-usage__amounts dt, .token-usage__metadata dt { color: #c2d9d3; font-size: .8rem; }
.token-usage__amounts dd, .token-usage__metadata dd { margin: 0; overflow-wrap: anywhere; color: #edfff8; font-variant-numeric: tabular-nums; }
.token-usage__amounts dd:first-of-type { font-weight: 700; }
.token-usage__amounts dd + dd, .token-usage__brl { color: #c2d9d3; }
.token-usage__usd, .token-usage__brl { display: block; white-space: nowrap; font-variant-numeric: tabular-nums; }
.token-usage__split-track { height: .65rem; overflow: hidden; border-radius: .5rem; background: #e0ba62; }
.token-usage__split-track span { display: block; height: 100%; background: #65cdb0; }
.token-usage__split-labels { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .3rem .7rem; margin-top: .3rem; color: #c2d9d3; font-size: .85rem; }
.token-usage__reserve-input { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem; }
.token-usage__funding, .token-usage__funding-grid, .token-usage__funding-provider { display: grid; gap: .8rem; }
.token-usage__funding-grid { grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr)); align-items: start; }
.token-usage__funding-provider { padding: .85rem; border: 1px solid #345857; border-radius: .6rem; }
.token-usage__tariffs { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: .3rem; }
.token-usage__funding-provider > .q-btn { justify-self: start; }
.token-usage__billing-link { justify-self: start; color: #91f4d6; text-underline-offset: .2em; }
.token-usage__funding-provider .token-usage__amounts { margin: 0; }
.token-usage__reconciled { display: grid; gap: .45rem; padding: .7rem; background: #16302e; border-radius: .4rem; }
.token-usage__forecast { margin: .1rem 0; }
.token-usage__forecast dd { margin: .15rem 0 0; font-size: 1.18rem; }
.token-usage__forecast .token-usage__conversion { font-size: .8rem; font-weight: 400; color: #c2d9d3; }
.token-usage details { border-top: 1px solid #345857; padding-block: .65rem; }
.token-usage summary { cursor: pointer; color: #91f4d6; font-weight: 700; }
.token-usage details .token-usage__reserve-input { margin-top: .65rem; }
@media (max-width: 560px) {
  .token-usage__metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .token-usage__metric { padding: .7rem; }
  .token-usage__live { justify-content: flex-start; }
  .token-usage__live-status { text-align: left; }
}
</style>
