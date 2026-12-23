<script setup>
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AitoGenerationIndicator from 'components/AitoGenerationIndicator.vue'
import AitoAboutLink from 'components/AitoAboutLink.vue'
import { QDialog, useQuasar } from 'quasar'
import { api as publicApi } from 'boot/axios'
import AitoIAModeSwitch from 'components/AitoIAModeSwitch.vue'
import AitoStudioProjectPicker from 'components/AitoStudioProjectPicker.vue'
import AitoIAThemeToggle from 'components/AitoIAThemeToggle.vue'
import { vStudioMenuSwipe } from 'src/directives/studioMenuSwipe'
import AitoComponentPrompt from 'components/AitoComponentPrompt.vue'
import AitoMarketingStyles from 'components/AitoMarketingStyles.vue'
import AitoMarketingReferences from 'components/AitoMarketingReferences.vue'
import AitoMarketingComposerLauncher from 'components/AitoMarketingComposerLauncher.vue'
import { libraryReferenceType, libraryReferenceMetadata, loadLibraryReference } from 'src/services/aitoiaLibraryReference'
import { aitoTokenCost, aitoTokens, usd, useAitoIA } from 'src/composables/useAitoIA'
import { useAitoIATheme } from 'src/composables/useAitoIATheme'
import { useAitoStudioProjects } from 'src/composables/useAitoStudioProjects'
import { useAitoWorkGuard } from 'src/composables/useAitoWorkGuard'
import { downloadAitoIAFile } from 'src/services/aitoiaArchive'
import { checkImageReference, putImageReference } from 'src/services/aitoiaVideoRemote'
import { setMarketingJobStatus } from 'src/services/aitoiaGenerationActivity'
import { accessMarketingKit, exportMarketingImage, loadMarketingReferenceUrl, marketingFormats, prepareMarketingReference, readMarketingImage } from 'src/services/aitoiaMarketingLocal'
import { exportMarketingProject, readStudioProject } from 'src/services/aitoiaStudioArchive'
import { componentTitleFromFilename, filesForComponent, hasComponentMention, normalizeComponent, MAX_COMPONENT_FILES } from 'src/services/aitoiaComponentReferences'
import { soundComponentType } from 'src/services/aitoiaStudioAudio'
import { visualComponentFile } from 'src/services/aitoiaComponentMedia'
import { confirmStudioRemoval } from 'src/services/aitoiaStudioConfirm'
import { marketingImageModelOptions, resolveMarketingModel } from 'src/services/aitoiaMarketingModels'
import { studioPromptLength, studioPromptRequest } from 'src/services/aitoiaStudioPrompt'
import { marketingCustomTypes, marketingComponentGroups, marketingComponentType, isMarketingProjectComponent } from 'src/services/aitoiaMarketingComponents'
import 'src/css/aitoia-theme.css'

const AuthDialog = defineAsyncComponent(() => import('components/AuthDialog.vue'))
const AitoIAWallet = defineAsyncComponent(() => import('components/AitoIAWallet.vue'))
const AitoStudioTools = defineAsyncComponent(() => import('components/AitoStudioTools.vue'))
const AitoStudioComponentsPanel = defineAsyncComponent(() => import('components/AitoStudioComponentsPanel.vue'))
const AitoImageCropper = defineAsyncComponent(() => import('components/AitoImageCropper.vue'))
const route = useRoute()
const router = useRouter()
const toolsActive = computed(() => route.query.tab === 'ferramentas')
const toolsVisited = ref(false)
const toolsBusy = ref(false)
watch(toolsActive, open => { if (open) toolsVisited.value = true }, { immediate: true })
const $q = useQuasar()
const { isDark } = useAitoIATheme()
const drawerBreakpoint = 900
const drawerOpen = ref(false)
let drawerAutoOpenTimer
watch(drawerOpen, () => clearTimeout(drawerAutoOpenTimer))
const drawerButton = ref(null)
const drawerCloseButton = ref(null)
const mobileDrawer = computed(() => $q.screen.width > 0 && $q.screen.width <= drawerBreakpoint)
const drawerWidth = computed(() => mobileDrawer.value ? Math.min(320, Math.round($q.screen.width * .9)) : 304)
const wallet = useAitoIA({ chatHistory: false, allowAdmin: true })
const { accountId, signedIn, adminMode, status, walletId, models } = wallet
const catalog = ref(null)
const catalogLoading = ref(false)
const catalogError = ref(false)
const formatId = ref('feed')
const astra = computed(() => models.value.find(model => model.id === 'gpt-6.3-astra'))
const preferredImageModel = ref('')
const composerMedia = typeof window !== 'undefined' && window.matchMedia('(max-width: 760px), (pointer: coarse) and (orientation: landscape) and (max-width: 960px) and (max-height: 500px)')
const mobileComposer = ref(Boolean(composerMedia?.matches))
function syncComposerLayout() { mobileComposer.value = composerMedia.matches }
const composerOpen = ref(false)
const previewOpen = ref(false)
const mobileQuoteFooter = ref(null)
watch([mobileComposer, toolsActive], () => { composerOpen.value = false })
watch(composerOpen, open => { if (!open) previewOpen.value = false })
function openComposer() {
  clearTimeout(drawerAutoOpenTimer)
  drawerOpen.value = false
  composerOpen.value = true
}
const modelResolution = ref('')
const imageQuantity = ref(1)
const pendingImageJob = shallowRef(null)
const jobMessage = ref('')
const jobCheck = ref(0)
const jobMissing = ref(false)
const prompt = ref('')
const imagePromptInput = ref(null)
const references = shallowRef([])
const kit = shallowRef([])
const projectKit = shallowRef([])
const libraryReferenceSaving = ref(false)
let libraryReferenceActive = true
onBeforeUnmount(() => { libraryReferenceActive = false })
const selectedKit = ref([])
const kitLoading = ref(false)
const componentDialog = ref(false)
const customTypes = ref([])
const newType = ref('')
const groupName = ref('')
const group = computed(() => drawerKitGroups.value.find(entry => entry.name === groupName.value))
function addType() {
  if (!signedIn.value) return showAuth()
  if (locked.value || projectLoading.value || !projectId.value) return
  const types = marketingCustomTypes([...customTypes.value, newType.value])
  if (types.length === customTypes.value.length) {
    $q.notify({ type: 'warning', message: 'Escolha um nome único. Cada projeto aceita até 20 tipos personalizados.' })
    return
  }
  customTypes.value = types
  groupName.value = types.at(-1)
  newType.value = ''
}
const componentLabel = ref('')
const componentText = ref('')
const componentType = ref('Marca')
const componentDefinition = computed(() => marketingComponentGroups.find(group => group.name === componentType.value))
const componentFiles = shallowRef([])
const componentEditingId = ref('')
const componentUrl = ref('')
const componentOrigin = ref('upload')
const componentPreview = shallowRef([])
const componentLightbox = shallowRef(null)
const componentPreviewBusy = ref(false)
const componentImageError = ref('')
const kitBusy = ref(false)
const uploading = ref(false)
const busy = ref(false)
const blockedExit = ref(false)
const error = ref('')
const kitError = ref('')
const quote = ref(null)
const quoteCost = computed(() => quote.value &&
  (aitoTokenCost(quote.value.maxBilledUsdCents, status.value?.aitoTokensPerUsd) || usd(quote.value.maxBilledUsdCents)))
const promptQuote = ref(null)
const promptBusy = ref(false)
const quoting = ref(false)
const images = shallowRef([])
const imageId = ref('')
const projectTitle = ref('')
const palette = ref([])
const paletteDialog = ref(false)
const paletteColor = ref('')
const paletteIndex = ref(-1)
const defaultPaletteColor = '#13BC9D'
const isPaletteColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
const authOpen = ref(false)
const authMode = ref('login')
const walletOpen = ref(false)
let operation
let previewRequest

const formats = computed(() => {
  if (!catalog.value?.formats?.length) return marketingFormats
  return catalog.value.formats.map(item => ({ ...item, icon: marketingFormats.find(entry => entry.id === item.id)?.icon || 'mdi-image-outline' }))
})
const format = computed(() => formats.value.find(item => item.id === formatId.value) || formats.value[0])
const imageModels = computed(() => catalog.value?.imageModels || [])
const imageModelOptions = computed(() => marketingImageModelOptions(catalog.value, formatId.value))
const chosenModelOption = computed(() => resolveMarketingModel(imageModelOptions.value, preferredImageModel.value))
const imageModelId = computed({
  get: () => chosenModelOption.value?.id || '',
  set: id => { preferredImageModel.value = id },
})
const displayPrice = model => Number.isFinite(model?.estimatedAitoTokensPerImage)
  ? `≈ ${aitoTokens(model.estimatedAitoTokensPerImage)} AitoTokens/imagem` : 'Preço na cotação'
const selectedModel = computed(() => imageModels.value.find(model => model.id === imageModelId.value))
const modelAvailable = computed(() => catalog.value?.available && Boolean(chosenModelOption.value))
const maxReferences = computed(() => selectedModel.value?.maxReferences ?? (catalog.value?.maxReferences || 6))
const promptLimit = computed(() => selectedModel.value?.promptLimit || 20000)
const promptEditingLimit = computed(() => Math.max(20000, promptLimit.value))
watch([selectedModel, modelResolution, imageQuantity], ([model]) => {
  if (!model) return
  if (!model.resolutions.includes(modelResolution.value)) modelResolution.value = model.resolutions[0] || ''
  if (!model.quantityOptions.includes(imageQuantity.value)) imageQuantity.value = model.minImages
})
const maxReferenceBytes = computed(() => catalog.value?.maxReferenceBytes || 786432)
const maxComponents = computed(() => catalog.value?.maxComponents || 6)
const maxPaletteColors = computed(() => catalog.value?.maxPaletteColors || 10)
const projectSounds = computed(() => projectKit.value.filter(item => item.type === soundComponentType))
const sortedKit = items => items.slice().sort((a, b) => a.label.localeCompare(b.label, 'pt-BR', { sensitivity: 'base' }))
const brandKit = computed(() => sortedKit([...kit.value, ...projectKit.value.filter(item => item.type === 'Marca')]))
const predefinedGroupItems = computed(() => [...marketingComponentGroups, ...customTypes.value.map(name => ({ name, singular: 'item', icon: 'mdi-shape-outline' }))].map(group => ({ ...group,
  items: sortedKit(projectKit.value.filter(item => item.type === group.name)) })))
const referenceKit = computed(() => sortedKit(projectKit.value.filter(item => item.type === libraryReferenceType)))
const availableKit = computed(() => [...brandKit.value, ...predefinedGroupItems.value.flatMap(group => group.items), ...referenceKit.value])
const kitPanelItem = item => ({
  id: item.id, title: item.label, description: item.text,
  previews: (item.previews || []).map(asset => ({ url: asset.url, type: asset.blob?.type, label: asset.blob?.name })),
})
const drawerKitGroups = computed(() => [
  ...predefinedGroupItems.value.map(group => ({ ...group, canCreate: projectKit.value.length < 100 })),
  { name: 'Componentes de marca', type: 'Marca', icon: 'mdi-palette-swatch-outline', canCreate: kit.value.length < maxComponents.value, items: brandKit.value },
  { name: libraryReferenceType, icon: 'mdi-image-multiple-outline', items: referenceKit.value },
].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')))
const componentDialogIcon = computed(() => drawerKitGroups.value.find(entry => (entry.type || entry.name) === componentType.value)?.icon || 'mdi-shape-outline')
const toolComponentGroups = computed(() => [{
  name: 'Componentes de marca', singular: 'componente', icon: 'mdi-palette-swatch-outline',
  canCreate: kit.value.length < maxComponents.value && !kitLoading.value,
  items: brandKit.value.map(kitPanelItem),
}, ...predefinedGroupItems.value.map(group => ({ ...group, canCreate: projectKit.value.length < 100 && Boolean(projectId.value), items: group.items.map(kitPanelItem) })), {
  name: libraryReferenceType, singular: 'referência', icon: 'mdi-image-multiple-outline',
  canCreate: false, items: referenceKit.value.map(kitPanelItem),
}])
const activeKit = computed(() => availableKit.value.filter(item => selectedKit.value.includes(item.id)))
const componentReferences = computed(() => activeKit.value.flatMap(item => filesForComponent(item)))
const referenceCount = computed(() => references.value.length + componentReferences.value.length)
const selectionHint = computed(() => {
  const min = selectedModel.value?.minReferences || 0
  if (referenceCount.value < min) return 'Adicione pelo menos ' + min + (min === 1 ? ' referência.' : ' referências.')
  if (referenceCount.value > maxReferences.value) return maxReferences.value
    ? 'Selecione até ' + maxReferences.value + ' referências para este modelo.'
    : 'Remova as referências ou escolha uma modalidade de edição.'
  if (studioPromptLength(prompt.value.trim()) > promptLimit.value) return 'O modelo selecionado aceita até ' + promptLimit.value.toLocaleString('pt-BR') + ' caracteres. Encurte a descrição ou escolha outro modelo.'
  return ''
})
const componentSources = computed(() => componentOrigin.value === 'url'
  ? componentUrl.value.split(/\r?\n/).map(value => value.trim()).filter(Boolean) : componentFiles.value || [])
const componentSourceReady = computed(() => !componentSources.value.length || componentPreview.value.length === componentSources.value.length)
const locked = computed(() => busy.value || toolsBusy.value || uploading.value || promptBusy.value || quoting.value || !!promptQuote.value)
const output = computed(() => images.value.find(image => image.id === imageId.value) || null)
const previewFormat = computed(() => output.value?.format || format.value)
const generatedImages = computed(() => images.value.filter(item =>
  item.generated || (item.format?.id !== 'recorte' &&
    (Object.hasOwn(item, 'billed') || /^[a-f\d-]{36}-\d+$/i.test(item.id)))))

const workInProgress = computed(() => busy.value || toolsBusy.value || promptBusy.value || quoting.value)
useAitoWorkGuard(workInProgress, () => { blockedExit.value = true })
watch(workInProgress, active => { if (!active) blockedExit.value = false })

function chooseTab(id) {
  if (locked.value) return
  const query = { ...route.query }
  if (id === 'ferramentas') query.tab = id
  else { delete query.tab; delete query.ferramenta }
  void router.push({ path: route.path, query, hash: route.hash })
}

function localAsset(item) { return { ...item, url: item.blob ? URL.createObjectURL(item.blob) : '' } }
function componentAsset(item) {
  const normalized = normalizeComponent({ ...item, title: item.label || item.title, file: item.file || item.blob })
  const previews = normalized.files.map(blob => ({ blob, url: URL.createObjectURL(blob) }))
  return { ...normalized, label: normalized.title, prompt: item.text || '', type: marketingComponentType(item.type, customTypes.value), blob: normalized.file,
    previews, url: previews[0]?.url || '' }
}
function disposeAsset(item) { new Set([item?.url, ...(item?.previews || []).map(preview => preview.url)]).forEach(url => { if (url) URL.revokeObjectURL(url) }) }
function resetComponentPreview() {
  previewRequest?.abort()
  previewRequest = null
  componentPreviewBusy.value = false
  componentImageError.value = ''
  componentPreview.value.forEach(disposeAsset)
  componentPreview.value = []
}
function setComponentFiles(files) {
  const incoming = files?.find(file => !componentFiles.value?.includes(file))
  componentFiles.value = files
  if (incoming && !componentLabel.value.trim()) componentLabel.value = componentTitleFromFilename(incoming.name, 60)
}
watch([componentFiles, componentOrigin, componentUrl], resetComponentPreview, { flush: 'sync' })
watch(componentDialog, open => { if (!open) resetComponentPreview() })
onBeforeUnmount(resetComponentPreview)

async function previewComponent() {
  resetComponentPreview()
  const owner = accountId.value
  const controller = new AbortController()
  previewRequest = controller
  componentPreviewBusy.value = true
  try {
    const sources = [...componentSources.value]
    if (!sources.length || sources.length > MAX_COMPONENT_FILES) throw Error(`Adicione de 1 a ${MAX_COMPONENT_FILES} anexos por componente.`)
    const files = []
    for (const source of sources) {
      const blob = componentOrigin.value === 'url'
        ? await loadMarketingReferenceUrl(source, maxReferenceBytes.value, controller.signal)
        : await prepareComponentMedia(source)
      if (controller.signal.aborted || owner !== accountId.value) return
      files.push(blob)
    }
    componentPreview.value = files.map(blob => localAsset({ blob }))
  } catch (cause) {
    if (!controller.signal.aborted) componentImageError.value = cause.message || 'Não foi possível abrir a imagem.'
  } finally { if (previewRequest === controller) componentPreviewBusy.value = false }
}
async function prepareComponentMedia(file) {
  if (file?.type !== 'image/gif') return prepareMarketingReference(file, maxReferenceBytes.value)
  if (!file.size || file.size > 12 * 1024 * 1024) throw Error('Use um GIF de até 12 MB.')
  const image = await createImageBitmap(file)
  image.close()
  return file
}
function clearProjectMedia() { [...images.value, ...references.value, ...projectKit.value].forEach(disposeAsset) }
function resetKit() { kit.value.forEach(disposeAsset); kit.value = [] }
let kitEpoch = 0
watch(accountId, (id, previous) => {
  kitEpoch++
  kitLoading.value = false
  resetKit()
  kitError.value = ''
  if (previous) {
    operation?.abort()
    quote.value = null
    promptQuote.value = null
    componentDialog.value = false
  }
})

const stripUrl = ({ url: _url, previews: _previews, ...asset }) => asset
const project = useAitoStudioProjects({
  studio: 'marketing', accountId, access: wallet.access, busy: locked, defaultName: 'Projeto de marketing',
  watch: [customTypes, projectTitle, formatId, prompt, references, selectedKit, projectKit, kit, palette, images, imageId, preferredImageModel, modelResolution, imageQuantity, pendingImageJob],
  snapshot: () => ({ customTypes: [...customTypes.value], title: projectTitle.value, formatId: formatId.value, prompt: prompt.value,
    references: references.value.map(stripUrl), selectedKit: [...selectedKit.value], projectKit: projectKit.value.map(stripUrl),
    brandKit: kit.value.map(stripUrl), palette: [...palette.value],
    images: images.value.map(stripUrl), imageId: imageId.value, imageModelId: preferredImageModel.value, modelResolution: modelResolution.value,
    imageQuantity: imageQuantity.value, pendingImageJob: pendingImageJob.value }),
  async restore(saved, signal) {
    const migrateKit = saved && !Array.isArray(saved.brandKit) && accountId.value
    let savedKit = saved?.brandKit || []
    if (migrateKit) {
      kitLoading.value = true
      try { savedKit = await accessMarketingKit(accountId.value, 'read') || [] }
      catch { kitError.value = 'Não foi possível importar os componentes salvos neste navegador.' }
      finally { if (!signal.aborted) kitLoading.value = false }
    }
    signal.throwIfAborted()
    resetKit()
    kit.value = savedKit.map(componentAsset)
    clearProjectMedia()
    groupName.value = newType.value = ''
    customTypes.value = marketingCustomTypes(saved?.customTypes)
    projectTitle.value = saved?.title || ''
    formatId.value = saved?.formatId || 'feed'
    preferredImageModel.value = saved?.imageModelId || ''
    modelResolution.value = saved?.modelResolution || ''
    imageQuantity.value = saved?.imageQuantity || 1
    pendingImageJob.value = /^[a-f\d-]{36}$/i.test(saved?.pendingImageJob?.requestId || '') ? saved.pendingImageJob : null
    prompt.value = saved?.prompt || ''
    references.value = (saved?.references || []).filter(item => item?.blob instanceof Blob).map(localAsset)
    selectedKit.value = saved?.selectedKit || []
    projectKit.value = (saved?.projectKit || []).map(componentAsset)
    paletteDialog.value = false
    palette.value = Array.isArray(saved?.palette) ? saved.palette.filter(isPaletteColor).slice(0, maxPaletteColors.value) : []
    images.value = (saved?.images || []).filter(item => item?.blob instanceof Blob).map(localAsset)
    imageId.value = saved?.imageId || images.value[0]?.id || ''
    error.value = ''
    return Boolean(migrateKit && savedKit.length)
  },
})
const { projects, activeId: projectId, loading: projectLoading, storageError, cloudState, createProject, openProject,
  deleteProject, renewProject, importProject, resolveProject, saveProject } = project
watch([projectId, formatId, imageModelId, modelResolution, imageQuantity, prompt, references, activeKit, palette, walletId],
  () => { quote.value = null }, { flush: 'sync' })

const toolSources = computed(() => [
  ...images.value.map(item => ({ id: 'image-' + item.id, title: item.label, file: item.blob })),
  ...references.value.map(item => ({ id: 'ref-' + item.id, title: item.label, file: item.blob })),
  ...availableKit.value.filter(item => projectKit.value.some(part => part.id === item.id) || selectedKit.value.includes(item.id))
    .flatMap(item => filesForComponent(item).map((file, index) => ({
      id: 'component-' + item.id + '-' + index, title: item.label + ' · ' + (index + 1), file,
    }))),
].filter(item => item.file instanceof Blob))

function addCroppedImage(file, size) {
  if (!signedIn.value) { showAuth('login'); return }
  if (!file || !size?.width || !size?.height || locked.value || projectLoading.value) return
  const image = localAsset({ id: crypto.randomUUID(), blob: file, label: file.name,
    format: { id: 'recorte', label: 'Recorte', width: size.width, height: size.height } })
  images.value = [image, ...images.value]
  imageId.value = image.id
  chooseTab('imagens')
  if (signedIn.value) void saveProject()
  $q.notify({ type: 'positive', message: 'Recorte adicionado às imagens do projeto.' })
}

function importArchive(file) {
  return importProject(options => readStudioProject(file, 'marketing', options))
}

async function archiveProject() {
  if (locked.value || projectLoading.value) return
  const owner = accountId.value
  busy.value = true
  try {
    await saveProject()
    const record = await resolveProject(projectId.value)
    if (!record) throw new Error('O projeto expirou.')
    const zip = await exportMarketingProject(record, [...availableKit.value, ...projectSounds.value].filter(item =>
      record.selectedKit?.includes(item.id) || projectKit.value.includes(item)).map(stripUrl))
    if (owner === accountId.value) downloadAitoIAFile(zip, 'aitoia-projeto-marketing.zip')
  } catch (cause) {
    if (owner === accountId.value) error.value = cause.message || 'Não foi possível baixar o projeto.'
  } finally { busy.value = false }
}

const paletteLocked = computed(() => locked.value || projectLoading.value)
function editPaletteColor(index = -1) {
  paletteIndex.value = index
  paletteColor.value = palette.value[index] || defaultPaletteColor
  paletteDialog.value = true
}

function savePaletteColor() {
  if (paletteLocked.value || !isPaletteColor(paletteColor.value)) return
  const color = paletteColor.value.toUpperCase()
  if (paletteIndex.value >= 0) {
    palette.value = palette.value.map((current, index) => index === paletteIndex.value ? color : current)
  } else {
    if (palette.value.length >= maxPaletteColors.value) return
    palette.value = [...palette.value, color]
  }
  paletteDialog.value = false
}

function showWorkspace() {
  if (drawerOpen.value) { closeWorkspace(); return }
  composerOpen.value = false
  drawerOpen.value = true
  nextTick(() => drawerCloseButton.value?.$el?.focus())
}

function closeWorkspace() {
  drawerOpen.value = false
  nextTick(() => drawerButton.value?.$el?.focus())
}

function setWorkspace(open) {
  if (open) showWorkspace()
  else closeWorkspace()
}

function selectProject(id) {
  openProject(id)
  if (mobileDrawer.value) closeWorkspace()
}

function removeImage(image) {
  disposeAsset(image)
  images.value = images.value.filter(item => item.id !== image.id)
  if (imageId.value === image.id) imageId.value = images.value[0]?.id || ''
  void saveProject()
}

let catalogRequest
async function loadCatalog() {
  catalogRequest?.abort()
  const controller = new AbortController()
  catalogRequest = controller
  catalogLoading.value = true
  catalogError.value = false
  const api = adminMode.value ? wallet.access() : publicApi
  try {
    const { data } = await api.get('/aitoia/marketing/catalog', { signal: controller.signal })
    if (!controller.signal.aborted) catalog.value = data.data
  } catch { if (!controller.signal.aborted) catalogError.value = true }
  finally { if (catalogRequest === controller) catalogLoading.value = false }
}
watch(adminMode, loadCatalog)

function showAuth(mode = 'login') { authMode.value = mode; authOpen.value = true }
function showWallet() { walletOpen.value = true; wallet.refreshStatus() }

async function addReferences(files, giphyTitle = '') {
  if (locked.value || projectLoading.value || !files.length) return
  uploading.value = true
  error.value = ''
  const epoch = kitEpoch
  const projectAtStart = projectId.value
  try {
    const room = Math.max(0, maxReferences.value - referenceCount.value)
    if (files.length > room) throw Error(`O limite é de ${maxReferences.value} referências, incluindo todos os anexos dos componentes selecionados. Remova imagens ou escolha menos arquivos.`)
    for (const file of files) {
      try {
        const blob = await prepareMarketingReference(await visualComponentFile(file), maxReferenceBytes.value)
        if (epoch !== kitEpoch || projectId.value !== projectAtStart) return
        references.value = [...references.value, localAsset({ id: crypto.randomUUID(), label: giphyTitle || file.name || 'Imagem', blob })]
      } catch (cause) { error.value = cause.message || 'Não foi possível abrir a referência.' }
    }
  } catch (cause) { error.value = cause.message || 'Não foi possível adicionar as referências.' }
  finally { uploading.value = false }
  if (giphyTitle && epoch === kitEpoch && projectAtStart === projectId.value) {
    $q.notify({ type: error.value ? 'negative' : 'positive', message: error.value || 'GIF adicionado às referências da imagem.' })
  }
}

function pickReferences(event) {
  addReferences(Array.from(event.target.files))
  event.target.value = ''
}

function pasteReferences(event) {
  if (toolsActive.value) return
  const files = Array.from(event.clipboardData?.files || []).filter(file => file.type.startsWith('image/'))
  if (!files.length) return
  event.preventDefault()
  addReferences(files)
}

function removeReference(item) {
  disposeAsset(item)
  references.value = references.value.filter(reference => reference.id !== item.id)
}

function toggleKit(item) {
  const selected = selectedKit.value.includes(item.id)
  if (!selected && activeKit.value.length >= maxComponents.value) {
    error.value = 'Desmarque um componente antes de selecionar outro.'
    return
  }
  if (!selected && referenceCount.value + filesForComponent(item).length > maxReferences.value) {
    error.value = `Este componente tem ${filesForComponent(item).length} anexos. O limite da geração é de ${maxReferences.value} imagens no total; remova referências ou ajuste os anexos do componente.`
    return
  }
  error.value = ''
  selectedKit.value = selected ? selectedKit.value.filter(id => id !== item.id) : [...selectedKit.value, item.id]
}
function selectMentionedComponents(ids) {
  const next = availableKit.value.filter(item => ids.includes(item.id))
  const count = references.value.length + next.reduce((total, item) => total + filesForComponent(item).length, 0)
  selectedKit.value = [...ids]
  if (next.length > maxComponents.value || count > maxReferences.value) {
    error.value = `Selecione até ${maxComponents.value} componentes e ${maxReferences.value} imagens no total. Todos os anexos de cada objeto são enviados juntos.`
    return
  }
  error.value = ''
}

async function saveKit(next) {
  if (!accountId.value || !projectId.value || projectLoading.value) return false
  kitBusy.value = true
  kitError.value = ''
  try {
    kit.value = next
    await saveProject()
    if (storageError.value) throw Error(storageError.value)
    return true
  } catch {
    kitError.value = 'Não foi possível salvar os componentes do projeto.'
    return false
  } finally { kitBusy.value = false }
}

function openComponent(item = null, type = 'Marca') {
  if (item?.type === soundComponentType) return
  componentType.value = marketingComponentType(item?.type || type, customTypes.value)
  if (isMarketingProjectComponent(componentType.value, customTypes.value) && (!projectId.value || projectLoading.value)) return
  componentEditingId.value = item?.id || ''
  componentLabel.value = item?.label || ''
  componentText.value = item?.text || ''
  componentFiles.value = item ? filesForComponent(item) : []
  componentOrigin.value = 'upload'
  componentUrl.value = ''
  componentPreview.value = componentFiles.value.map(blob => localAsset({ blob }))
  componentDialog.value = true
}

function createComponentForGroup(group) {
  openComponent(null, isMarketingProjectComponent(group, customTypes.value) ? group : 'Marca')
}

async function saveLibraryReference({ collection, id }) {
  if (!signedIn.value) { showAuth('login'); return }
  if (libraryReferenceSaving.value) return
  if (locked.value || !accountId.value || !projectId.value || projectLoading.value) {
    $q.notify({ type: 'warning', position: 'top', message: 'Abra um projeto disponível para salvar a referência.' }); return
  }
  libraryReferenceSaving.value = true
  const owner = accountId.value, project = projectId.value
  const current = () => libraryReferenceActive && owner === accountId.value && project === projectId.value
  let item
  try {
    const { title } = libraryReferenceMetadata(collection, id)
    if (referenceKit.value.some(row => row.label === title)) {
      $q.notify({ type: 'info', position: 'top', message: 'Esta referência já está no projeto.' }); return
    }
    if (projectKit.value.length >= 100) throw Error('Remova um componente antes de salvar outra referência.')
    const { file, prompt: instruction } = await loadLibraryReference(collection, id)
    if (!current() || locked.value || projectLoading.value) return
    const blob = await prepareMarketingReference(file, maxReferenceBytes.value)
    if (!current() || locked.value || projectLoading.value) return
    item = componentAsset({ id: crypto.randomUUID(), label: title, type: libraryReferenceType, text: instruction, files: [blob] })
    projectKit.value = [...projectKit.value, item]
    await saveProject()
    if (!current()) return
    if (storageError.value) throw Error(storageError.value)
    $q.notify({ type: 'positive', position: 'top', message: 'Referência salva em Componentes › Referências.', actions: [{ icon: 'mdi-close', color: 'white', 'aria-label': 'Fechar aviso' }] })
    groupName.value = libraryReferenceType
  } catch (cause) {
    if (current()) {
      if (item) { projectKit.value = projectKit.value.filter(row => row.id !== item.id); disposeAsset(item) }
      $q.notify({ type: 'warning', position: 'top', message: cause.message || 'Não foi possível salvar a referência.' })
    }
  } finally { libraryReferenceSaving.value = false }
}
async function addComponent() {
  const isProjectComponent = isMarketingProjectComponent(componentType.value, customTypes.value)
  if (!componentLabel.value.trim() || !componentSourceReady.value || componentPreview.value.length > MAX_COMPONENT_FILES ||
    (!componentText.value.trim() && !componentPreview.value.length) ||
    (isProjectComponent && (!projectId.value || projectLoading.value)) ||
    (!componentEditingId.value && (isProjectComponent ? projectKit.value.length >= 100 : kit.value.length >= maxComponents.value))) return
  kitBusy.value = true
  kitError.value = ''
  const id = accountId.value
  const project = projectId.value
  try {
    if (!id || id !== accountId.value) return
    const previous = availableKit.value.find(entry => entry.id === componentEditingId.value)
    const item = componentAsset({ id: componentEditingId.value || crypto.randomUUID(), label: componentLabel.value.trim(),
      type: previous?.type || componentType.value, text: componentText.value.trim(), files: componentPreview.value.map(asset => asset.blob) })
    if (selectedKit.value.includes(item.id) && referenceCount.value - filesForComponent(previous).length + item.files.length > maxReferences.value) {
      disposeAsset(item)
      throw Error(`Este componente está em uso. Remova referências ou desmarque-o antes de ultrapassar ${maxReferences.value} imagens na geração.`)
    }
    let saved
    if (isProjectComponent || (previous && projectKit.value.includes(previous))) {
      projectKit.value = previous ? projectKit.value.map(entry => entry.id === item.id ? item : entry) : [...projectKit.value, item]
      await nextTick()
      await saveProject({ waitForCloud: true })
      if (id !== accountId.value || project !== projectId.value) { disposeAsset(previous); return }
      saved = !storageError.value
      if (!saved) {
        projectKit.value = previous ? projectKit.value.map(entry => entry.id === item.id ? previous : entry) : projectKit.value.filter(entry => entry.id !== item.id)
        kitError.value = storageError.value || 'Não foi possível salvar o componente no projeto.'
      }
    } else saved = await saveKit(previous ? kit.value.map(entry => entry.id === item.id ? item : entry) : [...kit.value, item])
    if (saved) { disposeAsset(previous); componentDialog.value = false }
    else disposeAsset(item)
  } catch (cause) { kitError.value = cause.message || 'Não foi possível preparar o componente.' }
  finally { kitBusy.value = false }
}

function removeCustomType() {
  const type = groupName.value, owner = accountId.value, project = projectId.value
  if (!customTypes.value.includes(type)) return
  confirmStudioRemoval('Excluir tipo personalizado?', `Excluir “${type}” deste projeto?`, () => {
    if (owner !== accountId.value || project !== projectId.value || locked.value || kitBusy.value ||
        projectLoading.value || projectKit.value.some(item => item.type === type)) return
    groupName.value = ''
    customTypes.value = customTypes.value.filter(name => name !== type)
    void saveProject()
  }, 'Excluir tipo')
}
function removeComponent(item) {
  const owner = accountId.value, project = projectId.value
  confirmStudioRemoval('Remover componente?', `“${item.label}” sairá da biblioteca de componentes.`, async () => {
    if (owner !== accountId.value || project !== projectId.value || locked.value || kitBusy.value) return
    if (projectKit.value.some(entry => entry.id === item.id)) projectKit.value = projectKit.value.filter(entry => entry.id !== item.id)
    else if (!await saveKit(kit.value.filter(entry => entry.id !== item.id))) return
    if (owner !== accountId.value || project !== projectId.value) return
    selectedKit.value = selectedKit.value.filter(id => id !== item.id)
    disposeAsset(item)
    await saveProject()
  })
}
function toolEditComponent(id) {
  const item = availableKit.value.find(row => row.id === id)
  if (item) openComponent(item)
}
function toolRemoveComponent(id) {
  const item = availableKit.value.find(row => row.id === id)
  if (item) removeComponent(item)
}
function toolUseComponent(id) {
  const item = availableKit.value.find(row => row.id === id)
  if (!item) return
  if (!selectedKit.value.includes(id)) toggleKit(item)
  if (selectedKit.value.includes(id)) chooseTab('imagens')
}
async function toolAddReference(file) {
  const count = references.value.length
  await addReferences([file], file.name || 'GIF')
  if (references.value.length > count) chooseTab('imagens')
}

async function optimizePrompt(model = 'gpt-6-luna', confirmed = null) {
  if (!signedIn.value) { showAuth(); return }
  if (promptBusy.value || prompt.value.trim().length < 10) return
  const access = wallet.access()
  const controller = new AbortController()
  const source = prompt.value
  const project = projectId.value
  const input = { prompt: source.trim(), limit: promptLimit.value, walletId: walletId.value, model }
  const mentions = activeKit.value.filter(item => hasComponentMention(source, item))
  if (confirmed && (confirmed.prompt !== input.prompt || confirmed.limit !== input.limit ||
      confirmed.walletId !== input.walletId || confirmed.model !== input.model)) return
  promptBusy.value = true
  operation = controller
  error.value = ''
  try {
    if (!confirmed) {
      const { data } = await access.post('/aitoia/marketing/prompt/quote', studioPromptRequest(input), { signal: controller.signal })
      if (access.current() && !controller.signal.aborted && projectId.value === project) {
        promptQuote.value = { ...input, ...data.data, requestId: crypto.randomUUID() }
      }
      return
    }
    const { data } = await access.post('/aitoia/marketing/prompt',
      studioPromptRequest({ ...input, maxBilledUsdCents: confirmed.maxBilledUsdCents }),
      { signal: controller.signal, headers: { 'X-Aito-Request-Id': confirmed.requestId } })
    if (!access.current() || controller.signal.aborted || projectId.value !== project || prompt.value !== source) return
    const optimized = data.data.prompt
    if (!optimized || mentions.some(item => !hasComponentMention(optimized, item))) {
      throw Error('A sugestão veio incompleta. A descrição original foi preservada.')
    }
    prompt.value = optimized
    $q.notify({ type: 'positive', position: 'top', message: 'Descrição otimizada.' })
  } catch (cause) {
    if (!controller.signal.aborted) error.value = cause.response?.data?.message || cause.message || 'Não foi possível otimizar a descrição.'
  } finally {
    if (confirmed) {
      promptQuote.value = null
      if (!controller.signal.aborted) wallet.refreshStatus({ silent: true })
    }
    promptBusy.value = false
    operation = null
  }
}

async function quoteGeneration() {
  if (!signedIn.value) { showAuth(); return }
  if (locked.value || pendingImageJob.value || projectLoading.value || selectionHint.value || !prompt.value.trim() || !modelAvailable.value || !accountId.value) return
  if (activeKit.value.length > maxComponents.value || referenceCount.value > maxReferences.value) {
    error.value = `A geração aceita até ${maxComponents.value} componentes e ${maxReferences.value} imagens no total. Ajuste a seleção para enviar todos os anexos.`
    return
  }
  quoting.value = true
  error.value = ''
  const access = wallet.access()
  const controller = new AbortController()
  operation = controller
  const input = { walletId: walletId.value, format: format.value.id, referenceCount: referenceCount.value, prompt: prompt.value.trim() }
  if (imageModelId.value !== 'openai') input.model = imageModelId.value
  try {
    if (selectedModel.value) {
      const tokens = []
      const files = [...references.value.map(item => item.blob), ...componentReferences.value]
      for (const file of files) {
        const blob = await prepareMarketingReference(await visualComponentFile(file), maxReferenceBytes.value)
        const { data } = await access.post('/aitoia/video/references', { walletId: input.walletId, contentType: checkImageReference(blob), sizeBytes: blob.size }, { signal: controller.signal })
        tokens.push(await putImageReference(blob, data.data, controller.signal))
      }
      Object.assign(input, { model: imageModelId.value, resolution: modelResolution.value, count: imageQuantity.value, imageReferenceTokens: tokens,
        components: activeKit.value.map(item => item.text || item.label), palette: [...palette.value] })
    }
    const { data } = await access.post('/aitoia/marketing/quote', studioPromptRequest(input), { signal: controller.signal })
    if (access.current() && !controller.signal.aborted) quote.value = { ...input, ...data.data, requestId: crypto.randomUUID() }
  } catch (cause) {
    if (!controller.signal.aborted) error.value = cause.response?.data?.message || 'Não foi possível calcular o valor da geração.'
  } finally { quoting.value = false; operation = null }
}

async function generate() {
  const confirmed = quote.value
  if (!confirmed || locked.value) return
  const access = wallet.access()
  const imageFormat = format.value
  const selectedReferences = [...references.value.map(item => item.blob), ...componentReferences.value]
  const components = activeKit.value.map(item => item.text || item.label)
  const controller = new AbortController()
  operation = controller
  quote.value = null
  busy.value = true
  error.value = ''
  try {
    if (confirmed.imageReferenceTokens) {
      const { requestId, ...body } = confirmed
      pendingImageJob.value = { requestId, format: { ...imageFormat }, label: confirmed.prompt.replace(/\s+/g, ' ').slice(0, 60), submittedAt: Date.now() }
      await saveProject({ waitForCloud: true })
      if (storageError.value) { pendingImageJob.value = null; throw Error(storageError.value) }
      await access.post('/aitoia/marketing/generations', studioPromptRequest(body), { signal: controller.signal, headers: { 'X-Aito-Request-Id': requestId } })
      return
    }
    if (selectedReferences.length !== confirmed.referenceCount || selectedReferences.length > maxReferences.value) throw Error('As referências mudaram. Confira a seleção antes de gerar.')
    const encoded = await Promise.all(selectedReferences.map(async file => readMarketingImage(
      await prepareMarketingReference(await visualComponentFile(file), maxReferenceBytes.value))))
    const { data } = await access.post('/aitoia/marketing/generations', studioPromptRequest({
      walletId: confirmed.walletId, format: confirmed.format, maxBilledUsdCents: confirmed.maxBilledUsdCents,
      model: confirmed.model, prompt: confirmed.prompt, references: encoded, components, palette: palette.value,
    }), { signal: controller.signal, headers: { 'X-Aito-Request-Id': confirmed.requestId } })
    const blob = await exportMarketingImage(data.data.image, imageFormat)
    if (!access.current() || controller.signal.aborted) return
    const id = crypto.randomUUID()
    const label = confirmed.prompt.replace(/\s+/g, ' ').slice(0, 60)
    if (!projectTitle.value || projectTitle.value === 'Projeto de marketing') projectTitle.value = label
    images.value = [localAsset({ id, blob, label, format: { ...imageFormat }, generated: true, billed: data.data.billedUsdCents }), ...images.value]
    imageId.value = id
    await saveProject({ waitForCloud: true })
  } catch (cause) {
    const statusCode = cause.response?.status
    if (pendingImageJob.value?.requestId === confirmed.requestId && statusCode >= 400 && statusCode < 500 && ![408, 429].includes(statusCode)) pendingImageJob.value = null
    if (!controller.signal.aborted) error.value = cause.response?.data?.message || cause.message || 'Não foi possível concluir a imagem.'
  } finally {
    busy.value = false
    operation = null
    if (!controller.signal.aborted) wallet.refreshStatus({ silent: true })
  }
}

watch([pendingImageJob, projectLoading, projectId, accountId, busy, jobCheck], ([job, loading, project, owner, working], _, onCleanup) => {
  jobMissing.value = false
  jobMessage.value = ''
  if (!job || !project || !owner || loading || working) return
  const access = wallet.access()
  const controller = new AbortController()
  const signal = controller.signal
  const current = () => !signal.aborted && access.current() && projectId.value === project && pendingImageJob.value?.requestId === job.requestId
  let timer
  let delay = 1800
  onCleanup(() => { controller.abort(); clearTimeout(timer) })
  async function poll() {
    jobMessage.value = 'Acompanhando a geração…'
    try {
      const endpoint = '/aitoia/marketing/jobs/' + job.requestId
      const { data } = await access.get(endpoint, { signal })
      if (!current()) return
      const result = data.data
      setMarketingJobStatus(owner, job.requestId, result.status)
      if (result.status === 'failed') {
        pendingImageJob.value = null
        error.value = result.message || 'O provedor encerrou a geração sem entregar imagens.'
        await saveProject()
        await wallet.refreshStatus({ silent: true })
        return
      }
      if (result.status === 'completed') {
        if (!Number.isInteger(result.imageCount) || result.imageCount < 1) throw Error('O provedor ainda não disponibilizou os arquivos.')
        const batch = []
        for (let index = 0; index < result.imageCount; index++) {
          const id = job.requestId + '-' + index
          if (images.value.some(image => image.id === id)) continue
          jobMessage.value = 'Salvando imagem ' + (index + 1) + ' de ' + result.imageCount + '…'
          const response = await access.get(endpoint + '/images/' + index, { signal, responseType: 'blob' })
          const blob = await exportMarketingImage(response.data, job.format)
          if (!current()) return
          batch.push({ id, blob, format: job.format, generated: true, label: result.imageCount > 1 ? job.label + ' · ' + (index + 1) : job.label,
            ...(index === 0 && { billed: result.billedUsdCents }) })
        }
        if (!current()) return
        images.value = [...batch.map(localAsset), ...images.value]
        if (batch.length) imageId.value = batch[0].id
        if (!projectTitle.value || projectTitle.value === 'Projeto de marketing') projectTitle.value = job.label
        pendingImageJob.value = null
        await saveProject({ waitForCloud: true })
        await wallet.refreshStatus({ silent: true })
        return
      }
      jobMessage.value = result.status === 'reconciliation' ? 'O provedor está conciliando esta geração.' : 'Imagens na fila de geração.'
      delay = Math.min(delay * 1.4, 12000)
    } catch (cause) {
      if (!current()) return
      const code = cause.response?.status
      if ([404, 410].includes(code) && Date.now() - job.submittedAt > 60000) {
        jobMessage.value = code === 410 ? 'Os arquivos desta geração expiraram.' : 'A solicitação ainda não foi localizada no provedor.'
        jobMissing.value = true
        return
      }
      jobMessage.value = 'O resultado ainda não está disponível. A consulta será repetida.'
      delay = Math.min(delay * 2, 30000)
    }
    if (current()) timer = setTimeout(poll, delay)
  }
  void poll()
}, { immediate: true })

onMounted(() => {
  composerMedia.addEventListener('change', syncComposerLayout)
  loadCatalog()
  drawerAutoOpenTimer = setTimeout(() => { drawerOpen.value = true }, 1500)
})
onBeforeUnmount(() => {
  if (composerMedia) composerMedia.removeEventListener('change', syncComposerLayout)
  clearTimeout(drawerAutoOpenTimer)
  kitEpoch++
  catalogRequest?.abort()
  operation?.abort()
  clearProjectMedia()
  resetKit()
})
</script>

<template>
  <q-layout v-studio-menu-swipe="{ open: drawerOpen, onChange: setWorkspace, breakpoint: drawerBreakpoint, disabled: composerOpen }"
    view="hHh Lpr fFf" class="aito-ai-theme marketing">
    <q-header class="marketing__header" :inert="mobileDrawer && drawerOpen">
      <div class="marketing__bar">
        <div class="marketing__navigation">
          <q-btn ref="drawerButton" flat round icon="mdi-view-dashboard-edit-outline" aria-controls="marketing-workspace" :aria-expanded="drawerOpen"
            :aria-label="drawerOpen ? 'Fechar menu' : 'Abrir menu'"
            @click="showWorkspace"><q-tooltip>MarketingStudio</q-tooltip></q-btn>
          <router-link :to="{ name: 'aito-ia' }" class="marketing__brand" aria-label="Chat AitoIA"><img src="/ia.gif" width="37" height="37" alt="" /><strong>AitoIA</strong></router-link>
        </div>
        <div class="marketing__mode"><AitoIAModeSwitch mode="marketing" :busy="busy" /></div>
        <div class="marketing__account">
          <AitoGenerationIndicator :state="wallet" />
          <button v-if="signedIn" type="button" class="marketing__balance" :title="adminMode ? 'Saldo da plataforma' : 'Minha carteira AitoTokens'" :disabled="locked" @click="showWallet"><img src="/aitotokens.svg" width="24" height="24" alt="" /><span>{{ status ? `${aitoTokens(status.approximateTokens)} AitoTokens` : 'AitoTokens' }}</span><q-icon :name="adminMode ? 'mdi-shield-account-outline' : 'mdi-plus'" /></button>
          <button v-else type="button" class="marketing__secondary" @click="showAuth()">Entrar</button>
        </div>
      </div>
    </q-header>

    <q-drawer v-model="drawerOpen" bordered :dark="isDark" no-swipe-open no-swipe-close no-swipe-backdrop :breakpoint="drawerBreakpoint" :width="drawerWidth" class="marketing__drawer">
      <aside id="marketing-workspace" class="marketing__drawer-content" aria-labelledby="marketing-workspace-title" :inert="!drawerOpen" @keydown.esc.stop="closeWorkspace">
        <div class="marketing__section-title marketing__drawer-title">
          <h2 id="marketing-workspace-title">MarketingStudio</h2>
          <q-btn ref="drawerCloseButton" flat round dense icon="mdi-close" aria-label="Fechar menu" @click="closeWorkspace" />
        </div>
        <div class="studio-drawer-scroll">
        <section class="marketing__drawer-section" aria-label="Projetos do Estúdio de Marketing">
          <q-input v-if="projectId" v-model="projectTitle" :dark="isDark" outlined label="Nome do projeto" maxlength="65" :disable="locked || projectLoading" />
          <AitoStudioProjectPicker drawer studio="marketing" :signed-in="signedIn" :projects="projects" :active-id="projectId"
            :loading="projectLoading" :storage-error="storageError" :cloud-state="cloudState" :disabled="(signedIn && !accountId) || locked"
            @create="createProject" @open="selectProject" @remove="deleteProject" @renew="renewProject"
            @login="showAuth('login')" @import="importArchive" @export="archiveProject" />
        </section>
        <section class="marketing__drawer-section" aria-labelledby="marketing-palette">
          <div class="marketing__section-title"><h2 id="marketing-palette">Paleta de Cores</h2><span>{{ palette.length }}/{{ maxPaletteColors }}</span></div>
          <ul v-if="palette.length" class="marketing__palette">
            <li v-for="(color, index) in palette" :key="index">
              <q-btn flat no-caps align="left" class="marketing__palette-color" :aria-label="`Editar cor ${color}`" :disable="paletteLocked" @click="editPaletteColor(index)">
                <span class="marketing__swatch" :style="{ backgroundColor: color }" aria-hidden="true" /><span>{{ color }}</span><q-icon name="mdi-pencil-outline" size="16px" />
              </q-btn>
              <q-btn flat round icon="mdi-delete-outline" :aria-label="`Remover cor ${color}`" :disable="paletteLocked" @click="palette = palette.filter((_, position) => position !== index)" />
            </li>
          </ul>
          <q-btn outline no-caps class="marketing__add-component" icon="mdi-plus" label="Adicionar cor"
            :disable="paletteLocked || palette.length >= maxPaletteColors" @click="editPaletteColor()" />
        </section>
        <section class="marketing__drawer-section" aria-labelledby="marketing-kit">
          <div class="marketing__section-title"><h2 id="marketing-kit">Componentes</h2><span v-if="availableKit.length">{{ activeKit.length }}/{{ availableKit.length }} em uso</span></div>
          <p v-if="kitError" role="status">{{ kitError }}</p>
          <p v-else-if="kitLoading" role="status">Carregando componentes…</p>
          <q-list bordered separator class="rounded-borders">
            <q-item v-for="entry in drawerKitGroups" :key="entry.name" clickable @click="groupName = entry.name">
              <q-item-section avatar><q-icon :name="entry.icon" /></q-item-section>
              <q-item-section>{{ entry.name }}</q-item-section><q-item-section side>{{ entry.items.length }}</q-item-section>
              <q-item-section side><q-icon name="mdi-chevron-right" /></q-item-section>
            </q-item>
          </q-list>
          <form class="row items-center no-wrap q-gutter-xs q-mt-xs" @submit.prevent="addType">
            <q-input v-model.trim="newType" class="col" outlined dense :dark="isDark" label="Novo tipo de componente" maxlength="32" />
            <q-btn type="submit" round flat icon="mdi-plus" aria-label="Criar tipo de componente" :disable="!newType || locked || projectLoading" />
          </form>
        </section>
        </div>
        <footer class="marketing__drawer-footer">
          <q-btn v-if="signedIn" flat no-caps class="full-width" :icon="adminMode ? 'mdi-shield-account-outline' : 'mdi-account-circle-outline'" :label="adminMode ? 'Aito Admin' : 'Minha conta'" :to="adminMode ? '/admin' : '/app'" :disable="busy" />
          <q-btn v-else flat no-caps class="full-width" icon="mdi-account-circle-outline" label="Entrar para acessar o perfil" @click="showAuth()" />
          <AitoAboutLink help-path="/ajuda/marketing" />
          <AitoIAThemeToggle />
        </footer>
      </aside>
    </q-drawer>

    <q-page-container class="marketing__content" :inert="mobileDrawer && drawerOpen">
      <q-page tag="main" class="marketing__main" @paste="pasteReferences">
        <div class="marketing__intro">
          <h1>{{ projectTitle || 'Estúdio de Marketing' }}</h1>
        </div>
        <nav class="marketing__tabs" aria-label="Área do Estúdio de Marketing">
          <q-tabs :model-value="toolsActive ? 'ferramentas' : 'imagens'" :dark="isDark" dense no-caps align="justify" indicator-color="transparent" @update:model-value="chooseTab">
            <q-tab name="imagens" icon="mdi-image-multiple-outline" label="Imagens com IA" :disable="locked" />
            <q-tab name="ferramentas" icon="mdi-tools" label="Ferramentas" :disable="locked" />
          </q-tabs>
        </nav>
        <p v-if="blockedExit" class="marketing__notice" role="status">Aguarde a conclusão antes de sair do estúdio.<q-btn flat round dense icon="mdi-close" aria-label="Fechar aviso" class="marketing__notice-close" @click="blockedExit = false" /></p>
        <p v-if="catalogError" class="marketing__notice" role="status">Não foi possível carregar os formatos. <button type="button" @click="loadCatalog">Tentar novamente</button></p>
        <p v-else-if="catalog && !catalog.available" class="marketing__notice" role="status">A geração de imagens está temporariamente indisponível.</p>
        <p v-if="error" class="marketing__notice marketing__notice--error" role="alert">{{ error }}<q-btn flat round dense icon="mdi-close" aria-label="Fechar aviso" class="marketing__notice-close" @click="error = ''" /></p>

        <AitoStudioTools v-if="toolsVisited" v-show="toolsActive" :key="accountId + ':' + projectId" studio="marketing"
          :active="toolsActive" :dark="isDark" :section="route.query.ferramenta" :access="wallet.access" :signed-in="signedIn"
          :admin-mode="adminMode" :account-id="accountId" :wallet-id="adminMode ? 'platform' : walletId" :sources="toolSources"
          @login="showAuth('login')" @wallet="showWallet" @balance="wallet.refreshStatus({ silent: true })" @busy="toolsBusy = $event" @reference="toolAddReference">
          <template #project>
            <AitoStudioComponentsPanel :groups="toolComponentGroups" :title="projectTitle" :dark="isDark" :signed-in="signedIn"
              :disabled="locked || kitBusy || kitLoading || projectLoading || (signedIn && !accountId)"
              @login="showAuth('login')" @create="createComponentForGroup" @edit="toolEditComponent" @remove="toolRemoveComponent" @use="toolUseComponent" />
          </template>
          <template #crop><AitoImageCropper :sources="toolSources" :signed-in="signedIn" :disabled="locked || projectLoading"
            @login="showAuth('login')" @crop="addCroppedImage" /></template>
        </AitoStudioTools>
        <div v-show="!toolsActive" class="marketing__grid">
          <component :is="mobileComposer ? QDialog : 'div'" v-bind="mobileComposer ? { modelValue: composerOpen, maximized: true, 'aria-label': 'Gerar imagem' } : { class: 'marketing__desktop-form' }"
            @update:model-value="composerOpen = $event">
          <div class="aito-ai-theme marketing__composer-surface">
            <header v-if="mobileComposer" class="marketing__composer-heading">
              <h2>Gerar imagem</h2>
              <q-btn flat round icon="mdi-chevron-down" aria-label="Minimizar gerador" @click="composerOpen = false" />
            </header>
            <button v-if="mobileComposer" type="button" class="marketing__preview-strip" aria-label="Ver prévia em tela cheia" aria-haspopup="dialog" @click="previewOpen = true">
              <span class="marketing__preview-thumb">
                <img v-if="output" :src="output.url" alt="" />
                <q-spinner v-else-if="pendingImageJob || busy" size="22px" />
                <span v-else class="marketing__preview-frame" :style="{ aspectRatio: format.width / format.height }"><q-icon :name="format.icon" size="17px" /></span>
              </span>
              <span class="marketing__preview-copy"><strong>Prévia</strong>
                <small>{{ previewFormat.label }} · {{ previewFormat.width }} × {{ previewFormat.height }}</small>
                <small v-if="pendingImageJob" role="status">{{ jobMessage || 'Enviando a geração…' }}</small>
              </span>
              <q-icon name="mdi-arrow-expand" size="20px" />
            </button>
          <q-form id="marketing-image-form" class="aito-ai-theme marketing__panel marketing__form" @submit.prevent="quote ? generate() : quoteGeneration()">
            <fieldset :disabled="locked">
              <legend>Quero criar um(a)</legend>
              <div class="marketing__formats">
                <label v-for="item in formats" :key="item.id">
                  <input v-model="formatId" type="radio" name="format" :value="item.id" />
                  <q-icon :name="item.icon" size="20px" />
                  <strong>{{ item.label }}</strong><small>{{ item.width }} × {{ item.height }}</small>
                </label>
              </div>
            </fieldset>
            <div class="marketing__model-controls">
              <q-select v-model="imageModelId" :options="imageModelOptions" map-options emit-value option-value="id" option-label="label" :dark="isDark"
                outlined stack-label label="Modelo de imagem" class="marketing__model-select" :disable="locked || catalogLoading || !chosenModelOption" :loading="catalogLoading">
                <template #selected v-if="chosenModelOption"><div class="marketing__selected-model">
                  <strong>{{ chosenModelOption.label }}</strong><small>{{ displayPrice(chosenModelOption) }}</small>
                </div></template>
                <template #option="scope"><q-item v-bind="scope.itemProps" class="marketing-model-option">
                  <q-item-section><q-item-label class="marketing-model-option__name">{{ scope.opt.label }}</q-item-label>
                    <q-item-label caption class="marketing-model-option__description">{{ scope.opt.description }}</q-item-label>
                    <q-item-label caption><q-badge outline color="teal-8" :label="displayPrice(scope.opt)" /></q-item-label>
                    <q-item-label v-if="scope.opt.disable" caption>Indisponível no momento</q-item-label>
                  </q-item-section>
                </q-item></template>
              </q-select>
              <div v-if="chosenModelOption" class="marketing__specialty">
                <strong>Especialidade</strong><span>{{ chosenModelOption.description }}</span>
              </div>
              <label v-if="selectedModel?.resolutions.length">Resolução<select v-model="modelResolution" :disabled="locked"><option v-for="resolution in selectedModel.resolutions" :key="resolution">{{ resolution }}</option></select></label>
              <label v-if="selectedModel?.quantityOptions.length > 1">Quantidade<select v-model="imageQuantity" :disabled="locked"><option v-for="amount in selectedModel.quantityOptions" :key="amount" :value="amount">{{ amount }}</option></select></label>
            </div>
            <AitoComponentPrompt ref="imagePromptInput" v-model="prompt" :component-ids="selectedKit" :components="availableKit" label="Descreva a imagem" placeholder="Ex. anúncio de lançamento com fundo claro, destaque para o produto e espaço para o título." :maxlength="promptEditingLimit" long-prompt-attachment :disabled="locked" @update:component-ids="selectMentionedComponents">
              <template v-if="prompt.trim().length >= 10" #prompt-actions>
                <q-btn flat round dense type="button" class="marketing__prompt-ai" icon="mdi-auto-fix"
                  aria-label="Otimizar descrição com IA usando AitoTokens" :loading="promptBusy" :disable="locked || projectLoading"
                  @click="!astra && optimizePrompt()">
                  <q-tooltip>Otimizar descrição com IA · AitoTokens</q-tooltip>
                  <q-menu v-if="astra" :dark="isDark" anchor="bottom right" self="top right">
                    <q-list dense class="aito-ai-theme">
                      <q-item v-close-popup clickable @click="optimizePrompt()">
                        <q-item-section><q-item-label>GPT-6 Luna</q-item-label><q-item-label caption>Otimização rápida</q-item-label></q-item-section>
                      </q-item>
                      <q-item v-close-popup clickable @click="optimizePrompt(astra.id)">
                        <q-item-section><q-item-label>{{ astra.label }}</q-item-label><q-item-label caption>Briefings detalhados</q-item-label></q-item-section>
                      </q-item>
                    </q-list>
                  </q-menu>
                </q-btn>
              </template>
            </AitoComponentPrompt>

            <section aria-labelledby="marketing-references">
              <div class="marketing__section-title"><h2 id="marketing-references">Referências</h2><span>{{ referenceCount }}/{{ maxReferences }}</span></div>
              <small v-if="selectionHint" class="marketing__reference-note" role="status">{{ selectionHint }}</small>
              <small v-else-if="!maxReferences" class="marketing__reference-note">Esta modalidade gera imagens a partir de texto.</small>
              <label v-if="maxReferences" class="marketing__drop" @dragover.prevent @drop.prevent="addReferences(Array.from($event.dataTransfer.files))">
                <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" :disabled="locked || referenceCount >= maxReferences" @change="pickReferences" />
                <q-icon name="mdi-image-plus-outline" size="24px" /><span>Adicione, arraste ou cole imagens</span>
              </label>
              <ul v-if="references.length" class="marketing__references">
                <li v-for="item in references" :key="item.id"><img :src="item.url" alt="" /><span>{{ item.label }}</span><button type="button" :disabled="locked" :aria-label="`Remover ${item.label}`" @click="removeReference(item)"><q-icon name="mdi-close" /></button></li>
              </ul>
              <div v-if="activeKit.length" class="marketing__selected-components">
                <div v-for="item in activeKit" :key="item.id" class="marketing__selected-component">
                  <strong>{{ item.label }}</strong><span>{{ filesForComponent(item).length }} referência{{ filesForComponent(item).length === 1 ? '' : 's' }}</span>
                  <button v-for="(preview, index) in item.previews" :key="index" type="button" :aria-label="`Conferir ${item.label}, referência ${index + 1}`" @click="componentLightbox = { ...preview, label: filesForComponent(item)[index]?.name || item.label }"><img :src="preview.url" alt="" /></button>
                </div>
              </div>
              <small v-if="activeKit.some(item => filesForComponent(item).some(file => file.type === 'image/gif'))" class="marketing__reference-note">GIFs ficam animados na biblioteca; a geração de imagem usa o primeiro quadro como referência.</small>
            </section>
            <Teleport v-if="!mobileComposer || mobileQuoteFooter" :to="mobileQuoteFooter" :disabled="!mobileComposer">
              <div class="marketing__quote-actions">
                <p v-if="mobileComposer && error" role="alert" class="marketing__notice marketing__notice--error">{{ error }}</p>
                <q-btn unelevated no-caps class="marketing__primary" type="submit" form="marketing-image-form"
                  :icon="quote ? 'mdi-auto-fix' : 'mdi-calculator-variant-outline'"
                  :label="quote ? 'Confirmar e gerar' : 'Consultar preço antes de gerar'"
                  :loading="busy || quoting" :disable="locked || !!pendingImageJob || projectLoading || catalogLoading || !!selectionHint || activeKit.length > maxComponents || (signedIn && (!modelAvailable || !prompt.trim()))" />
                <small v-if="quote" class="marketing__quote-cost" role="status">Limite de débito de <strong>{{ quoteCost }}</strong>{{ quote.count > 1 ? ' para ' + quote.count + ' imagens' : '' }}.</small>
              </div>
            </Teleport>

            <q-btn v-if="!drawerOpen" flat no-caps icon="mdi-palette-outline" class="marketing__brand-link" label="Paleta e kit de marca" @click="showWorkspace" />
          </q-form>
          <footer v-if="mobileComposer" ref="mobileQuoteFooter" class="marketing__quote-footer" />
          <component :is="mobileComposer ? QDialog : 'div'" v-bind="mobileComposer ? { modelValue: previewOpen, maximized: true, 'aria-labelledby': 'marketing-preview' } : { class: 'marketing__desktop-preview' }" @update:model-value="previewOpen = $event">
          <div class="aito-ai-theme marketing__panel marketing__preview" role="region" aria-labelledby="marketing-preview" :aria-busy="busy">
            <div class="marketing__section-title"><h2 id="marketing-preview">Prévia</h2><span>{{ previewFormat.width }} × {{ previewFormat.height }}</span>
              <q-btn v-if="mobileComposer" flat round icon="mdi-close" aria-label="Fechar prévia" @click="previewOpen = false" />
            </div>
            <div class="marketing__preview-content">
            <div v-if="pendingImageJob" class="marketing__notice" role="status">
              {{ jobMessage || 'Enviando a geração…' }}
              <template v-if="jobMissing"><q-btn flat dense no-caps label="Consultar novamente" @click="jobCheck++" />
                <q-btn flat dense no-caps label="Encerrar acompanhamento" @click="pendingImageJob = null" /></template>
            </div>
            <div v-if="output" class="marketing__result"><img :src="output.url" :alt="`Imagem gerada em formato ${output.format.label}`" /></div>
            <div v-else class="marketing__canvas"><div :style="{ '--preview-ratio': format.width / format.height, aspectRatio: format.width / format.height }"><q-spinner v-if="busy || pendingImageJob" size="34px" /><q-icon v-else name="mdi-image-outline" size="36px" /><span>{{ busy || pendingImageJob ? 'Preparando sua imagem' : format.label }}</span></div></div>
            <button v-if="output" type="button" class="marketing__secondary" @click="downloadAitoIAFile(output.blob, `aitoia-${output.format.id}.png`)"><q-icon name="mdi-download" /> Baixar PNG</button>
            <q-expansion-item label="Imagens Geradas" icon="mdi-image-multiple-outline" class="marketing__generated">
              <ul v-if="generatedImages.length" class="marketing__references marketing__gallery">
                <li v-for="image in generatedImages" :key="image.id">
                  <button type="button" :aria-pressed="imageId === image.id" :title="image.label" :disabled="locked" @click="imageId = image.id"><img :src="image.url" :alt="image.label" loading="lazy" /></button>
                  <button type="button" :disabled="locked" :aria-label="`Excluir imagem ${image.label}`" @click="removeImage(image)"><q-icon name="mdi-delete-outline" /></button>
                </li>
              </ul>
              <p v-else class="marketing__notice">As imagens geradas neste projeto aparecerão aqui.</p>
            </q-expansion-item>
            </div>
          </div>
          </component>
          </div>
          </component>
          <AitoMarketingComposerLauncher v-if="mobileComposer" v-show="!toolsActive && !composerOpen && !drawerOpen" @open="openComposer" />
        </div>
        <AitoMarketingReferences v-show="!toolsActive" :dark="isDark" :disabled="locked || projectLoading" :saving="libraryReferenceSaving" @use-reference="saveLibraryReference" />
        <AitoMarketingStyles v-show="!toolsActive" :disabled="locked || projectLoading" :saving="libraryReferenceSaving" @use-reference="saveLibraryReference" />
      </q-page>
    </q-page-container>

    <q-dialog :model-value="!!promptQuote" :persistent="promptBusy" @update:model-value="value => { if (!value) promptQuote = null }">
      <q-card v-if="promptQuote" :dark="isDark" class="aito-ai-theme marketing__dialog">
        <h2>Otimizar descrição com IA</h2>
        <p>{{ promptQuote.model === astra?.id ? astra.label : 'GPT-6 Luna' }} vai reescrever a descrição, preservando a ideia e as menções aos componentes.</p>
        <p>Limite de débito de <strong>{{ aitoTokens(promptQuote.approximateAitoTokens) }} AitoTokens</strong>.</p>
        <div class="marketing__actions">
          <q-btn v-close-popup flat no-caps label="Cancelar" :disable="promptBusy" />
          <q-btn unelevated no-caps class="marketing__primary" label="Otimizar" :loading="promptBusy" @click="optimizePrompt(promptQuote.model, promptQuote)" />
        </div>
      </q-card>
    </q-dialog>

    <q-dialog v-model="paletteDialog" persistent aria-labelledby="marketing-palette-editor">
      <q-card :dark="isDark" class="aito-ai-theme marketing__dialog marketing__palette-dialog">
        <h2 id="marketing-palette-editor">{{ paletteIndex < 0 ? 'Adicionar cor' : 'Editar cor' }}</h2>
        <q-color v-model="paletteColor" :dark="isDark" flat bordered format-model="hex" class="full-width" />
        <div class="marketing__actions"><q-btn v-close-popup flat no-caps label="Cancelar" /><q-btn unelevated no-caps class="marketing__primary" label="Salvar cor" :disable="paletteLocked || !isPaletteColor(paletteColor)" @click="savePaletteColor" /></div>
      </q-card>
    </q-dialog>

    <q-dialog :model-value="!!group" @update:model-value="open => { if (!open) groupName = '' }" :aria-label="groupName">
      <q-card v-if="group" :dark="isDark" class="aito-ai-theme marketing__dialog">
        <header class="row items-center justify-between no-wrap"><h2 class="marketing__component-dialog-title"><q-icon :name="group.icon" size="22px" aria-hidden="true" /> <span>{{ group.name }}</span></h2><q-btn v-close-popup flat round icon="mdi-close" aria-label="Fechar" /></header>
        <p v-if="group.description" class="marketing__kit-description">{{ group.description }}</p>
        <q-btn v-if="group.name !== libraryReferenceType" outline no-caps class="marketing__add-component full-width" icon="mdi-plus" :label="'Adicionar ' + (group.singular || 'componente')"
          :disable="locked || kitBusy || kitLoading || projectLoading || (signedIn && (!accountId || !group.canCreate || (group.singular && !projectId)))"
          @click="signedIn ? createComponentForGroup(group.name) : showAuth()" />
        <ul v-if="group.items.length" class="marketing__kit">
          <li v-for="item in group.items" :key="item.id">
            <button type="button" :aria-pressed="selectedKit.includes(item.id)" :disabled="locked || kitBusy" @click="toggleKit(item)">
              <img v-if="item.url" :src="item.url" alt="" /><q-icon v-else name="mdi-text-box-outline" size="24px" /><span :title="item.label">{{ item.label }}</span><small v-if="group.name === libraryReferenceType && item.text">{{ item.text.slice(0, 100) }}{{ item.text.length > 100 ? '…' : '' }}</small><small v-if="filesForComponent(item).length">{{ filesForComponent(item).length }} ref.</small><q-icon v-if="selectedKit.includes(item.id)" name="mdi-check-circle" size="17px" />
            </button>
            <button type="button" :disabled="locked || kitBusy" :aria-label="`Editar componente ${item.label}`" @click="openComponent(item)"><q-icon name="mdi-pencil-outline" size="19px" /></button>
            <button type="button" class="text-negative" :disabled="locked || kitBusy" :aria-label="`Excluir componente ${item.label}`" @click="removeComponent(item)"><q-icon name="mdi-delete-outline" size="19px" /> Excluir</button>
          </li>
        </ul>
        <p v-else-if="group.name === libraryReferenceType" class="marketing__kit-description">Salve inspirações das galerias para usar neste projeto.</p>
        <p v-else class="marketing__kit-description">Nenhum item neste grupo.</p>
        <template v-if="customTypes.includes(group.name)">
          <small v-if="group.items.length">Remova os itens para excluir este tipo.</small>
          <q-btn v-else outline no-caps color="negative" icon="mdi-delete-outline" label="Excluir tipo" :disable="locked || kitBusy || projectLoading" @click="removeCustomType" />
        </template>
      </q-card>
    </q-dialog>
    <q-dialog v-model="componentDialog" persistent aria-labelledby="marketing-component-dialog-title">
      <q-card :dark="isDark" class="aito-ai-theme marketing__dialog">
        <h2 id="marketing-component-dialog-title" class="marketing__component-dialog-title"><q-icon :name="componentDialogIcon" size="22px" aria-hidden="true" /> <span>{{ componentEditingId ? 'Editar componente' : 'Novo componente' }}<template v-if="componentType !== 'Marca'"> · {{ componentType }}</template></span></h2>
        <q-form class="marketing__form" @submit.prevent="addComponent">
          <q-input v-model="componentLabel" :dark="isDark" outlined label="Nome" :placeholder="componentDefinition?.example || 'Ex. slogan principal'" maxlength="60" :disable="kitBusy" />
          <q-input v-model="componentText" :dark="isDark" outlined type="textarea" autogrow :label="componentDefinition?.textLabel || 'Texto reutilizável'" :placeholder="componentDefinition?.textPlaceholder || 'Orientações para reutilizar nas peças'" :maxlength="catalog?.maxComponentCharacters || 500" :disable="kitBusy" />
          <q-btn-toggle v-model="componentOrigin" no-caps unelevated spread :color="isDark ? 'grey-9' : 'teal-1'" :text-color="isDark ? 'white' : 'teal-10'" toggle-color="teal-8" toggle-text-color="white" :options="[{ label: 'Upload', value: 'upload' }, { label: 'Link da imagem', value: 'url' }]" />
          <q-file v-if="componentOrigin === 'upload'" :model-value="componentFiles" :dark="isDark" outlined clearable multiple append use-chips counter :max-files="MAX_COMPONENT_FILES" label="Imagens e GIFs do mesmo objeto" accept="image/jpeg,image/png,image/webp,image/gif" :disable="kitBusy" @update:model-value="setComponentFiles" @rejected="componentImageError = `Adicione até ${MAX_COMPONENT_FILES} anexos por componente.`" />
          <q-input v-else v-model="componentUrl" :dark="isDark" outlined clearable type="textarea" autogrow label="Links HTTPS das imagens, um por linha" :disable="kitBusy" />
          <small class="marketing__reference-note">Até {{ MAX_COMPONENT_FILES }} referências por objeto. Os arquivos recebem o nome do componente. Cada geração aceita {{ maxReferences }} imagens no total.</small>
          <q-btn v-if="componentSources.length" flat no-caps icon="mdi-image-search-outline" label="Conferir referências" :loading="componentPreviewBusy" :disable="kitBusy" @click="previewComponent" />
          <div v-if="componentPreview.length" class="marketing__component-previews"><button v-for="(preview, index) in componentPreview" :key="index" type="button" :aria-label="`Ampliar referência ${index + 1}`" @click="componentLightbox = { ...preview, label: `${componentLabel || 'Componente'} · ${index + 1}` }"><img :src="preview.url" alt="" /><span>{{ index + 1 }}</span></button></div>
          <p v-if="componentImageError" role="alert">{{ componentImageError }}</p>
          <p v-if="kitError" role="alert">{{ kitError }}</p>
          <div class="marketing__actions"><q-btn v-close-popup flat no-caps label="Voltar" :disable="kitBusy" /><q-btn unelevated no-caps class="marketing__primary" type="submit" :label="isMarketingProjectComponent(componentType, customTypes) ? 'Salvar no projeto' : 'Salvar componente'" :loading="kitBusy" :disable="!componentLabel.trim() || !(componentText.trim() || componentPreview.length) || !componentSourceReady || componentPreviewBusy" /></div>
        </q-form>
      </q-card>
    </q-dialog>
    <q-dialog :model-value="!!componentLightbox" @update:model-value="value => { if (!value) componentLightbox = null }"><q-card v-if="componentLightbox" :dark="isDark" class="aito-ai-theme marketing__lightbox"><header><strong>{{ componentLightbox.label }}</strong><q-btn v-close-popup flat round dense icon="mdi-close" aria-label="Fechar referência" /></header><img :src="componentLightbox.url" :alt="componentLightbox.label" /></q-card></q-dialog>
    <AuthDialog v-if="authOpen" v-model="authOpen" :initial-mode="authMode" :return-path="route.fullPath" :show-project-login="false" @authenticated="wallet.syncSession()" />
    <AitoIAWallet v-if="walletOpen" v-model="walletOpen" :state="wallet" />
  </q-layout>
</template>

<style scoped>
.marketing { min-height: 100svh; color: var(--aito-ai-text); background: var(--aito-ai-glow), var(--aito-ai-bg); font-family: var(--aito-ai-font); }
.marketing__header { color: var(--aito-ai-text); background: var(--aito-ai-header); border-bottom: 1px solid var(--aito-ai-line); }
.marketing__bar { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 10px; padding: calc(8px + env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) 8px max(14px, env(safe-area-inset-left)); }
.marketing__brand, .marketing__account, .marketing__balance, .marketing__navigation { display: flex; align-items: center; gap: 7px; min-width: 0; }
.marketing__navigation .q-btn { color: var(--aito-ai-accent); flex: none; }
.marketing__brand { width: fit-content; color: var(--aito-ai-text); text-decoration: none; font-size: 1.1rem; }
.marketing__brand img, .marketing__balance img { object-fit: contain; }
.marketing__account { justify-self: end; }
.marketing__balance, .marketing__secondary { display: inline-flex; justify-content: center; align-items: center; gap: 6px; min-height: 44px; padding: 5px 10px; border: 1px solid var(--aito-ai-line); border-radius: 8px; color: var(--aito-ai-text); background: var(--aito-ai-panel); font: inherit; font-size: .84rem; cursor: pointer; }
.marketing__balance { color: var(--aito-ai-gold); border-color: var(--aito-ai-gold-line); background: var(--aito-ai-gold-soft); }
.marketing__balance span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.marketing__balance .q-icon, .marketing__balance img { flex: none; }
.marketing__main { width: min(1400px, 100%); margin-inline: auto; padding: clamp(22px, 3.5vw, 42px) clamp(12px, 2.6vw, 36px) max(28px, env(safe-area-inset-bottom)); }
.marketing__intro { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px 24px; margin-bottom: 20px; }
.marketing__intro h1 { min-width: 0; margin: 0; font-size: clamp(1.9rem, 4.6vw, 3rem); font-weight: 780; line-height: 1.1; letter-spacing: -.045em; overflow-wrap: anywhere; }
.marketing__tabs { width: min(32rem, 100%); margin-bottom: 1rem; padding: 4px; border: 1px solid var(--aito-ai-line); border-radius: .8rem; background: var(--aito-ai-panel); }
.marketing__tabs :deep(.q-tab) { min-height: 42px; min-width: 0; color: var(--aito-ai-muted); border-radius: .55rem; }
.marketing__tabs :deep(.q-tab__content) { flex-direction: row; gap: .45rem; }
.marketing__tabs :deep(.q-tab__icon) { font-size: 1.15rem; width: 1.15rem; height: 1.15rem; }
.marketing__tabs :deep(.q-tab--active) { color: var(--aito-ai-accent); background: var(--aito-ai-accent-soft); }
.marketing p, .marketing small, .marketing__section-title span { color: var(--aito-ai-muted); }
.marketing__grid { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); align-items: start; gap: 14px; }
.marketing__panel, .marketing__dialog { padding: clamp(14px, 2.3vw, 22px); border: 1px solid var(--aito-ai-line); border-radius: 14px; color: var(--aito-ai-text); background: var(--aito-ai-surface); }
.marketing :deep(.marketing__drawer) { color: var(--aito-ai-text); background: var(--aito-ai-surface); border-color: var(--aito-ai-line); }
.marketing__drawer-content { display: flex; min-height: 100%; flex-direction: column; gap: 18px; padding: 18px 16px max(16px, env(safe-area-inset-bottom)); }
.marketing__drawer-title { margin: 0; padding-bottom: 12px; border-bottom: 1px solid var(--aito-ai-line); }
.marketing__drawer-section { display: grid; gap: 12px; min-width: 0; padding-bottom: 16px; border-bottom: 1px solid var(--aito-ai-line); }
.marketing__drawer-section .marketing__section-title, .marketing__drawer-section p { margin: 0; }
.marketing__drawer-section p, .marketing__section-title span { font-size: .79rem; }
.marketing__drawer-footer { display: grid; gap: 8px; margin-top: auto; padding-top: 5px; }
.marketing__drawer-footer .q-btn { min-height: 44px; background: var(--aito-ai-panel); }
.marketing__add-component { min-height: 44px; color: var(--aito-ai-accent); }
.marketing__brand-link { justify-self: start; min-height: 44px; color: var(--aito-ai-accent); }
.marketing__component-previews { display: grid; grid-template-columns: repeat(auto-fill, minmax(88px, 1fr)); gap: 8px; }
.marketing__component-previews > button { position: relative; min-width: 0; padding: 0; overflow: hidden; border: 1px solid var(--aito-ai-line); border-radius: 9px; color: var(--aito-ai-text); background: var(--aito-ai-bg); cursor: zoom-in; }
.marketing__component-previews img { display: block; width: 100%; height: 90px; object-fit: contain; }
.marketing__component-previews span { position: absolute; right: 4px; bottom: 4px; padding: 1px 6px; border-radius: 4px; color: var(--aito-ai-on-accent); background: var(--aito-ai-accent-strong); font-size: .68rem; font-weight: 700; }
.marketing__reference-note { display: block; font-size: .72rem; line-height: 1.5; color: var(--aito-ai-muted); }
.marketing__selected-components { display: grid; gap: 7px; margin-top: 10px; }
.marketing__selected-component { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; padding: 9px; border: 1px solid var(--aito-ai-line); border-radius: 10px; background: var(--aito-ai-accent-soft); }
.marketing__selected-component > strong { font-size: .79rem; overflow-wrap: anywhere; }
.marketing__selected-component > span { margin-right: auto; font-size: .69rem; color: var(--aito-ai-muted); }
.marketing__selected-component > button { flex: 0 0 45px; height: 45px; padding: 0; overflow: hidden; border: 1px solid var(--aito-ai-line); border-radius: 6px; background: var(--aito-ai-bg); cursor: zoom-in; }
.marketing__selected-component img { display: block; width: 100%; height: 100%; object-fit: cover; }
.marketing__lightbox { width: min(850px, 95vw); max-width: 95vw; padding: 14px; color: var(--aito-ai-text); background: var(--aito-ai-surface); }
.marketing__lightbox > header { display: flex; align-items: center; gap: 12px; justify-content: space-between; margin-bottom: 10px; overflow-wrap: anywhere; }
.marketing__lightbox > img { display: block; width: 100%; height: min(70vh, 720px); object-fit: contain; background: var(--aito-ai-bg); }
.marketing__form, .marketing__preview { display: grid; gap: 14px; }
.marketing__model-controls { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr)); gap: 10px; align-items: end; }
.marketing__model-controls label { display: grid; gap: 6px; min-width: 0; font-size: .86rem; color: var(--aito-ai-muted); }
.marketing__model-controls label:first-child { grid-column: 1 / -1; }
.marketing__quote-actions { grid-column: 1 / -1; display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; }
.marketing__quote-actions .q-btn { max-width: 100%; }
.marketing__quote-cost { color: var(--aito-ai-muted); }
.marketing__prompt-ai { color: var(--aito-ai-accent); background: var(--aito-ai-accent-soft); }
.marketing__model-select { grid-column: 1 / -1; min-width: 0; }
.marketing__model-select :deep(.q-field__control) { min-height: 64px; }
.marketing__selected-model { display: grid; gap: 2px; line-height: 1.3; min-width: 0; overflow-wrap: anywhere; padding: 3px 0; }
.marketing__selected-model strong { font-size: .88rem; }
.marketing__selected-model small { font-size: .75rem; color: var(--aito-ai-accent); font-weight: 650; }
.marketing__specialty { grid-column: 1 / -1; display: grid; gap: 2px; color: var(--aito-ai-muted); font-size: .83rem; line-height: 1.45; }
.marketing__specialty strong { color: var(--aito-ai-text); font-size: .74rem; }
:global(.marketing-model-option) { min-height: 72px; }
:global(.marketing-model-option__name) { font-weight: 650; overflow-wrap: anywhere; white-space: normal; }
:global(.marketing-model-option__description) { white-space: normal; line-height: 1.35; overflow-wrap: anywhere; }
.marketing__model-controls select { width: 100%; min-height: 44px; padding: 8px 10px; border: 1px solid var(--aito-ai-line); border-radius: 9px; background: var(--aito-ai-surface); color: var(--aito-ai-text); font: inherit; }
.marketing fieldset { min-width: 0; padding: 0; margin: 0; border: 0; }
.marketing h2, .marketing legend, .marketing__dialog h2 { margin: 0; color: var(--aito-ai-text); font-size: 1rem; font-weight: 730; line-height: 1.4; }
.marketing__dialog { width: min(430px, 100%); }
.marketing__dialog h2 { margin-bottom: 12px; font-size: 1.25rem; }
.marketing__component-dialog-title { display: flex; align-items: center; gap: 9px; min-width: 0; overflow-wrap: anywhere; }
.marketing__component-dialog-title .q-icon { flex: none; color: var(--aito-ai-accent); }
.marketing legend { margin-bottom: 8px; }
.marketing__formats { display: grid; grid-template-columns: repeat(auto-fit, minmax(85px, 1fr)); gap: 6px; }
.marketing__formats label { position: relative; display: grid; place-items: center; gap: 4px; padding: 10px 4px; border: 1px solid var(--aito-ai-line); border-radius: 9px; background: var(--aito-ai-panel); text-align: center; cursor: pointer; }
.marketing__formats label:has(:checked) { color: var(--aito-ai-accent); background: var(--aito-ai-accent-soft); border-color: var(--aito-ai-accent-strong); }
.marketing__formats :is(strong, small) { font-size: .73rem; line-height: 1.2; }
.marketing__formats input, .marketing__drop input { position: absolute; width: 1px; height: 1px; opacity: 0; }
.marketing__formats label:focus-within, .marketing__drop:focus-within { outline: 2px solid var(--aito-ai-accent); outline-offset: 2px; }
.marketing__section-title { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 5px; }
.marketing__drop { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 64px; padding: 8px; border: 1px dashed var(--aito-ai-line); border-radius: 9px; color: var(--aito-ai-accent); background: var(--aito-ai-panel); text-align: center; cursor: pointer; }
.marketing__drop:has(:disabled), .marketing button:disabled { opacity: .55; cursor: default; }
.marketing__references, .marketing__kit { display: flex; flex-wrap: wrap; gap: 7px; list-style: none; margin: 8px 0 0; padding: 0; }
.marketing__kit { display: grid; margin: 0; }
.marketing__kit-heading { margin: 10px 0 5px; font-size: .8rem; line-height: 1.4; font-weight: 700; color: var(--aito-ai-muted); }
.marketing__kit-group { overflow: hidden; border: 1px solid var(--aito-ai-line); background: var(--aito-ai-panel); border-radius: 10px; }
.marketing__kit-group :deep(.q-item) { min-height: 51px; }
.marketing__kit-group :deep(.q-item__section--avatar) { min-width: 27px; padding-right: 6px; color: var(--aito-ai-accent); }
.marketing__kit-group-body { display: grid; gap: 6px; padding: 0 8px 8px; }
.marketing__kit-description { margin: 0; padding: 6px 2px; line-height: 1.35; font-size: .75rem; color: var(--aito-ai-muted); }
.marketing__references li, .marketing__kit li { display: flex; align-items: center; gap: 5px; max-width: 100%; padding: 4px; border: 1px solid var(--aito-ai-line); border-radius: 7px; background: var(--aito-ai-panel); }
.marketing__references img, .marketing__kit img { width: 29px; height: 29px; border-radius: 4px; object-fit: cover; }
.marketing__references span, .marketing__kit span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .8rem; }
.marketing__references button, .marketing__kit button { display: inline-flex; align-items: center; gap: 4px; min-height: 32px; padding: 4px; border: 0; border-radius: 4px; color: var(--aito-ai-text); background: transparent; cursor: pointer; }
.marketing__kit button { min-height: 44px; padding-inline: 7px; }
.marketing__kit button:first-child { min-width: 0; flex: 1; justify-content: start; gap: 8px; text-align: left; }
.marketing__kit button :is(img, .q-icon) { flex: none; }
.marketing__palette { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; }
.marketing__palette li { display: flex; align-items: center; gap: 2px; padding: 2px; border: 1px solid var(--aito-ai-line); border-radius: 7px; background: var(--aito-ai-panel); }
.marketing__palette-color { flex: 1; min-width: 0; min-height: 44px; }
.marketing__palette-color :deep(.q-btn__content) { flex-wrap: nowrap; gap: 8px; }
.marketing__palette-color .q-icon { margin-inline-start: auto; }
.marketing__swatch { flex: none; width: 22px; height: 22px; border: 1px solid var(--aito-ai-line); border-radius: 50%; }
.marketing__palette-dialog { max-width: 350px; }
.marketing__palette-dialog .marketing__actions { margin-top: 12px; }
.marketing__gallery img { width: 49px; height: 49px; }
.marketing__gallery button[aria-pressed=true], .marketing__kit button[aria-pressed=true] { color: var(--aito-ai-accent); background: var(--aito-ai-accent-soft); }
.marketing__primary { min-height: 42px; color: var(--aito-ai-on-accent); background: var(--aito-ai-gradient); font-weight: 750; }
.marketing__canvas, .marketing__result { display: grid; place-items: center; min-height: 250px; padding: 12px; border-radius: 8px; background: var(--aito-ai-bg); }
.marketing__canvas > div { display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 10px; width: auto; height: min(300px, 53vw); max-width: 100%; padding: 12px; border: 1px dashed var(--aito-ai-line); border-radius: 8px; color: var(--aito-ai-muted); background: var(--aito-ai-panel); text-align: center; }
.marketing__result img { display: block; max-width: 100%; max-height: 525px; object-fit: contain; }
.marketing__notice { padding: 9px 12px; border: 1px solid var(--aito-ai-line); border-radius: 8px; background: var(--aito-ai-panel); }
.marketing__notice:has(.marketing__notice-close) { display:flex; align-items:center; gap:8px; }
.marketing__notice-close { margin-left:auto; flex:none; }
.marketing__notice--error { background: var(--aito-ai-error-soft); border-color: var(--aito-ai-error-line); }
.marketing__notice button { color: var(--aito-ai-accent); background: none; border: 0; text-decoration: underline; cursor: pointer; }
.marketing__actions { display: flex; justify-content: end; gap: 8px; }
.marketing__main { background: var(--aito-ai-glow); border-radius: 0 0 22px 22px; }
.marketing__intro h1 { color: var(--aito-ai-text); }
.marketing__form, .marketing__preview { border-color: var(--aito-ai-line); background: linear-gradient(150deg, var(--aito-ai-panel), var(--aito-ai-surface) 64%); }
.marketing__preview h2 { color: var(--aito-ai-text); }
.marketing__canvas, .marketing__result { background: var(--aito-ai-media-bg); }
.marketing__canvas > div { background: linear-gradient(150deg, var(--aito-ai-raised), var(--aito-ai-panel)); border-color: var(--aito-ai-line); color: var(--aito-ai-muted); }
.marketing__formats label:nth-child(2n) { background: var(--aito-ai-panel); }
.marketing__formats label:has(:checked), .marketing__formats label:nth-child(2n):has(:checked) { background: var(--aito-ai-raised); border-color: var(--aito-ai-accent-strong); color: var(--aito-ai-text); }
html[data-aito-ia-theme='light'] .marketing__main { background: none; }
html[data-aito-ia-theme='light'] .marketing__intro h1 { color: var(--aito-ai-text); }
html[data-aito-ia-theme='light'] .marketing__form { border-color: var(--aito-ai-line); background: linear-gradient(150deg, var(--aito-ai-accent-soft), var(--aito-ai-surface) 42%); box-shadow: 0 10px 30px var(--aito-ai-shadow); }
html[data-aito-ia-theme='light'] .marketing__preview { border-color: var(--aito-ai-purple-line); background: linear-gradient(150deg, var(--aito-ai-purple-soft), var(--aito-ai-surface) 62%); box-shadow: 0 10px 30px var(--aito-ai-shadow); }
html[data-aito-ia-theme='light'] .marketing__preview h2 { color: var(--aito-ai-purple); }
html[data-aito-ia-theme='light'] :is(.marketing__canvas, .marketing__result) { background: var(--aito-ai-canvas); }
html[data-aito-ia-theme='light'] .marketing__canvas > div { background: linear-gradient(150deg, var(--aito-ai-surface), var(--aito-ai-purple-soft)); border-color: var(--aito-ai-purple-line); color: var(--aito-ai-purple); }
html[data-aito-ia-theme='light'] .marketing__formats label:nth-child(2n) { background: var(--aito-ai-surface); }
html[data-aito-ia-theme='light'] .marketing__formats label:has(:checked) { background: var(--aito-ai-accent-soft); border-color: var(--aito-ai-accent-strong); }
html[data-aito-ia-theme='light'] .marketing__formats label:nth-child(2n):has(:checked) { background: var(--aito-ai-purple-soft); border-color: var(--aito-ai-purple-line); color: var(--aito-ai-purple); }
@media (max-width: 900px) {
  /* The mobile drawer overlays the page, including during a viewport resize. */
  .marketing .marketing__content { padding-inline: 0 !important; transition-property: padding-top, padding-bottom !important; }
  .marketing__drawer-content { padding-top: calc(16px + env(safe-area-inset-top)); }
}
@media (max-width: 670px) {
  .marketing__bar { grid-template-columns: minmax(0, 1fr) minmax(0, auto); gap: 5px; padding-inline: max(8px, env(safe-area-inset-left)) max(8px, env(safe-area-inset-right)); }
  .marketing__mode { grid-row: 2; grid-column: 1 / -1; justify-self: center; }
  .marketing__navigation, .marketing__brand { gap: 3px; }
  .marketing__brand img { width: 30px; height: 30px; }
  .marketing__balance { font-size: .74rem; }
}
.marketing__desktop-form, .marketing__desktop-form > .marketing__composer-surface, .marketing__desktop-preview { display:contents; }
.marketing__preview-content { display:grid; gap:12px; }
.marketing__composer-heading { display:flex; align-items:center; justify-content:space-between; }
.marketing__composer-heading h2 { flex:1; margin:0; font-size:1.1rem; line-height:1.4; font-weight:700; }
@media (max-width: 760px), (pointer: coarse) and (orientation: landscape) and (max-width: 960px) and (max-height: 500px) {
  .marketing__grid { display:contents; }
  .marketing__canvas, .marketing__result { min-height:0; }
  .marketing__formats { grid-template-columns:repeat(auto-fit, minmax(72px, 1fr)); }
  .marketing__composer-surface {
    display:grid; grid-template-rows:auto auto minmax(0,1fr) auto; align-content:stretch; gap:6px;
    width:100%; overflow:hidden; padding:env(safe-area-inset-top) max(8px,env(safe-area-inset-right)) env(safe-area-inset-bottom) max(8px,env(safe-area-inset-left));
    background:var(--aito-ai-bg); color:var(--aito-ai-text);
  }
  .marketing__quote-footer {
    min-width:0; padding:8px 6px 10px; background:var(--aito-ai-bg);
    border-top:1px solid var(--aito-ai-line);
  }
  .marketing__quote-footer :deep(.marketing__quote-actions) { display:grid; justify-items:stretch; gap:5px; }
  .marketing__quote-footer :deep(.marketing__primary) { min-height:46px; padding-block:7px; }
  .marketing__quote-footer :deep(.marketing__quote-cost) { grid-row:1; font-size:.77rem; }
  .marketing__quote-footer :deep(.marketing__notice) { max-height:20dvh; overflow:auto; margin:0; font-size:.8rem; }
  .marketing__composer-heading { padding-inline:6px; }
  .marketing__preview-strip {
    display:flex; align-items:center; gap:10px; min-width:0; padding:6px 12px 6px 7px; text-align:left;
    color:var(--aito-ai-text); background:var(--aito-ai-panel); border:1px solid var(--aito-ai-line); border-radius:12px; cursor:zoom-in;
  }
  .marketing__preview-strip:focus-visible { outline:2px solid var(--aito-ai-accent); outline-offset:-2px; }
  .marketing__preview-thumb {
    flex:none; display:grid; place-items:center; width:52px; height:46px; color:var(--aito-ai-muted);
    background:var(--aito-ai-media-bg); border-radius:6px; overflow:hidden;
  }
  .marketing__preview-thumb img { width:100%; height:100%; object-fit:contain; }
  .marketing__preview-frame { display:grid; place-items:center; height:26px; max-width:100%; background:var(--aito-ai-panel); border:1px dashed var(--aito-ai-line); border-radius:3px; }
  .marketing__preview-copy { flex:1; min-width:0; display:grid; gap:2px; }
  .marketing__preview-copy strong { font-size:.92rem; line-height:1.2; }
  .marketing__preview-copy small { font-size:.75rem; line-height:1.3; color:var(--aito-ai-muted); }
  .marketing__preview { display:flex; flex-direction:column; gap:8px; padding:max(8px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left)); overflow:hidden; }
  .marketing__preview > .marketing__section-title { flex:none; margin:0; }
  .marketing__preview h2 { flex:1; font-size:1.05rem; line-height:1.3; font-weight:700; margin:0; }
  .marketing__preview-content { min-height:0; overflow:auto; overscroll-behavior:contain; }
  .marketing__preview .marketing__result img { width:100%; max-height:calc(100dvh - 128px); }
  .marketing__preview .marketing__canvas > div { width:min(100%, calc(66dvh * var(--preview-ratio))); height:auto; }
  .marketing__form { width:100%; min-height:0; overflow-y:auto; overscroll-behavior:contain; align-content:start; }
  .marketing__form fieldset { border:0; min-width:0; margin:0; padding:0; }
  .marketing__form legend { margin-bottom:.5rem; font-weight:700; }
  .marketing__form h2 { font-size:1.05rem; margin:0; line-height:1.35; }
  .marketing__main { padding-bottom:calc(85px + env(safe-area-inset-bottom)); }
}
</style>
