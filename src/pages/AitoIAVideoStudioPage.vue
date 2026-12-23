<script setup>
import AitoVideoModelGallery from 'components/AitoVideoModelGallery.vue'
import PagedResults from 'src/components/PagedResults.vue'
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { QDialog, useMeta, useQuasar } from 'quasar'
import { useRoute, useRouter } from 'vue-router'
import { api } from 'boot/axios'
import AitoIAModeSwitch from 'components/AitoIAModeSwitch.vue'
import AitoGenerationIndicator from 'components/AitoGenerationIndicator.vue'
import AitoAboutLink from 'components/AitoAboutLink.vue'
import AitoStudioProjectPicker from 'components/AitoStudioProjectPicker.vue'
import AitoStudioComponentMenu from 'components/AitoStudioComponentMenu.vue'
import AitoIAThemeToggle from 'components/AitoIAThemeToggle.vue'
import AitoStudioVideoRemake from 'components/AitoStudioVideoRemake.vue'
import AitoVideoModelCarousel from 'components/AitoVideoModelCarousel.vue'
import AitoStudioReferenceCards from 'components/AitoStudioReferenceCards.vue'
import AitoVideoModelSelect from 'components/AitoVideoModelSelect.vue'
import AitoFactoryReferences from 'components/AitoFactoryReferences.vue'
import AitoVideoAudioToggle from 'components/AitoVideoAudioToggle.vue'
import AitoStudioFrameAdjust from 'components/AitoStudioFrameAdjust.vue'
import AitoMasterAudioTimeline from 'components/AitoMasterAudioTimeline.vue'
import AitoMasterTimeline from 'components/AitoMasterTimeline.vue'
import { masterClock } from 'src/services/aitoiaMasterTimeline'
import AitoStudioToolRail from 'components/AitoStudioToolRail.vue'
import AitoProjectScenesPanel from 'components/AitoProjectScenesPanel.vue'
import AitoComponentPrompt from 'components/AitoComponentPrompt.vue'
import { studioPromptLength, studioPromptRequest } from 'src/services/aitoiaStudioPrompt'
import AitoMarketingStyles from 'components/AitoMarketingStyles.vue'
import { libraryReferenceType, libraryReferenceMetadata, loadLibraryReference } from 'src/services/aitoiaLibraryReference'
import AitoGiphyReferences from 'components/AitoGiphyReferences.vue'
import AitoTrendingVideos from 'components/AitoTrendingVideos.vue'
import AitoStudioIntroVideo from 'components/AitoStudioIntroVideo.vue'
import AitoDeviceMediaDownload from 'components/AitoDeviceMediaDownload.vue'
import { isAppleMobile } from 'src/services/aitoiaDeviceMedia'
import { downloadTrendingVideo, downloadUgcVideo } from 'src/services/aitoTrendingVideos'
import { aitoTrendingVideo } from 'src/data/higgsfieldReferenceCollections'
import { ugcCreator } from 'src/data/ugcCreators'
import AitoStudioGenerationFooter from 'components/AitoStudioGenerationFooter.vue'
import AitoStudioFooterShortcuts from 'components/AitoStudioFooterShortcuts.vue'
import AitoVideoUpscale from 'components/AitoVideoUpscale.vue'
import AitoElevenLabsAudio from 'components/AitoElevenLabsAudio.vue'
import AitoUgcCreatorFields from 'components/AitoUgcCreatorFields.vue'
import { maxUgcDescription, normalizeUgcDraft, ugcRenderPrompt, ugcVideoModels } from 'src/services/aitoUgcCreator'
import { filesForComponent, normalizeComponent, componentReferenceEntries, componentMentionLabel, hasComponentMention, componentTitleFromFilename, MAX_COMPONENT_FILES } from 'src/services/aitoiaComponentReferences'
import { normalizeStudioReferenceRoles, resolveStudioReferences, studioReferenceMedia, removeStudioReferenceMention } from 'src/services/aitoiaStudioReferenceRoles'
import { prepareCompatibleVideo, videoReferenceAccept } from 'src/services/aitoiaVideoCompatibility'
import { commonVideoType } from 'src/services/aitoiaVideoCompatibility'
import { maxMasterAudioTracks, narrationMix, normalizeMasterAudioTrack, normalizeSceneVolume, placeMasterAudio, sceneAudioTracks, sceneFileStem, scheduledMasterAudio } from 'src/services/aitoiaMasterEdit'
import { vGrabScroll } from 'src/directives/grabScroll'
import { vStudioMenuSwipe } from 'src/directives/studioMenuSwipe'
import { visualComponentFile, componentGenerationContext } from 'src/services/aitoiaComponentMedia'
import AitoVideoProgress from 'components/AitoVideoProgress.vue'
import { aitoTokenCost, aitoTokens, usd, useAitoIA } from 'src/composables/useAitoIA'
import { useAitoStudioProjects } from 'src/composables/useAitoStudioProjects'
import { useAitoWorkGuard } from 'src/composables/useAitoWorkGuard'
import { gptVideoModel, studioGenerationMode, studioVideoModels, upcomingVideoModels, videoAspectPreview, videoCatalog, videoModelDurationLabel, videoModelPreview,
  videoModelSpecialty, videoModelTags, videoSourceRange } from 'src/data/aitoiaVideoCatalog'
import { giphyAttribution, linkedGiphyScene, storedComponentMedia, snapshotLinkedComponent } from 'src/services/aitoiaGiphyAttribution'
import { readAnswer } from 'src/services/aitoiaChat'
import { fileFromImage } from 'src/services/aitoiaArtifacts'
import { animateMotionArtwork, fitMotionImage, maxMotionArtwork, motionArtworkFile, motionArtworkTypes, prepareMotionReference, readMotionBackground } from 'src/services/aitoiaMotionArtwork'
import { downloadAitoIAFile, zipAitoIAFiles } from 'src/services/aitoiaArchive'
import { readStudioProject } from 'src/services/aitoiaStudioArchive'
import { archiveProjectStoryboards, maxStoryboardPromptLength, newProjectStoryboard, normalizeProjectStoryboards, unlinkStoryboardComponent, storyboardType } from 'src/services/aitoiaStoryboard'
import { isStudioAudioSource, maxStudioAudioBytes, soundComponentType } from 'src/services/aitoiaStudioAudio'
import { confirmStudioRemoval } from 'src/services/aitoiaStudioConfirm'
import { useAitoAvailability } from 'src/composables/useAitoAvailability'
import { useAitoIATheme } from 'src/composables/useAitoIATheme'
import { createVideoProjectLinks, isVideoGenerationId } from 'src/services/aitoiaVideoProjectLinks'
import { AITOIA_RETENTION_MS } from 'src/services/aitoiaLocal'
import { clearVideoDraft, readVideoDraft } from 'src/services/aitoiaVideoDraft'
import { fetchReelFile, takeStagedReel } from 'src/services/instagramReel'
import { createVideoReleaseMonitor, mergeVideoGeneration, releasedVideoMessage, releasePendingMessage, videoReleasePending } from 'src/services/aitoiaVideoRelease'
import { removedGeneration } from 'src/services/aitoiaGenerationActivity'
import { canRetryVideoSubmission, listVideoGenerations, masterGenerationPlan, sameVideoGeneration, updateTrackedVideoJob, videoGenerationActive, videoGenerationExpiry } from 'src/services/aitoiaVideoJobs'
import { closeStudioMedia, cutDuration, cutStudioScene, drawStudioFrame, studioMasterFormat, maxStudioScenes, openStudioMedia,
  recordStudioVideo, sceneSeconds, splitStudioClip, studioFrame, studioNarration, studioRenderSize, studioSubtitles, studioTimeline, studioVideoExports, videoFormats } from 'src/services/aitoiaVideo'
import { cleanSceneScript, normalizeVoiceReference, parseVideoPlan, sceneScriptSeconds, studioAiSeconds, voiceComponentType } from 'src/services/aitoiaVideoPlan'
import { factoryOffers, factoryQuoteTotal, factorySceneCount, parseFactoryPlan, factoryStyles, factoryPlanPrompt, factoryScenePrompt, normalizeFactoryDraft } from 'src/services/aitoContentFactory'
import { sortVideoModelsByPrice } from 'src/services/aitoVideoModelSorting'
import { sampleLocalVideoFrames, captureTransitionFrame, checkImageReference, normalizeVideoReference, putImageReference, putVideoReference, putVoiceReference, readGeneratedClipForJob, safeVideoUrl, sampleVideoFrames } from 'src/services/aitoiaVideoRemote'
import 'src/css/aitoia-theme.css'

const AuthDialog = defineAsyncComponent(() => import('components/AuthDialog.vue'))
const AitoIAWallet = defineAsyncComponent(() => import('components/AitoIAWallet.vue'))
const AitoStudioTools = defineAsyncComponent(() => import('components/AitoStudioTools.vue'))
const AitoStudioComponentsPanel = defineAsyncComponent(() => import('components/AitoStudioComponentsPanel.vue'))
const AitoReelCutter = defineAsyncComponent(() => import('components/AitoReelCutter.vue'))
const AitoStudioCodeRender = defineAsyncComponent(() => import('components/AitoStudioCodeRender.vue'))
const AitoVideoStoryboard = defineAsyncComponent(() => import('components/AitoVideoStoryboard.vue'))
const wallet = useAitoIA({ chatHistory: false, allowAdmin: true })
const { isDark } = useAitoIATheme()
const { videoInMaintenance } = useAitoAvailability()
const { signedIn, adminMode, status, walletId, accountId, models } = wallet
const astra = computed(() => models.value.find(model => model.id === gptVideoModel.id))
const planningModelId = ref('')
const chosenPlanningModel = computed(() => models.value.find(model => model.id === planningModelId.value))
const route = useRoute()
const router = useRouter()
const testerMode = computed(() => route.name === 'video-studio-tester')
useMeta(() => testerMode.value ? {
  title: 'AitoIA | Estúdio de vídeo de testes',
  meta: { robots: { name: 'robots', content: 'noindex, nofollow' } },
} : {})
watch(adminMode, current => {
  if (!current && testerMode.value) router.replace({ name: 'admin-login', query: { redirect: route.fullPath } })
})
const authOpen = ref(false)
const authMode = ref('register')
const walletOpen = ref(false)
const reelToCut = shallowRef(null)
const savedReelInput = ref(null)
const deviceDownload = ref(null)
function saveDeviceMedia(file, filename, title) {
  return deviceDownload.value?.start(file, { filename, title: title || filename })
}
function prepareDownloadVideo(file, signal) {
  return prepareCompatibleVideo(file, { post: signedIn.value ? wallet.access().post : undefined, signal, preserveResolution: true })
}
function downloadComponent({ id, index = 0 }) {
  const item = projectComponents.value.find(component => component.id === id)
  const file = filesForComponent(item)[index]
  if (file) void saveDeviceMedia(file, file.name, item.title)
}
const cutSourcesOpen = ref(false)
const frameAdjust = shallowRef(null)
const cropInput = ref(null)
const cropSourcesOpen = ref(false)
const toolsBusy = ref(false)
const tabs = [
  { id: 'ai', label: 'Explorar', icon: 'mdi-compass-outline' },
  { id: 'scenes', label: 'Vídeo Master', icon: 'mdi-filmstrip' },
  { id: 'storyboard', label: 'Storyboard', icon: 'mdi-view-dashboard-edit-outline' },
  { id: 'ferramentas', label: 'Ferramentas', icon: 'mdi-tools' },
  { id: 'voice', label: 'Vozes e Locução', icon: 'mdi-waveform' },
]
const productionTools = [
  { id: 'code', label: 'Vídeo por código', icon: 'mdi-code-tags', description: 'Crie cenas de motion gráfico com templates e código.' },
]
const defaultProjectName = 'Novo Projeto'
const defaultProjectColor = '#13BC9D'
const title = ref(defaultProjectName)
const projectTitle = computed(() => title.value.trim() || defaultProjectName)
const projectColor = ref(defaultProjectColor)
const projectColorOpen = ref(false)
const startingTab = () => {
  if (route.query.recortarReel || ['reels', 'gifs'].includes(route.query.tab)) return 'ferramentas'
  if ([...tabs, ...productionTools].some(item => item.id === route.query.tab)) return route.query.tab
  return testerMode.value ? 'code' : 'ai'
}
const tab = ref(startingTab())
const primaryTab = computed(() => tab.value === 'code' ? 'ai' : tab.value)
const toolsSection = computed(() => route.query.recortarReel || route.query.tab === 'reels' ? 'reels' : route.query.ferramenta)
const toolsVisited = ref(tab.value === 'ferramentas')
const codeControlsOpened = ref(tab.value === 'code')
watch([() => route.path, () => route.query.tab, () => route.query.recortarReel], () => { tab.value = startingTab() })
watch(tab, value => {
  if (value === 'ferramentas') toolsVisited.value = true
  if (value === 'code') codeControlsOpened.value = true
})
const formatId = ref('auto')
const format = computed(() => studioMasterFormat(formatId.value, scenes.value))
const generationRatio = computed(() => videoFormats.find(item => item.id === format.value.id).label)
const freshScene = (fields = {}) => ({ id: crypto.randomUUID(), duration: 5, offset: 0, heading: '', caption: '', media: null, ...fields })
const scenes = shallowRef([])
const sceneId = ref('')
const selectedScene = computed(() => scenes.value.find(scene => scene.id === sceneId.value))
const selectedSceneFormat = computed(() => videoFormats.find(item => item.id === selectedScene.value?.formatId) || format.value)
const previewFormat = computed(() => previewMode.value === 'scene' ? selectedSceneFormat.value : format.value)
const timeline = computed(() => studioTimeline(scenes.value))
const selectedSegment = computed(() => timeline.value.segments.find(({ scene }) => scene.id === sceneId.value))
const range = computed(() => previewMode.value === 'scene' && selectedSegment.value
  ? selectedSegment.value : { start: 0, end: timeline.value.duration })
const narrationText = ref('')
const narration = shallowRef(null)
const masterAudioTracks = shallowRef([])
const masterAudioElements = new Map()
const masterAudioInput = ref(null)
const masterAudioEditor = ref(null)
let masterAudioTarget = null
const voicePreview = shallowRef(null)
const elevenLabsAudio = ref(null)
const voiceProvider = ref('elevenlabs')
const recording = shallowRef(null)
const generated = shallowRef(null)
const clipLibrary = shallowRef([])
const projectScenesOpen = ref(false)
const masterPreview = ref(null)
const codeClips = computed(() => clipLibrary.value.filter(clip => clip.kind === 'code'))
const codeClip = computed(() => codeClips.value.find(clip => clip.id === generated.value?.id) || codeClips.value[0])
const codeSuggestion = shallowRef(null)
const codeBackgroundFile = shallowRef(null)
const artworkOpen = ref(false)
const artworkPrompt = ref('')
const artworkFiles = ref([])
const artworkOutput = ref('image')
const artworkMotion = ref('zoom')
const artworkQuote = shallowRef(null)
const artworkResult = shallowRef(null)
const artworkPreview = ref('')
const artworkBusy = computed(() => ['artwork-quote', 'artwork-generate', 'artwork-animate'].includes(busy.value))
watch([artworkPrompt, artworkFiles, artworkOutput, artworkMotion], () => { artworkQuote.value = null })
watch(artworkResult, (file, _, onCleanup) => {
  artworkPreview.value = file ? URL.createObjectURL(file) : ''
  const url = artworkPreview.value
  if (url) onCleanup(() => URL.revokeObjectURL(url))
}, { flush: 'sync' })
const codeVideo = ref(null)
const codePoster = ref('')
watch([codeVideo, codeClip], ([video, clip], _, onCleanup) => {
  if (!video || !clip?.file || clip.expired) return
  const controller = new AbortController()
  let posterUrl = ''
  async function setPoster() {
    if (!Number.isFinite(video.duration) || video.duration <= 0 || !video.videoWidth || !video.videoHeight) return
    const ratio = video.videoWidth === video.videoHeight ? '1:1' : video.videoWidth < video.videoHeight ? '9:16' : '16:9'
    try {
      const frame = await captureTransitionFrame(clip.file, 'start', ratio, '480p',
        AbortSignal.any([controller.signal, AbortSignal.timeout(4000)]), video.duration * .4)
      if (controller.signal.aborted) return
      posterUrl = URL.createObjectURL(frame)
      codePoster.value = posterUrl
    } catch { /* Keep the browser's native first frame when a poster is unavailable. */ }
  }
  video.addEventListener('loadedmetadata', setPoster, { once: true })
  if (video.readyState >= 1) {
    video.removeEventListener('loadedmetadata', setPoster)
    void setPoster()
  }
  onCleanup(() => {
    controller.abort()
    video.removeEventListener('loadedmetadata', setPoster)
    if (posterUrl) URL.revokeObjectURL(posterUrl)
    codePoster.value = ''
  })
}, { flush: 'post' })
const removedGeneratedIds = shallowRef([])
const dismissedStudioIds = new Set()
const dismissedStudioRequests = new Set()
const wasRemovedGeneration = item => Boolean(item && (dismissedStudioIds.has(item.id) ||
  removedGeneratedIds.value.includes(item.id) || dismissedStudioRequests.has(item.requestId)))
watch(accountId, () => { dismissedStudioIds.clear(); dismissedStudioRequests.clear() }, { flush: 'sync' })
const trackedJobs = shallowRef([])
const setJob = job => { trackedJobs.value = updateTrackedVideoJob(trackedJobs.value, job) }
const removeJob = job => { trackedJobs.value = trackedJobs.value.filter(item => !sameVideoGeneration(item, job)) }
const scriptInQueue = id => Boolean(id) && trackedJobs.value.some(job => job.scriptTarget?.id === id)
const transitionInQueue = (from, to) => trackedJobs.value.some(job => job.afterSceneId === from && job.timelineTransition?.beforeSceneId === to)
const prompt = ref('')
const scriptPrompt = ref('')
const masterScript = ref('')
const sceneScripts = shallowRef([])
const storyboards = shallowRef(normalizeProjectStoryboards())
const activeBoard = computed(() => storyboards.value.boards.find(board => board.id === storyboards.value.activeId))
const storyboardDraft = computed({
  get: () => activeBoard.value.draft,
  set: draft => {
    storyboards.value = { ...storyboards.value, boards: storyboards.value.boards.map(board =>
      board.id === storyboards.value.activeId ? { ...board, draft } : board) }
  },
})
function chooseStoryboard(id) {
  if (busy.value || storyboardDraft.value.pending || !mayEdit.value) return
  storyboards.value = { ...storyboards.value, activeId: id }
}
function addStoryboard() {
  if (busy.value || storyboardDraft.value.pending || !mayEdit.value) return
  const board = newProjectStoryboard(`Storyboard ${storyboards.value.boards.length + 1}`)
  storyboards.value = { activeId: board.id, boards: [...storyboards.value.boards, board] }
}
const scriptOpen = ref(false)
const scriptTarget = shallowRef(null)
const scriptError = ref('')
const canvas = ref(null)
const imageInput = ref(null)
const importInput = ref(null)
const audioInput = ref(null)
const referenceInput = ref(null)
const imageReferenceInput = ref(null)
const playhead = ref(0)
const playing = ref(false)
const previewMode = ref('all')
const inventoryOpen = ref(false)
const inventoryQuery = ref('')
const inventoryProject = ref('')
const inventoryClips = shallowRef([])
const inventoryLoading = ref(false)
const inventoryError = ref('')
const projectComponents = shallowRef([])
const artworkComponents = computed(() => projectComponents.value.filter(({ file }) =>
  file?.size > 0 && file.size <= maxMotionArtwork && motionArtworkTypes.includes(file.type)))
const artworkSaved = computed(() => Boolean(artworkResult.value && projectComponents.value.some(item => item.file === artworkResult.value)))
const remakeDraft = shallowRef(null)
const remakeRevision = ref(0)
const remakeEditor = ref(null)
const sceneObjectsType = 'Objetos da cena'
const canonicalComponentType = type => type === 'Modelos de cena' ? sceneObjectsType : type
const builtInComponentNames = {
  Personagens: 'Personagem',
  Cenas: 'Cena',
  [sceneObjectsType]: 'Objeto da cena',
  Cenários: 'Cenário',
  Roteiros: 'Roteiro',
  [libraryReferenceType]: 'Referência',
  [storyboardType]: 'Storyboard',
  [voiceComponentType]: 'Voz',
  [soundComponentType]: 'Som',
}
const builtInComponentTypes = Object.keys(builtInComponentNames)
const componentTypes = ref([...builtInComponentTypes])
const sortedComponentTypes = computed(() => [...componentTypes.value].sort((a,b) => a.localeCompare(b,'pt-BR',{sensitivity:'base'})))
const menuComponentTypes = computed(() => sortedComponentTypes.value.filter(type => type !== storyboardType))
const componentIcons = {
  Personagens: 'mdi-account-outline',
  Cenas: 'mdi-filmstrip',
  [sceneObjectsType]: 'mdi-shape-outline',
  Cenários: 'mdi-image-outline',
  Roteiros: 'mdi-script-text-outline',
  [libraryReferenceType]: 'mdi-image-multiple-outline',
  [storyboardType]: 'mdi-view-grid-outline',
  [voiceComponentType]: 'mdi-waveform',
  [soundComponentType]: 'mdi-music-note',
}
const componentType = ref('Cenas')
const componentName = computed(() => Object.hasOwn(builtInComponentNames, componentType.value)
  ? builtInComponentNames[componentType.value] : componentType.value)
const componentOpen = ref(false)
const componentForm = shallowRef(null)
const editingComponent = ref(false)
const componentPosters = shallowRef(new Map())
const toolComponentGroups = computed(() => sortedComponentTypes.value.map(name => ({
  name, singular: builtInComponentNames[name] || 'componente',
  icon: componentIcons[name], manageable: true,
  items: projectComponents.value.filter(item => item.type === name).map(item => ({
    id: item.id, title: item.title, description: item.prompt,
    previews: filesForComponent(item).map(file => ({ url: componentPosters.value.get(file), type: file.type, label: file.name })).filter(preview => preview.url),
  })),
})))
const voiceLibraryGroups = computed(() => toolComponentGroups.value.filter(group => [voiceComponentType, soundComponentType].includes(group.name)))
const isRemakeReference = () => true
const remakeReferences = computed(() => projectComponents.value
  .map(item => ({ ...item, url: componentPosters.value.get(item.file) || '' })))
const componentError = ref('')
const componentLoading = ref(false)
const voiceComponents = computed(() => projectComponents.value.filter(item => item.type === voiceComponentType && item.file))
const voiceReferenceId = ref('')
const promptComponentIds = ref([])
const masterComponentIds = ref([])
const activeComponentIds = computed(() => new Set([...promptComponentIds.value, ...masterComponentIds.value]))
const componentRoles = ref({})
const generationFooter = ref(null)
const componentsById = computed(() => new Map(projectComponents.value.map(item => [item.id, item])))
const mentionedComponents = computed(() => [...activeComponentIds.value].map(id => componentsById.value.get(id)).filter(Boolean))
const promptComponents = computed(() => componentReferenceRows.value.map(row => row.component))
const upscaleEditor = ref(null)
const voiceReference = computed(() => voiceComponents.value.find(item => item.id === voiceReferenceId.value))
const acceptsVoiceReference = computed(() => selectedConfig.value?.audioReference === true)
const componentTypeName = ref('')
const saveClipOpen = ref(false)
const destinationProject = ref('')
const savingClip = ref(false)
const projectsOpen = ref(false)
let menuAutoTimer
watch(projectsOpen, () => clearTimeout(menuAutoTimer))
const composerOpen = ref(false)
const composerFullscreen = ref(false)
const generationIndicator = ref(null)
const promotionDismissed = ref(false)
const masterOverviewOpen = ref(true)
const masterAddOpen = ref(false)
const appendToMaster = ref(false)
const masterSettings = ref(null)
const projectScenesPanel = ref(null)
const exportResult = ref(null)
const narrationLength = ref(0)
const originalTracks = computed(() => sceneAudioTracks(timeline.value))
const extraTracks = computed(() => {
  const tracks = masterAudioTracks.value.filter(track => !track.sceneId || scenes.value.some(scene => scene.id === track.sceneId))
  if (narration.value?.file) tracks.unshift(normalizeMasterAudioTrack({
    id: 'narration', title: 'Locução', file: narration.value.file, ...narrationMix(narration.value.mix),
    duration: Number.isFinite(narrationLength.value) && narrationLength.value > 0 ? narrationLength.value : timeline.value.duration,
  }))
  return tracks
})
const masterTracks = computed(() => [...originalTracks.value, ...extraTracks.value])
// The video player supplies the sound for linked clips. Detached clips use
// their own clock, just like voice-over, effects and imported audio.
const playbackTracks = computed(() => scheduledMasterAudio(
  masterTracks.value.filter(track => !track.sourceId || !track.sceneId), timeline.value))
watch(playbackTracks, tracks => {
  for (const [id, entry] of masterAudioElements) {
    if (!tracks.some(track => track.id === id && track.file === entry.file)) discardMasterAudio(id)
  }
})
watch(() => narration.value?.file, () => { narrationLength.value = 0 })
function chooseMasterAction(mode) {
  masterAddOpen.value = false
  if (mode === 'component') openComponents('Cenas')
  else openMasterGeneration(mode)
}
function showMasterSettings() {
  const settings = masterSettings.value
  if (!settings) return
  settings.open = true
  settings.scrollIntoView({ block: 'start' })
}
watch(composerOpen, open => { if (open && tab.value === 'scenes') pause() })
watch(tab, () => { masterAddOpen.value = false; appendToMaster.value = false })
const generateAudio = ref(true)
watch(tab, value => { if (!['ai', 'code'].includes(value)) { composerFullscreen.value = false; composerOpen.value = false } })
watch(composerFullscreen, full => {
  if (full && tab.value === 'scenes' && playing.value) pause()
})
const releaseMonitor = createVideoReleaseMonitor()
const studioHeader = ref(null)
const workspace = ref(null)
const headerHeight = ref(104)
const masterHeaderVisible = ref(true)
function fitCompactMaster() {
  if (tab.value !== 'scenes' || screen.width > 900 || !workspace.value) return
  // Short phones cannot fit both the app bar and the playback/track controls.
  if (screen.height <= 700 || window.scrollY > headerHeight.value) {
    const top = workspace.value.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: Math.max(0, top - 4), behavior: 'instant' })
  }
}
function onStudioScroll({ position }) {
  if (tab.value !== 'scenes' || screen.width > 900) return
  masterHeaderVisible.value = position <= 28
  // Grow the picture into the space released by the app bar and project heading.
  workspace.value?.style.setProperty('--master-scroll', Math.min(Math.max(0, position), headerHeight.value + 60) + 'px')
}
const editorTabs = ref(null)
const editorTabsHeight = ref(56)
let headerObserver
const draft = shallowRef(null)
const history = shallowRef([])
const sourceFrames = shallowRef([])
const insertionAfter = ref(null)
const timelineTransition = shallowRef(null)
const transitionDialogOpen = ref(false)
const transitionFileInput = ref(null)
const progress = ref(0)
const busy = ref('')
const error = ref('')
const { notify, screen } = useQuasar()
watch([tab, () => screen.width], () => {
  masterHeaderVisible.value = true
  workspace.value?.style.removeProperty('--master-scroll')
  onStudioScroll({ position: window.scrollY })
}, { flush: 'post' })
const mobileSceneEditor = computed(() => screen.width <= 900 || (projectsOpen.value && screen.width < 1260))
const sceneEditorOpen = ref(false)
watch([mobileSceneEditor, tab], () => { sceneEditorOpen.value = false })
watch(selectedScene, scene => { if (!scene) sceneEditorOpen.value = false })
async function openSceneEditor() {
  if (!selectedScene.value) return
  pause()
  sceneEditorOpen.value = true
  if (mobileSceneEditor.value) return
  await nextTick()
  masterPreview.value?.scrollIntoView({ block: 'nearest' })
  sceneEditor.value?.focus({ preventScroll: true })
}
watch(error, message => {
  if (message) notify({ type: 'negative', position: 'top', message, timeout: 6000, closeBtn: 'Fechar' })
}, { flush: 'sync' })
const notice = ref('')
// Keep import / save feedback from shifting the playhead under the pointer.
watch(notice, message => {
  if (!message || tab.value !== 'scenes') return
  notify({ message, position: 'top', timeout: 3000, actions: [{ icon: 'mdi-close', color: 'white', 'aria-label': 'Fechar' }] })
  notice.value = ''
})
const options = shallowRef(null)
const optionsLoading = ref(false)
const optionsError = ref('')
const voice = ref('')
const videoModel = ref('')
const referenceModelId = ref('')
const videoOption = ref('')
const separateGenerationModes = new Set(['remake', 'gallery', 'upscale', 'content-factory'])
const selectedGenerationMode = ref('text')
// Dedicated editors live in Explore. Keep their selection when visiting the master.
const generationMode = computed({
  get: () => tab.value === 'scenes' && separateGenerationModes.has(selectedGenerationMode.value) ? 'text' : selectedGenerationMode.value,
  set: mode => { selectedGenerationMode.value = mode },
})
const modelGalleryOpen = ref(false)
const modelGalleryGeneration = ref('')
const modelGalleryScene = ref(null)
const modelListOpen = ref(true)
const reference = shallowRef(null)
const referenceImages = shallowRef([])
const transitionClips = shallowRef([null, null])
const transitionLabels = ['1. Clipe de saída', '2. Clipe de entrada']
const transitionProjectClips = computed(() => {
  const clips = clipLibrary.value.filter(clip => clip.file?.type.startsWith('video/') &&
    !clip.expired && (!clip.expiresAt || clip.expiresAt > Date.now()))
  const clipIds = new Set(clips.map(clip => clip.id))
  const components = projectComponents.value.flatMap(item => {
    if (item.type !== 'Cenas' || clipIds.has(item.sourceClipId)) return []
    const file = filesForComponent(item).find(file => file.type.startsWith('video/'))
    return file ? [{ id: item.id, title: item.title, file }] : []
  })
  return [...clips, ...components]
})
const referenceAnalysis = ref('')
const videoQuote = shallowRef(null)
const sourceDurationIssue = shallowRef(null)
const tokenCost = cents => aitoTokenCost(cents, status.value?.aitoTokensPerUsd ?? options.value?.aitoTokensPerUsd)
const quoteCost = computed(() => tokenCost(videoQuote.value?.billedUsdCents))
const referenceGalleryEnabled = false
const AitoVideoReferencesGallery = defineAsyncComponent(() => import('components/AitoVideoReferencesGallery.vue'))
const generationModes = [
  { id: 'text', label: 'Criar por texto', icon: 'mdi-text-box-outline', description: 'Gere um vídeo com IA a partir de uma descrição.' },
  { id: 'remake', label: 'Refazer vídeos', icon: 'mdi-movie-roll', description: 'Divida um vídeo em trechos e recrie cada cena.' },
  { id: 'cartoon', label: 'Desenho animado', icon: 'mdi-animation-play-outline', description: 'Crie cenas animadas no estilo de cartoons e anime.' },
  { id: 'genjutsu', label: 'Trocar Personagens', icon: 'mdi-motion-play-outline', description: 'Transfira movimentos ou substitua personagens com referências.' },
  { id: 'transition', label: 'Transição entre vídeos', icon: 'mdi-transition', description: 'Crie uma transição de um trecho para o próximo.' },
  { id: 'reference', label: 'Remixar com referência', icon: 'mdi-movie-open-edit-outline', description: 'Combine referências visuais e crie um novo vídeo.' },
  { id: 'edit', label: 'Editar vídeo-base', icon: 'mdi-filmstrip-box-multiple', description: 'Altere um vídeo existente seguindo sua descrição.' },
  { id: 'upscale', label: 'Upscale Video', icon: 'mdi-arrow-expand-all', description: 'Aumente a resolução e restaure detalhes de um vídeo.' },
  { id: 'ugc-creator', label: 'UGC Creator', icon: 'mdi-account-voice', description: 'Crie um vídeo de influenciador digital com referências, voz e falas.' },
  { id: 'content-factory', label: 'Conteúdo explicativo', icon: 'mdi-movie-open-star-outline', description: 'Fluxo automático da Aito para roteiro e três cenas verticais via API.' },
  { id: 'gpt-video', label: 'GPT Video', icon: 'mdi-code-tags', description: 'Crie animações curtas em MP4 ou GIF com o GPT-6.3 Astra.' },
  { id: 'continuation', label: 'Continuar cena', icon: 'mdi-movie-open-outline', description: 'Prolongue a cena a partir de seu quadro final.' },
  ...(referenceGalleryEnabled ? [{ id: 'gallery', label: 'Referências', icon: 'mdi-play-box-multiple-outline' }] : []),
]
const studioTools = computed(() => [
  ...generationModes.filter(mode => mode.id !== 'continuation' || generationMode.value === mode.id),
  ...productionTools,
])
const galleryGenerationTypes = generationModes.filter(mode => mode.id !== 'gallery')
const generationTab = computed(() => primaryTab.value === 'ai' || tab.value === 'scenes')
const activeTool = computed(() => ['ai', 'scenes'].includes(tab.value) ? generationMode.value : tab.value)
const gptVideoMode = computed(() => generationMode.value === 'gpt-video')
const gptVideoPath = '/aitoia/video/studio/gpt-video'
const gptVideoPrompt = ref('')
const gptVideoFormat = ref('mp4')
const gptVideoAspect = ref('16:9')
const gptVideoSeconds = ref(5)
const gptVideoQuote = shallowRef(null)
const gptVideoAttempt = shallowRef(null)
const gptVideoResult = shallowRef(null)
const gptVideoInput = ref(null)
const gptVideoPending = computed(() => ['submitted', 'processing', 'uncertain'].includes(gptVideoAttempt.value?.status))
const mayQuoteGptVideo = computed(() => Boolean(astra.value && gptVideoPrompt.value.trim().length >= 5))
const gptVideoActionDisabled = computed(() => Boolean(busy.value) || !mayEdit.value || !activeId.value ||
  (!gptVideoPending.value && !mayQuoteGptVideo.value))
const gptVideoCost = computed(() => tokenCost(gptVideoQuote.value?.maxBilledUsdCents))
const gptVideoSaved = computed(() => Boolean(gptVideoResult.value &&
  projectComponents.value.some(item => item.sourceClipId === gptVideoResult.value.requestId)))
watch([gptVideoPrompt, gptVideoFormat, gptVideoAspect, gptVideoSeconds, walletId], () => { gptVideoQuote.value = null })
watch(gptVideoResult, (_, previous) => { if (previous?.url) URL.revokeObjectURL(previous.url) }, { flush: 'sync' })
const clipPrompt = ref(null)
const ugcMode = computed(() => generationMode.value === 'ugc-creator')
const ugcDraft = ref(normalizeUgcDraft())
const ugcDescription = computed({
  get: () => ugcDraft.value.description,
  set: description => { ugcDraft.value = { ...ugcDraft.value, description } },
})
const ugcReference = computed(() => ugcCreator(ugcDraft.value.referenceId))
const ugcWantsSpeech = computed(() => ugcDraft.value.lines.some(line => line.trim()) || ugcDraft.value.voice !== 'natural' || Boolean(voiceReference.value))
const ugcHasText = computed(() => Boolean(ugcDraft.value.description.trim() || ugcReference.value) &&
  (ugcDraft.value.language !== 'other' || Boolean(ugcDraft.value.customLanguage.trim())))
const transitionMode = computed(() => generationMode.value === 'transition')
const continuationMode = computed(() => generationMode.value === 'continuation')
const remakeMode = computed(() => generationMode.value === 'remake')
const storyboardMode = computed(() => tab.value === 'storyboard')
const galleryMode = computed(() => generationMode.value === 'gallery')
const upscaleMode = computed(() => generationMode.value === 'upscale')
const cartoonMode = computed(() => generationMode.value === 'cartoon')
const factoryMode = computed(() => generationMode.value === 'content-factory')
const composerVisible = computed(() => tab.value === 'scenes' || (tab.value === 'ai' && !separateGenerationModes.has(generationMode.value)))
const auxiliaryComposerVisible = computed(() => primaryTab.value === 'ai' && !composerVisible.value && !(tab.value === 'ai' && remakeMode.value))
const auxiliaryComposerActive = computed(() => auxiliaryComposerVisible.value && (!testerMode.value || composerOpen.value))
const auxiliaryTarget = ref(null)
const activeToolInfo = computed(() => studioTools.value.find(tool => tool.id === activeTool.value))
const exploreVisible = computed(() => primaryTab.value === 'ai' && (!testerMode.value || tab.value === 'ai'))
const referenceGalleriesVisible = exploreVisible
const studioIntroVariant = Math.floor(Math.random() * 2)
const unavailableIntroVideos = ref([])
const studioIntroVideos = computed(() => {
  const variants = [0, 1].filter(variant => !unavailableIntroVideos.value.includes(variant))
  if (!screen.lt.sm || variants.length < 2) return variants
  return [studioIntroVariant]
})
const factoryTopic = ref(''), factoryStyle = ref(factoryStyles[0]), factoryReferenceId = ref(''), factoryAudio = ref(true)
const factoryRows = shallowRef([]), factoryQuotes = shallowRef([]), factorySent = ref(false)
const factoryTotal = computed(() => factoryQuoteTotal(factoryQuotes.value))
const factoryReady = computed(() => factoryRows.value.length === factorySceneCount && factoryRows.value.every(row => row.title.trim() && row.prompt.trim() && row.narration.trim()))
watch([factoryTopic, factoryStyle, factoryReferenceId], () => { factoryRows.value = []; factoryQuotes.value = []; factorySent.value = false }, { flush: 'sync' })
function snapshotFactoryDraft() {
  return normalizeFactoryDraft({ topic: factoryTopic.value, style: factoryStyle.value, referenceId: factoryReferenceId.value,
    audio: factoryAudio.value, rows: factoryRows.value, sent: factorySent.value })
}
function restoreFactoryDraft(value) {
  const draft = normalizeFactoryDraft(value)
  factoryTopic.value = draft.topic; factoryStyle.value = draft.style; factoryReferenceId.value = draft.referenceId
  factoryAudio.value = draft.audio; factoryRows.value = draft.rows; factorySent.value = draft.sent
  // Quotes are deliberately never serialized. They must be obtained against
  // the current wallet and model catalog before generating any scene.
  factoryQuotes.value = []
}
const remakeBusy = ref(false)
const studioOffers = model => model?.options || []
const maxClipSeconds = computed(() => options.value?.maxStudioSeconds || Infinity)
const textModels = computed(() => studioVideoModels(options.value, { mode: 'text', maxSeconds: maxClipSeconds.value }))
const explorationModelCaption = computed(() => {
  const model = textModels.value.find(item => item.id === videoModel.value)
  if (!model) return ''
  const familyId = model.familyId || model.id
  const maker = options.value?.modelPricing?.find(item => item.id === familyId)?.maker ||
    videoCatalog.find(item => item.id === familyId)?.maker || model.maker
  return [model.label.replace(/ · Higgsfield$/, ''), maker].filter(Boolean).join(' · ')
})
const factoryChoices = computed(() => factoryOffers(textModels.value, '9:16', factoryAudio.value))
// The Aito workflow chooses a compatible renderer automatically. Old drafts
// may contain a model id; it is never used to override automatic selection.
const factoryChoice = computed(() => factoryChoices.value[0])
watch([factoryChoice, factoryAudio, walletId], () => { factoryQuotes.value = [] })
const transitionModels = computed(() => options.value?.transitionModels || (options.value?.transitionModel ? [options.value.transitionModel] : []))
const transitionDialogModels = computed(() => transitionModels.value.filter(model =>
  studioOffers(model).some(item => item.format === generationRatio.value)))
const transitionDialogModel = computed(() => transitionDialogModels.value.find(model => model.id === timelineTransition.value?.modelId) || transitionDialogModels.value[0])
const transitionOffers = computed(() => studioOffers(transitionDialogModel.value).filter(item => item.format === generationRatio.value))
const transitionDialogOffer = computed(() => transitionOffers.value.find(item => item.id === timelineTransition.value?.optionId) || transitionOffers.value[0])
const maxTimelineTransitionFiles = computed(() => Math.min(5, Math.max(0, (transitionDialogModel.value?.maxImageReferences ?? 10) - 2)))
const needsFrames = computed(() => transitionMode.value || continuationMode.value)
const referenceCapabilities = computed(() => {
  const mode = generationMode.value
  const limits = { maxSeconds: maxClipSeconds.value }
  const models = mode === 'ugc-creator' || mode === 'cartoon'
    ? [...studioVideoModels(options.value, { ...limits, mode: 'text' }), ...studioVideoModels(options.value, { ...limits, mode: 'reference' })]
    : studioVideoModels(options.value, { ...limits, mode, ...(mode === 'text' && { imageCount: 1 }) })
  return { start: needsFrames.value, end: transitionMode.value,
    base: !needsFrames.value && models.some(model => model.supportsVideo),
    voice: !needsFrames.value && models.some(model => model.audioReference),
    reference: models.some(model => model.maxImageReferences > (transitionMode.value ? 2 : continuationMode.value ? 1 : 0)) }
})
const componentReferenceRows = computed(() => resolveStudioReferences(mentionedComponents.value,
  componentRoles.value[generationMode.value], referenceCapabilities.value, {
    base: generationMode.value === 'text' ? null : reference.value,
    voice: generationMode.value === 'text' ? null : voiceReference.value,
    start: sourceFrames.value[0] || transitionClips.value[0], end: sourceFrames.value[1] || transitionClips.value[1],
  }))
const componentMedia = computed(() => studioReferenceMedia(componentReferenceRows.value))
const videoBase = computed(() => componentMedia.value.base || (generationMode.value === 'text' ? null : reference.value))
const audioBase = computed(() => componentMedia.value.voice || (generationMode.value === 'text' ? null : voiceReference.value))
const componentVisuals = computed(() => componentMedia.value.visuals)
const manualImageReferences = computed(() => generationMode.value === 'text' ? [] : referenceImages.value)
const visualReferenceCount = computed(() => manualImageReferences.value.length + componentVisuals.value.length)
const startReference = computed(() => componentMedia.value.start || sourceFrames.value[0] || (transitionMode.value ? transitionClips.value[0] : null))
const endReference = computed(() => componentMedia.value.end || sourceFrames.value[1] || transitionClips.value[1])

function setReferenceRole(id, role) {
  if (!mayEdit.value || busy.value) return
  const mode = generationMode.value
  const single = ['base', 'start', 'end', 'voice'].includes(role)
  const roles = new Map((componentRoles.value[mode] || []).map(row => [row.id, row.role]))
  if (single) for (const row of componentReferenceRows.value) {
    if (row.component.id !== id && row.role === role) roles.set(row.component.id, 'context')
  }
  roles.set(id, role)
  componentRoles.value = { ...componentRoles.value, [mode]: [...roles].map(([id, role]) => ({ id, role })) }
  if (role === 'base' && reference.value) clearReference()
  if (role === 'voice') voiceReferenceId.value = ''
  referenceAnalysis.value = ''
  error.value = ''
}

function updateComposerMentions(ids) {
  const added = ids.filter(id => !promptComponentIds.value.includes(id))
  promptComponentIds.value = ids
  for (const id of added) if (componentRoles.value[generationMode.value]?.some(row => row.id === id && row.role === 'omit')) {
    const mode = generationMode.value
    componentRoles.value = { ...componentRoles.value, [mode]: componentRoles.value[mode].filter(row => row.id !== id) }
  }
}

function addComposerComponent(id) {
  const component = componentsById.value.get(id)
  if (!component || !mayEdit.value || busy.value) return
  const field = ugcMode.value ? ugcDescription : prompt
  const text = [field.value.trimEnd(), componentMentionLabel(component)].filter(Boolean).join('\n')
  if (!hasComponentMention(field.value, component) && text.length > (ugcMode.value ? maxUgcDescription : 20000)) return
  updateComposerMentions([...new Set([...promptComponentIds.value, id])])
  if (!hasComponentMention(field.value, component)) field.value = text
}

function removeComposerComponent(id) {
  const component = componentsById.value.get(id)
  if (!component || !mayEdit.value || busy.value) return
  const field = ugcMode.value ? ugcDescription : prompt
  field.value = removeStudioReferenceMention(field.value, component)
  updateComposerMentions(promptComponentIds.value.filter(value => value !== id))
  setReferenceRole(id, 'omit')
}

function openReferenceComponentMenu() {
  if (composerFullscreen.value) generationFooter.value?.openComponentsMenu()
  else projectsOpen.value = true
}

function compatibleModels(mode) {
  const frames = mode === 'transition' ? 2 : mode === 'continuation' ? 1 : 0
  const base = mode === 'text' ? componentMedia.value.base : videoBase.value
  const voice = mode === 'text' ? componentMedia.value.voice : audioBase.value
  const filters = { mode,
    hasVideo: !frames && Boolean(base),
    imageCount: frames + componentVisuals.value.length + (mode === 'text' ? 0 : referenceImages.value.length),
    hasAudio: !frames && Boolean(voice),
    maxSeconds: maxClipSeconds.value }
  return mode === 'ugc-creator'
    ? ugcVideoModels(options.value, { ...filters, requiresVoice: ugcWantsSpeech.value || filters.hasAudio })
    : studioVideoModels(options.value, filters)
}
const clipModels = computed(() => compatibleModels(generationMode.value))
const ugcImageLimit = computed(() => {
  const models = [...(options.value?.videoModels || []), ...(options.value?.referenceModels || []).filter(model => model.mode === 'reference')]
  return Math.max(0, ...models.map(model => (model.maxImageReferences || 0) - componentVisuals.value.length))
})
const modelPriceOrder = ref('asc')
const modelTokensPerUsd = computed(() => status.value?.aitoTokensPerUsd ?? options.value?.aitoTokensPerUsd)
// Keep the prop identity stable while the catalog reads scene-specific models from the editor.
const remakeCatalogModels = computed(() => sortVideoModelsByPrice(options.value?.remakeModels || [], modelTokensPerUsd.value))
const sortedClipModels = computed(() => sortVideoModelsByPrice(clipModels.value, modelTokensPerUsd.value))
const selectedConfig = computed(() => {
  const id = generationMode.value === 'text' ? videoModel.value : referenceModelId.value
  return clipModels.value.find(model => model.id === id) || clipModels.value[0]
})
const referenceModel = computed(() => generationMode.value !== 'text' ? selectedConfig.value : null)
const minimumImageReferences = computed(() => selectedConfig.value?.minImageReferences ?? 0)
const supportsVideoReference = computed(() => selectedConfig.value?.supportsVideo === true)
const hasReference = computed(() => Boolean(videoBase.value || visualReferenceCount.value || (acceptsVoiceReference.value && audioBase.value)))
const legacyAudioReferences = computed(() => (generationMode.value === 'text' || ((cartoonMode.value || ugcMode.value) && !selectedConfig.value?.mode)) && hasReference.value)
const supportsGeneratedAudio = computed(() => (legacyAudioReferences.value ? selectedConfig.value?.generateAudioWithReferences : selectedConfig.value?.generateAudio) === true)
const effectiveGenerateAudio = computed(() => ugcMode.value && ugcWantsSpeech.value ? true : generateAudio.value)
const audioChangesDefault = computed(() => supportsGeneratedAudio.value && effectiveGenerateAudio.value !==
  (legacyAudioReferences.value ? selectedConfig.value?.generateAudioWithReferencesDefault : selectedConfig.value?.generateAudioDefault))
const maxImageReferences = computed(() => {
  if (transitionMode.value || continuationMode.value) {
    const required = transitionMode.value ? 2 : 1
    return Math.max(0, (selectedConfig.value?.maxImageReferences ?? required + 8) - required)
  }
  return selectedConfig.value?.maxImageReferences ?? 0
})
const canQuoteVideo = computed(() => Boolean(offer.value && (ugcMode.value ? ugcHasText.value : prompt.value.trim() || referenceModel.value?.promptOptional) &&
  visualReferenceCount.value <= maxImageReferences.value &&
  (transitionMode.value ? startReference.value && endReference.value :
    continuationMode.value ? startReference.value :
      (generationMode.value === 'text' || ((cartoonMode.value || ugcMode.value) && !selectedConfig.value?.mode) || hasReference.value) &&
      (!referenceModel.value?.requiresVideo || videoBase.value) && (!videoBase.value || supportsVideoReference.value) &&
      visualReferenceCount.value >= minimumImageReferences.value)))
const videoQuoteActionDisabled = computed(() => !mayEdit.value || Boolean(busy.value) || !canQuoteVideo.value || scriptInQueue(scriptTarget.value?.id))
const modelOptions = computed(() => selectedConfig.value?.options || [])
const offer = computed(() => modelOptions.value.find(item => item.id === videoOption.value) || modelOptions.value[0])
const selectedModelName = computed(() => gptVideoMode.value ? gptVideoModel.name : selectedConfig.value?.label.replace(/ · Higgsfield$/, ''))
const selectedReferenceVariant = computed(() => {
  if (generationMode.value !== 'text') return null
  const variants = options.value?.referenceModels?.filter(model => model.familyId === selectedConfig.value?.familyId && model.mode === 'reference')
  return variants?.find(model => model.firstFrame) || variants?.[0]
})
const createVariantCards = models => models.map(model => {
  const family = videoCatalog.find(item => item.id === model.familyId || item.id === model.id)
  const rates = model.options.map(option => option.priceUsdCents / option.seconds).filter(Number.isFinite)
  const perSecond = Number.isFinite(model.estimatedAitoTokensPerSecond) ? `≈ ${aitoTokens(model.estimatedAitoTokensPerSecond)} AitoTokens`
    : rates.length ? tokenCost(Math.min(...rates)) : ''
  const requirement = model.requiresVideo ? 'Vídeo-base' : model.minImageReferences ? 'Imagem de referência' :
    model.mode ? 'Vídeo com referência' : 'Texto para vídeo'
  return { ...family, id: model.id, name: model.label.replace(/ · Higgsfield$/, ''), maker: family?.maker || 'Higgsfield',
    summary: videoModelSpecialty(model), tags: videoModelTags(model), preview: videoModelPreview(model), perSecond, requirement,
    durationLabel: videoModelDurationLabel(model, { sourceLimit: maxClipSeconds.value }),
    pricePerSecond: rates.length ? Math.min(...rates) : -1 }
}).sort((left, right) => right.pricePerSecond - left.pricePerSecond)
const variantCards = computed(() => createVariantCards(clipModels.value))
const previewCards = videoCatalog.filter(model => !model.type && !model.mode).map(model => ({
  ...model, key: model.id, preview: videoModelPreview(model), tags: videoModelTags(model), pendingPrice: true,
}))
const gptVideoCards = computed(() => astra.value ? [gptVideoModel] : [])
const modelCards = computed(() => {
  if (!options.value && !optionsError.value) return [...previewCards, ...gptVideoCards.value]
  const groups = new Map()
  for (const card of createVariantCards(textModels.value)) {
    const key = card.preview?.cover || card.id
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(card)
  }
  const cards = Array.from(groups, ([key, variants]) => {
    const current = variants.find(card => card.id === videoModel.value) || variants[0]
    return { ...current, key, variants: variants.map(item => ({ id: item.id, label: item.name.split(' · ').slice(1).join(' · ') || item.name })) }
  })
  return [...cards, ...gptVideoCards.value]
})
const fullscreenModelCards = computed(() => sortVideoModelsByPrice(clipModels.value, modelTokensPerUsd.value, modelPriceOrder.value)
  .map(model => variantCards.value.find(card => card.id === model.id)).filter(Boolean))
const durationSuggestions = computed(() => {
  const issue = sourceDurationIssue.value
  if (!issue || issue.file !== videoBase.value?.file || issue.modelId !== selectedConfig.value?.id || error.value !== issue.message) return []
  const imageCount = visualReferenceCount.value
  const acceptsSource = (model, limit) => {
    const range = videoSourceRange(model, limit)
    return range && issue.seconds >= range.min && issue.seconds <= range.max
  }
  const sameMode = clipModels.value.filter(model => model.id !== issue.modelId && model.supportsVideo &&
    (model.minImageReferences || 0) <= imageCount && acceptsSource(model, maxClipSeconds.value))
    .map(model => ({ mode: generationMode.value, id: model.id, label: model.label }))
  const remake = (options.value?.remakeModels || []).filter(model => acceptsSource(model) && !model.minImageReferences)
    .map(model => ({ mode: 'remake', id: model.id, label: `Refazer vídeos · ${model.label.replace(/ · Higgsfield$/, '')}` }))
  return [...sameMode, ...remake].slice(0, 4)
})
function dismissSourceDurationIssue() {
  if (sourceDurationIssue.value?.message === error.value) error.value = ''
  sourceDurationIssue.value = null
}
watch([generationMode, () => selectedConfig.value?.id, () => videoBase.value?.file], dismissSourceDurationIssue)
async function useDurationSuggestion(choice) {
  const file = sourceDurationIssue.value?.file
  if (!file || !mayEdit.value || busy.value) return
  if (choice.mode === 'remake' && (remakeEditor.value?.sourceLocked || !remakeEditor.value?.chooseFile(file))) {
    notify({ type: 'warning', message: 'O vídeo de origem em Refazer vídeos está indisponível para troca. Conclua as cenas em andamento ou escolha outro modelo.' })
    return
  }
  dismissSourceDurationIssue()
  await useGalleryModel(choice, null)
}
function galleryModeModels(mode) {
  if (mode === 'gpt-video') return []
  const catalog = options.value
  const maxSeconds = maxClipSeconds.value
  if (mode === 'upscale') return catalog?.upscaleModels || []
  if (mode === 'remake') {
    return modelGalleryScene.value == null ? remakeCatalogModels.value
      : remakeEditor.value?.catalogModelsFor(modelGalleryScene.value) || remakeCatalogModels.value
  }
  if (mode === 'content-factory') return factoryChoices.value.map(({ model, offer }) => ({ ...model, options: [offer] }))
  if (mode === 'ugc-creator') {
    const models = [0, 1].flatMap(imageCount => ugcVideoModels(catalog, { maxSeconds, imageCount }))
    return [...new Map(models.map(model => [model.id, model])).values()]
  }
  if (mode === 'cartoon') {
    const models = [0, 1].flatMap(imageCount => studioVideoModels(catalog, { mode, maxSeconds, imageCount }))
    return [...new Map(models.map(model => [model.id, model])).values()]
  }
  return studioVideoModels(catalog, { mode, maxSeconds })
}
function openModelGallery(mode = '', scene = null) {
  modelGalleryGeneration.value = mode
  modelGalleryScene.value = scene
  modelGalleryOpen.value = true
}
const galleryCards = computed(() => {
  if (!modelGalleryOpen.value) return []
  const families = new Map((options.value?.modelPricing || []).filter(family => family.type === 'video' && family.id !== 'magi-2').map(family => [family.id, family]))
  const selectedGeneration = modelGalleryGeneration.value
  const activeModes = selectedGeneration ? [selectedGeneration] : galleryGenerationTypes.map(mode => mode.id)
  const familyIdFor = model => model.familyId || options.value?.referenceModels?.find(item => item.id === model.id)?.familyId || model.id
  const variants = new Map()
  const choices = new Map()
  for (const mode of activeModes) {
    const fixed = mode === 'remake' || mode === 'upscale' || mode === 'content-factory'
    const compatible = fixed ? galleryModeModels(mode) : compatibleModels(mode)
    // The full price catalog already supplies the modes for each published family.
    const models = selectedGeneration && !fixed ? galleryModeModels(mode) : compatible
    for (const model of compatible) {
      const familyId = familyIdFor(model)
      if (!choices.has(familyId) || selectedGeneration === generationMode.value && model.id === selectedConfig.value?.id) {
        choices.set(familyId, { mode, id: model.id })
      }
    }
    for (const model of models) {
      const familyId = familyIdFor(model)
      if (!selectedGeneration && families.get(familyId)?.modes.length) continue
      const entries = variants.get(familyId) || new Map()
      if (entries.has(model.id)) continue
      entries.set(model.id, { id: model.id, label: model.label, unit: 'second', estimatedAitoTokens: model.estimatedAitoTokensPerSecond,
        durationLabel: videoModelDurationLabel(model, { sourceLimit: model.sourceDuration ? maxClipSeconds.value : undefined }),
        resolutions: [...new Set((model.options || []).map(option => option.resolution).filter(Boolean))] })
      variants.set(familyId, entries)
      if (!families.has(familyId)) {
        const family = videoCatalog.find(item => item.id === familyId)
        families.set(familyId, { id: familyId, label: family?.name || model.label,
          maker: family?.maker || 'Higgsfield', type: 'video', modes: [] })
      }
    }
  }
  const cards = [...families.values()].filter(family => !selectedGeneration || variants.has(family.id)).map(family => {
    const details = videoCatalog.find(item => item.id === family.id)
    const modes = selectedGeneration || !family.modes.length ? [...(variants.get(family.id)?.values() || [])] : family.modes
    const prices = modes.filter(mode => (mode.unit || 'second') === 'second')
      .map(mode => mode.estimatedAitoTokens).filter(Number.isFinite)
    return { ...family, modes, summary: videoModelSpecialty(family), tags: videoModelTags(family), preview: videoModelPreview(family), poster: details?.poster,
      minimum: prices.length ? Math.min(...prices) : null, choice: choices.get(family.id) }
  })
  if (astra.value && (!selectedGeneration || selectedGeneration === 'gpt-video')) {
    cards.push({ ...gptVideoModel, label: gptVideoModel.name, minimum: null,
      modes: [{ id: gptVideoModel.id, label: 'Animação MP4 ou GIF', unit: 'generation', durationLabel: gptVideoModel.durationLabel }],
      choice: { mode: 'gpt-video', id: gptVideoModel.id } })
  }
  return selectedGeneration ? cards : [...cards, ...upcomingVideoModels.filter(model => !families.has(model.id)).map(model => ({
    id: model.id, label: model.name, maker: model.maker, summary: model.description,
    type: 'video', availability: 'coming_soon', modes: [], preview: { cover: model.cover }, minimum: null,
  }))]
})
async function useGalleryModel(choice, scene = modelGalleryScene.value) {
  chooseTool(choice.mode)
  openGenerationComposer()
  if (choice.mode === 'remake' || choice.mode === 'upscale') {
    await nextTick()
    if (choice.mode === 'remake') remakeEditor.value?.chooseCatalogModel(choice.id, scene)
    else upscaleEditor.value?.chooseCatalogModel(choice.id)
  } else if (!['content-factory', 'gpt-video'].includes(choice.mode)) selectVideoModel(choice.id)
}
function useExplorationModel(id) {
  if (id === gptVideoModel.id) {
    chooseTool('gpt-video')
    openGenerationComposer()
    return
  }
  chooseTool('text')
  if (clipModels.value.some(model => model.id === id)) selectVideoModel(id)
  else notify({ type: 'warning', position: 'top', message: 'O modelo escolhido não aceita as referências atuais. Remova ou ajuste os anexos no footer para usá-lo.' })
  openGenerationComposer()
}
const optionResolution = item => item?.resolution || '720p'
const videoAspects = computed(() => [...new Set(modelOptions.value.map(item => item.format))])
const videoAspectOptions = computed(() => videoAspects.value.map(videoAspectPreview))
const videoResolutions = computed(() => [...new Set(modelOptions.value.filter(item => item.format === offer.value?.format).map(optionResolution))])
const videoDurations = computed(() => modelOptions.value.filter(item =>
  item.format === offer.value?.format && optionResolution(item) === optionResolution(offer.value)))
const durationEstimate = computed(() => {
  const preset = offer.value
  if (!preset?.seconds || referenceModel.value?.sourceDuration || audioChangesDefault.value || videoQuote.value) return ''
  if (!hasReference.value && Number.isFinite(preset.priceUsdCents)) return tokenCost(preset.priceUsdCents)
  const rate = selectedConfig.value?.estimatedAitoTokensPerSecond
  return Number.isFinite(rate) ? '≈ ' + aitoTokens(rate * preset.seconds) + ' AitoTokens' : ''
})
const maxNarration = computed(() => options.value?.voice?.maxCharacters || 4096)
function speechPrice(text) {
  const rate = options.value?.voice?.priceUsdCentsPerCharacter || 0
  return Math.ceil(Array.from(text.trim()).length * rate * 10000 - 1e-8) / 10000
}
const voiceCost = computed(() => narrationText.value.trim() && tokenCost(speechPrice(narrationText.value)))
const voicePaces = [
  { speed: 1, label: 'Natural' },
  { speed: 0.85, label: 'Pausada' },
  { speed: 1.15, label: 'Dinâmica' },
]
const voiceChoices = computed(() => options.value?.voices || [])
const selectedVoice = computed(() => voiceChoices.value.find(item => item.id === voice.value))
const voiceGroups = computed(() => voicePaces.map(pace => ({
  ...pace, voices: voiceChoices.value.filter(item => (item.speed ?? 1) === pace.speed),
})).filter(group => group.voices.length))
function projectMediaBytes(entries = scenes.value) {
  const files = new Set(entries.flatMap(scene => scene.media ? [scene.media.file] : []))
  for (const track of masterAudioTracks.value) if (track.file) files.add(track.file)
  if (narration.value?.file) files.add(narration.value.file)
  return [...files].reduce((sum, file) => sum + file.size, 0)
}
const mediaBytes = computed(() => projectMediaBytes())
const exportFormats = ref([])
const exportFormat = ref('')
const exportScope = ref('all')
const resolution = ref('medium')
const exportSize = computed(() => studioRenderSize(exportScope.value === 'scene' ? selectedSceneFormat.value : format.value, resolution.value))
const subtitles = computed(() => studioSubtitles(timeline.value))
const canRecord = computed(() => exportFormats.value.length > 0)
const mayEdit = computed(() => !toolsBusy.value && !remakeBusy.value && (!busy.value || ['video', 'render'].includes(busy.value)) && !projectLoading.value && (!signedIn.value || Boolean(accountId.value)))
const guarded = computed(() => Boolean(busy.value || remakeBusy.value || toolsBusy.value))
const blockedExit = ref(false)
useAitoWorkGuard(guarded, () => { blockedExit.value = true })
const durationLabel = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
let videoFrame
let displayedVideo
let activeOperation
let optionsRequest
let mounted = false
const jobStorageKey = 'aitoia-video-jobs'
const jobLifetime = AITOIA_RETENTION_MS
let jobTimer
let initialProjectPending = true

watch([accountId, signedIn], ([next, authenticated], [previous]) => {
  if (next !== previous) initialProjectPending = true
  if (previous) activeOperation?.abort()
  optionsRequest?.abort()
  options.value = null
  if (next || !authenticated) loadOptions()
  else optionsLoading.value = false
})

const videoProjectLinks = createVideoProjectLinks({ owner: () => accountId.value, access: wallet.access })
const refreshVideoProjectLinks = () => videoProjectLinks.retry()
watch(accountId, () => videoProjectLinks.retry(), { immediate: true })
const { projects, records, activeId, loading: projectLoading, storageError, cloudState, createProject, openProject,
  resolveProject, deleteProject, renewProject, importProject, atLimit, saveProject } = useAitoStudioProjects({
  studio: 'video', accountId, access: wallet.access, busy, defaultName: defaultProjectName, snapshot: snapshotProject, restore: restoreProject,
  initializeNew: startWithExample, onPersisted: videoProjectLinks.save, onRemoved: videoProjectLinks.remove,
  watch: [title, projectColor, formatId, scenes, sceneId, narrationText, narration, masterAudioTracks, scriptPrompt, masterScript, sceneScripts, scriptTarget,
    voiceReferenceId, prompt, selectedGenerationMode, videoModel, referenceModelId, generateAudio,
    reference, referenceImages, transitionClips, sourceFrames, insertionAfter, referenceAnalysis, clipLibrary, generated, recording, componentRoles,
    trackedJobs, projectComponents, componentTypes, remakeDraft, storyboards, removedGeneratedIds, codeBackgroundFile, promptComponentIds, masterComponentIds,
    factoryTopic, factoryStyle, factoryReferenceId, factoryAudio, factoryRows, factorySent, ugcDraft,
    gptVideoPrompt, gptVideoFormat, gptVideoAspect, gptVideoSeconds, gptVideoAttempt],
})
watch(projectLoading, loading => { if (!loading && activeId.value) initialProjectPending = false })
let openedUgcRouteFor
function openUgcFromRoute() {
  if (route.query.modo !== 'ugc-creator') { openedUgcRouteFor = undefined; return }
  const owner = accountId.value || 'guest'
  if (!mounted || !mayEdit.value || busy.value || openedUgcRouteFor === owner) return
  openedUgcRouteFor = owner
  void openUgcCreator()
}
watch([() => route.query.modo, mayEdit, accountId], openUgcFromRoute, { flush: 'post' })

function importArchive(file) {
  return importProject(options => readStudioProject(file, 'video', options))
}

function showAuth(mode = 'register') { authMode.value = mode; authOpen.value = true }
function showReels() {
  closeMobilePanel(projectsOpen)
  if (tab.value !== 'ferramentas' || toolsSection.value !== 'reels') chooseEditorTab('ferramentas', 'reels')
}
function openReelCutter(reel, keepTab = false) {
  if (!signedIn.value) { showAuth('login'); return }
  if (!mayEdit.value || !activeId.value) {
    notify({ type: 'warning', message: 'Aguarde o projeto ficar disponível para adicionar cenas.' })
    return
  }
  if (!keepTab) showReels()
  cutSourcesOpen.value = false
  reelToCut.value = { ...reel, projectId: activeId.value, owner: accountId.value }
}
watch([accountId, activeId], () => {
  cutSourcesOpen.value = false
  reelToCut.value = null
}, { flush: 'sync' })
watch([() => route.query.recortarReel, accountId, activeId, projectLoading, mayEdit],
  async ([id, owner, project, loading, editable], _, onCleanup) => {
    if (typeof id !== 'string' || !/^[a-z0-9_-]{1,120}$/i.test(id) || !owner || !project || loading || !editable) return
    const controller = new AbortController(), signal = controller.signal
    onCleanup(() => controller.abort())
    try {
      let reel = takeStagedReel(owner, id)
      if (!reel) {
        const access = wallet.access()
        const { data } = await access.get('/aitoia/reels/jobs/' + encodeURIComponent(id), { signal, timeout: 20000 })
        if (data.data?.status !== 'ready') throw Error('Reel indisponível.')
        reel = { file: await fetchReelFile(access, id, signal), title: data.data.title || 'Reel' }
      }
      if (!signal.aborted) openReelCutter(reel)
    } catch {
      if (!signal.aborted) {
        showReels()
        notify({ type: 'warning', message: 'Não foi possível receber o Reel. Se já baixou o MP4, abra o arquivo salvo.' })
      }
    } finally {
      if (!signal.aborted && route.query.recortarReel === id) {
        const query = { ...route.query, tab: 'ferramentas', ferramenta: 'reels' }
        delete query.recortarReel
        await router.replace({ path: route.path, query, hash: route.hash })
      }
    }
  }, { immediate: true })
function selectSavedReel(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (file) openReelCutter({ file, title: file.name.replace(/\.mp4$/i, '') || 'Vídeo' }, true)
}
async function saveReelScene(asset) {
  const reel = reelToCut.value
  if (!signedIn.value || !reel || reel.owner !== accountId.value || reel.projectId !== activeId.value || !activeProject.value || !mayEdit.value) {
    throw Error('Abra o projeto para salvar a cena.')
  }
  if (clipLibrary.value.length >= 200 || projectComponents.value.length >= 200) throw Error('Remova uma cena ou componente antes de salvar outro vídeo.')
  const [frame] = await sampleLocalVideoFrames(asset.file, AbortSignal.timeout(8000), {
    fractions: [0.001], maxSide: 240, jpegQuality: .72,
  }).catch(() => [])
  if (reel !== reelToCut.value || reel.owner !== accountId.value || reel.projectId !== activeId.value) {
    throw Error('O projeto mudou antes de salvar a cena.')
  }
  const clip = storeClip({ ...asset, poster: frame?.url, expiresAt: activeProject.value.expiresAt })
  addClipComponent(clip, asset.analysis || '')
  await saveProject()
  return storageError.value || ''
}
async function analyzeReel(file, signal) {
  if (!useCredits()) throw Error('Entre na conta e recarregue seus AitoTokens para analisar o vídeo.')
  const model = models.value.find(item => item.id === 'gpt-6.2-sol') || models.value.find(item => item.id === 'gpt-6.2-astra')
  if (!model) throw Error('GPT-6.2 está temporariamente indisponível.')
  const access = wallet.access(), project = activeId.value, selectedWallet = walletId.value
  try {
    const compatible = await prepareCompatibleVideo(file, { post: access.post, signal })
    const frames = await sampleVideoFrames(compatible, signal)
    const content = [{ type: 'input_text', text: 'Analise os quadros amostrados deste Reel em português. Descreva o estilo, ações visíveis, cenário, ritmo aparente, câmera e sugestões de edição. Não invente falas nem eventos entre quadros.' },
      ...frames.flatMap(frame => [{ type: 'input_text', text: `Quadro em ${frame.second}s` }, { type: 'input_image', image_url: frame.url }])]
    const { data } = await access.post('/aitoia/responses', { model: model.id, walletId: selectedWallet,
      reasoning: { effort: model.efforts.includes('medium') ? 'medium' : model.efforts[0] }, input: [{ role: 'user', content }] },
    { headers: { 'X-Aito-Request-Id': crypto.randomUUID() }, signal })
    signal.throwIfAborted()
    if (!access.current() || project !== activeId.value) throw Error('O projeto mudou durante a análise.')
    const answer = readAnswer(data).trim().slice(0, 20000)
    if (!answer) throw Error('A IA não retornou uma análise.')
    return answer
  } finally { if (mounted && access.current()) wallet.refreshStatus({ silent: true }) }
}
const compactViewport = () => window.matchMedia('(max-width: 900px)').matches
function closeMobilePanel(panel) {
  if (compactViewport()) panel.value = false
}
function openGenerationComposer() {
  if (!generationTab.value) chooseEditorTab('ai')
  if (!generationTab.value) return
  if (tab.value === 'scenes') {
    clearTimeout(menuAutoTimer)
    projectScenesOpen.value = false
    if (mobileSceneEditor.value) sceneEditorOpen.value = false
  }
  composerOpen.value = true
  if (!compactViewport()) nextTick(() => (gptVideoMode.value ? gptVideoInput.value : clipPrompt.value)?.focus())
}
function openMasterGeneration(mode) {
  if (!mayEdit.value || tab.value !== 'scenes' || !['text', 'transition'].includes(mode)) return
  changeGenerationMode(mode)
  appendToMaster.value = true
  scriptTarget.value = null
  insertionAfter.value = null
  composerFullscreen.value = false
  openGenerationComposer()
}
function chooseProject(id) {
  closeMobilePanel(projectsOpen)
  return id ? openProject(id) : createProject()
}
function chooseEditorTab(value, section) {
  if (guarded.value && ((value === 'ferramentas') !== (tab.value === 'ferramentas'))) { blockedExit.value = true; return }
  tab.value = value
  const path = route.path
  const query = { ...route.query }
  if (section) query.ferramenta = section
  else delete query.ferramenta
  if (section !== 'reels') delete query.recortarReel
  if (query.modo === 'ugc-creator' && (value !== 'ai' || !ugcMode.value)) delete query.modo
  if ((!testerMode.value && value === 'ai') || (testerMode.value && value === 'code')) delete query.tab
  else query.tab = value
  const target = { path, query, hash: route.hash }
  if (router.resolve(target).fullPath !== route.fullPath) void router.push(target)
  if (compactViewport() && workspace.value?.getBoundingClientRect().top < headerHeight.value) {
    workspace.value.scrollIntoView({ block: 'start' })
  }
}
function chooseTool(id) {
  if (productionTools.some(tool => tool.id === id)) { chooseEditorTab(id); return }
  changeGenerationMode(id)
  if (tab.value !== 'scenes' || separateGenerationModes.has(id)) chooseEditorTab('ai')
}
function selectEditorTab(value) {
  if (!tabs.some(item => item.id === value)) return
  chooseEditorTab(value)
  composerFullscreen.value = false
  composerOpen.value = false
}
async function selectStudioTool(id) {
  if (!mayEdit.value || !studioTools.value.some(item => item.id === id)) return
  chooseTool(id)
  await nextTick()
  if (activeTool.value !== id || !generationTab.value) return
  composerFullscreen.value = false
  composerOpen.value = true
}
async function selectFullscreenStudioTool(id) {
  if (!mayEdit.value || id === activeTool.value || !studioTools.value.some(item => item.id === id)) return
  chooseTool(id)
  await nextTick()
  if (activeTool.value !== id || !generationTab.value) return
  composerOpen.value = true
  composerFullscreen.value = true
}
async function openCreateVideo() {
  if (!mayEdit.value) return
  openGenerationComposer()
  await nextTick()
  if (generationTab.value) { composerOpen.value = true; composerFullscreen.value = true }
}
function selectUgcCreator(item) {
  if (!ugcCreator(item?.id) || !mayEdit.value || busy.value) return
  ugcDraft.value = { ...ugcDraft.value, referenceId: item.id }
}
async function openUgcCreator(item) {
  if (!mayEdit.value || busy.value) return
  if (item) selectUgcCreator(item)
  if (activeTool.value !== 'ugc-creator' || primaryTab.value !== 'ai') chooseTool('ugc-creator')
  await openCreateVideo()
}
async function attachUgcReference() {
  const item = ugcReference.value
  if (!item || !mayEdit.value || busy.value || !ugcMode.value) return
  await run('media', async signal => {
    const file = await downloadUgcVideo(item.id, signal)
    signal.throwIfAborted()
    if (!ugcMode.value || ugcReference.value?.id !== item.id) return
    const providers = ugcVideoModels(options.value, {
      hasVideo: true, maxSeconds: maxClipSeconds.value,
      imageCount: visualReferenceCount.value,
      hasAudio: Boolean(audioBase.value),
      requiresVoice: ugcWantsSpeech.value,
    })
    if (!providers.length) throw Error('Nenhum modelo aceita esse vídeo junto das referências atuais. Você ainda pode usar a direção do exemplo.')
    const mp4 = normalizeVideoReference(file)
    clearReference()
    reference.value = { file: mp4, url: URL.createObjectURL(mp4) }
  })
}
function openGenerationHistory() { if (signedIn.value) generationIndicator.value?.openHistory(); else showAuth('login') }
async function showMasterPreview() {
  if (!mayEdit.value) return
  previewMode.value = 'all'
  selectEditorTab('scenes')
  await nextTick()
  masterPreview.value?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}
function selectVideoModel(id) {
  if (generationMode.value === 'text') videoModel.value = id
  else referenceModelId.value = id
}
function selectReferenceVariant() {
  const model = selectedReferenceVariant.value
  if (!model) return
  changeGenerationMode(model.mode)
  referenceModelId.value = model.id
}
function usePromptOnly() {
  const family = selectedConfig.value?.familyId
  changeGenerationMode('text')
  if (textModels.value.some(model => model.id === family)) videoModel.value = family
  openGenerationComposer()
}
function changeVideoConfiguration(field, value) {
  const current = offer.value
  const currentResolution = optionResolution(current)
  const matching = modelOptions.value.filter(item => field === 'format' ? item.format === value
    : item.format === current.format && optionResolution(item) === value)
  const next = matching.find(item => optionResolution(item) === currentResolution && item.seconds === current.seconds) ||
    matching.find(item => item.seconds === current.seconds) || matching[0]
  if (next) videoOption.value = next.id
}
const displayDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const activeProject = computed(() => projects.value.find(item => item.id === activeId.value))
const nearingExpiry = computed(() => activeProject.value?.expiresAt - Date.now() < 86400000)
let expireTimer
const draftReady = computed(() => Boolean(draft.value && !projectLoading.value && !busy.value))
const clipExpiry = clip => Number(clip.expiresAt) || Date.now() + AITOIA_RETENTION_MS
const unavailableScene = scene => scene.missingMedia || Boolean(scene.expiresAt && scene.expiresAt <= Date.now())
const stickerProjectSources = computed(() => [
  ...scenes.value.flatMap((scene, index) => scene.media?.file && !unavailableScene(scene)
    ? [{ id: 'scene-' + scene.id, file: scene.media.file, title: scene.heading || 'Cena ' + (index + 1), start: scene.offset || 0, duration: cutDuration(scene) }]
    : []),
  ...clipLibrary.value.filter(clip => clip.file && !clip.expired && (!clip.expiresAt || clip.expiresAt > Date.now()))
    .map(clip => ({ id: 'clip-' + clip.id, file: clip.file, title: clip.title || clip.file.name, start: 0, duration: clip.duration })),
])
const videoCutSources = computed(() => stickerProjectSources.value.filter(({ file }) =>
  file.type?.startsWith('video/') || /\.(mp4|m4v|mov|webm|mkv|3gp)$/i.test(file.name)))
const audioProjectSources = computed(() => [
  ...stickerProjectSources.value,
  ...projectComponents.value.flatMap(item => filesForComponent(item).map((file, index) => ({
    id: 'component-' + item.id + '-' + index, file, title: item.title + (filesForComponent(item).length > 1 ? ' · ' + (index + 1) : ''),
  }))),
  ...(narration.value?.file ? [{ id: 'narration', file: narration.value.file, title: 'Locução do projeto' }] : []),
].filter(({ file }) => isStudioAudioSource(file)))
const libraryReferenceSaving = ref(false)
async function saveLibraryReference({ collection, id }) {
  if (!signedIn.value) { showAuth('login'); return }
  if (libraryReferenceSaving.value) return
  if (!mayEdit.value || busy.value || !accountId.value || !activeId.value || projectLoading.value) {
    notify({ type: 'warning', position: 'top', message: 'Abra um projeto disponível para salvar a referência.' }); return
  }
  libraryReferenceSaving.value = true
  const owner = accountId.value, project = activeId.value
  const current = () => mounted && owner === accountId.value && project === activeId.value
  let item
  try {
    const { title } = libraryReferenceMetadata(collection, id, 'scene')
    if (projectComponents.value.some(row => row.type === libraryReferenceType && row.title === title)) {
      notify({ type: 'info', position: 'top', message: 'Esta referência já está no projeto.' }); return
    }
    if (projectComponents.value.length >= 200) throw Error('Remova um componente antes de salvar outra referência.')
    const { file, prompt: instruction } = await loadLibraryReference(collection, id, { medium: 'scene' })
    if (!current() || !mayEdit.value || projectLoading.value) return
    item = normalizeComponent({ id: crypto.randomUUID(), title, type: libraryReferenceType, prompt: instruction, files: [file] })
    projectComponents.value = [...projectComponents.value, item]
    await saveProject()
    if (!current()) return
    if (storageError.value) throw Error(storageError.value)
    notify({ type: 'positive', position: 'top', message: 'Referência salva em Componentes › Referências.', actions: [{ icon: 'mdi-close', color: 'white', 'aria-label': 'Fechar aviso' }] })
    openComponents(libraryReferenceType)
  } catch (cause) {
    if (current()) {
      if (item) projectComponents.value = projectComponents.value.filter(row => row.id !== item.id)
      notify({ type: 'warning', position: 'top', message: cause.message || 'Não foi possível salvar a referência.' })
    }
  } finally { libraryReferenceSaving.value = false }
}
async function saveStudioAudio({ file, title, kind = 'sound' }) {
  if (!signedIn.value || !accountId.value || !activeId.value || projectLoading.value) throw Error('Abra um projeto para salvar o áudio.')
  if (!file?.type.startsWith('audio/') || !file.size || file.size > maxStudioAudioBytes) throw Error('O áudio precisa ter até 10 MB.')
  if (projectComponents.value.length >= 200) throw Error('Remova um componente antes de salvar outro.')
  const owner = accountId.value, project = activeId.value
  const type = kind === 'voice' ? voiceComponentType : soundComponentType
  const attachment = kind === 'voice' ? await normalizeVoiceReference(file, { takeSample: true }) : file
  if (accountId.value !== owner || project !== activeId.value) throw Error('O projeto foi alterado.')
  const item = normalizeComponent({ id: crypto.randomUUID(), title: title.slice(0, 80), type, prompt: '', files: [attachment] })
  projectComponents.value = [...projectComponents.value, item]
  await saveProject()
  if (accountId.value !== owner || project !== activeId.value) throw Error('O projeto foi alterado.')
  if (storageError.value) {
    projectComponents.value = projectComponents.value.filter(row => row.id !== item.id)
    throw Error(storageError.value)
  }
}
function saveExtractedSound(input) { return saveStudioAudio(input) }
async function saveCurrentNarration(kind = 'sound') {
  const file = narration.value?.file
  if (!file || !mayEdit.value || busy.value) return
  if (!signedIn.value) { showAuth('login'); return }
  if (kind === 'sound' && projectComponents.value.some(item => item.type === soundComponentType && filesForComponent(item).some(asset => asset === file || (asset.name === file.name && asset.size === file.size && asset.lastModified === file.lastModified)))) {
    notify({ type: 'info', position: 'top', message: 'Esta locução já está nos Sons do projeto.' }); return
  }
  await run('media', async () => {
    await saveStudioAudio({ file, title: file.name.replace(/\.[^.]+$/, '') || 'Locução do projeto', kind })
    const message = kind === 'voice' ? 'Amostra salva em Vozes. Você pode vinculá-la a um personagem.' : 'Locução salva nos Sons do projeto.'
    notify({ type: 'positive', position: 'top', message, actions: [{ icon: 'mdi-close', color: 'white' }] })
  })
}
async function addStickerScene(input) {
  const file = input?.file || input
  const attribution = giphyAttribution(input?.source, input?.title)
  if (input?.source?.provider === 'GIPHY' && !attribution?.id) {
    notify({ type: 'warning', message: 'Não foi possível vincular esta mídia à origem GIPHY.' }); return
  }
  if (!signedIn.value) { showAuth('login'); return }
  if (!mayEdit.value || !activeId.value || busy.value || projectLoading.value) {
    notify({ type: 'warning', message: 'Abra um projeto disponível para salvar a cena.' }); return
  }
  const owner = accountId.value, project = activeId.value
  await run('media', async signal => {
    await storeImportedScene(file, signal, attribution
      ? { kind: 'giphy', attribution, title: attribution.title }
      : { kind: 'example', title: input?.title || componentTitleFromFilename(file.name) })
    if (signal.aborted || !mounted || accountId.value !== owner || activeId.value !== project) return
    await saveProject()
    if (storageError.value) throw Error(storageError.value)
    notify({ type: 'positive', message: notice.value || 'Cena salva no projeto.', actions: [{ icon: 'mdi-close', color: 'white', 'aria-label': 'Fechar aviso' }] })
  })
}
const importingTrendingId = ref('')
async function addTrendingScene(id, asRemakeSource = false, catalog = 'trending') {
  if (!signedIn.value) { showAuth('login'); return }
  if (!mayEdit.value || !activeId.value || busy.value || projectLoading.value || importingTrendingId.value) return
  const owner = accountId.value, project = activeId.value
  const access = wallet.access()
  const ugc = catalog === 'ugc'
  const reference = ugc ? ugcCreator(id) : aitoTrendingVideo(id)
  const download = ugc ? downloadUgcVideo : downloadTrendingVideo
  const current = signal => !signal.aborted && mounted && access.current() && accountId.value === owner && activeId.value === project
  let remakeFile = null
  importingTrendingId.value = id
  try {
    await run('media', async signal => {
      try {
        const file = await download(id, AbortSignal.any([signal, AbortSignal.timeout(90000)]))
        if (!current(signal)) return
        const details = { kind: 'trending', title: reference?.title || file.name }
        await storeImportedScene(file, signal, details, { reveal: !asRemakeSource })
        if (asRemakeSource) remakeFile = file
        if (!current(signal)) return
        await saveProject()
        if (storageError.value) throw Error(storageError.value)
        notify({ type: 'positive', message: ugc ? 'Vídeo UGC salvo nas cenas do projeto.' : 'Vídeo do Trending salvo no projeto.', actions: [{ icon: 'mdi-close', color: 'white', 'aria-label': 'Fechar aviso' }] })
      } catch (cause) {
        if (current(signal)) notify({ type: 'warning', message: cause.message || 'Não foi possível importar este vídeo.' })
        throw cause
      }
    })
    if (asRemakeSource) await nextTick()
    if (asRemakeSource && remakeFile && mounted && access.current() && accountId.value === owner && activeId.value === project && tab.value === 'ai' && remakeMode.value && !storageError.value) {
      if (remakeEditor.value?.chooseFile(remakeFile)) notice.value = 'Vídeo selecionado para refazer. Confirme a divisão quando estiver pronto.'
      else notify({ type: 'warning', message: 'Vídeo salvo em Cenas do projeto. Aguarde as operações de Refazer vídeos para usar a mídia como base.' })
    }
  } finally { importingTrendingId.value = '' }
}
// Gallery picks belong in the component library. Only explicit master imports edit the timeline.
async function storeImportedScene(file, signal, details, { reveal = true } = {}) {
  if (clipLibrary.value.length >= 200 || projectComponents.value.length >= 200) throw Error('Remova uma cena ou um componente para importar outro vídeo.')
  const owner = accountId.value, project = activeId.value
  const asset = { ...details, id: crypto.randomUUID(), file, expiresAt: activeProject.value?.expiresAt }
  let duration
  if (details.kind === 'upload') {
    const inserted = await insertClip(file, signal, asset)
    if (!inserted) return
    duration = inserted.duration
  } else {
    const media = await openStudioMedia(file, 0, signal)
    duration = media.isVideo ? media.element.duration : 5
    if (!details.attribution) asset.poster = media.poster
    closeStudioMedia(media)
  }
  if (signal.aborted || !mounted || owner !== accountId.value || project !== activeId.value) return
  const clip = storeClip({ ...asset, duration })
  addClipComponent(clip)
  if (details.kind !== 'upload' && reveal) openComponents('Cenas', false, clip.id)
  notice.value = details.kind === 'upload' ? 'Vídeo adicionado à montagem e às cenas do projeto.' : 'Vídeo salvo em Componentes › Cenas.'
}
async function useStickerReference(file) {
  if (!mayEdit.value || !activeId.value || !signedIn.value) return
  const project = activeId.value
  const owner = accountId.value
  if (!options.value) await loadOptions()
  if (project !== activeId.value || owner !== accountId.value || tab.value !== 'ferramentas') return
  const model = studioVideoModels(options.value, { mode: 'reference', hasVideo: true,
    imageCount: visualReferenceCount.value,
    hasAudio: Boolean(audioBase.value), maxSeconds: maxClipSeconds.value })
    .find(item => item.supportsVideo)
  if (!model) { notify({ type: 'warning', message: 'Nenhum modelo disponível aceita este vídeo com as referências atuais do projeto.' }); return }
  chooseReference(file)
  if (error.value) { notify({ type: 'warning', message: error.value }); return }
  chooseTool('reference')
  referenceModelId.value = model.id
  openGenerationComposer()
}
const preparingGif = ref(false)
const stickerSource = shallowRef(null)
watch([accountId, activeId], () => { stickerSource.value = null })
function useGiphySticker(item) {
  if (!signedIn.value || !mayEdit.value || !activeId.value || !item?.file) return
  selectEditorTab('ferramentas')
  if (tab.value === 'ferramentas') stickerSource.value = item
}
const gifSlot = computed(() => auxiliaryComposerVisible.value && textModels.value.length ? { type: 'image' } : gifReferenceSlot(true))
const remakeSourceLocked = computed(() => Boolean(remakeEditor.value?.sourceLocked))
function useRemakeGiphy({ file }) {
  if (!signedIn.value || !mayEdit.value || tab.value !== 'ai' || !remakeMode.value || !activeId.value) return
  if (!file?.type.startsWith('video/') || !remakeEditor.value?.chooseFile(file)) {
    notify({ type: 'warning', message: 'Não foi possível selecionar o vídeo. Aguarde as operações de Refazer vídeos ou escolha outro GIF.' })
  }
}
function gifReferenceSlot(hasMovie) {
  if (generationMode.value === 'text') return null
  if (transitionMode.value && (!startReference.value || !endReference.value)) {
    const index = startReference.value ? 1 : 0
    return hasMovie && index !== -1 ? { type: 'transition', index } : null
  }
  if (continuationMode.value && !startReference.value) return null
  const hasVideo = Boolean(videoBase.value)
  if (hasMovie && !needsFrames.value && supportsVideoReference.value && !hasVideo) return { type: 'video' }
  const imageCount = visualReferenceCount.value
  if (imageCount < maxImageReferences.value) return { type: 'image' }
  return null
}
async function useGiphyReference({ file }) {
  if (!mayEdit.value || busy.value || preparingGif.value || !signedIn.value || !activeId.value) return
  if (auxiliaryComposerVisible.value) { changeGenerationMode('text'); chooseEditorTab('ai'); await nextTick() }
  const project = activeId.value
  const mode = generationMode.value
  const model = selectedConfig.value?.id
  const access = wallet.access()
  const current = () => mounted && access.current() && mayEdit.value && !busy.value && composerVisible.value &&
    activeId.value === project && generationMode.value === mode && selectedConfig.value?.id === model
  preparingGif.value = true
  try {
    const signal = AbortSignal.timeout(20000)
    let slot = gifReferenceSlot(file.type.startsWith('video/'))
    if (slot?.type === 'video' && selectedConfig.value.sourceDuration) {
      const media = await openStudioMedia(file, 0, signal)
      const duration = media.element.duration
      closeStudioMedia(media)
      if (!current()) return
      if (gifSlot.value?.type !== 'video') throw Error('As referências mudaram. Selecione o GIF novamente.')
      const min = selectedConfig.value.sourceSecondsMin ?? 4
      const max = Math.min(selectedConfig.value.sourceSecondsMax ?? maxClipSeconds.value, maxClipSeconds.value)
      if (duration < min || duration > max) {
        slot = gifReferenceSlot(false)
        if (!slot) throw Error(`Este modelo exige um vídeo-base de ${min} a ${max} segundos. Escolha outro GIF ou modelo.`)
      }
    }
    if (!slot) throw Error('Sem espaço para este GIF nas referências do modo atual. Remova um anexo ou escolha outro modelo.')
    if (slot.type === 'image') {
      const frame = await visualComponentFile(file, { post: access.post, signal })
      if (!current()) return
      const available = gifReferenceSlot(false)
      if (!available) throw Error('O limite de imagens de referência foi atingido.')
      chooseReferenceImages([frame])
    } else if (slot.type === 'transition') setTransitionClip(slot.index, file)
    else chooseReference(file)
    if (error.value) return
    openGenerationComposer()
    notify({ type: 'positive', message: slot.type === 'image' ? 'Quadro do GIF adicionado às referências da cena.' : 'GIF adicionado como vídeo-base.' })
  } catch (cause) {
    if (current()) notify({ type: 'warning', message: cause.message || 'Não foi possível usar este GIF como referência.' })
  } finally { preparingGif.value = false }
}
const inventory = computed(() => {
  const local = clipLibrary.value.map(clip => ({ ...clip, projectId: activeId.value, project: title.value }))
  const other = [...records.value.filter(project => project.id !== activeId.value && !project.cloudOnly), ...inventoryClips.value].flatMap(project =>
    (project.clips || []).map(clip => ({ ...clip, expiresAt: clip.expiresAt || project.expiresAt, projectId: project.id, project: project.title })))
  const query = inventoryQuery.value.trim().toLocaleLowerCase('pt-BR')
  return [...local, ...other].filter(clip => (!inventoryProject.value || clip.projectId === inventoryProject.value) && clip.expiresAt > Date.now() && clip.file &&
    (!query || `${clip.title || 'Clipe ' + clip.number} ${clip.project}`.toLocaleLowerCase('pt-BR').includes(query)))
})
function openInventory() {
  inventoryQuery.value = ''
  inventoryProject.value = ''
  inventoryClips.value = []
  inventoryError.value = ''
  inventoryOpen.value = true
}
watch(inventoryProject, async id => {
  inventoryError.value = ''
  inventoryLoading.value = false
  inventoryClips.value = []
  const holder = records.value.find(item => item.id === id)
  if (!holder?.cloudOnly) return
  inventoryLoading.value = true
  try {
    const record = await resolveProject(id)
    if (record && inventoryProject.value === id) inventoryClips.value = [record]
  } catch (cause) {
    if (inventoryProject.value === id) inventoryError.value = cause.message || 'Não foi possível consultar as mídias deste projeto.'
  } finally {
    if (inventoryProject.value === id) inventoryLoading.value = false
  }
})
const highlightedClipId = ref('')
const matchingComponents = computed(() => projectComponents.value.filter(item => item.type === componentType.value &&
  (!inventoryQuery.value || `${item.title} ${item.prompt}`.toLocaleLowerCase('pt-BR').includes(inventoryQuery.value.toLocaleLowerCase('pt-BR')))).sort((a, b) =>
    Number(b.sourceClipId === highlightedClipId.value) - Number(a.sourceClipId === highlightedClipId.value) ||
    a.title.localeCompare(b.title, 'pt-BR', { sensitivity: 'base' })))
const componentVideo = item => item.file?.type.startsWith('video/')
const missingArchiveItems = computed(() => scenes.value.filter(unavailableScene).length +
  clipLibrary.value.filter(clip => clip.expired || !clip.file).length)
function openComponents(type, raw = false, clipId = '') {
  highlightedClipId.value = clipId
  if (type === 'Roteiros' && !raw) { openProjectScript(); return }
  closeMobilePanel(projectsOpen)
  componentType.value = type
  inventoryQuery.value = ''
  componentForm.value = null
  componentError.value = ''
  componentOpen.value = true
}
function editComponent(item) {
  editingComponent.value = Boolean(item)
  componentError.value = ''
  componentForm.value = item ? { ...item, files: [...filesForComponent(item)] } : { id: crypto.randomUUID(), type: componentType.value, title: '', prompt: '', files: [], file: null }
}
function updateComponentForm(values) {
  const form = componentForm.value
  const removedLinkedFile = linkedGiphyScene(form) && form.linkedGiphyLoaded && Array.isArray(values.files) && !values.files.includes(filesForComponent(form)[0])
  const changedCover = Object.hasOwn(values, 'file') && values.file !== form.file
  componentForm.value = { ...form, ...(changedCover && { poster: undefined }), ...values,
    ...(removedLinkedFile && { attribution: null, linkedGiphyLoaded: false, sourceClipId: undefined }) }
}
async function saveComponent() {
  const item = normalizeComponent(componentForm.value)
  if (!item.title.trim() || ([voiceComponentType, soundComponentType].includes(item.type) && !item.file)) return
  projectComponents.value = projectComponents.value.some(row => row.id === item.id)
    ? projectComponents.value.map(row => row.id === item.id ? item : row) : [...projectComponents.value, item]
  componentForm.value = null
  if (item.type === libraryReferenceType) {
    const project = activeId.value, owner = accountId.value
    await saveProject()
    if (project === activeId.value && owner === accountId.value && !storageError.value) {
      notify({ type: 'positive', position: 'top', message: 'Referência salva em Componentes › Referências.', closeBtn: true })
      openComponents(libraryReferenceType)
    }
  }
}
watch([projectComponents, () => componentForm.value], ([items, form]) => {
  const existing = componentPosters.value
  const files = [...new Set([...items, ...(form ? [form] : [])].flatMap(filesForComponent))]
  const next = new Map(files.map(file => [file, existing.get(file) || URL.createObjectURL(file)]))
  existing.forEach((url, file) => { if (!next.has(file)) URL.revokeObjectURL(url) })
  componentPosters.value = next
}, { flush: 'sync' })
function addComponentAttachments(incoming, filename = incoming[0]?.name) {
  const files = [...filesForComponent(componentForm.value), ...incoming]
  const title = componentForm.value.title.trim() ? componentForm.value.title
    : componentTitleFromFilename(filename) || componentName.value
  updateComponentForm({ files, file: files[0], title, sourceClipId: undefined })
}
function removeComponentAttachment(index) {
  const files = filesForComponent(componentForm.value).filter((_, at) => at !== index)
  updateComponentForm({ files, file: files[0] || null })
}
function setComponentImage(source) {
  const selected = source instanceof Blob ? [source] : Array.from(source || [])
  if (!selected.length) return
  try {
    if (filesForComponent(componentForm.value).length + selected.length > MAX_COMPONENT_FILES) throw new Error(`Use até ${MAX_COMPONENT_FILES} anexos por componente.`)
    const incoming = normalizeComponent({ files: selected }, { rename: false }).files
    for (const file of incoming) {
      if (componentType.value === soundComponentType && !file.type.startsWith('audio/')) throw Error('O componente Sons aceita apenas arquivos de áudio.')
      if (file.type.startsWith('video/')) normalizeVideoReference(file)
      else if (file.type.startsWith('audio/')) { if (file.size > 10 * 1024 * 1024) throw new Error('Use áudios de até 10 MB.') }
      else if (file.type === 'image/gif') motionArtworkFile(file)
      else checkImageReference(file)
    }
    if (incoming.length) addComponentAttachments(incoming)
    componentError.value = ''
  }
  catch (cause) { componentError.value = cause.message }
}
async function setComponentVoice(file) {
  if (!file) return
  if (filesForComponent(componentForm.value).length >= MAX_COMPONENT_FILES) { componentError.value = `Use até ${MAX_COMPONENT_FILES} anexos.`; return }
  const id = componentForm.value?.id
  componentLoading.value = true
  componentError.value = ''
  try {
    const audio = await normalizeVoiceReference(file)
    if (componentOpen.value && componentForm.value?.id === id) addComponentAttachments([audio], file.name)
  } catch (cause) { componentError.value = cause.message }
  finally { componentLoading.value = false }
}
function removeComponent(item) {
  const project = activeId.value
  const owner = accountId.value
  const remove = () => {
    if (!mounted || !mayEdit.value || project !== activeId.value || owner !== accountId.value) return
    if (voiceReferenceId.value === item.id) voiceReferenceId.value = ''
    projectComponents.value = projectComponents.value.filter(row => row.id !== item.id).map(row =>
      row.voiceId === item.id ? { ...row, voiceId: '' } : row)
    promptComponentIds.value = promptComponentIds.value.filter(id => id !== item.id)
    masterComponentIds.value = masterComponentIds.value.filter(id => id !== item.id)
    sceneScripts.value = sceneScripts.value.map(scene => ({ ...scene, componentIds: scene.componentIds.filter(id => id !== item.id) }))
    storyboards.value = { ...storyboards.value, boards: storyboards.value.boards.map(board =>
      ({ ...board, draft: unlinkStoryboardComponent(board.draft, item.id) })) }
    void saveProject()
  }
  confirmStudioRemoval('Remover componente?', `“${item.title}” sairá da biblioteca de componentes do projeto.`, remove)
}
function toolCreateComponent(type) {
  openComponents(type, true)
  editComponent()
}
function toolEditComponent(id) {
  const item = projectComponents.value.find(row => row.id === id)
  if (!item) return
  openComponents(item.type, true)
  editComponent(item)
}
function toolRemoveComponent(id) {
  const item = projectComponents.value.find(row => row.id === id)
  if (item) removeComponent(item)
}
function toolUseComponent(id) {
  const item = projectComponents.value.find(row => row.id === id)
  if (item) void useComponent(item)
}
async function useVoiceLibraryItem(id) {
  const item = projectComponents.value.find(row => row.id === id)
  if (!item) return
  if (item.type === voiceComponentType && item.file) {
    if (!signedIn.value) { showAuth('login'); return }
    if (mayEdit.value && !busy.value) {
      voiceProvider.value = 'elevenlabs'
      await nextTick()
      elevenLabsAudio.value?.openWithSample(item.file, item.title)
    }
    return
  }
  void useComponent(item)
}
function addComponentType() {
  const type = canonicalComponentType(componentTypeName.value.trim())
  if (!type || componentTypes.value.includes(type) || componentTypes.value.length >= 22) return
  componentTypes.value = [...componentTypes.value, type]
  componentTypeName.value = ''
  openComponents(type)
}
function removeCustomType() {
  const type = componentType.value, project = activeId.value, owner = accountId.value
  if (builtInComponentTypes.includes(type)) return
  confirmStudioRemoval('Excluir tipo personalizado?', `Excluir “${type}” deste projeto?`, () => {
    if (!mounted || !mayEdit.value || project !== activeId.value || owner !== accountId.value ||
        projectComponents.value.some(item => item.type === type)) return
    componentTypes.value = componentTypes.value.filter(name => name !== type)
    componentOpen.value = false
    void saveProject()
  }, 'Excluir tipo')
}
function changeCustomType(delta, rename) {
  const index = componentTypes.value.indexOf(componentType.value)
  if (index < builtInComponentTypes.length) return
  const next = [...componentTypes.value]
  if (rename) {
    const name = canonicalComponentType(componentTypeName.value.trim())
    if (!name || next.includes(name)) return
    next[index] = name
    projectComponents.value = projectComponents.value.map(item => item.type === componentType.value ? { ...item, type: name } : item)
    componentType.value = name
    componentTypeName.value = ''
  } else {
    if (!next[index + delta] || index + delta < builtInComponentTypes.length) return
    next.splice(index + delta, 0, next.splice(index, 1)[0])
  }
  componentTypes.value = next
}
async function useComponent(item, variation = false) {
  if (item.type === soundComponentType && !variation) {
    const use = () => {
      if (!mayEdit.value || !signedIn.value || !projectComponents.value.includes(item)) return
      try {
        replaceNarration(item.file)
        componentOpen.value = false
        chooseEditorTab('voice')
        void saveProject()
        notice.value = 'Som adicionado à locução do Vídeo Master.'
      } catch (cause) { notify({ type: 'negative', message: cause.message }) }
    }
    if (narration.value?.file) confirmStudioRemoval('Substituir o áudio atual?', 'O novo som será usado na faixa de locução do projeto.', use)
    else use()
    return
  }
  if (storyboardMode.value && !variation) {
    const board = storyboardDraft.value
    if (board.pending) { notice.value = 'Aguarde a geração da imagem para alterar as referências.'; return }
    if (!board.editor.componentIds.includes(item.id) && board.editor.componentIds.length >= 6) {
      componentError.value = 'O storyboard aceita até seis componentes.'; return
    }
    storyboardDraft.value = { ...board, editor: { ...board.editor,
      componentIds: [...new Set([...board.editor.componentIds, item.id])],
      prompt: [board.editor.prompt, '@' + item.title].filter(Boolean).join('\n').slice(0, maxStoryboardPromptLength) } }
    componentOpen.value = false
    chooseEditorTab('storyboard')
    return
  }
  if (upscaleMode.value && !variation) {
    const file = filesForComponent(item).find(file => file.type.startsWith('video/'))
    if (!file) { componentError.value = 'Escolha um componente com vídeo para fazer upscale.'; return }
    componentOpen.value = false; openGenerationComposer(); await nextTick(); upscaleEditor.value?.chooseFile(file); return
  }
  if (remakeMode.value && isRemakeReference(item) && !variation) {
    chooseEditorTab('ai')
    openGenerationComposer()
    const video = filesForComponent(item).find(file => file.type.startsWith('video/'))
    if (video && !remakeEditor.value?.hasSource()) {
      remakeEditor.value?.chooseFile(video)
      notice.value = `${item.title} foi selecionado como vídeo-base.`
    } else if (remakeEditor.value?.addProjectReference(item.id)) {
      error.value = ''
      notice.value = `${item.title} foi adicionado às referências do prompt master em Refazer vídeos.`
    }
    componentOpen.value = false
    return
  }
  if (remakeMode.value || galleryMode.value || upscaleMode.value || storyboardMode.value || factoryMode.value) changeGenerationMode('text')
  if (!variation) {
    addComposerComponent(item.id)
    componentOpen.value = false
    if (tab.value !== 'scenes') chooseEditorTab('ai')
    openGenerationComposer()
    return
  }
  promptComponentIds.value = [item.id]
  clearReference()
  referenceImages.value.forEach(image => URL.revokeObjectURL(image.url))
  referenceImages.value = []
  changeGenerationMode(componentVideo(item) ? 'edit' : 'text')
  const sample = item.type === voiceComponentType ? item : voiceComponents.value.find(voice => voice.id === item.voiceId)
  voiceReferenceId.value = ''
  if (sample && textModels.value.some(model => model.id === 'seedance-2.5')) {
    changeGenerationMode('text')
    videoModel.value = 'seedance-2.5'
  }
  prompt.value = `Crie uma variação de @${item.title}: ${item.prompt || item.title}`.slice(0, 20000)
  if (sample && sample.id !== item.id && generationMode.value === 'text') addComposerComponent(sample.id)
  componentOpen.value = false
  createForScene()
}
watch(accountId, async id => {
  draft.value = null
  if (!id) return
  const incoming = await readVideoDraft(id).catch(() => null)
  if (id === accountId.value) draft.value = incoming || null
}, { immediate: true })

async function applyDraft(fresh = false) {
  if (!draftReady.value) return
  const incoming = draft.value
  const owner = accountId.value
  if (fresh) {
    if (atLimit.value) { error.value = 'Exclua um projeto para criar outro.'; return }
    const previous = activeId.value
    await createProject({ fromScratch: false })
    if (activeId.value === previous) return
  }
  if (!activeId.value || accountId.value !== owner || !mayEdit.value) return
  const carriesClip = incoming.generated || incoming.purpose === 'save-clip'
  if (carriesClip) {
    const asset = incoming.generated || incoming.attachments[0]
    const file = asset && new File([asset.blob], asset.name, { type: asset.mime })
    if (!file || !file.type.startsWith('video/')) return
    storeClip({ id: asset.id || crypto.randomUUID(), file, expiresAt: Number(asset.expiresAt) || Date.parse(asset.expiresAt) || clipExpiry(asset) })
    changeGenerationMode('text')
    tab.value = 'ai'
  } else {
    prompt.value = incoming.prompt || ''
    tab.value = 'ai'
    generationMode.value = 'text'
    const files = (incoming.attachments || []).map(asset => new File([asset.blob], asset.name, { type: asset.mime }))
    const firstVideo = files.find(file => file.type === 'video/mp4')
    const images = files.filter(file => {
      try { return Boolean(checkImageReference(file)) } catch { return false }
    }).slice(0, 6)
    const references = [...(firstVideo ? [firstVideo] : []), ...images].slice(0, 200 - projectComponents.value.length)
      .map(file => normalizeComponent({ id: crypto.randomUUID(), file, type: file.type.startsWith('video/') ? 'Cenas' : 'Cenários',
        title: file.name.replace(/\.[^.]+$/, '').slice(0, 80) || 'Referência do chat' }))
    projectComponents.value = [...projectComponents.value, ...references]
    references.forEach(item => addComposerComponent(item.id))
    notice.value = 'Rascunho do chat carregado. Confira o prompt e as referências.'
  }
  await saveProject()
  if (accountId.value !== owner || storageError.value) return
  if (carriesClip) notice.value = 'Clipe salvo no projeto.'
  await clearVideoDraft(owner).catch(() => {})
  if (draft.value === incoming) draft.value = null
}
function showWallet() {
  if (!signedIn.value) return showAuth()
  walletOpen.value = true
  wallet.refreshStatus()
}
function isAbort(cause) { return cause?.name === 'AbortError' || cause?.code === 'ERR_CANCELED' }
async function report(cause) {
  if (isAbort(cause)) return
  if (cause.response?.status === 402) showWallet()
  if (cause.response?.status === 401) {
    await wallet.refreshStatus()
    if (!signedIn.value && !testerMode.value) showAuth('login')
  }
  const body = cause.response?.data
  const response = body instanceof Blob ? await body.text().then(text => JSON.parse(text)).catch(() => ({})) : body
  if (cause.response?.status === 409 && response?.code === 'AITO_MEDIA_PRICE_CHANGED') await loadOptions()
  error.value = response?.message || (cause.response ? 'Não foi possível concluir a solicitação.' : cause.message) || 'Ocorreu um erro. Tente novamente.'
}
async function run(kind, action, { background = false } = {}) {
  if (busy.value) return
  if (!background) {
    pause()
    error.value = ''
    notice.value = ''
  }
  const controller = new AbortController()
  activeOperation = controller
  busy.value = kind
  try { await action(controller.signal) } catch (cause) {
    if (mounted && !controller.signal.aborted && !background) await report(cause)
  }
  finally {
    if (activeOperation === controller) { activeOperation = null; busy.value = ''; progress.value = 0; blockedExit.value = false }
  }
}
async function loadOptions() {
  optionsRequest?.abort()
  const controller = new AbortController()
  optionsRequest = controller
  const access = signedIn.value ? wallet.access() : null
  optionsLoading.value = true
  optionsError.value = ''
  try {
    const config = { signal: controller.signal }
    const { data } = await (access ? access.get('/aitoia/video/options', config) : api.get('/aitoia/video/catalog', config))
    if (controller.signal.aborted || (access ? !access.current() : signedIn.value)) return
    options.value = data.data
    if (!options.value?.voices?.some(item => item.id === voice.value)) voice.value = options.value?.voices?.[0]?.id || ''
    const available = textModels.value
    if (!available.some(model => model.id === videoModel.value)) {
      videoModel.value = available.find(model => model.id === 'kling-4.0-flash')?.id || available[0]?.id || ''
    }
    if (access) restoreJob()
  } catch (cause) {
    if (!controller.signal.aborted) optionsError.value = cause.response?.data?.message || 'Não foi possível consultar o catálogo.'
  } finally { if (optionsRequest === controller) optionsLoading.value = false }
}
watch(modelOptions, list => { if (!list.some(item => item.id === videoOption.value)) videoOption.value = list[0]?.id || '' })
let quoteRevision = 0
watch([generationMode, videoModel, referenceModel, videoOption, generateAudio, prompt, reference, referenceImages, voiceReference, transitionClips, sourceFrames, walletId, componentRoles,
  projectComponents, promptComponentIds, masterComponentIds, ugcDraft], () => {
  quoteRevision++
  videoQuote.value = null
})
function jobStorage(change) {
  try {
    const saved = JSON.parse(localStorage.getItem(jobStorageKey) || '{}')
    const now = Date.now()
    const entries = Object.fromEntries(Object.entries(saved).filter(([, item]) =>
      item?.expiresAt > now && item.expiresAt <= now + jobLifetime &&
      (typeof item.id === 'string' && item.id.length <= 1500 || /^[a-f0-9-]{36}$/i.test(item.requestId || ''))))
    const result = change(entries)
    localStorage.setItem(jobStorageKey, JSON.stringify(entries))
    return result
  } catch { return undefined }
}
function keepJob(job, finished = false) {
  if (!accountId.value || !activeId.value) return
  const key = `${accountId.value}:${activeId.value}:${job.requestId || job.id}`
  jobStorage(entries => {
    const legacyKey = `${accountId.value}:${activeId.value}`
    if (sameVideoGeneration(entries[legacyKey], job)) delete entries[legacyKey]
    if (sameVideoGeneration(entries[accountId.value], job)) delete entries[accountId.value]
    entries[key] = {
      id: job.id, requestId: job.requestId, submittedAt: job.submittedAt, status: job.status,
      projectId: activeId.value, finished, expiresAt: Date.now() + jobLifetime,
      afterSceneId: job.afterSceneId, kind: job.kind, scriptTarget: job.scriptTarget, timelineTransition: job.timelineTransition,
      appendToMaster: job.appendToMaster,
      billingPending: job.billingPending, refundPending: job.refundPending,
    }
  })
}
function scheduleStudioJob(delay = trackedJobs.value.some(item => videoReleasePending(item) && !item.releasePollingStopped) ? 2000 : 9000) {
  clearTimeout(jobTimer)
  if (mounted && trackedJobs.value.some(item => !item.releasePollingStopped)) jobTimer = setTimeout(() => {
    if (busy.value || remakeBusy.value || projectLoading.value) scheduleStudioJob()
    else checkJob()
  }, delay)
}
function restoreJob() {
  if (!accountId.value || !activeId.value || projectLoading.value) return
  const owner = accountId.value
  const project = activeId.value
  const projectKey = `${owner}:${project}`
  const saved = jobStorage(entries => Object.entries(entries).filter(([key, job]) =>
    key === projectKey || key.startsWith(`${projectKey}:`) || key === owner && (!job.projectId || job.projectId === project),
  ).map(([, job]) => job)) || []
  const finished = saved.filter(job => job.finished)
  const hidden = job => wasRemovedGeneration(job) || finished.some(item => sameVideoGeneration(job, item))
  trackedJobs.value = trackedJobs.value.filter(job => !hidden(job))
  for (const job of saved) {
    if (!hidden(job) && !trackedJobs.value.some(item => sameVideoGeneration(item, job))) setJob({ ...job, status: job.status || 'queued' })
  }
  if (trackedJobs.value.length) scheduleStudioJob(250)
  const access = wallet.access()
  void listVideoGenerations(access.get, { source: 'studio', projectId: project }).then(jobs => {
    if (!mounted || !access.current() || owner !== accountId.value || project !== activeId.value || projectLoading.value) return
    for (const job of jobs) {
      if (hidden(job) || trackedJobs.value.some(item => sameVideoGeneration(item, job))) continue
      if (videoGenerationActive(job.status) || videoReleasePending(job) ||
        job.status === 'completed' && !clipLibrary.value.some(clip => clip.id === job.id)) setJob(job)
    }
    if (trackedJobs.value.length) scheduleStudioJob(250)
  }).catch(() => {})
}
watch([accountId, activeId, projectLoading], restoreJob)
watch(removedGeneration, item => {
  if (!item?.id || item.owner !== accountId.value) return
  dismissedStudioIds.add(item.id)
  if (item.requestId) dismissedStudioRequests.add(item.requestId)
  removedGeneratedIds.value = [...new Set([...removedGeneratedIds.value, item.id])].slice(-300)
  if (draft.value?.generated?.id === item.id) {
    draft.value = null
    void clearVideoDraft(item.owner).catch(() => {})
  }
  const remoteOnly = clipLibrary.value.find(clip => clip.id === item.id && !clip.file)
  if (remoteOnly) {
    clipLibrary.value = clipLibrary.value.filter(clip => clip !== remoteOnly)
    if (generated.value?.id === item.id) selectGenerated(clipLibrary.value[0] || null)
  }
  const job = trackedJobs.value.find(wasRemovedGeneration)
  if (job) {
    removeJob(job)
    keepJob(job, true)
  }
}, { flush: 'sync' })

function syncVideo(media, offset, animate, scene) {
  const element = media?.isVideo ? media.element : null
  const changed = element !== displayedVideo
  if (changed) displayedVideo?.pause()
  displayedVideo = element
  if (!element) return
  element.volume = normalizeSceneVolume(scene?.volume)
  const muted = scene?.muted === true || Number.isFinite(scene?.audioPosition) || element.volume === 0
  if (changed || !animate || muted) element.muted = muted
  const time = Math.max(0, Math.min(offset, element.duration - 0.04))
  if (changed || Math.abs(element.currentTime - time) > (animate ? .38 : .03)) element.currentTime = time
  if (animate && offset < element.duration && element.paused) {
    element.muted = muted
    element.play().catch(() => { element.muted = true; return element.play().catch(() => {}) })
  }
  if ((!animate || offset >= element.duration) && !element.paused) element.pause()
}
function paint(time, animate = false, target = canvas.value) {
  const frame = studioFrame(timeline.value, time)
  if (!frame) {
    syncVideo(null, 0, false)
    target?.getContext('2d')?.clearRect(0, 0, target.width, target.height)
    return
  }
  syncVideo(frame.scene.media, frame.time + (frame.scene.offset || 0), animate, frame.scene)
  syncMasterAudio(time, animate)
  drawStudioFrame(target, frame.scene, formatId.value === 'auto')
  if (!animate && displayedVideo?.seeking) {
    const source = displayedVideo
    source.onseeked = () => {
      source.onseeked = null
      if (!playing.value && busy.value !== 'render' && displayedVideo === source) drawStudioFrame(target, frame.scene, formatId.value === 'auto')
    }
  }
}
function pause() {
  playing.value = false
  cancelAnimationFrame(videoFrame)
  displayedVideo?.pause()
  masterAudioElements.forEach(entry => entry.element.pause())
}
function discardMasterAudio(id) {
  const entry = masterAudioElements.get(id)
  if (entry) {
    entry.element.pause()
    entry.element.removeAttribute('src')
    URL.revokeObjectURL(entry.url)
    masterAudioElements.delete(id)
  }
}
function syncMasterAudio(time, animate) {
  const tracks = playbackTracks.value
  for (const [id, entry] of masterAudioElements) {
    if (!tracks.some(track => track.id === id && time >= track.position && time < track.position + track.duration)) entry.element.pause()
  }
  if (!animate) return
  for (const track of tracks) {
    if (time < track.position || time >= track.position + track.duration) continue
    let entry = masterAudioElements.get(track.id)
    if (!entry) {
      const url = URL.createObjectURL(track.file)
      const element = new Audio(url)
      element.preload = 'auto'
      entry = { element, url, file: track.file }; masterAudioElements.set(track.id, entry)
    }
    const element = entry.element
    element.volume = track.volume
    if (element.readyState < 1) continue
    const offset = track.offset + time - track.position
    if (Math.abs(element.currentTime - offset) > .2) element.currentTime = offset
    if (element.paused) void element.play().catch(() => {})
  }
}
function chooseMasterAudio(sceneId = null, file = null) {
  if (!mayEdit.value || busy.value || masterAudioTracks.value.length >= maxMasterAudioTracks) return
  masterAudioTarget = sceneId
  if (file) return addMasterAudio(file)
  masterAudioInput.value?.click()
}
function addMasterAudio(file) {
  if (!file || masterAudioTracks.value.length >= maxMasterAudioTracks) return
  const target = masterAudioTarget
  void run('media', async signal => {
    if (file.size > maxStudioAudioBytes) throw new Error('Escolha um arquivo de áudio de até 10 MB.')
    const existing = studioNarration(file, mediaBytes.value)
    const element = new Audio()
    try {
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => finish(reject, new Error('Não foi possível ler este áudio.')), 8000)
        const failed = () => finish(reject, new Error('Não foi possível ler este áudio.'))
        const loaded = () => finish(resolve)
        const abort = () => finish(reject, signal.reason)
        function finish(callback, value) { clearTimeout(timeout); element.onloadedmetadata = null; element.onerror = null; signal.removeEventListener('abort', abort); callback(value) }
        element.onloadedmetadata = loaded; element.onerror = failed
        signal.addEventListener('abort', abort, { once: true })
        element.src = existing.url; element.preload = 'metadata'
      })
      signal.throwIfAborted()
      if (!Number.isFinite(element.duration) || element.duration <= 0) throw new Error('Escolha um áudio com duração válida.')
      const scene = timeline.value.segments.find(entry => entry.scene.id === target)
      if (target && !scene) return
      const position = playhead.value >= (scene?.end ?? timeline.value.duration) ? (scene?.start || 0) : playhead.value
      masterAudioTracks.value = [...masterAudioTracks.value, normalizeMasterAudioTrack({ id: crypto.randomUUID(), file, duration: element.duration,
        ...placeMasterAudio(timeline.value, position, target) })]
      notice.value = 'Áudio adicionado à linha do tempo.'
    } finally { element.removeAttribute('src'); URL.revokeObjectURL(existing.url) }
  })
}
function updateMasterAudio(id, changes) {
  if (!mayEdit.value || busy.value) return
  pause()
  const original = originalTracks.value.find(track => track.id === id)
  if (original) {
    const updated = normalizeMasterAudioTrack({ ...original, ...changes })
    return editScene({ volume: updated.volume, muted: updated.muted, audioPosition: updated.sceneId ? null : updated.position }, original.sourceId)
  }
  if (id === 'narration' && narration.value) {
    narration.value = { ...narration.value, mix: narrationMix({ ...narration.value.mix, ...changes }) }
    return
  }
  masterAudioTracks.value = masterAudioTracks.value.map(track => track.id === id ? normalizeMasterAudioTrack({ ...track, ...changes }) : track)
}
function removeMasterAudio(id) {
  if (!mayEdit.value || busy.value) return
  pause()
  discardMasterAudio(id)
  if (id === 'narration') return removeNarration()
  masterAudioTracks.value = masterAudioTracks.value.filter(track => track.id !== id)
}
function openFrameAdjust(file, id = null) {
  if (!file || busy.value || !mayEdit.value) return
  if (!signedIn.value) { showAuth('login'); return }
  error.value = ''
  const scene = id && scenes.value.find(item => item.id === id)
  frameAdjust.value = { file, sceneId: id, initialFormat: scene ? scene.formatId || format.value.id : 'original' }
}
async function saveFrameAdjust({ crop, formatId: adjustedFormat }) {
  const target = frameAdjust.value
  if (!target || !crop) return
  await run('crop', async signal => {
    const file = target.file
    const params = Object.fromEntries(Object.entries(crop).map(([key, value]) => [key, value.toFixed(6)]))
    const { data } = await wallet.access().post('/aitoia/video/crop', file, { params, headers: { 'Content-Type': commonVideoType(file) },
      responseType: 'blob', timeout: 190000, signal })
    signal.throwIfAborted()
    if (!(data instanceof Blob) || !data.size || !data.type.startsWith('video/mp4')) throw new Error('Não foi possível obter o MP4 ajustado.')
    const adjusted = new File([data], file.name.replace(/\.[^.]+$/, '') + '-ajustado.mp4', { type: 'video/mp4' })
    const scene = target.sceneId && scenes.value.find(item => item.id === target.sceneId)
    const media = await openStudioMedia(adjusted, projectMediaBytes(scenes.value.filter(item => item.id !== target.sceneId)), signal)
    if (signal.aborted || !mounted) { closeStudioMedia(media); signal.throwIfAborted(); return }
    const clip = storeClip({ id: crypto.randomUUID(), kind: 'upload', file: adjusted, duration: media.element.duration, title: adjusted.name, expiresAt: activeProject.value?.expiresAt })
    addClipComponent(clip)
    const offset = scene ? Math.min(scene.offset || 0, Math.max(0, media.element.duration - .1)) : 0
    if (scene) editScene({ media, clipId: clip.id, kind: clip.kind, missingMedia: false, expiresAt: clip.expiresAt,
      formatId: adjustedFormat === 'original' ? scene.formatId : adjustedFormat,
      offset, duration: Math.max(.01, Math.min(cutDuration(scene), media.element.duration - offset)), cut: true }, scene.id)
    else closeStudioMedia(media)
    frameAdjust.value = null
    await saveProject()
    if (!storageError.value) notice.value = 'Vídeo ajustado salvo em Cenas do projeto e Componentes › Cenas.'
  })
}
function seek(time) {
  pause()
  playhead.value = Math.min(range.value.end, Math.max(range.value.start, Number(time) || 0))
  paint(Math.min(playhead.value, Math.max(range.value.start, range.value.end - .001)))
}
function scrubMaster(time) {
  if (previewMode.value === 'scene' && (time < range.value.start || time >= range.value.end)) previewMode.value = 'all'
  sceneId.value = studioFrame(timeline.value, time)?.scene.id || ''
  seek(time)
}
function play() {
  if (playing.value) return pause()
  if (!mayEdit.value || busy.value === 'render' || !timeline.value.duration) return
  if (playhead.value >= range.value.end) seek(range.value.start)
  const start = performance.now() - playhead.value * 1000
  playing.value = true
  syncMasterAudio(playhead.value, true)
  const tick = now => {
    if (!playing.value) return
    playhead.value = Math.min((now - start) / 1000, range.value.end)
    if (previewMode.value === 'all') sceneId.value = studioFrame(timeline.value, playhead.value)?.scene.id || ''
    paint(Math.min(playhead.value, Math.max(range.value.start, range.value.end - .001)), true)
    if (playhead.value >= range.value.end) pause()
    else videoFrame = requestAnimationFrame(tick)
  }
  videoFrame = requestAnimationFrame(tick)
}
function selectScene(id) {
  sceneId.value = id
  const segment = timeline.value.segments.find(item => item.scene.id === id)
  seek(segment?.start || 0)
}
function editScene(values, id = sceneId.value) {
  replaceScenes(scenes.value.map(scene => scene.id === id ? { ...scene,
    ...('media' in values && values.media !== scene.media ? { attribution: null, fileStem: '', audioPosition: null } : {}), ...values } : scene))
}
function renameSceneFile(input) {
  const scene = selectedScene.value
  if (!scene?.media || !mayEdit.value) return
  const original = sceneFileStem(scene.media.file.name)
  const name = sceneFileStem(input.value) || original
  input.value = name
  if (name !== (scene.fileStem || original)) editScene({ fileStem: name === original ? '' : name })
}
function replaceScenes(next, { remember = true } = {}) {
  const previous = new Set([scenes.value, ...history.value].flatMap(list => list.map(scene => scene.media)))
  if (remember) history.value = [...history.value.slice(-11), scenes.value]
  const retained = new Set([next, ...history.value].flatMap(list => list.map(scene => scene.media)))
  for (const media of previous) if (!retained.has(media)) closeStudioMedia(media)
  scenes.value = next
}
let undoPending = false
function confirmUndo() {
  if (undoPending || !history.value.length || !mayEdit.value || busy.value) return
  const previous = history.value.at(-1)
  const project = activeId.value
  undoPending = true
  confirmStudioRemoval('Desfazer a última edição?', 'A linha do tempo voltará ao estado anterior a essa edição.', () => {
    if (!mounted || !mayEdit.value || busy.value || project !== activeId.value || history.value.at(-1) !== previous) return
    history.value = history.value.slice(0, -1)
    replaceScenes(previous, { remember: false })
    selectScene(previous.some(scene => scene.id === sceneId.value) ? sceneId.value : previous[0]?.id || '')
  }, 'Desfazer').onDismiss(() => { undoPending = false })
}
function masterKeydown(event) {
  if (tab.value !== 'scenes' || composerFullscreen.value || event.target.closest?.('.video-studio__composer') ||
      event.defaultPrevented || event.isComposing || event.repeat ||
      !(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || event.key.toLowerCase() !== 'z') return
  const topDialog = [...document.querySelectorAll('.q-dialog')].at(-1)
  if ((topDialog && !topDialog.classList.contains('video-studio__scene-edit-modal')) || projectScenesOpen.value) return
  const field = event.target.closest?.('input, textarea, select, [contenteditable=true]')
  if (field && !field.closest('#master-scene-editor')) return
  event.preventDefault()
  field?.blur()
  confirmUndo()
}
function deleteScene() {
  if (!selectedScene.value || !mayEdit.value) return
  const id = sceneId.value
  confirmStudioRemoval('Remover cena do vídeo master?', 'A cena sairá da linha do tempo.', () => {
    if (!mounted || !mayEdit.value) return
    const index = scenes.value.findIndex(scene => scene.id === id)
    if (index < 0) return
    replaceScenes(scenes.value.filter(scene => scene.id !== id))
    if (sceneId.value === id) selectScene(scenes.value[Math.max(0, index - 1)]?.id || '')
  })
}
function deleteScriptScene(id) {
  const project = activeId.value
  confirmStudioRemoval('Remover roteiro de cena?', 'O roteiro desta cena sairá do roteiro do projeto.', () => {
    if (mounted && !busy.value && project === activeId.value) sceneScripts.value = sceneScripts.value.filter(item => item.id !== id)
  })
}
function duplicateScene() {
  if (!selectedScene.value || !mayEdit.value || scenes.value.length >= maxStudioScenes) return
  const scene = { ...selectedScene.value, id: crypto.randomUUID() }
  const index = scenes.value.findIndex(item => item.id === sceneId.value)
  replaceScenes([...scenes.value.slice(0, index + 1), scene, ...scenes.value.slice(index + 1)])
  selectScene(scene.id)
}
function moveScene(delta) {
  if (!mayEdit.value) return
  const index = scenes.value.findIndex(scene => scene.id === sceneId.value)
  const target = scenes.value[index + delta]
  if (target) moveTo(sceneId.value, target.id)
}
function moveTo(id, target) {
  const list = [...scenes.value]
  const from = list.findIndex(scene => scene.id === id)
  const to = list.findIndex(scene => scene.id === target)
  if (!mayEdit.value || from < 0 || to < 0 || from === to) return
  list.splice(to, 0, list.splice(from, 1)[0])
  replaceScenes(list)
  selectScene(id)
}
function updateCut(field, input) {
  const scene = selectedScene.value
  if (!scene?.media?.isVideo) return
  const end = (scene.offset || 0) + cutDuration(scene)
  editScene(field === 'start' ? cutStudioScene(scene, input, end) : cutStudioScene(scene, scene.offset || 0, input))
}
const splitTime = computed(() => selectedSegment.value ? playhead.value - selectedSegment.value.start : 0)
const maySplit = computed(() => selectedScene.value && scenes.value.length < maxStudioScenes && splitTime.value > .1 &&
  selectedSegment.value.end - playhead.value > .1)
function splitAtPlayhead() {
  if (!maySplit.value) return
  const scene = selectedScene.value
  const index = scenes.value.indexOf(scene)
  const second = { ...scene, id: crypto.randomUUID(), offset: (scene.offset || 0) + splitTime.value,
    audioPosition: Number.isFinite(scene.audioPosition) ? scene.audioPosition + splitTime.value : null,
    cut: true, duration: cutDuration(scene) - splitTime.value }
  replaceScenes([...scenes.value.slice(0, index), { ...scene, cut: true, duration: splitTime.value }, second, ...scenes.value.slice(index + 1)])
  selectScene(second.id)
}
function removeMedia() {
  const scene = selectedScene.value
  if (!scene?.media || !mayEdit.value) return
  confirmStudioRemoval('Remover mídia da cena?', 'A cena continuará na linha do tempo.', () => {
    if (mounted && mayEdit.value && scenes.value.some(item => item.id === scene.id && item.media === scene.media)) {
      editScene({ media: null, offset: 0, cut: false, clipId: null, expiresAt: null, missingMedia: false }, scene.id)
    }
  })
}
async function setSceneMedia(file, signal, id = sceneId.value) {
  const current = scenes.value.find(scene => scene.id === id)
  if (!current || !file) return
  const next = await openStudioMedia(file, projectMediaBytes(scenes.value.filter(scene => scene.id !== id)), signal)
  if (signal.aborted || !mounted) { closeStudioMedia(next); return }
  editScene({ media: next, offset: 0, clipId: null, expiresAt: null, missingMedia: false,
    cut: next.isVideo, duration: next.isVideo ? Math.min(next.element.duration, cutDuration(current)) : sceneSeconds(current.duration) }, id)
}
function attach(file) { if (file) run('media', signal => setSceneMedia(file, signal)) }
async function addMasterComponent(item) {
  if (!item.file || busy.value || !mayEdit.value) return
  await run('media', async signal => {
    await insertClip(item.file, signal, item)
    if (!signal.aborted) {
      componentOpen.value = false
      selectEditorTab('scenes')
    }
  })
}
function importClip(file) {
  if (!file || !mayEdit.value || busy.value) return
  // Retain one reusable original, even if the import creates several cuts.
  if (file.type.startsWith('video/') && clipLibrary.value.length < 200 && projectComponents.value.length < 200) {
    return run('media', signal => storeImportedScene(file, signal, { kind: 'upload', title: componentTitleFromFilename(file.name) || 'Vídeo importado' }))
  }
  return run('media', signal => insertClip(file, signal))
}
function fileFrom(event, callback) { callback(event.target.files[0]); event.target.value = '' }
function pasteMedia(event) {
  const file = Array.from(event.clipboardData?.files || []).find(item => item.type.startsWith('image/'))
  if (file) { event.preventDefault(); attach(file) }
}
function replaceNarration(file) {
  const next = studioNarration(file, mediaBytes.value - (narration.value?.file.size || 0))
  if (narration.value) URL.revokeObjectURL(narration.value.url)
  narration.value = next
}
function useClonedNarration(file) {
  try { replaceNarration(file); void saveProject(); notice.value = 'Voz aplicada à locução do projeto.' }
  catch (cause) { notify({ type: 'negative', position: 'top', message: cause.message }) }
}
async function submitUpscale(quote, signal) {
  if (busy.value || !activeId.value) throw new Error('Abra um projeto antes de gerar a nova cena.')
  const access = wallet.access()
  try {
    await submitStudioJob(quote, { kind: 'upscale', title: quote.title }, access, signal)
    notice.value = 'Restauração com IA enviada para a fila de geração.'
  } finally { if (access.current()) void wallet.refreshStatus({ silent: true }) }
}
function removeNarration() {
  pause()
  if (narration.value) URL.revokeObjectURL(narration.value.url)
  narration.value = null
}
function updateRecording(blob, name = '') {
  if (recording.value) URL.revokeObjectURL(recording.value.url)
  const stem = sceneFileStem(name) || 'aitoia-video'
  recording.value = blob ? { blob, url: URL.createObjectURL(blob), stem, filename: `${stem}.${blob.type.startsWith('video/mp4') ? 'mp4' : 'webm'}` } : null
}
async function exportMaster() {
  exportScope.value = 'all'
  await showMasterPreview()
  await renderVideo()
}
async function renderVideo() {
  if (!canRecord.value || !timeline.value.duration) return
  const edit = timeline.value
  const segment = exportScope.value === 'scene' ? edit.segments.find(item => item.scene.id === sceneId.value) : null
  const mimeType = exportFormats.value.find(item => item.extension === exportFormat.value)?.mime
  await renderStudioEdit(edit, segment, { mimeType, additionalTracks: extraTracks.value,
    onRendered(result) {
      updateRecording(result, segment?.scene.fileStem)
      notice.value = 'Seu vídeo está pronto para baixar.'
      nextTick(() => exportResult.value?.scrollIntoView({ block: 'start' }))
    } })
}

function downloadSelectedScene() {
  const scene = selectedScene.value
  const segment = selectedSegment.value
  if (!mayEdit.value || busy.value || !scene?.media?.file || !segment || unavailableScene(scene)) return
  const { file, isVideo, element } = scene.media
  const basename = scene.fileStem || `cena-${String(scenes.value.indexOf(scene) + 1).padStart(2, '0')}`
  const duration = segment.end - segment.start
  const hasEdits = scene.formatId || scene.muted || normalizeSceneVolume(scene.volume) !== 1 ||
    masterTracks.value.some(track => !track.sceneId || (!track.sourceId && track.sceneId === scene.id))
  if (!hasEdits && (!isVideo || (!(scene.offset > .001) && Math.abs(element.duration - duration) < .04))) {
    const extension = file.name.match(/\.[a-z0-9]{1,8}$/i)?.[0] || ''
    void saveDeviceMedia(file, scene.fileStem ? basename + extension : file.name || basename, scene.heading || basename)
    return
  }
  const selected = (isAppleMobile() && exportFormats.value.find(item => item.extension === 'mp4')) || exportFormats.value.find(item => item.extension === exportFormat.value) || exportFormats.value[0]
  if (!selected) { error.value = 'Este navegador não consegue exportar o recorte. Tente no Chrome ou Edge atualizado.'; return }
  void renderStudioEdit(timeline.value, segment, { mimeType: selected.mime, dimensions: studioRenderSize(selectedSceneFormat.value, resolution.value), additionalTracks: extraTracks.value,
    onRendered: result => saveDeviceMedia(result, `${basename}.${selected.extension}`, scene.heading || basename) })
}

async function renderStudioEdit(edit, segment, { mimeType, additionalTracks = [], dimensions = exportSize.value, signal: outerSignal, onRendered }) {
  const contain = formatId.value === 'auto'
  const start = segment?.start || 0
  const duration = segment ? segment.end - segment.start : edit.duration
  const sourceSegments = segment ? [segment] : edit.segments
  const expired = sourceSegments.find(({ scene }) => unavailableScene(scene))
  if (expired) { error.value = `Substitua ou remova a mídia da cena “${expired.scene.heading || (edit.segments.indexOf(expired) + 1)}” antes de exportar.`; return }
  const render = async signal => {
    const output = document.createElement('canvas')
    output.width = dimensions.width
    output.height = dimensions.height
    const opened = new Map()
    let renderVideoElement = null
    try {
      for (const { scene } of sourceSegments) {
        if (scene.media && !opened.has(scene.media)) {
          opened.set(scene.media, await openStudioMedia(scene.media.file, 0, signal))
        }
      }
      const clipAudio = scheduledMasterAudio(sceneAudioTracks(edit), edit, start, start + duration)
      clipAudio.push(...scheduledMasterAudio(additionalTracks, edit, start, start + duration).map(track => ({ ...track, external: true })))
      const result = await recordStudioVideo(output, duration, { mimeType, signal,
        clipAudio, render(time) {
          const frame = studioFrame(edit, start + Math.min(time, duration - .001))
          const media = opened.get(frame.scene.media)
          const element = media?.isVideo ? media.element : null
          const target = frame.time + (frame.scene.offset || 0)
          if (renderVideoElement !== element) renderVideoElement?.pause()
          if (element) {
            if (renderVideoElement !== element || Math.abs(element.currentTime - target) > .22) element.currentTime = Math.min(target, element.duration - .01)
            if (element.paused) element.play().catch(() => {})
          }
          renderVideoElement = element
          drawStudioFrame(output, { ...frame.scene, media }, contain)
          progress.value = time / duration
        } })
      if (mounted && !signal.aborted) onRendered(result)
    } finally { opened.forEach(closeStudioMedia) }
  }
  if (outerSignal) await render(outerSignal)
  else await run('render', render)
}
function downloadSubtitles() {
  if (subtitles.value) downloadAitoIAFile(new Blob([subtitles.value], { type: 'text/plain;charset=utf-8' }), 'aitoia-legendas.srt')
}

function useCredits() {
  if (!signedIn.value) { showAuth(); return false }
  if (!accountId.value || !status.value) return false
  if (status.value.balanceUsdCents <= 0) { showWallet(); return false }
  return true
}
function factoryPrompt(row) {
  return factoryScenePrompt(row, { style: factoryStyle.value, referenceId: factoryReferenceId.value, audio: factoryAudio.value })
}
function updateFactoryScene(id, field, value) {
  if (busy.value || factorySent.value) return
  factoryRows.value = factoryRows.value.map(row => row.id === id ? { ...row, [field]: value } : row)
  factoryQuotes.value = []
}
async function planFactory() {
  if (!factoryTopic.value.trim() || !useCredits() || busy.value || factorySent.value) return
  if (!mayEdit.value || !activeId.value) { error.value = 'Abra um projeto para criar o roteiro.'; return }
  const model = chosenPlanningModel.value || models.value.find(item => item.id === 'gpt-6.2-sol') ||
    astra.value || models.value.find(item => item.id === 'gpt-6.2-astra') || models.value[0]
  if (!model) { error.value = 'O modelo de roteiro está temporariamente indisponível.'; return }
  const access = wallet.access(), project = activeId.value
  await run('factory-plan', async signal => {
    try {
      factoryRows.value = []; factoryQuotes.value = []
      const { data } = await access.post('/aitoia/responses', { model: model.id, walletId: walletId.value,
        reasoning: { effort: model.efforts.includes('low') ? 'low' : model.efforts[0] },
        input: [{ role: 'user', content: factoryPlanPrompt({ topic: factoryTopic.value, style: factoryStyle.value, referenceId: factoryReferenceId.value }) }] },
      { headers: { 'X-Aito-Request-Id': crypto.randomUUID() }, signal })
      signal.throwIfAborted()
      if (!access.current() || project !== activeId.value) return
      factoryRows.value = parseFactoryPlan(readAnswer(data))
    } finally { if (mounted && access.current()) wallet.refreshStatus({ silent: true }) }
  })
}
async function quoteFactory() {
  if (!factoryReady.value || !factoryChoice.value || factorySent.value || !useCredits() || busy.value || !mayEdit.value || videoInMaintenance.value) return
  const access = wallet.access(), project = activeId.value, selectedWallet = walletId.value, choice = factoryChoice.value
  await run('factory-quote', async signal => {
    factoryQuotes.value = []
    const quotes = []
    for (const row of factoryRows.value) {
      const body = { model: choice.model.id, option: choice.offer.id, prompt: factoryPrompt(row), walletId: selectedWallet,
        ...(choice.model.generateAudio === true && { generateAudio: factoryAudio.value }) }
      const { data } = await access.post('/aitoia/video/studio/generations/quote', studioPromptRequest(body), { signal })
      signal.throwIfAborted()
      if (!access.current() || project !== activeId.value || selectedWallet !== walletId.value) return
      const quote = data.data
      if (!quote?.quoteToken || !Number.isFinite(quote.billedUsdCents)) throw Error('Não foi possível consultar o preço completo.')
      quotes.push({ ...quote, quotedAt: Date.now(), body: { ...body, maxBilledUsdCents: quote.billedUsdCents }, requestId: crypto.randomUUID() })
    }
    factoryQuotes.value = quotes
  })
}
async function generateFactory() {
  if (factorySent.value || factoryTotal.value === null || !useCredits() || busy.value || !activeId.value || !mayEdit.value || videoInMaintenance.value) return
  const empty = !scenes.value.length || (scenes.value.length === 1 && !scenes.value[0].media && !scenes.value[0].heading && !scenes.value[0].caption && !scenes.value[0].missingMedia)
  if ((empty ? 0 : scenes.value.length) + factorySceneCount > maxStudioScenes || sceneScripts.value.length + factorySceneCount > maxStudioScenes) {
    error.value = 'Abra um projeto com três espaços livres para o roteiro e as cenas.'; return
  }
  if (!empty && format.value.id !== 'portrait') { error.value = 'Use um projeto vertical ou um projeto vazio.'; return }
  if (trackedJobs.value.length) { error.value = 'Aguarde as gerações anteriores deste projeto antes de enviar o Conteúdo explicativo.'; return }
  // The provider quote is signed for ten minutes. Refresh conservatively so
  // there is time to submit the three requests before expiry.
  if (factoryQuotes.value.some(quote => Date.now() - quote.quotedAt >= 8 * 60_000)) {
    factoryQuotes.value = []; error.value = 'A cotação expirou. Consulte o preço novamente.'; return
  }
  const access = wallet.access(), project = activeId.value, rows = factoryRows.value, quotes = factoryQuotes.value
  const balance = status.value?.wallets?.find(item => item.id === walletId.value)?.balanceUsdCents ?? status.value?.balanceUsdCents
  if (!adminMode.value && Number.isFinite(balance) && balance < factoryTotal.value) { showWallet(); return }
  await run('factory-submit', async signal => {
    factorySent.value = true
    factoryQuotes.value = []
    formatId.value = 'portrait'
    sceneScripts.value = [...sceneScripts.value, ...rows.map((row, index) => cleanSceneScript({ ...row, prompt: quotes[index].body.prompt, modelId: quotes[index].body.model }))]
    const placeholders = rows.map(row => freshScene({ scriptId: row.id, duration: row.duration, heading: row.title, caption: row.narration }))
    replaceScenes([...(empty ? [] : scenes.value), ...placeholders])
    if (empty) selectScene(placeholders[0].id)
    await saveProject()
    if (storageError.value) throw Error('O roteiro não pôde ser salvo; nenhuma geração foi enviada.')
    let sent = 0
    try {
      for (let index = 0; index < rows.length; index++) {
        signal.throwIfAborted()
        if (!access.current() || project !== activeId.value) return
        const row = rows[index]
        await submitStudioJob(quotes[index], { kind: 'scene', scriptTarget: { id: row.id, sceneId: placeholders[index].id, title: row.title, duration: row.duration, factory: true } }, access, signal)
        sent++
      }
      notice.value = 'Conteúdo explicativo enviado à fila. As cenas serão preenchidas no Vídeo Master conforme ficarem prontas.'
    } catch (cause) {
      notice.value = `${sent} de 3 pedidos confirmados. Confira a fila e o roteiro antes de gerar as cenas restantes individualmente.`
      throw cause
    } finally { if (mounted && access.current()) wallet.refreshStatus({ silent: true }) }
  })
}
function openProjectScript() {
  closeMobilePanel(projectsOpen)
  scriptError.value = ''
  scriptOpen.value = true
}
function updateScriptScene(id, values) {
  sceneScripts.value = sceneScripts.value.map(item => item.id === id ? cleanSceneScript({ ...item, ...values }) : item)
}
function addScriptScene() {
  if (sceneScripts.value.length < maxStudioScenes) sceneScripts.value = [...sceneScripts.value, cleanSceneScript()]
}
async function writeProjectScript(mode, item) {
  if (!useCredits()) return
  scriptError.value = ''
  await run('script', async signal => {
    try {
      const model = chosenPlanningModel.value || models.value.find(model => /mini/i.test(model.id)) ||
        models.value.find(model => model.id === 'gpt-6.1-sol') || models.value[0]
      if (!model) throw new Error('O roteiro com IA está temporariamente indisponível.')
      const components = projectComponents.value.slice(0, 30).map(({ id, title, type, prompt }) => ({ id, title, type, description: prompt.slice(0, 150) }))
      const directions = {
        master: 'Escreva somente o roteiro master em português, com premissa, tom e continuidade visual. Devolva texto simples.',
        scenes: `Divida em até ${maxStudioScenes} cenas. Responda somente com JSON {"scenes":[{"title":"","prompt":"","duration":5,"componentIds":[]}]}`,
        refine: 'Reescreva apenas a cena indicada. Responda somente com JSON {"scenes":[{"title":"","prompt":"","duration":5,"componentIds":[]}]}.',
      }
      const { data } = await wallet.access().post('/aitoia/responses', {
        model: model.id, walletId: walletId.value,
        reasoning: { effort: model.efforts.includes('low') ? 'low' : model.efforts[0] },
        input: [{ role: 'user', content: `${directions[mode]} Formato ${generationRatio.value}. Cada cena deve ter duração inteira de 1 a 30 segundos, uma ação principal, movimento de câmera simples e fala curta quando houver diálogo. Reutilize personagens e cenários entre tomadas. Em componentIds use apenas IDs dos componentes cadastrados abaixo que fazem parte da cena. Não invente IDs.\nBriefing: ${scriptPrompt.value.trim()}\nRoteiro master: ${masterScript.value.trim()}\nComponentes: ${JSON.stringify(components)}${item ? '\nCena atual: ' + JSON.stringify(item) : ''}` }],
      }, { headers: { 'X-Aito-Request-Id': crypto.randomUUID() }, signal })
      signal.throwIfAborted()
      const answer = readAnswer(data)
      if (!answer.trim()) throw new Error('A IA não retornou um roteiro. Tente novamente.')
      if (mode === 'master') { masterScript.value = answer.trim().slice(0, 20000); return }
      const plan = parseVideoPlan(answer, new Set(components.map(component => component.id)))
      if (item) updateScriptScene(item.id, { ...plan.scenes[0], id: item.id, modelId: item.modelId })
      else sceneScripts.value = plan.scenes.map((row, index) => ({ ...row, id: sceneScripts.value[index]?.id || row.id,
        modelId: sceneScripts.value[index]?.modelId || '' }))
    } catch (cause) {
      if (!isAbort(cause)) scriptError.value = cause.response?.data?.message || cause.message
      throw cause
    } finally { if (mounted && !signal.aborted) wallet.refreshStatus({ silent: true }) }
  })
}
function scriptSceneConfig(item) {
  const components = item.componentIds.map(id => projectComponents.value.find(component => component.id === id)).filter(Boolean)
  const sample = components.find(component => component.type === voiceComponentType && component.file) ||
    components.map(component => voiceComponents.value.find(voice => voice.id === component.voiceId)).find(Boolean)
  const media = [...new Set(components.flatMap(filesForComponent).filter(file => file.type.startsWith('image/')))]
  const referenceModels = (options.value?.referenceModels || []).filter(model => model.mode === 'reference' && !model.requiresVideo)
  const choices = [...textModels.value, ...(media.length || sample ? referenceModels : [])].flatMap(model => {
    if ((sample && !model.audioReference) || media.length < (model.minImageReferences || 0) || media.length > (model.maxImageReferences || 0)) return []
    const presets = studioOffers(model).filter(option => option.format === generationRatio.value && option.seconds >= item.duration)
    return presets.length ? [{ ...model, options: presets }] : []
  })
  return { components, sample, media, choices }
}
const scriptModelChoices = computed(() => new Map(sceneScripts.value.map(item => [item.id, scriptSceneConfig(item).choices])))

async function prepareScriptScene(item) {
  if (busy.value || scriptInQueue(item.id) || !item.prompt.trim() || !useCredits()) return
  const owner = accountId.value
  const project = activeId.value
  const existing = scenes.value.find(scene => scene.scriptId === item.id)
  const empty = scenes.value.find(scene => !scene.scriptId && !scene.media && !scene.heading && !scene.caption)
  if (!existing && !empty && scenes.value.length >= maxStudioScenes) {
    scriptError.value = 'Remova uma cena do vídeo master para gerar outra.'
    return
  }
  if (!options.value) await loadOptions()
  if (owner !== accountId.value || project !== activeId.value) return
  const { components, sample, media, choices: compatible } = scriptSceneConfig(item)
  const choices = compatible.filter(model => !item.modelId || model.id === item.modelId)
    .flatMap(model => model.options.map(option => ({ model, option })))
  const match = choices.sort((left, right) => left.option.seconds - right.option.seconds ||
    (left.option.priceUsdCents ?? Infinity) - (right.option.priceUsdCents ?? Infinity))[0]
  if (!match) {
    scriptError.value = item.modelId && compatible.length ? 'Escolha um modelo compatível com a nova duração ou as referências.' :
      'Nenhum modelo aceita esta combinação de duração, proporção e referências.'
    return
  }
  changeGenerationMode(match.model.mode || 'text')
  clearReference()
  clearSourceFrames()
  insertionAfter.value = null
  referenceImages.value.forEach(image => URL.revokeObjectURL(image.url))
  referenceImages.value = []
  if (match.model.mode) referenceModelId.value = match.model.id
  else videoModel.value = match.model.id
  videoOption.value = match.option.id
  voiceReferenceId.value = sample?.id || ''
  promptComponentIds.value = [...item.componentIds]
  const continuity = masterScript.value.trim()
  const characterNotes = components.map(component => `${component.title}: ${component.prompt}`).join('\n')
  prompt.value = [item.prompt.trim(), continuity && `Continuidade do projeto: ${continuity}`,
    characterNotes && `Referências da cena:\n${characterNotes}`,
    sample && 'Use o áudio somente como referência para a voz do personagem.'].filter(Boolean).join('\n\n')
  scriptTarget.value = { id: item.id, sceneId: existing?.id || empty?.id, title: item.title, duration: item.duration }
  scriptOpen.value = false
  createForScene(true)
  await nextTick()
  if (canQuoteVideo.value) await quoteVideo()
}
async function makeVoice() {
  const text = narrationText.value.trim()
  if (!voice.value || !text || !useCredits()) return
  await run('voice', async signal => {
    try {
      replaceNarration(await requestSpeech(text, signal))
      notice.value = 'Locução pronta. Ouça no player abaixo.'
    } finally { if (mounted && !signal.aborted) wallet.refreshStatus({ silent: true }) }
  })
}
async function requestSpeech(text, signal) {
  const { data } = await wallet.access().post('/aitoia/video/voice', { text, voice: voice.value, walletId: walletId.value,
    maxBilledUsdCents: speechPrice(text) },
    { headers: { 'X-Aito-Request-Id': crypto.randomUUID() }, responseType: 'blob', signal })
  signal.throwIfAborted()
  return new File([data], 'locucao-aitoia.mp3', { type: 'audio/mpeg' })
}
function clearVoicePreview() {
  if (voicePreview.value) URL.revokeObjectURL(voicePreview.value.url)
  voicePreview.value = null
}
watch(voice, clearVoicePreview)
async function makeVoicePreview() {
  const item = selectedVoice.value
  if (!item?.previewAvailable) return
  await run('sample', async signal => {
    const path = '/aitoia/video/voice/previews/' + encodeURIComponent(item.id)
    const { data } = await (signedIn.value ? wallet.access().get(path, { responseType: 'blob', signal })
      : api.get(path, { responseType: 'blob', signal }))
    signal.throwIfAborted()
    if (voice.value !== item.id || !mounted) return
    if (!(data instanceof Blob) || !data.size || !/^audio\//.test(data.type)) throw new Error('A amostra desta voz está temporariamente indisponível.')
    clearVoicePreview()
    voicePreview.value = { url: URL.createObjectURL(data) }
  })
}
async function generatedFile(clip, signal) {
  const access = wallet.access()
  if (linkedGiphyScene(clip)) {
    if (clip.file) return clip.file
    const { resolveGiphyScene } = await import('src/services/aitoGiphyMedia')
    const attribution = giphyAttribution(clip.attribution)
    return resolveGiphyScene(attribution.id, { type: attribution.type, post: access.post, signal })
  }
  return readGeneratedClipForJob(clip, signal, access.get, access.post)
}

function localClip(clip) {
  return { ...clip, expiresAt: clipExpiry(clip), url: clip.file ? URL.createObjectURL(clip.file) : linkedGiphyScene(clip) ? '' : safeVideoUrl(clip.remoteUrl) }
}

function disposeClip(clip) { if (clip.file) URL.revokeObjectURL(clip.url) }
function retainedClipExpiry(clip) {
  if (clip?.file && activeProject.value) return activeProject.value.expiresAt
  return clip?.expiresAt || null
}
function storeClip(asset, { reveal = false } = {}) {
  const previous = clipLibrary.value.find(item => item.id === asset.id)
  const number = previous?.number || ((clipLibrary.value[0]?.number || 0) + 1)
  const clip = localClip({ ...asset, expiresAt: asset.file ? retainedClipExpiry(asset) : asset.expiresAt,
    title: previous?.title || asset.title || `${asset.kind === 'transition' ? 'Transição' : 'Cena'} ${number}`, number })
  if (previous) disposeClip(previous)
  if (removedGeneratedIds.value.includes(clip.id)) removedGeneratedIds.value = removedGeneratedIds.value.filter(id => id !== clip.id)
  clipLibrary.value = [clip, ...clipLibrary.value.filter(item => item.id !== clip.id)]
  selectGenerated(clip)
  if (reveal) projectScenesOpen.value = true
  return clip
}

function renderCodeScene(scene, source = false) {
  if (!mayEdit.value || (testerMode.value && !adminMode.value)) return
  if (!signedIn.value) return showAuth('login')
  const access = wallet.access()
  const endpoint = '/aitoia/video/studio/code-render'
  run(source ? 'code-source' : 'code-render', async signal => {
    const backgroundMedia = codeBackgroundFile.value ? await readMotionBackground(codeBackgroundFile.value) : undefined
    signal.throwIfAborted()
    const { data } = await access.post(source ? `${endpoint}/source` : endpoint, { ...scene, backgroundMedia },
      { responseType: 'blob', timeout: 90000, signal })
    signal.throwIfAborted()
    if (!mounted || !access.current()) return
    const mediaType = source ? 'application/octet-stream' : 'video/mp4'
    if (!(data instanceof Blob) || !data.size || data.type.split(';')[0] !== mediaType) {
      throw new Error(source ? 'O estúdio não recebeu um arquivo HTML válido.' : 'O estúdio não recebeu um vídeo MP4 válido.')
    }
    if (source) {
      if (!/^<!doctype html>/i.test(await data.slice(0, 32).text())) {
        throw new Error('O estúdio não recebeu um arquivo HTML válido.')
      }
      signal.throwIfAborted()
      downloadAitoIAFile(data, 'index.html')
      return
    }
    storeClip({ id: crypto.randomUUID(), file: new File([data], `${scene.preset}.mp4`, { type: mediaType }),
      title: scene.title, kind: 'code', expiresAt: Date.now() + AITOIA_RETENTION_MS }, { reveal: true })
    await saveProject()
    if (!storageError.value) notice.value = 'Cena renderizada e disponível no projeto.'
  })
}

function openCodeArtwork() {
  if (useCredits()) artworkOpen.value = true
}

function quoteCodeArtwork() {
  if (!artworkPrompt.value.trim() || !useCredits()) return
  run('artwork-quote', async signal => {
    const access = wallet.access()
    const files = artworkFiles.value || []
    if (files.length > 3) throw new Error('Use até três referências.')
    const references = await Promise.all(files.map(prepareMotionReference))
    const format = { landscape: 'banner', portrait: 'story', square: 'feed' }[format.value.id]
    const id = walletId.value
    const description = artworkPrompt.value.trim()
    const { data } = await access.post('/aitoia/marketing/quote', studioPromptRequest({ walletId: id, format, referenceCount: references.length, prompt: description }), { signal })
    if (!access.current()) return
    if (!Number.isFinite(data.data?.maxBilledUsdCents)) throw new Error('Não foi possível calcular o valor da arte.')
    artworkQuote.value = { format, walletId: id, references, maxBilledUsdCents: data.data.maxBilledUsdCents,
      prompt: description, output: artworkOutput.value, motion: artworkMotion.value }
  })
}

function generateCodeArtwork() {
  const quote = artworkQuote.value
  if (!quote || !useCredits()) return
  if (quote.walletId !== walletId.value) { artworkQuote.value = null; return }
  artworkQuote.value = null
  run('artwork-generate', async signal => {
    const access = wallet.access()
    const { format, walletId: id, references, maxBilledUsdCents, prompt: description, output, motion } = quote
    try {
      const { data } = await access.post('/aitoia/images/generations', studioPromptRequest({
        walletId: id, format, references, maxBilledUsdCents,
        prompt: `${description}\nCrie a arte de fundo de uma cena. Deixe espaço visual para o texto sobreposto. Não escreva texto na imagem.`,
      }), { signal, timeout: 180000, headers: { 'X-Aito-Request-Id': crypto.randomUUID() } })
      if (!mounted || !access.current() || signal.aborted) return
      const image = fileFromImage(data.data?.image)
      const file = new File([image.blob], image.name, { type: image.type })
      artworkResult.value = file
      artworkResult.value = output === 'gif' ? await animateMotionArtwork(file, motion, signal) : await fitMotionImage(file)
    } finally {
      if (access.current()) void wallet.refreshStatus({ silent: true })
    }
  })
}

function retryArtworkGif() {
  const file = artworkResult.value
  if (!file || file.type === 'image/gif') return
  run('artwork-animate', async signal => { artworkResult.value = await animateMotionArtwork(file, artworkMotion.value, signal) })
}

function useGeneratedArtwork() {
  if (!artworkResult.value || busy.value) return
  run('artwork-animate', async signal => {
    const file = await fitMotionImage(artworkResult.value)
    signal.throwIfAborted()
    codeBackgroundFile.value = file
    artworkOpen.value = false
  })
}

async function saveGeneratedArtwork() {
  if (!artworkResult.value || !activeId.value || busy.value) return
  if (artworkSaved.value) return
  projectComponents.value = [...projectComponents.value, { id: crypto.randomUUID(), type: 'Cenários',
    title: artworkPrompt.value.trim().slice(0, 80) || 'Arte do vídeo', prompt: artworkPrompt.value.trim(), file: artworkResult.value }]
  await saveProject()
  if (!storageError.value) notice.value = 'Arte salva em Componentes → Cenários.'
}

function saveStoryboardComponent(asset) {
  if (!signedIn.value || !activeId.value || projectLoading.value || !asset?.file) return
  if (!projectComponents.value.some(item => item.id === asset.id)) {
    projectComponents.value = [...projectComponents.value, normalizeComponent(asset)]
  }
}

function useStoryboardForVideo(item) {
  if (!mayEdit.value || !signedIn.value || !item?.file) return
  changeGenerationMode('text')
  clearReference()
  clearSourceFrames()
  referenceImages.value.forEach(image => URL.revokeObjectURL(image.url))
  referenceImages.value = []
  promptComponentIds.value = [item.id]
  voiceReferenceId.value = ''
  prompt.value = item.type === storyboardType
    ? `Anime a sequência visual de @${item.title}, tomando a prancha como guia para a continuidade dos personagens, dos ângulos e das ações. Gere uma cena de vídeo cinematográfica em tela inteira, sem a grade do storyboard.`
    : `Anime @${item.title}, preservando enquadramento, personagens, objetos, composição e identidade visual.`
  if (!compatibleModels('text').length && compatibleModels('reference').length) changeGenerationMode('reference')
  createForScene()
}

async function useStoryboardOnMaster(item) {
  if (!mayEdit.value || !signedIn.value || !item?.file) return
  await run('media', async signal => {
    await insertClip(item.file, signal, { kind: 'storyboard' })
    await saveProject()
  })
  if (tab.value === 'scenes') chooseEditorTab('scenes')
}

function improveCodeScene({ title, subtitle }) {
  const model = wallet.currentModel.value
  if (!mayEdit.value || !model || !useCredits()) return
  const access = wallet.access()
  run('code-text', async signal => {
    try {
      const { data } = await access.post('/aitoia/responses', {
        model: model.id, walletId: walletId.value,
        ...(wallet.efforts.value.includes(wallet.effort.value) && { reasoning: { effort: wallet.effort.value } }),
        input: [
          { role: 'developer', content: [{ type: 'input_text', text: 'Revise o texto de uma cena de vídeo. Mantenha o sentido e o idioma do rascunho. Use frases curtas, naturais e fáceis de ler em tela. O título deve ter até 100 caracteres e o complemento até 200. Preserve o complemento vazio quando o rascunho estiver vazio. Responda apenas com JSON válido no formato {"title":"","subtitle":""}.' }] },
          { role: 'user', content: [{ type: 'input_text', text: JSON.stringify({ title, subtitle }) }] },
        ],
      }, { headers: { 'X-Aito-Request-Id': crypto.randomUUID() }, signal })
      signal.throwIfAborted()
      if (!mounted || !access.current()) return
      const answer = readAnswer(data).trim().replace(/^```(?:json)?\s*|\s*```$/gi, '')
      let fields
      try { fields = JSON.parse(answer) } catch { throw new Error('A IA não retornou uma sugestão de texto válida.') }
      if (typeof fields?.title !== 'string' || !fields.title.trim() || typeof fields?.subtitle !== 'string') {
        throw new Error('A IA não retornou uma sugestão de texto válida.')
      }
      codeSuggestion.value = { title: fields.title.trim().slice(0, 100), subtitle: fields.subtitle.trim().slice(0, 200) }
    } finally {
      if (mounted && !signal.aborted) wallet.refreshStatus({ silent: true })
    }
  })
}

async function saveRemakeResult(asset) {
  storeClip(asset)
  await saveProject({ waitForCloud: true })
  if (storageError.value) throw new Error('A cena está disponível. Baixe uma cópia enquanto o projeto não pode ser salvo.')
}
function addClipComponent(asset, direction = '') {
  if (!asset?.file && !linkedGiphyScene(asset)) return false
  if (projectComponents.value.some(item => item.sourceClipId === asset.id && item.type === 'Cenas')) {
    notice.value = 'O clipe já está em Componentes › Cenas.'
    return false
  }
  if (projectComponents.value.length >= 200) return false
  const title = asset.title || `Clipe ${asset.number || projectComponents.value.length + 1}`
  projectComponents.value = [...projectComponents.value, { id: crypto.randomUUID(), sourceClipId: asset.id,
    type: 'Cenas', title: title.slice(0, 80), prompt: direction, file: asset.file, kind: asset.kind, poster: asset.poster,
    ...(linkedGiphyScene(asset) && { attribution: giphyAttribution(asset.attribution), linkedGiphyLoaded: Boolean(asset.file) }) }]
  return true
}
async function saveClipComponent(asset, direction = '') {
  if (!asset?.file || !activeId.value || projectLoading.value || !addClipComponent(asset, direction)) return
  await saveProject()
  if (!storageError.value) notice.value = `${asset.title || 'Clipe'} salvo em Componentes › Cenas.`
}

function appendRemakes(assets) {
  if (!mayEdit.value) return
  const emptyTimeline = scenes.value.length === 1 && !scenes.value[0].heading && !scenes.value[0].caption && !scenes.value[0].media && !scenes.value[0].missingMedia
  if (scenes.value.length - Number(emptyTimeline) + assets.length > maxStudioScenes) {
    error.value = `A linha do tempo precisa de ${assets.length} espaços livres para estas cenas.`
    return
  }
  run('media', async signal => {
    const base = emptyTimeline ? [] : scenes.value
    const appended = []
    let inserted = false
    try {
      for (const asset of assets) {
        const media = await openStudioMedia(asset.file, projectMediaBytes([...base, ...appended]), signal)
        appended.push(freshScene({ media, duration: Math.min(asset.duration, media.element.duration),
          cut: true, clipId: asset.id, expiresAt: asset.expiresAt, kind: asset.kind }))
      }
      signal.throwIfAborted()
      if (!mounted) return
      replaceScenes([...base, ...appended])
      inserted = true
      tab.value = 'scenes'
      selectScene(appended[0].id)
      notice.value = appended.length === 1 ? 'Cena adicionada ao vídeo master.' : 'Cenas adicionadas ao vídeo master em ordem.'
    } finally {
      if (!inserted) appended.forEach(scene => closeStudioMedia(scene.media))
    }
  })
}

async function downloadRemakes(assets, signal) {
  const selected = (isAppleMobile() && exportFormats.value.find(item => item.extension === 'mp4')) || exportFormats.value[0]
  if (!selected) throw new Error('Seu navegador não oferece a exportação de vídeo.')
  progress.value = 0
  pause()
  const firstClip = await openStudioMedia(assets[0].file, 0, signal)
  const { videoWidth, videoHeight } = firstClip.element
  closeStudioMedia(firstClip)
  const dimensions = { width: 2 * Math.max(1, Math.floor(videoWidth / 2)), height: 2 * Math.max(1, Math.floor(videoHeight / 2)) }
  const edit = studioTimeline(assets.map(asset => freshScene({
    media: { file: asset.file, isVideo: true }, offset: 0, duration: asset.duration, cut: true, expiresAt: asset.expiresAt,
  })))
  try {
    await renderStudioEdit(edit, null, { mimeType: selected.mime, dimensions, signal,
      onRendered: result => saveDeviceMedia(result, `aitoia-video-refeito.${selected.extension}`, 'Vídeo refeito') })
  } finally { progress.value = 0 }
}

async function readJob(job, signal, { get, post, current: stillOwner } = wallet.access()) {
  const projectId = activeId.value
  let current = job
  try {
    if (!job.id) {
      const [matching] = await listVideoGenerations(get, { source: 'studio', projectId, requestId: job.requestId, signal })
      if (matching) current = mergeVideoGeneration(job, matching)
      else if (Date.now() - job.submittedAt < 120000) return
      else current = { ...job, status: 'failed', message: 'A fila não recebeu o pedido. Consulte o custo para enviar novamente.' }
    } else {
      const { data } = await get(`/aitoia/video/generations/${encodeURIComponent(job.id)}`, { signal })
      if (!data?.data?.status) throw new Error('A resposta da fila não chegou completa. Verifique novamente.')
      current = mergeVideoGeneration(job, data.data)
    }
  } catch (cause) {
    signal.throwIfAborted()
    if (wasRemovedGeneration(job)) return
    if (stillOwner() && projectId === activeId.value && [404, 410].includes(cause.response?.status)) {
      removeJob(job)
      keepJob(current, true)
      throw new Error('A geração não está mais disponível. Consulte a carteira para conferir a cobrança ou a liberação da reserva.')
    }
    if (stillOwner() && projectId === activeId.value && videoReleasePending(job)) {
      const release = releaseMonitor.observe(job)
      setJob({ ...job, releasePollingStopped: !release.retry })
      error.value = releasePendingMessage(release.retry, job)
      return
    }
    throw cause
  }
  signal.throwIfAborted()
  if (!stillOwner() || projectId !== activeId.value || wasRemovedGeneration(current)) return
  if (videoGenerationActive(current.status)) {
    if (current.status !== job.status || current.id !== job.id || current.progress !== job.progress) {
      setJob(current)
      keepJob(current)
    }
    return
  }
  if (current.status !== 'completed') {
    const release = releaseMonitor.observe(current)
    if (release.pending) {
      setJob({ ...current, releasePollingStopped: !release.retry })
      keepJob(current)
      error.value = releasePendingMessage(release.retry, current)
      return
    }
    removeJob(current)
    keepJob(current, true)
    throw new Error(release.released ? releasedVideoMessage(current) : current.message || 'O provedor não conseguiu gerar o vídeo.')
  }
  setJob(current)
  const previous = clipLibrary.value.find(item => item.id === current.id)
  const asset = { id: current.id, remoteUrl: current.url, expiresAt: videoGenerationExpiry(current.expiresAt, Date.now() + AITOIA_RETENTION_MS),
    afterSceneId: job.afterSceneId, kind: job.kind || 'scene', title: job.title,
    ...(current.billingPending && { reservedUsdCents: current.reservedUsdCents }) }
  try { asset.file = await readGeneratedClipForJob({ ...asset, file: previous?.file }, signal, get, post) }
  catch (cause) {
    signal.throwIfAborted()
    if (cause.response?.status === 410 && stillOwner() && projectId === activeId.value) {
      removeJob(current)
      keepJob(current, true)
    }
    throw new Error('O clipe ainda está indisponível para download. Verifique a geração novamente.')
  }
  if (!stillOwner() || projectId !== activeId.value || wasRemovedGeneration(current)) return
  signal.throwIfAborted()
  const plan = masterGenerationPlan(current, scenes.value, projectComponents.value)
  if (job.timelineTransition) asset.title = job.timelineTransition.title
  const clip = storeClip(asset, { reveal: !plan })
  asset.expiresAt = clip.expiresAt
  let applied = false
  let masterMessage = ''
  if (plan && clip.file) {
    const saved = plan.saved || addClipComponent(clip, plan.prompt)
    let reason = plan.moved ? 'O corte original mudou.' : ''
    applied = plan.placed
    if (!applied && !plan.moved) {
      try { applied = Boolean(await insertClip(clip.file, signal, clip, { automatic: true })) }
      catch (cause) {
        signal.throwIfAborted()
        reason = cause.message || 'Não foi possível abrir a mídia.'
      }
    }
    signal.throwIfAborted()
    if (!stillOwner() || projectId !== activeId.value) return
    const kind = clip.kind === 'transition' ? 'Transição' : 'Cena'
    const destination = saved ? 'Componentes › Cenas' : 'Cenas do projeto'
    masterMessage = applied ? `${kind} adicionada à esteira e salva em ${destination}.` :
      `${kind} salva em ${destination}, fora da esteira. ${reason}`
    if (!saved) masterMessage += ' O limite de componentes foi atingido.'
  }
  if (job.scriptTarget && asset.file) {
    if (job.scriptTarget.factory) addClipComponent(asset, sceneScripts.value.find(item => item.id === job.scriptTarget.id)?.prompt || '')
    try { applied = await applyGeneratedScriptScene(job.scriptTarget, asset, signal) }
    catch { signal.throwIfAborted() }
  }
  await saveProject({ waitForCloud: true })
  signal.throwIfAborted()
  if (!stillOwner() || projectId !== activeId.value) return
  if (storageError.value) throw new Error('O clipe está disponível. Confira o armazenamento para salvar o projeto ou baixe uma cópia.')
  removeJob(current)
  keepJob(current, true)
  notice.value = masterMessage || (applied ? 'Clipe aplicado à cena do roteiro.' :
    asset.file ? 'Clipe salvo no projeto.' : 'Clipe pronto. Baixe o original para guardar uma cópia.')
}
async function applyGeneratedScriptScene(target, asset, signal) {
  const scriptIndex = sceneScripts.value.findIndex(item => item.id === target.id)
  if (scriptIndex < 0) return false
  const existing = scenes.value.find(scene => scene.scriptId === target.id) || scenes.value.find(scene => scene.id === target.sceneId)
  if (!existing && scenes.value.length >= maxStudioScenes) return false
  const media = await openStudioMedia(asset.file, projectMediaBytes(scenes.value.filter(scene => scene !== existing)), signal)
  if (signal.aborted || !mounted) { closeStudioMedia(media); return false }
  const fields = { scriptId: target.id, heading: target.title || existing?.heading || '', media, offset: 0,
    duration: Math.min(sceneScriptSeconds(target.duration), media.element.duration), cut: true, clipId: asset.id, expiresAt: asset.expiresAt, missingMedia: false }
  if (existing) { editScene(fields, existing.id); selectScene(existing.id) }
  else {
    const preceding = new Set(sceneScripts.value.slice(0, scriptIndex).map(item => item.id))
    const index = scenes.value.findLastIndex(scene => preceding.has(scene.scriptId))
    const next = freshScene(fields)
    const offset = index >= 0 ? index + 1 : scenes.value.findIndex(scene => scene.scriptId)
    const result = [...scenes.value]
    result.splice(offset < 0 ? result.length : offset, 0, next)
    replaceScenes(result)
    selectScene(next.id)
  }
  return true
}
function selectGenerated(clip) {
  generated.value = clip
}
function renameProjectClip({ id, title: value }) {
  if (!mayEdit.value || busy.value || typeof value !== 'string') return
  const name = value.trim().slice(0, 140)
  if (!name || /[\u0000-\u001f]/.test(name)) return
  const clip = clipLibrary.value.find(item => item.id === id)
  if (!clip) return
  const updated = { ...clip, title: name }
  clipLibrary.value = clipLibrary.value.map(item => item.id === id ? updated : item)
  if (generated.value?.id === id) generated.value = updated
  void saveProject()
}
function projectClipAction(action, clip) {
  if (!mayEdit.value || busy.value || !clipLibrary.value.some(item => item.id === clip?.id)) return
  selectGenerated(clip)
  const operations = { use: addGenerated, add: () => addGeneratedSequence(clip), save: shareClip,
    variation: clipVariation, download: downloadGenerated }
  operations[action]?.()
}
function recoverProjectClip(clip) {
  if (!mayEdit.value || busy.value || !clipLibrary.value.some(item => item.id === clip?.id)) return
  const projectId = activeId.value
  const access = wallet.access()
  run('media', async signal => {
    if (clip.expiresAt <= Date.now()) throw new Error('Este clipe atingiu o prazo de retenção.')
    const file = linkedGiphyScene(clip) ? await generatedFile({ ...clip, file: undefined }, signal) : await readGeneratedClipForJob(clip, signal, access.get, access.post, { repair: true })
    signal.throwIfAborted()
    if (!access.current() || projectId !== activeId.value || !clipLibrary.value.includes(clip)) return
    const repaired = localClip({ ...clip, file })
    disposeClip(clip)
    clipLibrary.value = clipLibrary.value.map(item => item.id === clip.id ? repaired : item)
    if (linkedGiphyScene(repaired)) projectComponents.value = projectComponents.value.map(item => item.sourceClipId === repaired.id && linkedGiphyScene(item)
      ? normalizeComponent({ ...item, files: [file, ...storedComponentMedia(item)], file, linkedGiphyLoaded: true }) : item)
    selectGenerated(repaired)
    await saveProject()
    notice.value = 'Vídeo recuperado e preparado para reprodução e download.'
  })
}
function checkJob(selected) {
  if (!trackedJobs.value.length || !accountId.value) return
  const pending = selected ? [selected] : trackedJobs.value.filter(item => !item.releasePollingStopped)
  const access = wallet.access()
  const project = activeId.value
  clearTimeout(jobTimer)
  void run('video-check', async signal => {
    for (const job of pending) {
      try { await readJob(job, signal, access) }
      catch (cause) {
        signal.throwIfAborted()
        if (selected || !trackedJobs.value.some(item => sameVideoGeneration(item, job))) await report(cause)
      }
    }
  }, { background: !selected }).then(() => {
    if (!mounted || !access.current() || activeId.value !== project) return
    scheduleStudioJob()
    if (pending.some(job => !trackedJobs.value.some(item => sameVideoGeneration(item, job)))) wallet.refreshStatus({ silent: true })
  })
}
async function submitStudioJob(quote, placement, { post, current }, signal) {
  const projectId = activeId.value
  const { body, quoteToken, requestId } = quote
  const job = { ...placement, requestId, status: 'submitting', submittedAt: Date.now() }
  setJob(job)
  keepJob(job)
  try {
    await saveProject({ waitForCloud: true })
    signal.throwIfAborted()
    const { data } = await post('/aitoia/video/studio/generations', studioPromptRequest({ ...body, quoteToken, projectId,
      sceneId: placement.scriptTarget?.sceneId || placement.scriptTarget?.id || placement.afterSceneId || undefined }),
    { headers: { 'X-Aito-Request-Id': requestId }, signal })
    signal.throwIfAborted()
    if (!current() || projectId !== activeId.value || wasRemovedGeneration({ ...data?.data, requestId })) return
    if (!data?.data?.id) throw new Error('O pedido ainda não foi confirmado. Verifique a geração novamente.')
    const accepted = { ...job, ...data.data }
    setJob(accepted)
    keepJob(accepted)
  } catch (cause) {
    if (current() && projectId === activeId.value && !canRetryVideoSubmission(cause)) {
      removeJob(job)
      keepJob(job, true)
    }
    throw cause
  } finally {
    if (current() && projectId === activeId.value && trackedJobs.value.length) scheduleStudioJob(500)
  }
}
function removeGenerated(target = generated.value) {
  if (!mayEdit.value || busy.value || !target?.id) return
  const { id } = target
  const project = activeId.value
  const owner = accountId.value
  const title = target.title?.trim() || target.file?.name || 'Cena ' + (target.number || clipLibrary.value.indexOf(target) + 1)
  const onTimeline = scenes.value.some(scene => scene.clipId === id)
  const inComponents = projectComponents.value.some(item => item.sourceClipId === id)
  const message = [
    `“${title}” sairá da biblioteca deste projeto.`,
    onTimeline ? 'As cenas já inseridas no vídeo master serão mantidas.' : '',
    inComponents ? 'Os componentes criados com este clipe serão mantidos.' : '',
  ].filter(Boolean).join(' ')
  confirmStudioRemoval('Excluir cena da biblioteca?', message, async () => {
    if (!mounted || !mayEdit.value || busy.value || project !== activeId.value || owner !== accountId.value) return
    const clip = clipLibrary.value.find(item => item.id === id)
    if (!clip) return
    disposeClip(clip)
    clipLibrary.value = clipLibrary.value.filter(item => item.id !== id)
    if (isVideoGenerationId(id)) removedGeneratedIds.value = [...removedGeneratedIds.value.filter(removed => removed !== id), id].slice(-300)
    if (generated.value?.id === id) selectGenerated(clipLibrary.value[0] || null)
    await saveProject()
    if (mounted && project === activeId.value && !storageError.value) notice.value = 'Clipe removido da biblioteca.'
  }, 'Excluir')
}
function shareClip() {
  destinationProject.value = projects.value.find(project => project.id !== activeId.value)?.id || 'new'
  saveClipOpen.value = true
}
async function saveHistoryClip(job, destination, cached, signal) {
  const access = wallet.access()
  const previous = activeId.value
  const creating = destination === 'new'
  const checkOwner = () => {
    signal.throwIfAborted()
    if (!mounted || !access.current()) throw new Error('A sessão mudou. Abra novamente as gerações da conta.')
  }
  const checkPrevious = () => {
    checkOwner()
    if (activeId.value !== previous || !mayEdit.value || busy.value) throw new Error('O projeto mudou. Selecione o destino novamente.')
  }
  const hasFile = clip => clip && !clip.expired && clip.expiresAt > Date.now() && clip.file instanceof Blob && clip.file.size > 0
  checkOwner()
  if (!isVideoGenerationId(job.id) || !mayEdit.value || busy.value || (creating && atLimit.value)) {
    throw new Error('O projeto não está disponível para receber esta cena.')
  }
  if (storageError.value) {
    await saveProject({ retryLocal: true })
    checkOwner()
    if (storageError.value) throw new Error(storageError.value)
  }
  const target = records.value.find(item => item.id === destination && item.expiresAt > Date.now())
  if (!creating && !target) throw new Error('O projeto escolhido expirou ou foi removido.')
  const clips = destination === activeId.value ? clipLibrary.value : target?.clips
  const existing = clips?.find(clip => clip.id === job.id && hasFile(clip))
  const file = existing?.file || cached || await readGeneratedClipForJob({ id: job.id }, signal, access.get, access.post)
  checkPrevious()
  if (destination !== previous) {
    await saveProject({ retryLocal: true })
    checkPrevious()
    if (storageError.value) throw new Error(storageError.value)
    if (creating) await createProject({ fromScratch: false })
    else await openProject(destination)
  }
  checkOwner()
  if (storageError.value && destination !== previous) throw new Error(storageError.value)
  if (!activeProject.value || activeProject.value.expiresAt <= Date.now() || (creating ? activeId.value === previous : activeId.value !== destination)) {
    throw new Error('Não foi possível abrir o projeto escolhido.')
  }
  const savedTo = activeId.value
  const name = projectTitle.value
  const local = clipLibrary.value.find(clip => clip.id === job.id)
  const alreadySaved = hasFile(local)
  if (!alreadySaved) {
    storeClip({ ...local, id: job.id, file, expired: false, kind: local?.kind || 'scene', title: local?.title || job.modelLabel || job.title })
  }
  await saveProject({ retryLocal: true })
  checkOwner()
  if (storageError.value) throw new Error(storageError.value)
  if (savedTo !== activeId.value) throw new Error('O projeto mudou. Confira a biblioteca do projeto escolhido.')
  return alreadySaved ? `A cena já está em ${name}.` : `Cena adicionada a ${name}.`
}
async function saveClipInProject() {
  if (savingClip.value || busy.value || !generated.value || !destinationProject.value) return
  const clip = generated.value
  if (clip.expired || clip.expiresAt <= Date.now()) return
  const owner = accountId.value
  const destination = destinationProject.value
  savingClip.value = true
  error.value = ''
  try {
    const file = await generatedFile(clip, AbortSignal.timeout(30000))
    if (owner !== accountId.value) return
    const previous = activeId.value
    if (destination === 'new') await createProject({ fromScratch: false })
    else await openProject(destination)
    if (owner !== accountId.value) return
    if (!activeId.value || activeId.value === previous || (destination !== 'new' && activeId.value !== destination)) {
      throw new Error('Não foi possível abrir o projeto escolhido.')
    }
    const saved = storeClip({ id: clip.id, file, expiresAt: clip.expiresAt, kind: clip.kind, title: clip.title, attribution: clip.attribution })
    const isExample = ['giphy', 'trending', 'example'].includes(saved.kind)
    if (isExample) addClipComponent(saved)
    changeGenerationMode('text')
    await saveProject()
    if (owner !== accountId.value || storageError.value) return
    tab.value = 'ai'
    notice.value = 'Clipe salvo no projeto escolhido.'
    saveClipOpen.value = false
    if (isExample) openComponents('Cenas', false, saved.id)
  } catch (cause) { await report(cause) }
  finally { savingClip.value = false }
}
function clipVariation() {
  if (!generated.value?.file) return
  chooseReference(generated.value.file)
  if (reference.value?.file !== generated.value.file) return
  changeGenerationMode('edit')
  prompt.value = 'Crie uma variação deste clipe. '
  createForScene()
}
function clearSourceFrames() {
  sourceFrames.value.forEach(frame => URL.revokeObjectURL(frame.url))
  sourceFrames.value = []
}
function changeGenerationMode(mode) {
  mode = studioGenerationMode(mode)
  if (mode === selectedGenerationMode.value) return
  appendToMaster.value = false
  clearSourceFrames()
  insertionAfter.value = null
  scriptTarget.value = null
  referenceModelId.value = ''
  if (mode === 'ugc-creator') videoOption.value = ''
  generationMode.value = mode
}
const nextScene = computed(() => {
  const index = scenes.value.findIndex(scene => scene.id === sceneId.value)
  return index >= 0 ? scenes.value[index + 1] : null
})
async function buildContinuity() {
  const from = selectedScene.value
  if (!from?.media?.isVideo) return
  const owner = accountId.value
  const project = activeId.value
  if (!signedIn.value) { showAuth(); return }
  if (signedIn.value && !options.value) await loadOptions()
  if (owner !== accountId.value || project !== activeId.value) return
  if (!options.value?.referenceModels?.some(item => item.mode === 'continuation')) {
    error.value = 'O catálogo não retornou modelos para continuar a cena a partir do último quadro.'
    return
  }
  run('frames', async signal => {
    const file = await captureTransitionFrame(from.media.file, 'end', generationRatio.value, '720p', signal, (from.offset || 0) + cutDuration(from) - .04)
    signal.throwIfAborted()
    changeGenerationMode('continuation')
    clearSourceFrames()
    sourceFrames.value = [{ file, url: URL.createObjectURL(file) }]
    insertionAfter.value = from.id
    referenceImages.value.forEach(item => URL.revokeObjectURL(item.url))
    referenceImages.value = []
    prompt.value = [from.heading, from.caption].filter(Boolean).join('. ')
    const matching = modelOptions.value.find(item => item.format === generationRatio.value)
    if (matching) videoOption.value = matching.id
    openGenerationComposer()
  })
}
const transitionReady = (before, after) => Boolean(before?.media && after?.media && !unavailableScene(before) && !unavailableScene(after))
const transitionThumbnails = ref({})
const sceneEditor = ref(null)

function captureBoundary(scene, side, ratio, resolution, signal) {
  const offset = scene.offset || 0
  const time = side === 'end' ? Math.max(offset, offset + cutDuration(scene) - .04) : offset
  return captureTransitionFrame(scene.media.file, side, ratio, resolution, signal, time)
}

watch([transitionDialogOpen, () => transitionDialogOffer.value?.format || generationRatio.value], ([open, ratio], _, onCleanup) => {
  transitionThumbnails.value = {}
  const draft = timelineTransition.value
  if (!open || !draft) return
  const controller = new AbortController()
  const urls = []
  onCleanup(() => {
    controller.abort()
    urls.forEach(url => URL.revokeObjectURL(url))
  })
  for (const [side, scene] of [['end', draft.before], ['start', draft.after]]) {
    captureBoundary(scene, side, ratio, '480p', controller.signal).then(file => {
      if (controller.signal.aborted) return
      const url = URL.createObjectURL(file)
      urls.push(url)
      transitionThumbnails.value[side] = url
    }).catch(() => {
      if (!controller.signal.aborted) transitionThumbnails.value[side] = null
    })
  }
})
function openTimelineTransition(index) {
  const before = scenes.value[index]
  const after = scenes.value[index + 1]
  if (!signedIn.value) { showAuth(); return }
  if (!mayEdit.value || busy.value || !transitionReady(before, after) ||
      transitionInQueue(before.id, after.id) || scenes.value.length >= maxStudioScenes) return
  timelineTransition.value = { before, after, index, prompt: '', files: [], componentIds: [], generateAudio: true, quote: null, error: '' }
  transitionDialogOpen.value = true
  if (!options.value && !optionsLoading.value) void loadOptions()
}
function updateTimelineTransition(values) {
  if (timelineTransition.value) timelineTransition.value = { ...timelineTransition.value, ...values }
}
function addTimelineTransitionFiles(source) {
  const files = Array.from(source || [])
  const draft = timelineTransition.value
  if (!files.length || !draft || busy.value) return
  try {
    if (draft.files.length + files.length > maxTimelineTransitionFiles.value) throw new Error(`Este modelo aceita até ${maxTimelineTransitionFiles.value} imagens adicionais.`)
    files.forEach(checkImageReference)
    updateTimelineTransition({ files: [...draft.files, ...files], quote: null, error: '' })
  } catch (cause) { updateTimelineTransition({ error: cause.message }) }
}
function pasteTimelineTransitionFiles(event) {
  const files = event.clipboardData?.files
  if (!files?.length) return
  event.preventDefault()
  addTimelineTransitionFiles(files)
}
watch([walletId, projectComponents], () => updateTimelineTransition({ quote: null }))
async function createTimelineTransition() {
  const draft = timelineTransition.value
  const model = transitionDialogModel.value
  const preset = transitionDialogOffer.value
  if (!draft?.prompt.trim() || !model || !preset || draft.files.length > maxTimelineTransitionFiles.value ||
      transitionInQueue(draft.before.id, draft.after.id) || !useCredits()) return
  const access = wallet.access()
  const selectedWallet = walletId.value
  updateTimelineTransition({ error: '' })
  const snapshot = timelineTransition.value
  const request = { model: model.id, option: preset.id, walletId: selectedWallet, prompt: draft.prompt.trim(),
    ...(model.generateAudio && { generateAudio: draft.generateAudio }) }
  function validateCut() {
    const index = scenes.value.indexOf(draft.before)
    if (index < 0 || scenes.value[index + 1] !== draft.after) throw new Error('A linha do tempo mudou. Abra a transição no corte desejado.')
  }
  if (!draft.quote) {
    await run('transition-quote', async signal => {
      validateCut()
      const components = projectComponents.value.filter(item => (draft.componentIds || []).includes(item.id))
      const entries = componentReferenceEntries(components)
      if (entries.some(item => item.file.type.startsWith('audio/'))) throw Error('Transições aceitam referências visuais. Use a voz na aba Locução ou escolha outro modo de vídeo.')
      if (entries.length + draft.files.length > maxTimelineTransitionFiles.value) throw Error(`Este modelo aceita até ${maxTimelineTransitionFiles.value} imagens adicionais, incluindo os anexos dos componentes.`)
      const extraFiles = []
      for (const entry of entries) extraFiles.push({ ...entry, file: await visualComponentFile(entry.file, { post: access.post, signal }) })
      const { format, resolution } = preset
      const [from, to] = await Promise.all([
        captureBoundary(draft.before, 'end', format, resolution, signal),
        captureBoundary(draft.after, 'start', format, resolution, signal),
      ])
      const tokens = []
      const bindings = []
      for (const entry of [{ file: from }, ...draft.files.map(file => ({ file })), ...extraFiles, { file: to }]) {
        tokens.push(await uploadVideoReference(access.post, entry.file, checkImageReference(entry.file), putImageReference, signal, selectedWallet))
        if (entry.componentId) bindings.push({ componentId: entry.componentId, reference: `@image${tokens.length}` })
      }
      const body = { ...request, componentContext: componentGenerationContext(components, bindings), imageReferenceTokens: tokens }
      const { data } = await access.post('/aitoia/video/studio/generations/quote', studioPromptRequest(body), { signal })
      signal.throwIfAborted()
      if (walletId.value === selectedWallet && timelineTransition.value === snapshot) updateTimelineTransition({ quote: { ...data.data, body, requestId: crypto.randomUUID() } })
    })
    if (error.value) updateTimelineTransition({ error: error.value })
    return
  }
  await run('transition-generate', async signal => {
    validateCut()
    const { quote } = draft
    try {
      await submitStudioJob(quote, { kind: 'transition', afterSceneId: draft.before.id,
        timelineTransition: { beforeSceneId: draft.after.id, title: `transition-${draft.index + 1}-${draft.index + 2}`, prompt: request.prompt } }, access, signal)
      notice.value = 'Transição enviada para a fila de geração.'
      transitionDialogOpen.value = false
    } catch (cause) {
      if ([409, 410].includes(cause.response?.status)) updateTimelineTransition({ quote: null })
      throw cause
    } finally { if (mounted && !signal.aborted) wallet.refreshStatus({ silent: true }) }
  })
  if (error.value) updateTimelineTransition({ error: error.value })
}
function chooseReference(file) {
  if (!file || !mayEdit.value) return
  error.value = ''
  try {
    const mp4 = normalizeVideoReference(file)
    clearReference()
    reference.value = { file: mp4, url: URL.createObjectURL(mp4) }
  } catch (cause) { error.value = cause.message }
}
function clearReference() {
  if (reference.value) URL.revokeObjectURL(reference.value.url)
  reference.value = null
  referenceAnalysis.value = ''
}
function setTransitionClip(index, file) {
  if (!mayEdit.value || busy.value) return
  error.value = ''
  try {
    const mp4 = file ? normalizeVideoReference(file) : null
    const old = transitionClips.value[index]
    const clip = mp4 ? { file: mp4, url: URL.createObjectURL(mp4) } : null
    const component = index ? componentMedia.value.end : componentMedia.value.start
    if (clip && component) setReferenceRole(component.componentId, 'context')
    if (old) URL.revokeObjectURL(old.url)
    transitionClips.value = transitionClips.value.map((item, position) => position === index ? clip : item)
  } catch (cause) { error.value = cause.message }
}

function chooseReferenceImages(source) {
  const files = Array.from(source || [])
  if (!files.length || !mayEdit.value || remakeMode.value) return
  const limit = ugcMode.value ? ugcImageLimit.value : maxImageReferences.value
  if (!limit) {
    error.value = 'Selecione um modelo que aceite imagens de referência.'
    return
  }
  if (referenceImages.value.length + files.length > limit) {
    error.value = `Use até ${limit} imagens neste modo.`
    return
  }
  try {
    files.forEach(checkImageReference)
    referenceImages.value = [...referenceImages.value, ...files.map(file => ({ file, url: URL.createObjectURL(file) }))]
    error.value = ''
  } catch (cause) { error.value = cause.message }
}
function removeReferenceImage(image) {
  URL.revokeObjectURL(image.url)
  referenceImages.value = referenceImages.value.filter(item => item !== image)
}
function useSceneReference() {
  const file = selectedScene.value?.media?.file
  chooseReference(file)
  if (reference.value?.file === file) {
    changeGenerationMode('edit')
    openGenerationComposer()
  }
}
async function analyzeReference() {
  if (!videoBase.value || !useCredits()) return
  const access = wallet.access()
  const selectedWallet = walletId.value
  await run('analysis', async signal => {
    try {
      const model = models.value.find(item => item.id === 'gpt-6.1-sol') || models.value[0]
      if (!model) throw new Error('O modelo de análise está temporariamente indisponível.')
      const file = await prepareCompatibleVideo(videoBase.value.file, { post: access.post, signal })
      const frames = await sampleVideoFrames(file, signal)
      const content = [{ type: 'input_text', text: `Analise os quadros amostrados de um vídeo-base em português brasileiro. Identifique ações visíveis, personagens, enquadramento, iluminação e composição. Sugira um prompt curto para editar o clipe conforme o pedido do usuário. Não infira falas, identidade ou eventos entre quadros. Pedido: ${prompt.value.trim() || 'preservar o movimento da cena'}` },
        ...frames.flatMap(frame => [{ type: 'input_text', text: `Quadro em ${frame.second}s` }, { type: 'input_image', image_url: frame.url }])]
      const { data } = await access.post('/aitoia/responses', { model: model.id, walletId: selectedWallet,
        reasoning: { effort: model.efforts.includes('medium') ? 'medium' : model.efforts[0] }, input: [{ role: 'user', content }] },
      { headers: { 'X-Aito-Request-Id': crypto.randomUUID() }, signal })
      signal.throwIfAborted()
      referenceAnalysis.value = readAnswer(data).slice(0, 20000)
      if (!referenceAnalysis.value) throw new Error('A análise não retornou texto. Tente novamente.')
    } finally { if (mounted && !signal.aborted) wallet.refreshStatus({ silent: true }) }
  })
}
function useReferenceAnalysis(analysis = referenceAnalysis.value) {
  const direction = [prompt.value.trim(), analysis.trim()].filter(Boolean).join('\n\n')
  prompt.value = direction.slice(0, 20000)
  openGenerationComposer()
}
async function receiveGptVideo(receipt, signal, access, requestId, project) {
  if (signal.aborted || !access.current() || activeId.value !== project) return
  const state = receipt.status || (receipt.available ? 'completed' : 'failed')
  gptVideoAttempt.value = { requestId, status: state, submittedAt: gptVideoAttempt.value.submittedAt }
  if (state !== 'completed' || !receipt.available) {
    const message = receipt.message || (gptVideoPending.value ? 'A geração está em processamento. Consulte o estado novamente em instantes.'
      : state === 'expired' ? 'O prazo para recuperar este arquivo terminou.' : 'A OpenAI não entregou um arquivo compatível.')
    const billed = receipt.billedUsdCents > 0 && tokenCost(receipt.billedUsdCents)
    notice.value = billed ? `${message} Consumo da tentativa: ${billed}.` : message
    return
  }
  const type = receipt.format === 'gif' ? 'image/gif' : 'video/mp4'
  const { data } = await access.get(`${gptVideoPath}/generations/${requestId}/file`, { responseType: 'blob', signal })
  if (signal.aborted || !access.current() || activeId.value !== project) return
  if (!(data instanceof Blob) || !data.size || data.type.split(';')[0] !== type) throw Error('A geração retornou um arquivo inválido.')
  const file = new File([data], `gpt-video.${receipt.format === 'gif' ? 'gif' : 'mp4'}`, { type })
  gptVideoResult.value = { requestId, file, url: URL.createObjectURL(file), billed: receipt.billedUsdCents, isGif: type === 'image/gif' }
  await persistGptVideo(gptVideoResult.value, signal)
}
async function checkGptVideo() {
  const attempt = gptVideoAttempt.value
  if (!attempt || busy.value || !signedIn.value) return
  const access = wallet.access(), project = activeId.value
  await run('gpt-video-check', async signal => {
    try {
      const { data } = await access.get(`${gptVideoPath}/generations/${attempt.requestId}`, { signal })
      await receiveGptVideo(data.data, signal, access, attempt.requestId, project)
    } catch (cause) {
      if (cause.response?.status !== 404) throw cause
      if (!access.current() || activeId.value !== project || signal.aborted) return
      if (Date.now() - attempt.submittedAt > 5 * 60000) {
        gptVideoAttempt.value = null
        notice.value = 'O servidor não registrou esta geração. Você pode solicitar uma nova cotação.'
      } else {
        notice.value = 'A geração ainda não aparece no histórico. Consulte novamente em instantes.'
      }
    } finally { if (access.current()) wallet.refreshStatus({ silent: true }) }
  })
}
async function makeGptVideo() {
  if (busy.value || !mayEdit.value || !activeId.value) return
  if (gptVideoPending.value) return checkGptVideo()
  if (!mayQuoteGptVideo.value || !useCredits()) return
  const access = wallet.access(), project = activeId.value
  const confirmed = gptVideoQuote.value
  const body = { walletId: walletId.value, prompt: gptVideoPrompt.value.trim(), format: gptVideoFormat.value,
    seconds: gptVideoSeconds.value, aspectRatio: gptVideoAspect.value }
  if (!confirmed) {
    await run('gpt-video-quote', async signal => {
      const { data } = await access.post(`${gptVideoPath}/quote`, body, { signal })
      if (signal.aborted || !access.current() || activeId.value !== project || body.walletId !== walletId.value) return
      if (!Number.isFinite(data?.data?.maxBilledUsdCents)) throw Error('Não foi possível consultar a cotação do vídeo.')
      gptVideoQuote.value = { body, ...data.data }
    })
    return
  }
  const requestId = crypto.randomUUID()
  await run('gpt-video-generate', async signal => {
    gptVideoQuote.value = null
    gptVideoResult.value = null
    gptVideoAttempt.value = { requestId, status: 'submitted', submittedAt: Date.now() }
    await saveProject({ waitForCloud: true })
    signal.throwIfAborted()
    try {
      const { data } = await access.post(`${gptVideoPath}/generations`,
        { ...confirmed.body, maxBilledUsdCents: confirmed.maxBilledUsdCents },
        { headers: { 'X-Aito-Request-Id': requestId }, signal, timeout: 300000 })
      await receiveGptVideo(data.data, signal, access, requestId, project)
    } catch (cause) {
      if (access.current() && activeId.value === project && gptVideoAttempt.value?.status === 'submitted' &&
        ([400, 401, 402, 403, 413, 422, 429].includes(cause.response?.status) ||
          cause.response?.data?.code === 'AITO_MEDIA_PRICE_CHANGED')) gptVideoAttempt.value = null
      throw cause
    } finally { if (access.current()) wallet.refreshStatus({ silent: true }) }
  })
}
async function saveGptVideo() {
  const result = gptVideoResult.value
  if (!result || !mayEdit.value || gptVideoSaved.value || busy.value) return
  await run('media', signal => persistGptVideo(result, signal))
}
async function persistGptVideo(result, signal) {
  if (gptVideoSaved.value) return
  if (projectComponents.value.length >= 200 || (!result.isGif && clipLibrary.value.length >= 200)) {
    error.value = 'Remova uma cena ou componente antes de salvar outra animação.'
    return
  }
  const project = activeId.value
  let poster
  if (!result.isGif) {
    const [frame] = await sampleLocalVideoFrames(result.file, signal, { fractions: [0.001], maxSide: 240, jpegQuality: .72 }).catch(() => [])
    poster = frame?.url
  }
  if (signal.aborted || project !== activeId.value) return
  const asset = { id: result.requestId, file: result.file, title: result.isGif ? 'Animação Astra · GIF' : 'Animação Astra · MP4',
    kind: 'code', poster, expiresAt: activeProject.value?.expiresAt }
  if (!result.isGif) storeClip(asset)
  await saveClipComponent(asset)
  await saveProject({ waitForCloud: true })
  if (storageError.value) throw Error(storageError.value)
}
async function uploadVideoReference(post, file, contentType, put, signal, selectedWallet) {
  const { data } = await post('/aitoia/video/references', { contentType, sizeBytes: file.size, walletId: selectedWallet }, { signal })
  signal.throwIfAborted()
  return put(file, data.data, signal)
}
async function quoteVideo() {
  const direction = ugcMode.value ? ugcRenderPrompt(ugcDraft.value, {
    reference: ugcReference.value, projectVoice: Boolean(audioBase.value),
    hasExampleVideo: Boolean(ugcReference.value && reference.value?.file?.name.startsWith('ugc-' + ugcReference.value.id + '.')),
  }) : cartoonMode.value ? `Crie uma animação cartoon ou anime seguindo a direção de arte e os personagens descritos. ${prompt.value.trim()}` : prompt.value.trim()
  if (direction.length > 20000) { error.value = 'O prompt pode ter até 20.000 caracteres. Ajuste a direção e o contexto antes de continuar.'; return }
  if (!canQuoteVideo.value || !useCredits()) return
  const access = wallet.access()
  const selectedWallet = walletId.value
  await run('quote', async signal => {
    const revision = quoteRevision
    videoQuote.value = null
    sourceDurationIssue.value = null
    const choice = selectedConfig.value
    if (choice.promptLimit && studioPromptLength(direction) > choice.promptLimit) {
      throw Error(`O modelo selecionado aceita até ${choice.promptLimit.toLocaleString('pt-BR')} caracteres. Encurte a descrição ou escolha outro modelo.`)
    }
    const preset = offer.value
    const audioSetting = supportsGeneratedAudio.value ? { generateAudio: effectiveGenerateAudio.value } : {}
    const components = [...promptComponents.value]
    componentGenerationContext(components)
    const base = needsFrames.value ? null : videoBase.value
    const voiceSource = needsFrames.value ? null : audioBase.value
    if (voiceSource && !acceptsVoiceReference.value) throw Error('Escolha um modelo compatível com áudio de referência para usar este componente.')
    const video = base ? await prepareCompatibleVideo(base.file, { post: access.post, signal }) : null
    if (choice.sourceDuration && video) {
      const source = await openStudioMedia(video, 0, signal)
      const duration = source.element.duration
      closeStudioMedia(source)
      const min = choice.sourceSecondsMin ?? 4
      const max = Math.min(choice.sourceSecondsMax ?? maxClipSeconds.value, maxClipSeconds.value)
      if (duration < min || duration > max) {
        const message = `Use um vídeo-base de ${min} a ${max} segundos neste modo.`
        sourceDurationIssue.value = { seconds: duration, file: base.file, modelId: choice.id, message }
        throw Error(message)
      }
    }
    const upload = (file, contentType, put) => uploadVideoReference(access.post, file, contentType, put, signal, selectedWallet)
    const bindings = []
    const referenceToken = video && await upload(video, 'video/mp4', putVideoReference)
    if (video && base.componentId) bindings.push({ componentId: base.componentId, reference: '@video1' })
    const audio = voiceSource ? await normalizeVoiceReference(voiceSource.file) : null
    const audioReferenceToken = audio && await upload(audio, 'audio/wav', putVoiceReference)
    if (audio && voiceSource.componentId) bindings.push({ componentId: voiceSource.componentId, reference: '@audio1' })
    const extras = manualImageReferences.value.map(item => ({ file: item.file }))
    for (const entry of componentVisuals.value) {
      extras.push({ ...entry, file: await visualComponentFile(entry.file, { post: access.post, signal }) })
    }
    if (extras.length > maxImageReferences.value) throw Error(`Este modelo aceita até ${maxImageReferences.value} imagens adicionais. Remova componentes ou anexos antes de gerar.`)
    const imageReferenceTokens = []
    const sendImage = async (file, entry) => {
      imageReferenceTokens.push(await upload(file, checkImageReference(file), putImageReference))
      if (entry?.componentId) bindings.push({ componentId: entry.componentId, reference: `@image${imageReferenceTokens.length}` })
    }
    const sendExtras = async () => { for (const entry of extras) await sendImage(entry.file, entry) }
    if (needsFrames.value) {
      const frameFor = async (entry, side) => {
        if (!entry.file.type.startsWith('video/')) return visualComponentFile(entry.file, { post: access.post, signal })
        const source = await prepareCompatibleVideo(entry.file, { post: access.post, signal })
        return captureTransitionFrame(source, side, preset.format, preset.resolution, signal)
      }
      const first = startReference.value
      const last = transitionMode.value ? endReference.value : null
      await sendImage(await frameFor(first, 'end'), first)
      await sendExtras()
      if (last) await sendImage(await frameFor(last, 'start'), last)
    } else {
      for (const entry of extras) {
        const { file } = entry
        const type = checkImageReference(file)
        const image = selectedConfig.value.firstFrame
          ? await captureTransitionFrame(file.type ? file : new File([file], file.name, { type }), 'start', offer.value.format, offer.value.resolution, signal, 0)
          : file
        await sendImage(image, entry)
      }
    }
    const tokens = { ...(referenceToken && { referenceToken }), ...(imageReferenceTokens.length && { imageReferenceTokens }),
      ...(audioReferenceToken && { audioReferenceToken }) }
    const body = { model: choice.id, option: preset.id, prompt: direction, ...audioSetting,
      componentContext: componentGenerationContext(components, bindings), walletId: selectedWallet, ...tokens }
    const quote = await access.post('/aitoia/video/studio/generations/quote', studioPromptRequest(body), { signal })
    signal.throwIfAborted()
    if (revision === quoteRevision && walletId.value === selectedWallet) videoQuote.value = { ...quote.data.data, body, requestId: crypto.randomUUID() }
  })
}
async function makeVideo() {
  if (busy.value || scriptInQueue(scriptTarget.value?.id) || !canQuoteVideo.value || !useCredits()) return
  if (appendToMaster.value) {
    const queued = trackedJobs.value.filter(job => (job.appendToMaster || job.timelineTransition) && videoGenerationActive(job.status)).length
    if (projectComponents.value.length + queued >= 200 || clipLibrary.value.length + queued >= 200) {
      error.value = 'Libere espaço em Cenas do projeto ou em Componentes antes de gerar.'
      return
    }
    const slots = splitStudioClip(Number(offer.value.seconds)).length || 1
    if (scenes.value.length + queued + slots > maxStudioScenes) {
      error.value = 'Libere espaço na esteira do Vídeo Master antes de gerar.'
      return
    }
  }
  if (!videoQuote.value) return quoteVideo()
  const access = wallet.access()
  await run('video', async signal => {
    try {
      const placement = { afterSceneId: insertionAfter.value, kind: transitionMode.value ? 'transition' : 'scene', scriptTarget: scriptTarget.value,
        ...(appendToMaster.value && { appendToMaster: true, componentPrompt: videoQuote.value.body.prompt }) }
      await submitStudioJob(videoQuote.value, placement, access, signal)
      if (placement.appendToMaster && appendToMaster.value) {
        appendToMaster.value = false
        composerFullscreen.value = false
        composerOpen.value = false
      }
      videoQuote.value = null
      scriptTarget.value = null
      notice.value = placement.appendToMaster ? 'Geração iniciada. O resultado entrará na esteira e em Componentes › Cenas.' : 'Clipe enviado para a fila de geração.'
    } catch (cause) {
      if (cause.response?.status === 409) videoQuote.value = null
      throw cause
    } finally { if (mounted && !signal.aborted) wallet.refreshStatus({ silent: true }) }
  })
}
function downloadGenerated() {
  if (!generated.value) return
  run('media', async signal => {
    const previous = generated.value
    if (previous.expiresAt <= Date.now()) throw new Error('Este clipe atingiu o prazo de retenção.')
    const file = await generatedFile(previous, signal)
    signal.throwIfAborted()
    if (!previous.file) {
      const clip = localClip({ ...previous, file })
      clipLibrary.value = clipLibrary.value.map(item => item.id === clip.id ? clip : item)
      selectGenerated(clip)
    }
    const extension = /\.[a-z0-9]{2,5}$/i.exec(file.name)?.[0] || '.mp4'
    const name = previous.title ? previous.title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/\.(?:mp4|webm|mov|m4v|mkv|3gp)$/i, '') + extension : file.name
    void saveDeviceMedia(file, name, previous.title)
  })
}
function addGenerated() {
  if (!generated.value) return
  run('media', async signal => {
    const clip = generated.value
    if (clip.expiresAt <= Date.now()) throw new Error('Este clipe atingiu o prazo de retenção.')
    const file = await generatedFile(clip, signal)
    signal.throwIfAborted()
    if (!selectedScene.value) addSceneForClip()
    await setSceneMedia(file, signal)
    signal.throwIfAborted()
    const duration = selectedScene.value?.media?.element.duration
    editScene({ duration, cut: true, clipId: clip.id, expiresAt: clip.expiresAt, kind: clip.kind, attribution: giphyAttribution(clip.attribution) })
    tab.value = 'scenes'
  })
}
function addSceneForClip() {
  const scene = freshScene()
  replaceScenes([scene])
  selectScene(scene.id)
}
function addGeneratedSequence(clip = generated.value) {
  if (!clip) return
  run('media', async signal => {
    if (clip.expiresAt && clip.expiresAt <= Date.now()) throw new Error('Este clipe atingiu o prazo de retenção.')
    const file = await generatedFile(clip, signal)
    await insertClip(file, signal, clip)
  })
}
async function insertClip(file, signal, clip, { automatic = false } = {}) {
  const original = scenes.value
  const first = original[0]
  const emptyTimeline = original.length === 1 && !first.heading && !first.caption && !first.media && !first.missingMedia
  const base = emptyTimeline ? [] : original
  const media = await openStudioMedia(file, projectMediaBytes(base), signal)
  if (signal.aborted || !mounted || (automatic && wasRemovedGeneration(clip))) { closeStudioMedia(media); return }
  if (original !== scenes.value) {
    closeStudioMedia(media)
    throw new Error('A montagem mudou enquanto o clipe era carregado.')
  }
  const segments = media.isVideo ? splitStudioClip(media.element.duration) : [{ duration: 5, offset: 0 }]
  if (!segments.length || base.length + segments.length > maxStudioScenes) {
    closeStudioMedia(media)
    throw new Error(`O clipe precisa de ${segments.length} cenas livres na linha do tempo.`)
  }
  const appended = segments.map(segment => freshScene({ ...segment, media, cut: media.isVideo,
    clipId: clip?.sourceClipId || clip?.id || null, expiresAt: retainedClipExpiry(clip), kind: clip?.kind,
    ...(clip?.attribution && { attribution: giphyAttribution(clip.attribution) }) }))
  const index = clip?.afterSceneId ? base.findIndex(scene => scene.id === clip.afterSceneId) + 1 : 0
  replaceScenes(index ? [...base.slice(0, index), ...appended, ...base.slice(index)] : [...base, ...appended])
  if (!automatic) {
    tab.value = 'scenes'
    inventoryOpen.value = false
    notice.value = appended.length > 1 ? `Clipe dividido em ${appended.length} cenas no vídeo master.` : 'Mídia adicionada ao vídeo master.'
  }
  if (!automatic || !selectedScene.value || (tab.value === 'scenes' && !playing.value && !sceneEditorOpen.value && !composerOpen.value)) {
    selectScene(appended[0].id)
  }
  return { duration: media.isVideo ? media.element.duration : 5 }
}
async function archiveProject() {
  await run('archive', async signal => {
    const files = []
    const archived = new Map()
    function add(file, prefix) {
      if (!file) return undefined
      if (archived.has(file)) return archived.get(file)
      const safe = String(file.name || 'arquivo').replace(/[^\p{L}\p{N} ._-]/gu, '_').replace(/^[. ]+/, '').slice(0, 120) || 'arquivo'
      const name = `midias/${prefix}-${safe}`
      files.push({ name, blob: file })
      archived.set(file, name)
      return name
    }
    const remake = remakeDraft.value
    const metadata = { format: 'aitoia-video', version: 9, title: projectTitle.value, projectColor: projectColor.value, aspectRatio: formatId.value === 'auto' ? 'auto' : format.value.label,
      storyboards: archiveProjectStoryboards(storyboards.value, add),
      promptComponentIds: promptComponentIds.value, masterComponentIds: masterComponentIds.value, componentRoles: componentRoles.value,
      expiresAt: activeProject.value?.expiresAt,
      scenes: scenes.value.map(({ media, ...scene }, index) => ({
        ...scene, media: linkedGiphyScene(scene) || unavailableScene(scene) ? undefined : add(media?.file, `cena-${index + 1}`),
      })),
      narration: { text: narrationText.value, media: add(narration.value?.file, 'locucao'), mix: narration.value?.mix },
      audioTracks: masterAudioTracks.value.filter(track => !track.sceneId || scenes.value.some(scene => scene.id === track.sceneId))
        .map(({ file, ...track }, index) => ({ ...track, media: add(file, `audio-${index + 1}`) })),
      components: projectComponents.value.map((component, index) => {
        const { file: _file, files: _files, ...item } = snapshotLinkedComponent(component)
        const files = storedComponentMedia(component)
        return { ...item, media: files.map((file, position) => add(file, `componente-${index + 1}-${position + 1}`)),
          mediaTypes: files.map(file => file.type) }
      }),
      componentTypes: componentTypes.value,
      remake: remake && { ...remake, discardedJobs: undefined,
        scenes: remake.scenes.map(({ file, result, pending: _pending, clientSceneId: _clientSceneId, ...item }) => ({ ...item,
        media: add(file, `refazer-original-${item.index + 1}`),
        result: result && { id: result.id, title: result.title, captions: result.captions,
          media: add(result.file, `refazer-resultado-${item.index + 1}`) },
      })) },
      plan: { master: masterScript.value, scenes: sceneScripts.value },
      configuration: { prompt: prompt.value, scriptPrompt: scriptPrompt.value, mode: generationMode.value, model: videoModel.value, referenceModel: referenceModelId.value, generateAudio: generateAudio.value,
        factory: snapshotFactoryDraft(), ugc: normalizeUgcDraft(ugcDraft.value), voiceReferenceId: voiceReferenceId.value },
      references: { video: add(reference.value?.file, 'referencia'), images: referenceImages.value.map((item, index) => add(item.file, `imagem-${index + 1}`)),
        codeBackground: add(codeBackgroundFile.value, 'fundo-por-codigo'),
        transition: transitionClips.value.map((clip, index) => add(clip?.file, `transicao-${index + 1}`)),
        transitionTypes: transitionClips.value.map(clip => clip?.file?.type || null), videoType: reference.value?.file?.type || null,
        keyframes: sourceFrames.value.map((frame, index) => add(frame.file, `quadro-${index + 1}`)) },
      clips: clipLibrary.value.map(({ id, number, file, title, kind, expiresAt, attribution, duration, poster }) => ({ id, number, title, kind, expiresAt, attribution, duration, poster,
        media: expiresAt > Date.now() && !linkedGiphyScene({ attribution }) ? add(file, `clipe-${number}`) : undefined })) }
    if (recording.value) {
      metadata.recordingStem = recording.value.stem
      files.push({ name: 'aitoia-video.' + (recording.value.blob.type.startsWith('video/mp4') ? 'mp4' : 'webm'), blob: recording.value.blob })
    }
    if (subtitles.value) files.push({ name: 'aitoia-legendas.srt', blob: new Blob([subtitles.value], { type: 'text/plain' }) })
    const manifest = new Blob([JSON.stringify(metadata, null, 2)], { type: 'application/json;charset=utf-8' })
    const archive = await zipAitoIAFiles([{ name: 'projeto.json', blob: manifest }, ...files])
    signal.throwIfAborted()
    downloadAitoIAFile(archive, 'aitoia-projeto-video.zip')
  })
}
function resetProject() {
  appendToMaster.value = false
  promptComponentIds.value = []; masterComponentIds.value = []; componentRoles.value = {}
  projectScenesOpen.value = false
  masterAddOpen.value = false
  sceneEditorOpen.value = false
  previewMode.value = 'all'
  gptVideoPrompt.value = ''
  gptVideoFormat.value = 'mp4'
  gptVideoAspect.value = '16:9'
  gptVideoSeconds.value = 5
  gptVideoQuote.value = null
  gptVideoAttempt.value = null
  gptVideoResult.value = null
  pause()
  codeBackgroundFile.value = null
  artworkOpen.value = false
  artworkPrompt.value = ''
  artworkFiles.value = []
  artworkQuote.value = null
  artworkResult.value = null
  removeNarration()
  masterAudioElements.forEach((_, id) => discardMasterAudio(id))
  masterAudioTracks.value = []
  frameAdjust.value = null
  cropSourcesOpen.value = false
  clearVoicePreview()
  clearReference()
  referenceImages.value.forEach(image => URL.revokeObjectURL(image.url))
  referenceImages.value = []
  transitionClips.value.forEach(clip => { if (clip) URL.revokeObjectURL(clip.url) })
  transitionClips.value = [null, null]
  clearSourceFrames()
  insertionAfter.value = null
  transitionDialogOpen.value = false
  timelineTransition.value = null
  videoQuote.value = null
  generateAudio.value = true
  updateRecording(null)
  clipLibrary.value.forEach(disposeClip)
  generated.value = null
  clipLibrary.value = []
  removedGeneratedIds.value = []
  projectComponents.value = []
  remakeDraft.value = null
  remakeRevision.value++
  componentTypes.value = [...builtInComponentTypes]
  componentForm.value = null
  voiceReferenceId.value = ''
  clearTimeout(jobTimer)
  trackedJobs.value = []
  scriptPrompt.value = ''
  masterScript.value = ''
  sceneScripts.value = []
  storyboards.value = normalizeProjectStoryboards()
  restoreFactoryDraft()
  ugcDraft.value = normalizeUgcDraft()
  scriptOpen.value = false
  scriptTarget.value = null
  prompt.value = ''
  narrationText.value = ''
  title.value = defaultProjectName
  projectColor.value = defaultProjectColor
  projectColorOpen.value = false
  formatId.value = 'auto'
  generationMode.value = 'text'
  referenceModelId.value = ''
  const oldMedia = new Set([scenes.value, ...history.value].flatMap(list => list.map(scene => scene.media)))
  history.value = []
  oldMedia.forEach(closeStudioMedia)
  displayedVideo = null
  scenes.value = []
  selectScene('')
}

function setProjectColor(color) {
  if (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) projectColor.value = color.toUpperCase()
}

// The bundled sample is shared by all projects. Persist the reference, never another copy of its bytes.
const exampleMedia = new WeakSet()
let guestExample
function previewNewGuestProject() {
  if (guestExample || tab.value !== 'scenes' || signedIn.value || accountId.value) return
  guestExample = new AbortController()
  void startWithExample(guestExample.signal)
}
async function loadExampleMedia(signal) {
  const response = await fetch('/aitoia-robot.mp4', { signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]) })
  if (!response.ok) throw Error('Vídeo de exemplo indisponível.')
  const file = new File([await response.blob()], 'Robô dançando.mp4', { type: 'video/mp4' })
  const media = await openStudioMedia(file, 0, signal)
  exampleMedia.add(media)
  return media
}
async function startWithExample(signal) {
  if (scenes.value.length) return
  const original = scenes.value
  const owner = accountId.value
  const project = activeId.value
  // A missing or unsupported example must not prevent creating a project.
  const media = await loadExampleMedia(signal).catch(() => null)
  if (!media) return
  if (signal.aborted || !mounted || owner !== accountId.value || project !== activeId.value || original !== scenes.value) {
    closeStudioMedia(media)
    return
  }
  const example = freshScene({ media, cut: true, duration: media.element.duration })
  replaceScenes([example], { remember: false })
  selectScene(example.id)
}

function snapshotProject() {
  return { title: projectTitle.value, projectColor: projectColor.value, formatId: formatId.value, sceneId: sceneId.value,
    scenes: scenes.value.map(({ media, ...scene }) => exampleMedia.has(media)
      ? { ...scene, bundledRobot: true }
      : { ...scene, file: linkedGiphyScene(scene) ? undefined : media?.file }),
    narrationText: narrationText.value, narration: narration.value?.file, narrationMix: narration.value?.mix,
    recording: recording.value?.blob, recordingStem: recording.value?.stem,
    masterAudioTracks: masterAudioTracks.value.filter(track => !track.sceneId || scenes.value.some(scene => scene.id === track.sceneId)),
    prompt: prompt.value, scriptPrompt: scriptPrompt.value, masterScript: masterScript.value, sceneScripts: sceneScripts.value,
    storyboards: storyboards.value, factory: snapshotFactoryDraft(), ugc: normalizeUgcDraft(ugcDraft.value),
    gptVideo: { prompt: gptVideoPrompt.value, format: gptVideoFormat.value, aspectRatio: gptVideoAspect.value,
      seconds: gptVideoSeconds.value, attempt: gptVideoAttempt.value },
    scriptTarget: scriptTarget.value, voiceReferenceId: voiceReferenceId.value,
    generationMode: selectedGenerationMode.value, videoModel: videoModel.value, referenceModelId: referenceModelId.value, generateAudio: generateAudio.value,
    reference: reference.value?.file, referenceImages: referenceImages.value.map(item => item.file), referenceAnalysis: referenceAnalysis.value,
    codeBackground: codeBackgroundFile.value,
    transitionClips: transitionClips.value.map(clip => clip?.file || null), sourceFrames: sourceFrames.value.map(frame => frame.file),
    insertionAfter: insertionAfter.value,
    componentTypes: componentTypes.value, components: projectComponents.value.map(snapshotLinkedComponent), remake: remakeDraft.value,
    promptComponentIds: promptComponentIds.value, masterComponentIds: masterComponentIds.value, componentRoles: componentRoles.value,
    clips: clipLibrary.value.map(({ url, ...clip }) => ({ ...clip, ...(linkedGiphyScene(clip) && { file: undefined, remoteUrl: undefined }), ...(clip.expiresAt <= Date.now() && { file: undefined, remoteUrl: undefined, expired: true }) })),
    selectedClipId: generated.value?.id, trackedJobs: trackedJobs.value, removedGeneratedIds: removedGeneratedIds.value }
}

// Migrate earlier imports that only existed on the master timeline. A scene
// already carrying a clipId is never re-created (including deleted entries).
function restorePreviouslyImportedScenes(expiresAt) {
  const keyFor = item => {
    const source = giphyAttribution(item.attribution)
    if (source?.id) return `giphy:${source.id}`
    const file = item.media?.file || item.file
    return /^trending-aito-(?:reference-|trending-new-)\d+\.mp4$/i.test(file?.name || '') ? `trending:${file.name}:${file.size}` : ''
  }
  const existing = new Map(clipLibrary.value.map(clip => [keyFor(clip), clip]).filter(([key]) => key))
  let changed = false
  const next = scenes.value.map(scene => {
    const key = keyFor(scene)
    if (!key || scene.clipId || (scene.expiresAt && scene.expiresAt <= Date.now())) return scene
    let clip = existing.get(key)
    if (!clip) {
      if (clipLibrary.value.length >= 200 || projectComponents.value.length >= 200) return scene
      const attribution = giphyAttribution(scene.attribution)
      const file = scene.media?.file
      const trendingId = file?.name?.replace(/^trending-aito-|\.mp4$/gi, '')
      clip = storeClip({ id: crypto.randomUUID(), file, kind: attribution?.id ? 'giphy' : 'trending', attribution,
        title: attribution?.title || aitoTrendingVideo(trendingId)?.title || file?.name || 'Cena importada',
        expiresAt: scene.expiresAt || expiresAt, duration: scene.media?.element?.duration })
      existing.set(key, clip)
    }
    if (!projectComponents.value.some(item => item.sourceClipId === clip.id)) addClipComponent(clip)
    changed = true
    return { ...scene, clipId: clip.id, kind: clip.kind, expiresAt: clip.expiresAt }
  })
  if (changed) replaceScenes(next, { remember: false })
  return changed
}

async function restoreProject(project, signal) {
  const openingStudio = initialProjectPending && !draft.value
  resetProject()
  title.value = project?.title || defaultProjectName
  setProjectColor(project?.projectColor)
  if (!Array.isArray(project?.scenes)) return
  const localMedia = new Map()
  const giphyMedia = new Map()
  const giphyFiles = new Map()
  let opened = false
  try {
    if (project.scenes.some(scene => scene.bundledRobot)) {
      const example = await loadExampleMedia(signal).catch(() => null)
      localMedia.set('robot', example)
      signal.throwIfAborted()
    }
    for (const { file, expiresAt, attribution } of project.scenes) {
      if (!file || giphyAttribution(attribution)?.id || localMedia.has(file) || (expiresAt && expiresAt <= Date.now())) continue
      try { localMedia.set(file, await openStudioMedia(file, 0, signal)) }
      catch { signal.throwIfAborted(); localMedia.set(file, null) }
    }
    // GIPHY scenes retain an item ID, not a cached media asset. Re-resolve the
    // selected item through the public API on project open, respecting removals.
    const timelineGiphyIds = new Set(project.scenes.map(scene => giphyAttribution(scene.attribution)?.id).filter(Boolean))
    const giphySources = new Map([...project.scenes, ...(project.clips || []), ...(project.components || [])].flatMap(scene => {
      const source = giphyAttribution(scene.attribution)
      return source?.id && !scene.expired ? [[source.id, source]] : []
    }))
    if (giphySources.size && signedIn.value) {
      const { resolveGiphyScene } = await import('src/services/aitoGiphyMedia')
      const access = wallet.access()
      const discoveryKey = api.get('/giphy/discovery-config', { withCredentials: false, signal }).then(response => response.data?.data?.apiKey)
      let conversionQueue = Promise.resolve()
      // The free MP4 converter has one processing slot per account. Only GIFs
      // without an MP4 rendition need it; serialize those requests on restore.
      const post = (...args) => {
        const operation = conversionQueue.then(() => { args[2]?.signal?.throwIfAborted(); return access.post(...args) })
        conversionQueue = operation.catch(() => {})
        return operation
      }
      const files = await Promise.all([...giphySources].map(async ([id, source]) => {
        try {
          const file = await resolveGiphyScene(id, { type: source.type, post, loadApiKey: () => discoveryKey, signal: AbortSignal.any([signal, AbortSignal.timeout(90000)]) })
          return [id, file]
        } catch { return [id, null] }
      }))
      signal.throwIfAborted()
      let bytes = [...localMedia.values()].reduce((sum, media) => sum + (media?.file?.size || 0), 0)
      for (const [id, file] of files) {
        if (!file) continue
        giphyFiles.set(id, file)
        if (!timelineGiphyIds.has(id)) continue
        try { const media = await openStudioMedia(file, bytes, signal); giphyMedia.set(id, media); bytes += file.size }
        catch { signal.throwIfAborted() }
      }
    }
    signal.throwIfAborted()
    opened = true
    formatId.value = project.formatId === 'auto' || videoFormats.some(item => item.id === project.formatId) ? project.formatId : videoFormats[0].id
    replaceScenes(project.scenes.map(({ file, bundledRobot, ...scene }) => {
      if (bundledRobot) {
        const media = localMedia.get('robot')
        return freshScene({ ...scene, media, missingMedia: !media })
      }
      const attribution = giphyAttribution(scene.attribution)
      const media = attribution?.id ? giphyMedia.get(attribution.id) || null : localMedia.get(file) || null
      return freshScene({ ...scene, attribution, media, ...(attribution?.id && { expiresAt: project.expiresAt }), missingMedia: attribution?.id ? !media : scene.missingMedia || Boolean(file && !media) })
    }), { remember: false })
    selectScene(scenes.value.some(scene => scene.id === project.sceneId) ? project.sceneId : scenes.value[0]?.id || '')
    narrationText.value = project.narrationText || ''
    if (project.narration) {
      replaceNarration(project.narration)
      narration.value = { ...narration.value, mix: narrationMix(project.narrationMix) }
    }
    masterAudioTracks.value = (Array.isArray(project.masterAudioTracks) ? project.masterAudioTracks : []).slice(0, maxMasterAudioTracks)
      .filter(track => track?.file instanceof Blob && track.file.size > 0 && track.file.size <= maxStudioAudioBytes && (!track.sceneId || scenes.value.some(scene => scene.id === track.sceneId)))
      .map(normalizeMasterAudioTrack)
    updateRecording(project.recording, project.recordingStem)
    prompt.value = project.prompt || ''
    scriptPrompt.value = project.scriptPrompt || ''
    masterScript.value = project.masterScript || ''
    sceneScripts.value = (project.sceneScripts || []).map(cleanSceneScript)
    storyboards.value = normalizeProjectStoryboards(project.storyboards, project.storyboard)
    restoreFactoryDraft(project.factory)
    ugcDraft.value = normalizeUgcDraft(project.ugc)
    const gpt = project.gptVideo
    gptVideoPrompt.value = typeof gpt?.prompt === 'string' ? gpt.prompt.slice(0, 2000) : ''
    gptVideoFormat.value = gpt?.format === 'gif' ? 'gif' : 'mp4'
    gptVideoAspect.value = ['16:9', '9:16', '1:1'].includes(gpt?.aspectRatio) ? gpt.aspectRatio : '16:9'
    gptVideoSeconds.value = [3, 5, 8].includes(gpt?.seconds) ? gpt.seconds : 5
    if (typeof gpt?.attempt?.requestId === 'string' && /^[a-f0-9-]{36}$/i.test(gpt.attempt.requestId) &&
      Number.isFinite(gpt.attempt.submittedAt)) {
      gptVideoAttempt.value = { requestId: gpt.attempt.requestId, submittedAt: gpt.attempt.submittedAt, status: gpt.attempt.status }
    }
    scriptTarget.value = project.scriptTarget || null
    voiceReferenceId.value = project.voiceReferenceId || ''
    const restoredMode = studioGenerationMode(project.generationMode)
    generationMode.value = !openingStudio && generationModes.some(mode => mode.id === restoredMode) ? restoredMode : 'text'
    generateAudio.value = project.generateAudio !== false
    if (videoCatalog.some(model => model.id === project.videoModel)) videoModel.value = project.videoModel
    referenceModelId.value = project.referenceModelId || ''
    reference.value = project.reference ? { file: project.reference, url: URL.createObjectURL(project.reference) } : null
    referenceImages.value = (project.referenceImages || []).filter(file => file instanceof Blob)
      .map(file => ({ file, url: URL.createObjectURL(file) }))
    transitionClips.value = [0, 1].map(index => {
      const file = project.transitionClips?.[index]
      return file ? { file, url: URL.createObjectURL(file) } : null
    })
    sourceFrames.value = (project.sourceFrames || []).filter(file => file instanceof Blob)
      .map(file => ({ file, url: URL.createObjectURL(file) }))
    insertionAfter.value = project.insertionAfter || null
    if (project.componentTypes?.length) {
      componentTypes.value = [...new Set([...builtInComponentTypes, ...project.componentTypes.map(canonicalComponentType)])].slice(0, 22)
    }
    projectComponents.value = (project.components || []).map(item => {
      const attribution = giphyAttribution(item.attribution)
      const linked = attribution?.id && giphyFiles.get(attribution.id)
      const files = linked ? [linked, ...filesForComponent(item)] : filesForComponent(item)
      return normalizeComponent({ ...item, type: canonicalComponentType(item.type), files, file: files[0] || null,
        ...(attribution?.id && { attribution, linkedGiphyLoaded: Boolean(linked) }) })
    })
    const animationId = gptVideoAttempt.value?.requestId
    const savedAnimation = animationId && projectComponents.value.find(item => item.sourceClipId === animationId && item.file instanceof Blob)
    if (savedAnimation) {
      const file = savedAnimation.file
      gptVideoResult.value = { requestId: savedAnimation.sourceClipId, file, url: URL.createObjectURL(file), isGif: file.type === 'image/gif' }
    }
    promptComponentIds.value = project.promptComponentIds || []
    componentRoles.value = normalizeStudioReferenceRoles(project.componentRoles)
    masterComponentIds.value = project.masterComponentIds || []
    codeBackgroundFile.value = project.codeBackground || null
    remakeDraft.value = project.remake || null
    removedGeneratedIds.value = Array.isArray(project.removedGeneratedIds) ? project.removedGeneratedIds.filter(isVideoGenerationId).slice(-300) : []
    referenceAnalysis.value = project.referenceAnalysis || ''
    clipLibrary.value = (project.clips || []).flatMap(clip => {
      try {
        const expiresAt = linkedGiphyScene(clip) && !clip.expired ? project.expiresAt : clip.expiresAt || project.expiresAt
        return [clip.expired || expiresAt <= Date.now()
          ? { id: clip.id, number: clip.number, kind: clip.kind, title: clip.title, expiresAt, expired: true }
          : localClip({ ...clip, expiresAt, ...(linkedGiphyScene(clip) && { file: giphyFiles.get(giphyAttribution(clip.attribution).id) }) })]
      } catch { return [] }
    })
    const migrated = restorePreviouslyImportedScenes(project.expiresAt)
    selectGenerated(clipLibrary.value.find(item => item.id === project.selectedClipId) || clipLibrary.value[0] || null)
    const previousJobs = Array.isArray(project.trackedJobs) ? project.trackedJobs : [project.activeJob]
    trackedJobs.value = previousJobs.filter(job => (job?.id || job?.requestId) && !wasRemovedGeneration(job))
    return migrated
  } finally {
    if (!opened) { localMedia.forEach(closeStudioMedia); giphyMedia.forEach(closeStudioMedia) }
  }
}
function expireCurrentMedia() {
  const time = Date.now()
  const expired = scenes.value.some(scene => scene.media && scene.expiresAt && scene.expiresAt <= time)
  if (expired) {
    const previous = new Set(history.value.flatMap(list => list.map(scene => scene.media)))
    history.value = []
    replaceScenes(scenes.value.map(scene => scene.expiresAt && scene.expiresAt <= time
      ? { ...scene, media: null, missingMedia: true } : scene), { remember: false })
    const currentMedia = new Set(scenes.value.map(scene => scene.media))
    previous.forEach(media => { if (!currentMedia.has(media)) closeStudioMedia(media) })
  }
  if (clipLibrary.value.some(clip => !clip.expired && clip.expiresAt <= time)) {
    clipLibrary.value = clipLibrary.value.map(clip => {
      if (clip.expired || clip.expiresAt > time) return clip
      disposeClip(clip)
      return { id: clip.id, number: clip.number, kind: clip.kind, title: clip.title, expiresAt: clip.expiresAt, expired: true }
    })
    if (generated.value) selectGenerated(clipLibrary.value.find(clip => clip.id === generated.value.id) || null)
  }
}

function createForScene(keepScriptTarget = false) {
  appendToMaster.value = false
  if (remakeMode.value || galleryMode.value || upscaleMode.value || factoryMode.value) changeGenerationMode('text')
  if (keepScriptTarget !== true) scriptTarget.value = null
  if (!prompt.value.trim()) prompt.value = [selectedScene.value?.heading, selectedScene.value?.caption].filter(Boolean).join('. ')
  if (tab.value !== 'scenes') chooseEditorTab('ai')
  openGenerationComposer()
}

function pasteStudioMedia(event) {
  if (tab.value === 'ferramentas') return
  if (tab.value !== 'ai') return pasteMedia(event)
  pasteGenerationReference(event)
}
function pasteGenerationReference(event) {
  if (generationMode.value === 'text' || remakeMode.value || storyboardMode.value || (transitionMode.value && !sourceFrames.value.length)) return
  const images = Array.from(event.clipboardData?.files || []).filter(item => item.type.startsWith('image/'))
  if (images.length) { event.preventDefault(); chooseReferenceImages(images) }
}

watch([timeline, previewFormat, previewMode, formatId], () => { if (mounted) seek(playhead.value) }, { flush: 'post' })
watch(tab, value => {
  if (!mounted) return
  if (value !== 'scenes') { pause(); return }
  previewNewGuestProject()
  paint(playhead.value)
  nextTick(fitCompactMaster)
}, { flush: 'post' })
onMounted(async () => {
  mounted = true
  previewNewGuestProject()
  openUgcFromRoute()
  document.addEventListener('keydown', masterKeydown)
  menuAutoTimer = setTimeout(() => { if (mounted && tab.value !== 'scenes' && !composerFullscreen.value) projectsOpen.value = true }, 1500)
  if (!signedIn.value) void loadOptions()
  window.addEventListener('online', refreshVideoProjectLinks)
  if (['login', 'register'].includes(route.query.auth) && !signedIn.value) showAuth(route.query.auth)
  exportFormats.value = studioVideoExports()
  exportFormat.value = exportFormats.value[0]?.extension || ''
  expireTimer = setInterval(expireCurrentMedia, 10000)
  if (studioHeader.value && typeof ResizeObserver !== 'undefined') {
    headerObserver = new ResizeObserver(entries => {
      for (const entry of entries) {
        const height = Math.ceil(entry.target.getBoundingClientRect().height)
        if (entry.target === studioHeader.value) headerHeight.value = height
        if (entry.target === editorTabs.value) editorTabsHeight.value = height
      }
    })
    headerObserver.observe(studioHeader.value)
    if (editorTabs.value) headerObserver.observe(editorTabs.value)
  }
  await nextTick()
  paint(0)
  requestAnimationFrame(() => { if (mounted) fitCompactMaster() })
})
onBeforeUnmount(() => {
  mounted = false
  guestExample?.abort()
  document.removeEventListener('keydown', masterKeydown)
  clearTimeout(menuAutoTimer)
  window.removeEventListener('online', refreshVideoProjectLinks)
  videoProjectLinks.dispose()
  clearInterval(expireTimer)
  headerObserver?.disconnect()
  activeOperation?.abort()
  optionsRequest?.abort()
  resetProject()
})
</script>

<template>
  <q-layout @scroll="onStudioScroll" v-studio-menu-swipe="{ open: projectsOpen, onChange: value => projectsOpen = value, disabled: composerFullscreen }"
    view="hHh Lpr lFf" class="aito-ai-theme video-studio" :class="{ 'video-studio--composing': composerFullscreen }" :style="{ '--video-header-height': headerHeight + 'px', '--video-tabs-height': editorTabsHeight + 'px' }">
    <q-header class="video-studio__header" :class="{ 'video-studio__header--hidden': tab === 'scenes' && !masterHeaderVisible }"
      @focusin="masterHeaderVisible = true">
      <header ref="studioHeader" class="video-studio__bar">
        <div class="video-studio__header-start">
          <q-btn flat round icon="mdi-view-dashboard-edit-outline" :aria-label="projectsOpen ? 'Fechar menu' : 'Abrir menu'"
            :aria-expanded="projectsOpen" aria-controls="video-studio-project-drawer" @click="projectsOpen = !projectsOpen" />
          <router-link to="/links" class="video-studio__brand" aria-label="Site AitoSoftwares"><img src="/ia.gif" width="37" height="37" alt="" /> <strong>AitoIA</strong></router-link>
        </div>
        <div class="video-studio__mode"><AitoIAModeSwitch mode="video" :busy="guarded" /></div>
        <div class="video-studio__account">
          <AitoGenerationIndicator ref="generationIndicator" :state="wallet" :projects="projects" :active-project="activeId"
            :project-busy="!mayEdit || Boolean(busy)" :can-create="!atLimit" :save-to-project="saveHistoryClip" />
          <button v-if="signedIn" class="video-studio__balance" type="button" :aria-label="adminMode ? 'Abrir saldo da plataforma' : 'Abrir carteira AitoTokens'" :disabled="guarded" @click="showWallet"><img src="/aitotokens.svg" width="26" height="26" alt="" /><span>{{ status ? `${aitoTokens(status.approximateTokens)} AitoTokens` : 'AitoTokens' }}</span><q-icon :name="adminMode ? 'mdi-shield-account-outline' : 'mdi-plus'" size="16px" /></button>
          <template v-else-if="!testerMode"><button class="video-studio__login" type="button" @click="showAuth('login')">Entrar</button><button class="video-studio__primary" type="button" @click="showAuth()">Criar conta</button></template>
        </div>
      </header>
    </q-header>
    <q-drawer v-model="projectsOpen" :dark="isDark" bordered :breakpoint="900" :width="306" no-swipe-open no-swipe-close no-swipe-backdrop class="video-studio__drawer">
      <aside id="video-studio-project-drawer" class="video-studio__drawer-content" aria-labelledby="video-studio-drawer-title" :inert="!projectsOpen">
        <header class="video-studio__drawer-heading">
          <h2 id="video-studio-drawer-title">VideoStudio</h2>
          <q-btn flat round dense icon="mdi-close" aria-label="Fechar menu" @click="projectsOpen = false" />
        </header>
        <div class="studio-drawer-scroll">
        <div class="video-studio__drawer-section">
          <q-input v-if="signedIn && activeId" v-model="title" :dark="isDark" outlined dense label="Nome do projeto" maxlength="80" :disable="!mayEdit" />
          <AitoStudioProjectPicker v-if="signedIn || !testerMode" drawer colored studio="video" :signed-in="signedIn" :projects="projects"
            :active-id="activeId" :loading="projectLoading" :storage-error="storageError" :cloud-state="cloudState" :disabled="!mayEdit || Boolean(busy)"
            :highlight-export="nearingExpiry" :missing-media="missingArchiveItems"
            @create="chooseProject()" @open="chooseProject" @remove="deleteProject" @renew="renewProject"
            @login="showAuth('login')" @import="importArchive" @export="archiveProject" />
        </div>
        <AitoStudioComponentMenu v-model="componentTypeName" class="video-studio__drawer-section"
          :types="menuComponentTypes" :icons="componentIcons" :dark="isDark" :disabled="!mayEdit" @open="openComponents" @add="addComponentType">
          <template #heading><h3>Componentes</h3></template>
        </AitoStudioComponentMenu>
        </div>
        <footer class="video-studio__drawer-footer">
          <q-btn v-if="signedIn" flat no-caps align="left" :icon="adminMode ? 'mdi-shield-account-outline' : 'mdi-account-circle-outline'" :label="adminMode ? 'Aito Admin' : 'Minha conta'"
            :to="adminMode ? '/admin' : '/app'" :disable="guarded" />
          <q-btn v-else flat no-caps align="left" icon="mdi-account-circle-outline" label="Meu perfil" @click="showAuth('login')" />
          <AitoAboutLink help-path="/ajuda/video" />
          <AitoIAThemeToggle />
        </footer>
      </aside>
    </q-drawer>
    <q-page-container>
    <main class="video-studio__main" :class="{ 'video-studio__main--master': tab === 'scenes', 'video-studio__main--immersive': tab === 'scenes' && !masterHeaderVisible }" @paste="pasteStudioMedia">
      <div class="video-studio__intro">
        <div class="video-studio__project-heading">
          <div class="video-studio__project-name">
            <q-btn flat round dense class="video-studio__color-button" aria-label="Escolher cor do projeto"
              :disable="!mayEdit" :aria-expanded="projectColorOpen" @click="projectColorOpen = true">
              <span class="video-studio__color-dot" :style="{ backgroundColor: projectColor }" aria-hidden="true" />
            </q-btn>
            <h1>{{ projectTitle }}</h1>
          </div>
          <p v-if="testerMode">Estúdio de testes • Área administrativa</p>
        </div>
        <q-btn no-caps outline icon="mdi-view-dashboard-edit-outline" label="Storyboard" :aria-pressed="tab === 'storyboard'" :disable="!mayEdit" @click="selectEditorTab('storyboard')" />
      </div>
      <p v-if="route.query.maintenance === 'chat'" class="video-studio__notice" role="status"><img src="/ia.gif" width="30" height="30" alt="" /> O Chat AitoIA está em manutenção. Desculpe o transtorno. Estamos trazendo novas funcionalidades.</p>
      <p v-if="videoInMaintenance && tab === 'ai' && !gptVideoMode" class="video-studio__notice" role="status">
        <q-icon name="mdi-information-outline" size="20px" /> A geração de vídeo com IA está em manutenção. Você pode continuar na aba Vídeo por código.
      </p>
      <p v-if="tab !== 'scenes' && !signedIn && !testerMode && !promotionDismissed" class="video-studio__notice"><q-icon name="mdi-gift-outline" size="20px" /> Ganhe 25.000 AitoTokens com Google e mais 25.000 na primeira recarga confirmada. <q-btn flat round dense icon="mdi-close" aria-label="Fechar aviso" class="video-studio__notice-close" @click="promotionDismissed = true" /></p>
      <p v-if="blockedExit" role="status" class="video-studio__notice"><q-icon name="mdi-progress-clock" size="20px" /> Aguarde a conclusão do trabalho antes de sair do estúdio.<q-btn flat round dense icon="mdi-close" aria-label="Fechar aviso" class="video-studio__notice-close" @click="blockedExit = false" /></p>
      <p v-else-if="notice" role="status" class="video-studio__notice"><q-icon name="mdi-check-circle-outline" size="20px" /> <span>{{ notice }}</span><q-btn flat round dense icon="mdi-close" aria-label="Fechar aviso" class="video-studio__notice-close" @click="notice = ''" /></p>

      <div v-if="draft" class="video-studio__notice video-studio__draft">
        <q-icon name="mdi-message-arrow-right-outline" size="22px" />
        <strong>{{ draft.purpose === 'save-clip' || draft.generated ? 'Clipe do chat' : 'Rascunho do chat' }}</strong>
        <button type="button" class="video-studio__secondary" :disabled="!draftReady" @click="applyDraft()">Usar neste projeto</button>
        <button type="button" class="video-studio__primary" :disabled="!draftReady || atLimit" @click="applyDraft(true)">Criar projeto</button>
      </div>

      <div ref="workspace" class="video-studio__grid" :class="{ 'video-studio__grid--generate': exploreVisible, 'video-studio__grid--references': referenceGalleriesVisible, 'video-studio__grid--code': tab === 'code' && testerMode, 'video-studio__grid--storyboard': tab === 'storyboard', 'video-studio__grid--voice': tab === 'voice', 'video-studio__grid--master': tab === 'scenes' }">
        <nav ref="editorTabs" class="video-studio__tabs" :class="`video-studio__tabs--${primaryTab}`" aria-label="Ferramentas do editor">
          <q-tabs class="video-studio__main-tabs" :model-value="primaryTab" :dark="isDark" dense no-caps align="left" mobile-arrows outside-arrows indicator-color="transparent"
            @update:model-value="selectEditorTab">
            <q-tab v-for="item in tabs.filter(option => option.id !== 'storyboard')" :key="item.id" :name="item.id" :icon="item.icon" :label="item.label" :disable="!mayEdit" @click="item.id === primaryTab && composerOpen && selectEditorTab(item.id)" />
          </q-tabs>
          <q-btn no-caps unelevated icon="mdi-movie-open-plus-outline" label="Criar Vídeo com I.A" class="video-studio__create-video-tab" :disable="!mayEdit" @click="openCreateVideo" />
        </nav>

        <AitoStudioTools v-if="toolsVisited" v-show="tab === 'ferramentas'" :key="accountId + ':' + activeId"
          studio="video" :active="tab === 'ferramentas'" :dark="isDark" :section="toolsSection"
          :access="wallet.access" :signed-in="signedIn" :admin-mode="adminMode" :account-id="accountId" :wallet-id="adminMode ? 'platform' : walletId"
          :sources="stickerProjectSources" :sticker-source="stickerSource" :audio-sources="audioProjectSources" :save-audio="saveExtractedSound"
          :audio-disabled="Boolean(busy) || projectLoading" :scene-disabled="!mayEdit || Boolean(busy) || projectLoading || !activeId" @login="showAuth('login')" @wallet="showWallet"
          @balance="wallet.refreshStatus({ silent: true })" @busy="toolsBusy = $event"
          @edit-reel="openReelCutter" @scene="addStickerScene" @reference="useStickerReference">
          <template #adjust>
            <div class="video-studio__reel-picker">
              <p class="video-studio__reel-hint">Reenquadre os frames do vídeo sem alterar a duração.</p>
              <input ref="cropInput" type="file" :accept="videoReferenceAccept" hidden @change="fileFrom($event, file => openFrameAdjust(file))" />
              <q-btn outline no-caps icon="mdi-crop" label="Escolher vídeo para ajustar" :disable="Boolean(busy)" @click="signedIn ? cropInput?.click() : showAuth('login')" />
              <q-btn outline no-caps icon="mdi-filmstrip" label="Escolher cena do projeto" :disable="Boolean(busy)" @click="signedIn ? cropSourcesOpen = true : showAuth('login')" />
            </div>
          </template>
          <template #crop>
            <div class="video-studio__reel-picker">
              <p class="video-studio__reel-hint">Selecione um vídeo e salve os trechos como novas cenas no projeto.</p>
              <div class="video-studio__reel-actions">
                <q-btn outline no-caps icon="mdi-folder-open-outline" label="Escolher arquivo MP4"
                  @click="signedIn ? savedReelInput?.click() : showAuth('login')" />
                <q-btn outline no-caps icon="mdi-filmstrip" label="Escolher cena do projeto"
                  @click="signedIn ? cutSourcesOpen = true : showAuth('login')" />
              </div>
            </div>
          </template>
        </AitoStudioTools>

        <section v-if="tab === 'scenes'" class="video-studio__master-overview" aria-label="Montagem do Vídeo Master">
          <button type="button" class="master-bar__toggle" :aria-expanded="masterOverviewOpen" aria-controls="video-master-overview-content"
            aria-label="Ferramentas de montagem" @click="masterOverviewOpen = !masterOverviewOpen">
            <q-icon name="mdi-filmstrip" /><span>{{ scenes.length }} {{ scenes.length === 1 ? 'cena' : 'cenas' }}</span>
            <q-icon :name="masterOverviewOpen ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="16px" />
          </button>
          <input ref="importInput" type="file" accept="video/*,image/png,image/jpeg,image/webp,image/avif,image/gif" hidden @change="fileFrom($event, importClip)" />
          <div v-show="masterOverviewOpen" id="video-master-overview-content" class="master-bar__buttons" role="group" aria-label="Mídia e componentes">
            <button type="button" :disabled="!mayEdit || Boolean(busy)" @click="pause(); openComponents('Cenas')" aria-label="Componentes de cena">
              <q-icon name="mdi-folder-multiple-outline" /><span>Componentes</span><q-tooltip>Adicionar cena do projeto</q-tooltip>
            </button>
            <button type="button" :disabled="!mayEdit || Boolean(busy)" @click="importInput?.click()" aria-label="Importar vídeo ou imagem">
              <q-icon name="mdi-upload-outline" /><span>Importar</span><q-tooltip>Importar vídeo ou imagem</q-tooltip>
            </button>
            <button type="button" @click="pause(); projectScenesOpen = true" aria-label="Cenas do projeto">
              <q-icon name="mdi-movie-open-play-outline" /><span>Cenas do projeto</span><q-tooltip>Cenas do projeto ({{ clipLibrary.length }})</q-tooltip>
            </button>
          </div>
          <button type="button" aria-label="Composição e exportação" @click="showMasterSettings">
            <q-icon name="mdi-tune-variant" /><span>{{ previewFormat.label }}</span><q-tooltip>Composição e exportação</q-tooltip>
          </button>
          <button class="master-bar__export" type="button" :disabled="!canRecord || !mayEdit || Boolean(busy) || !timeline.duration" @click="exportMaster">
            <q-icon name="mdi-export-variant" /> {{ busy === 'render' ? 'Exportando…' : 'Exportar' }}
          </button>
        </section>

        <Teleport :to="auxiliaryTarget || 'body'" :disabled="!auxiliaryComposerActive || !auxiliaryTarget" v-if="tab === 'ai' && galleryMode">
        <AitoVideoReferencesGallery
          @explore="changeGenerationMode('text'); modelListOpen = true" />
        </Teleport>

        <Teleport :to="auxiliaryTarget || 'body'" :disabled="!auxiliaryComposerActive || !auxiliaryTarget" v-if="tab === 'ai' && factoryMode">
        <section class="video-studio__panel video-studio__section video-studio__factory" aria-label="Aito Conteúdo explicativo">
          <div class="video-studio__scene-heading video-studio__factory-intro">
            <h2><q-icon name="mdi-movie-open-star-outline" size="24px" /> Conteúdo explicativo Aito</h2>
            <span class="video-studio__factory-badge"><q-icon name="mdi-auto-fix" size="16px" /> Fluxo automático</span>
            <q-btn outline no-caps icon="mdi-view-grid-outline" label="Ver todos os modelos" @click="openModelGallery('content-factory')" />
          </div>
          <label>Tema, storytelling ou copy<textarea v-model="factoryTopic" rows="3" maxlength="2000" placeholder="Ex.: explique como nosso serviço resolve um problema do cliente, com um gancho inicial e uma chamada para ação." :disabled="Boolean(busy)" /></label>
          <label>Estilo narrativo<select v-model="factoryStyle" :disabled="Boolean(busy)"><option v-for="style in factoryStyles" :key="style">{{ style }}</option></select></label>
          <label v-if="models.length">Modelo de roteiro
            <select v-model="planningModelId" :disabled="Boolean(busy) || factorySent">
              <option value="">Automático</option>
              <option v-for="model in models" :key="model.id" :value="model.id">{{ model.label }}</option>
            </select>
          </label>
          <q-checkbox v-model="factoryAudio" :disable="Boolean(busy)" :label="`Gerar com áudio? ${factoryAudio ? 'Sim' : 'Não'}`" />
          <AitoFactoryReferences v-model="factoryReferenceId" :disabled="Boolean(busy)" />
          <div class="video-studio__reel-actions">
            <q-btn no-caps outline icon="mdi-script-text-outline" :label="factoryRows.length ? 'Refazer roteiro com IA' : 'Preparar roteiro com IA'" :loading="busy === 'factory-plan'" :disable="!factoryTopic.trim() || Boolean(busy) || factorySent || !mayEdit" @click="planFactory" />
            <q-btn no-caps outline icon="mdi-calculator" label="Consultar preço das 3 cenas" :loading="busy === 'factory-quote'" :disable="!factoryReady || !factoryChoice || Boolean(busy) || factorySent || videoInMaintenance || !mayEdit" @click="quoteFactory" />
          </div>
          <div v-for="(row, index) in factoryRows" :key="row.id" class="video-studio__analysis">
            <h3>Cena {{ index + 1 }} · 5 s</h3>
            <label>Título<input :value="row.title" maxlength="100" :disabled="Boolean(busy) || factorySent" @input="updateFactoryScene(row.id, 'title', $event.target.value)" /></label>
            <label>Descrição<textarea :value="row.prompt" rows="3" maxlength="4000" :disabled="Boolean(busy) || factorySent" @input="updateFactoryScene(row.id, 'prompt', $event.target.value)" /></label>
            <label>Narração e legenda<input :value="row.narration" maxlength="140" :disabled="Boolean(busy) || factorySent" @input="updateFactoryScene(row.id, 'narration', $event.target.value)" /></label>
            <strong v-if="factoryQuotes[index]">{{ tokenCost(factoryQuotes[index].billedUsdCents) }}</strong>
          </div>
          <div v-if="factoryTotal !== null" class="video-studio__scene-heading">
            <strong>Total máximo: {{ tokenCost(factoryTotal) }}</strong>
            <q-btn unelevated no-caps color="teal-8" icon="mdi-movie-open-play-outline" label="Confirmar e gerar" :disable="Boolean(busy) || factorySent || videoInMaintenance || !mayEdit" @click="generateFactory" />
          </div>
          <p v-if="factorySent" class="video-studio__hint">Acompanhe as cenas na fila e no Vídeo Master. Para regenerar individualmente, use o roteiro do projeto.</p>
          <p v-if="!factoryChoices.length" class="video-studio__hint">A renderização automática está temporariamente indisponível. <button type="button" class="video-studio__secondary" :disabled="optionsLoading" @click="loadOptions">Atualizar catálogo</button></p>
        </section>
        </Teleport>

        <section v-if="exploreVisible" class="video-studio__catalog" aria-label="Explorar modelos de vídeo">
          <section v-if="studioIntroVideos.length" class="video-studio__examples" aria-label="Vídeos de exemplo do Estúdio">
            <AitoStudioIntroVideo v-for="variant in studioIntroVideos" :key="variant" :variant="variant"
              @unavailable="unavailableIntroVideos.push($event)" />
          </section>
          <div class="video-studio__catalog-shell">
            <q-expansion-item v-model="modelListOpen" class="video-studio__catalog-models" icon="mdi-movie-open-outline" label="Modelos de vídeo" :caption="explorationModelCaption">
              <div class="video-studio__catalog-browse"><button class="video-studio__secondary" type="button" @click="openModelGallery()">
                <q-icon name="mdi-view-grid-outline" size="18px" /> Ver todos os modelos
              </button></div>
              <AitoVideoModelCarousel v-if="modelCards.length" :cards="modelCards" :selected-id="gptVideoMode ? gptVideoModel.id : videoModel" :active="modelListOpen"
                :disabled="!options || !mayEdit || Boolean(busy)" @select="useExplorationModel" />
              <p v-else-if="optionsError && !optionsLoading" class="video-studio__catalog-empty" role="status">{{ optionsError }}</p>
              <p v-else class="video-studio__catalog-empty" role="status"><q-spinner-ball size="24px" aria-hidden="true" /> Carregando modelos de vídeo…</p>
            </q-expansion-item>
            <button class="video-studio__icon video-studio__catalog-refresh" type="button" title="Atualizar catálogo de vídeos" aria-label="Atualizar catálogo de vídeos" :disabled="optionsLoading || !mayEdit" @click="loadOptions">
              <q-spinner v-if="optionsLoading" size="19px" /><q-icon v-else name="mdi-refresh" size="21px" />
            </button>
          </div>
          <div v-if="cartoonMode" class="video-studio__cartoon-info">
            <article v-for="model in upcomingVideoModels" :key="model.id"><img :src="model.cover" alt="Ilustração de referência" loading="lazy" /><div><strong>{{ model.name }}</strong><small>Em breve</small><p>{{ model.description }}</p></div></article>
          </div>
        </section>

        <AitoStudioVideoRemake :project-title="projectTitle" v-show="tab === 'ai' && remakeMode" ref="remakeEditor" class="video-studio__remake-host" :key="`${accountId || ''}:${activeId || ''}:${remakeRevision}`"
          :active="tab === 'ai' && remakeMode" v-model:composer-open="composerOpen" v-model:composer-fullscreen="composerFullscreen"
          :tools="studioTools" :active-tool="activeTool" :tools-disabled="!mayEdit" @select-tool="selectStudioTool"
          @browse-models="scene => openModelGallery('remake', scene)"
          :project-scope="accountId && activeId ? `${accountId}:${activeId}` : ''"
          :project-expires-at="activeProject?.expiresAt"
          :draft="remakeDraft" @draft="remakeDraft = $event"
          :references="remakeReferences" :models="remakeCatalogModels" :tokens-per-usd="modelTokensPerUsd" :wallet-id="walletId" :blocked="Boolean(busy) || projectLoading"
          :allow-credits="useCredits" :access="wallet.access" :save-result="saveRemakeResult"
          :export-results="downloadRemakes" :export-progress="progress"
          @busy="remakeBusy = $event; if (!$event) blockedExit = false"
          @recover="generationMode = 'remake'; tab = 'ai'" @open-components-menu="projectsOpen = true"
          @balance="wallet.refreshStatus({ silent: true })" @wallet="showWallet" @login="showAuth('login')" @append="appendRemakes" @component="saveClipComponent">
          <template #components>
            <AitoStudioComponentMenu v-model="componentTypeName" :types="menuComponentTypes" :icons="componentIcons" :dark="isDark"
              :disabled="!mayEdit" @open="openComponents" @add="addComponentType" />
          </template>
          <template #navigation><AitoStudioToolRail :items="studioTools" :active="activeTool" :disabled="!mayEdit" @select="selectFullscreenStudioTool" /></template>
          <template #shortcuts><AitoStudioFooterShortcuts :disabled="!mayEdit" @history="openGenerationHistory" @master="showMasterPreview" @storyboard="selectEditorTab('storyboard')" @voice="selectEditorTab('voice')" /></template>
        </AitoStudioVideoRemake>

        <AitoVideoStoryboard v-if="storyboardMode" class="video-studio__storyboard" :key="`storyboard:${accountId || 'guest'}:${activeId || ''}:${storyboards.activeId}`"
          v-model="storyboardDraft" :components="projectComponents" :signed-in="signedIn" :admin-mode="adminMode"
          :account-id="accountId" :project-id="activeId" :wallet-id="walletId" :models="models"
          :tokens-per-usd="status?.aitoTokensPerUsd || options?.aitoTokensPerUsd" :storage-error="storageError"
          :access="wallet.access" :run="run" :allow-credits="useCredits" :persist="saveProject"
          :save-component="saveStoryboardComponent" :blocked="!mayEdit" :busy="busy"
          @login="showAuth('login')" @balance="wallet.refreshStatus({ silent: true })"
          @use-video="useStoryboardForVideo" @master="useStoryboardOnMaster">
          <template #project>
            <div class="storyboard-picker">
              <q-select dense outlined :dark="isDark" label="Storyboard do projeto" :model-value="storyboards.activeId" :options="storyboards.boards"
                option-value="id" option-label="title" emit-value map-options :disable="!mayEdit || Boolean(busy) || Boolean(storyboardDraft.pending)" @update:model-value="chooseStoryboard" />
              <q-btn outline no-caps icon="mdi-plus" label="Novo storyboard" :disable="!mayEdit || Boolean(busy) || Boolean(storyboardDraft.pending)" @click="addStoryboard" />
            </div>
          </template>
          <template #components>
            <AitoStudioComponentsPanel :groups="toolComponentGroups" label="Projeto" :title="projectTitle" :dark="isDark" dark-banner allow-downloads
              :signed-in="signedIn" :disabled="!mayEdit || Boolean(busy)" @login="showAuth('login')"
              @create="toolCreateComponent" @open="openComponents" @edit="toolEditComponent" @remove="toolRemoveComponent" @use="toolUseComponent" @download="downloadComponent">
              <template #actions>
                <q-form v-if="signedIn" class="row items-center q-gutter-sm" @submit.prevent="addComponentType">
                  <q-input v-model.trim="componentTypeName" :dark="isDark" outlined dense label="Novo tipo de componente" maxlength="32" :disable="!mayEdit || Boolean(busy)" />
                  <q-btn outline no-caps type="submit" icon="mdi-plus" label="Criar tipo" :disable="!mayEdit || Boolean(busy) || !componentTypeName" />
                </q-form>
              </template>
            </AitoStudioComponentsPanel>
          </template>
        </AitoVideoStoryboard>

        <Teleport :to="auxiliaryTarget || 'body'" :disabled="!auxiliaryComposerActive || !auxiliaryTarget" v-if="tab === 'ai' && upscaleMode">
        <AitoVideoUpscale :key="`${accountId || 'guest'}:${activeId || ''}`" ref="upscaleEditor" :clips="clipLibrary" :components="projectComponents" :access="wallet.access"
          :models="sortVideoModelsByPrice(options?.upscaleModels || [], modelTokensPerUsd)" :wallet-id="walletId" :aito-tokens-per-usd="modelTokensPerUsd" :fullscreen="composerFullscreen"
          :submit="submitUpscale" :allow-credits="useCredits" :signed-in="signedIn" :disabled="!mayEdit || Boolean(busy)"
          @login="showAuth('login')" @busy="remakeBusy = $event; if (!$event) blockedExit = false" @browse-models="openModelGallery('upscale')" />
        </Teleport>
        <Teleport :to="auxiliaryTarget || 'body'" :disabled="tab !== 'code' || !auxiliaryComposerActive || !auxiliaryTarget">
        <section v-if="(tab === 'scenes' && selectedScene && (mobileSceneEditor || sceneEditorOpen)) || tab === 'voice' || tab === 'code'" class="video-studio__panel video-studio__editor" :class="{ 'video-studio__editor--portal': tab === 'scenes' && mobileSceneEditor }" aria-label="Editor do projeto">
          <div v-if="codeControlsOpened" v-show="tab === 'code'" class="video-studio__section">
            <AitoStudioCodeRender :format-id="format.id" @update:format-id="formatId = $event" :busy="busy" :disabled="!mayEdit"
              :can-improve="Boolean(wallet.currentModel.value)" :suggestion="codeSuggestion" @render="renderCodeScene"
              :background-asset="codeBackgroundFile" :artwork-components="artworkComponents"
              @update:background-asset="codeBackgroundFile = $event" @generate-artwork="openCodeArtwork"
              @download-source="scene => renderCodeScene(scene, true)" @improve="improveCodeScene" />
          </div>

          <component v-if="tab === 'scenes' && selectedScene" :is="mobileSceneEditor ? QDialog : 'div'"
            v-bind="mobileSceneEditor ? { modelValue: sceneEditorOpen, maximized: true, class: 'video-studio__scene-edit-modal', 'aria-labelledby': 'master-scene-editor-title' } : {}"
            @update:model-value="sceneEditorOpen = $event">
          <div ref="sceneEditor" id="master-scene-editor" class="video-studio__section video-studio__scene-edit" tabindex="-1" @paste.stop="pasteMedia">
              <header class="video-studio__scene-edit-heading">
                <h2 id="master-scene-editor-title" class="video-studio__scene-edit-title"><img v-if="selectedScene.media?.poster || (selectedScene.media && !selectedScene.media.isVideo)" :src="selectedScene.media.poster || selectedScene.media.url" alt="" /><span>Editar cena {{ scenes.findIndex(scene => scene.id === sceneId) + 1 }}<small v-if="selectedScene.heading">{{ selectedScene.heading }}</small></span></h2>
                <q-btn flat round dense icon="mdi-close" aria-label="Fechar edição da cena" @click="sceneEditorOpen = false" />
              </header>
              <input ref="imageInput" type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif,video/*" hidden @change="fileFrom($event, attach)" />
              <button class="video-studio__drop" type="button" :disabled="!mayEdit" @dragover.prevent @drop.prevent="attach($event.dataTransfer.files[0])" @click="imageInput?.click()"><q-icon name="mdi-image-plus-outline" size="24px" /><span><strong>{{ selectedScene.fileStem || selectedScene.media?.file.name || 'Adicionar imagem ou vídeo' }}</strong><small>{{ busy === 'media' ? 'Abrindo arquivo…' : 'Clique, arraste ou cole uma imagem.' }}</small></span></button>
              <label v-if="selectedScene.media">Nome do arquivo da cena<input :key="selectedScene.id" :value="selectedScene.fileStem || sceneFileStem(selectedScene.media.file.name)" maxlength="110" :disabled="!mayEdit || Boolean(busy)" @change="renameSceneFile($event.target)" @keydown.enter.prevent="$event.target.blur()" /></label>
              <p v-if="selectedScene.attribution" class="video-studio__hint">Fonte: <a :href="selectedScene.attribution.href" target="_blank" rel="noopener noreferrer">GIPHY · {{ selectedScene.attribution.creator }} <q-icon name="mdi-arrow-top-right" aria-hidden="true" /></a><template v-if="selectedScene.attribution.id && selectedScene.missingMedia"> · Mídia indisponível na origem. Reabra o projeto para consultar novamente ou substitua o arquivo.</template></p>
              <div class="video-studio__actions">
                <button class="video-studio__secondary" type="button" :disabled="!mayEdit" @click="createForScene"><q-icon name="mdi-creation-outline" size="18px" /> Gerar vídeo com IA</button>
                <button v-if="selectedScene.media" class="video-studio__secondary" type="button" :disabled="!mayEdit" @click="removeMedia"><q-icon name="mdi-close" size="18px" /> Remover mídia</button>
                <button v-if="selectedScene.media?.isVideo && selectedScene.media.file.type === 'video/mp4'" class="video-studio__secondary" type="button" :disabled="!mayEdit" @click="useSceneReference"><q-icon name="mdi-movie-open-edit-outline" size="18px" /> Editar vídeo com IA</button>
                <button v-if="selectedScene.media?.isVideo && !unavailableScene(selectedScene)" class="video-studio__secondary" type="button" :disabled="!mayEdit || Boolean(busy)" @click="openFrameAdjust(selectedScene.media.file, selectedScene.id)"><q-icon name="mdi-crop" size="18px" /> Ajustar cena</button>
              </div>
              <div class="video-studio__fields">
                <label>Título na cena<input :value="selectedScene.heading" maxlength="110" placeholder="Ex. Tudo em um só lugar" :disabled="!mayEdit" @input="editScene({ heading: $event.target.value })" /></label>
                <label v-if="!selectedScene.media?.isVideo">Duração (s)<input :value="selectedScene.duration" type="number" min="1" max="30" :disabled="!mayEdit" @change="editScene({ cut: false, duration: sceneSeconds($event.target.value) }); $event.target.value = sceneSeconds($event.target.value)" /></label>
              </div>
              <div v-if="selectedScene.media?.isVideo" class="video-studio__fields video-studio__fields--equal">
                <label>Corte inicial (s)<input :value="(selectedScene.offset || 0).toFixed(2)" type="number" min="0" :max="selectedScene.media.element.duration" step=".1" :disabled="!mayEdit" @change="updateCut('start', $event.target.value)" /></label>
                <label>Corte final (s)<input :value="((selectedScene.offset || 0) + cutDuration(selectedScene)).toFixed(2)" type="number" min="0" :max="selectedScene.media.element.duration" step=".1" :disabled="!mayEdit" @change="updateCut('end', $event.target.value)" /></label>
              </div>
              <div v-if="selectedScene.media?.isVideo" class="video-studio__scene-volume">
                <label>Volume da cena · {{ Math.round(normalizeSceneVolume(selectedScene.volume) * 100) }}%<input type="range" min="0" max="1" step=".05" :value="normalizeSceneVolume(selectedScene.volume)" :disabled="!mayEdit || Boolean(busy)" @change="editScene({ volume: Number($event.target.value) })" /></label>
                <q-btn flat no-caps :icon="selectedScene.muted ? 'mdi-volume-off' : 'mdi-volume-high'" :label="selectedScene.muted ? 'Ativar áudio' : 'Silenciar'" :disable="!mayEdit || Boolean(busy)" @click="editScene({ muted: !selectedScene.muted })" />
              </div>
              <label>Legenda<textarea :value="selectedScene.caption" rows="2" maxlength="180" placeholder="Complemento opcional" :disabled="!mayEdit" @input="editScene({ caption: $event.target.value })" /></label>
              <div class="video-studio__scene-actions">
                <button class="video-studio__secondary" type="button" :disabled="!mayEdit || !maySplit" @click="splitAtPlayhead"><q-icon name="mdi-content-cut" size="17px" /> Dividir no marcador</button>
                <button class="video-studio__secondary" type="button" :disabled="!mayEdit || scenes.length >= maxStudioScenes" @click="duplicateScene"><q-icon name="mdi-content-copy" size="17px" /> Duplicar</button>
                <span class="video-studio__spacer" />
                <button class="video-studio__icon" type="button" aria-label="Mover cena para trás" :disabled="!mayEdit || scenes[0].id === sceneId" @click="moveScene(-1)"><q-icon name="mdi-chevron-left" size="22px" /></button>
                <button class="video-studio__icon" type="button" aria-label="Mover cena para frente" :disabled="!mayEdit || scenes.at(-1).id === sceneId" @click="moveScene(1)"><q-icon name="mdi-chevron-right" size="22px" /></button>
                <button v-if="selectedScene.media && !unavailableScene(selectedScene)" class="video-studio__icon" type="button" aria-label="Baixar cena"
                  :disabled="!mayEdit || Boolean(busy)" @click="downloadSelectedScene"><q-icon name="mdi-download-outline" size="20px" /><q-tooltip>Baixar cena</q-tooltip></button>
                <button class="video-studio__icon" type="button" aria-label="Remover cena do vídeo master" :disabled="!mayEdit" @click="deleteScene"><q-icon name="mdi-delete-outline" size="20px" /></button>
              </div>
              <div class="video-studio__actions">
                <button class="video-studio__secondary" type="button" :disabled="!selectedScene.media?.isVideo || Boolean(busy)" @click="buildContinuity"><q-icon name="mdi-movie-open-outline" size="18px" /> Gerar próxima cena</button>
                <button class="video-studio__secondary" type="button" :disabled="!transitionReady(selectedScene, nextScene) || Boolean(busy) || transitionInQueue(selectedScene.id, nextScene?.id) || scenes.length >= maxStudioScenes" @click="openTimelineTransition(scenes.indexOf(selectedScene))"><q-icon name="mdi-transition" size="18px" /> Gerar transição</button>
                <span v-if="!transitionReady(selectedScene, nextScene)" class="video-studio__hint">Adicione mídia nas duas cenas para criar a transição.</span>
              </div>
            <q-btn outline no-caps class="video-studio__script-btn" icon="mdi-script-text-outline" label="Abrir roteiro do projeto"
              :disable="!mayEdit || Boolean(busy)" @click="openProjectScript" />
          </div>
          </component>

          <div v-else-if="tab === 'voice'" class="video-studio__section">
            <header class="video-studio__scene-heading"><h2>Vozes e Locução</h2></header>
            <div class="video-studio__voice-providers" role="group" aria-label="Provedor de áudio">
              <q-btn unelevated no-caps icon="mdi-waveform" label="ElevenLabs" :aria-pressed="voiceProvider === 'elevenlabs'" :disable="guarded" @click="voiceProvider = 'elevenlabs'" />
              <q-btn unelevated no-caps :aria-pressed="voiceProvider === 'openai'" :disable="guarded" @click="voiceProvider = 'openai'">
                <span class="video-studio__openai-mark" aria-hidden="true" /> OpenAI
              </q-btn>
            </div>
            <section v-show="voiceProvider === 'elevenlabs'" class="video-studio__section" aria-label="ElevenLabs">
              <AitoElevenLabsAudio v-if="signedIn" ref="elevenLabsAudio" :access="wallet.access" :wallet-id="walletId" :account-id="accountId" :project-id="activeId"
                :tokens-per-usd="modelTokensPerUsd" :dark="isDark" :allow-credits="useCredits" :save-audio="saveStudioAudio" :disabled="!mayEdit || Boolean(busy)"
                @busy="remakeBusy = $event; if (!$event) blockedExit = false" @balance="wallet.refreshStatus({ silent: true })"
                @wallet="showWallet" @use-audio="useClonedNarration" />
              <div v-else class="video-studio__audio-login">
                <p>Gere locuções e efeitos sonoros. Entre para salvar seus áudios no projeto.</p>
                <q-btn outline no-caps icon="mdi-login" label="Entrar" @click="showAuth('login')" />
              </div>
            </section>
            <section v-show="voiceProvider === 'openai'" class="video-studio__section" aria-label="OpenAI">
            <div class="video-studio__scene-heading"><h2><q-icon name="mdi-microphone-outline" /> Locução</h2><button v-if="signedIn" class="video-studio__icon" type="button" aria-label="Atualizar catálogo de vozes" :disabled="optionsLoading || !mayEdit" @click="loadOptions"><q-icon name="mdi-refresh" size="21px" /></button></div>
            <label>Texto da locução<textarea v-model="narrationText" rows="5" :maxlength="maxNarration" placeholder="Digite o texto que será narrado…" :disabled="!mayEdit" /></label>
            <div v-if="voiceGroups.length" class="video-studio__voice-options" aria-label="Vozes OpenAI">
              <fieldset v-for="group in voiceGroups" :key="group.speed" class="video-studio__voice-group">
                <legend>Locução {{ group.label.toLowerCase() }}</legend>
                <div class="video-studio__voices">
                  <button v-for="(item, index) in group.voices" :key="item.id" type="button"
                    :style="{ '--voice-hue': [162, 195, 266, 41, 325][index % 5] }"
                    :aria-label="item.label" :aria-pressed="voice === item.id" :disabled="!mayEdit" @click="voice = item.id">
                    <span class="video-studio__voice-dot" aria-hidden="true" />{{ item.label.split(' · ')[0] }}
                  </button>
                </div>
              </fieldset>
            </div>
            <p v-else class="video-studio__hint">{{ optionsLoading ? 'Carregando vozes…' : optionsError || 'A geração de locução está temporariamente indisponível.' }}</p>
            <div class="video-studio__actions">
              <button v-if="!signedIn" class="video-studio__primary" type="button" @click="showAuth()">Criar conta para usar IA</button>
              <button v-else class="video-studio__primary" type="button" :disabled="!mayEdit || !voice || !narrationText.trim()" @click="makeVoice"><q-spinner v-if="busy === 'voice'" size="19px" /><q-icon v-else name="mdi-waveform" size="19px" /> {{ busy === 'voice' ? 'Gerando…' : 'Gerar locução' }}<span v-if="voiceCost"> · {{ voiceCost }}</span></button>
              <button v-if="selectedVoice?.previewAvailable && !voicePreview" class="video-studio__secondary" type="button" :disabled="Boolean(busy)" @click="makeVoicePreview"><q-spinner v-if="busy === 'sample'" size="18px" /><q-icon v-else name="mdi-volume-high" size="18px" /> {{ busy === 'sample' ? 'Carregando amostra…' : 'Ouvir amostra grátis' }}</button>
            </div>
            <p v-if="selectedVoice && !selectedVoice.previewAvailable" class="video-studio__hint">A amostra gratuita desta voz ainda está em preparação.</p>
            <p v-if="selectedVoice" class="video-studio__hint">As vozes de locução são geradas por IA.</p>
            <audio v-if="voicePreview" class="video-studio__audio" :src="voicePreview.url" preload="metadata" controls autoplay aria-label="Amostra da voz selecionada" />
            </section>
            <section class="video-studio__section video-studio__voice-track" aria-label="Locução do Vídeo Master">
            <header class="video-studio__scene-heading">
              <h2>Locução do Vídeo Master</h2>
              <input ref="audioInput" type="file" accept="audio/*,.m4a,.mp3,.ogg,.opus,.wav,.aac,.flac" hidden @change="fileFrom($event, file => { if (file) run('media', () => replaceNarration(file)) })" />
              <button class="video-studio__secondary" type="button" :disabled="!mayEdit" @click="audioInput?.click()"><q-icon name="mdi-upload-outline" size="18px" /> Importar áudio</button>
            </header>
            <div v-if="narration" class="video-studio__audio-meta">
              <strong>{{ narration.file.name }}</strong><span class="video-studio__spacer" /><a class="video-studio__icon" :href="narration.url" :download="narration.file.name" aria-label="Baixar locução"><q-icon name="mdi-download-outline" size="20px" /></a><button class="video-studio__icon" type="button" aria-label="Remover locução" :disabled="!mayEdit" @click="removeNarration"><q-icon name="mdi-delete-outline" size="20px" /></button>
            </div>
            <audio v-if="narration" class="video-studio__audio" :src="narration.url" preload="metadata" controls aria-label="Ouvir locução" />
            <div v-if="narration" class="video-studio__actions">
              <q-btn outline no-caps icon="mdi-content-save-outline" label="Salvar em Sons" :disable="!mayEdit || Boolean(busy)" @click="saveCurrentNarration('sound')" />
              <q-btn outline no-caps icon="mdi-account-voice" label="Salvar amostra em Vozes" :disable="!mayEdit || Boolean(busy)" @click="saveCurrentNarration('voice')" />
            </div>
            <p v-else class="video-studio__hint">Adicione uma locução gerada ou importe um áudio para o Vídeo Master.</p>
            </section>
          </div>

        </section>

        <section v-if="tab === 'code'" class="video-studio__panel video-studio__preview video-studio__preview--code" aria-label="Prévia da cena renderizada">
          <header><h2><q-icon name="mdi-filmstrip" size="20px" /> Cenas renderizadas</h2><span v-if="codeClips.length">{{ codeClips.length }} {{ codeClips.length === 1 ? 'cena' : 'cenas' }}</span></header>
          <div v-if="codeClips.length > 1" class="video-studio__clip-list" role="group" aria-label="Selecionar cena renderizada">
            <button v-for="clip in codeClips" :key="clip.id" class="video-studio__secondary video-studio__code-clip" type="button"
              :aria-pressed="clip.id === codeClip?.id" :disabled="Boolean(busy)" @click="selectGenerated(clip)">Cena {{ clip.number }}</button>
          </div>
          <div v-if="busy === 'code-render' || !codeClip?.url || codeClip.expired" class="video-studio__clip-empty" role="status">
            <q-spinner v-if="busy === 'code-render'" size="30px" /><q-icon v-else name="mdi-filmstrip" size="32px" />
            <p>{{ busy === 'code-render' ? 'Renderizando os quadros da animação…' : codeClip?.expired ? 'Esta cena atingiu o prazo de retenção.' : 'A prévia aparece após renderizar a primeira cena.' }}</p>
          </div>
          <div v-else class="video-studio__code-screen">
            <video ref="codeVideo" :key="codeClip.id" :src="codeClip.url" :poster="codePoster || undefined" controls playsinline preload="metadata" aria-label="Reproduzir cena renderizada" />
          </div>
          <div v-if="codeClip" class="video-studio__rendered-clip">
            <strong class="video-studio__rendered-title">{{ codeClip.title || `Cena ${codeClip.number}` }}</strong>
            <button type="button" class="video-studio__icon video-studio__delete-clip" aria-label="Excluir cena renderizada"
              :disabled="!mayEdit || Boolean(busy)" @click="removeGenerated(codeClip)"><q-icon name="mdi-delete-outline" size="20px" /><q-tooltip>Excluir cena renderizada</q-tooltip></button>
          </div>
          <div v-if="codeClip?.url && !codeClip.expired" class="video-studio__actions">
            <button type="button" class="video-studio__primary" :disabled="!mayEdit || Boolean(busy)" @click="addGeneratedSequence(codeClip)"><q-icon name="mdi-playlist-plus" size="18px" /> Adicionar ao vídeo master</button>
            <button v-if="codeClip.file" type="button" class="video-studio__secondary" :disabled="Boolean(busy)" @click="saveDeviceMedia(codeClip.file, codeClip.file.name, codeClip.title)"><q-icon name="mdi-download-outline" size="18px" /> Baixar MP4</button>
          </div>
        </section>

        <section v-else-if="tab === 'voice'" class="video-studio__voice-library" aria-label="Vozes e sons do projeto">
          <AitoStudioComponentsPanel :groups="voiceLibraryGroups" label="Vozes e Sons" :title="projectTitle" :dark="isDark" initial-open allow-downloads
            :signed-in="signedIn" :disabled="!mayEdit || Boolean(busy)" @login="showAuth('login')"
            @create="toolCreateComponent" @open="openComponents" @edit="toolEditComponent" @remove="toolRemoveComponent" @use="useVoiceLibraryItem" @download="downloadComponent" />
        </section>
        <section v-else-if="tab === 'scenes'" ref="masterPreview" class="master-preview" aria-label="Prévia do Vídeo Master">
          <div class="master-cut">
            <div class="master-stage" @dragover.prevent @drop.prevent="importClip($event.dataTransfer.files[0])">
              <canvas v-show="timeline.duration" ref="canvas" :width="previewFormat.width" :height="previewFormat.height"
                aria-label="Prévia da composição do vídeo" @click="play" />
              <div v-if="!timeline.duration" class="master-stage__empty">
                <span class="master-stage__mark"><q-icon name="mdi-movie-open-plus-outline" size="30px" /></span>
                <h2>Monte seu vídeo</h2>
                <p>Use uma cena do projeto, arraste um arquivo ou crie com IA.</p>
                <div>
                  <button type="button" :disabled="!mayEdit" @click="openComponents('Cenas')"><q-icon name="mdi-folder-multiple-outline" /> Usar componente</button>
                  <button type="button" :disabled="!mayEdit" @click="openMasterGeneration('text')"><q-icon name="mdi-creation" /> Gerar cena</button>
                </div>
              </div>
            </div>
            <AitoMasterTimeline :key="activeId" :timeline="timeline" :playhead="playhead" :playing="playing"
              :selected-id="sceneId" :unavailable="unavailableScene" :disabled="!mayEdit || busy === 'render'"
              @seek="scrubMaster" @pause="pause" @move="moveTo" @import="importClip" @add="pause(); masterAddOpen = true">
              <template #audio="{ layout, viewport }">
                <AitoMasterAudioTimeline ref="masterAudioEditor" :timeline="timeline" :tracks="masterTracks" :layout="layout" :viewport="viewport"
                  :selected-id="sceneId" :playhead="playhead" :disabled="!mayEdit || Boolean(busy)" :sources="audioProjectSources"
                  :full="masterAudioTracks.length >= maxMasterAudioTracks"
                  @pause="pause" @add="chooseMasterAudio" @update="updateMasterAudio" @remove="removeMasterAudio" />
              </template>
              <template #transport>
                <button type="button" class="master-play" :aria-label="playing ? 'Pausar prévia' : 'Reproduzir prévia'"
                  :disabled="!playing && (!mayEdit || !timeline.duration || busy === 'render')" @click="play">
                  <q-icon :name="playing ? 'mdi-pause' : 'mdi-play'" size="23px" />
                </button>
                <span class="master-time">{{ masterClock(playhead - range.start, 2) }} <span>/ {{ masterClock(range.end - range.start, 2) }}</span></span>
                <button type="button" class="master-mode" :aria-pressed="previewMode === 'scene'" :disabled="!selectedScene || busy === 'render'"
                  :aria-label="previewMode === 'all' ? 'Reproduzir apenas cena selecionada' : 'Reproduzir vídeo completo'"
                  @click="previewMode = previewMode === 'scene' ? 'all' : 'scene'">
                  <q-icon :name="previewMode === 'all' ? 'mdi-filmstrip' : 'mdi-movie-open-outline'" size="17px" />
                  <span>{{ previewMode === 'all' ? 'Vídeo completo' : 'Só esta cena' }}</span>
                </button>
              </template>
              <template #transition="{ scene, index }">
                <button type="button" class="master-join" :aria-label="`Adicionar transição entre cenas ${index + 1} e ${index + 2}`"
                  :disabled="!mayEdit || Boolean(busy) || transitionInQueue(scene.id, scenes[index + 1]?.id) || scenes.length >= maxStudioScenes || !transitionReady(scene, scenes[index + 1])"
                  @click="pause(); openTimelineTransition(index)">
                  <q-icon name="mdi-transition" size="17px" />
                  <q-tooltip>{{ transitionReady(scene, scenes[index + 1]) ? (scenes.length >= maxStudioScenes ? 'Libere espaço no vídeo master' : 'Gerar transição com IA') : 'Adicione mídia nas duas cenas' }}</q-tooltip>
                </button>
              </template>
              <div v-grab-scroll class="master-edits" role="group" aria-label="Editar montagem">
                <button type="button" :disabled="!mayEdit || Boolean(busy) || !history.length" aria-keyshortcuts="Control+Z Meta+Z" @click="confirmUndo">
                  <q-icon name="mdi-undo" />Desfazer
                </button>
                <template v-if="selectedScene">
                  <button type="button" :disabled="!mayEdit || Boolean(busy)" :aria-pressed="sceneEditorOpen" @click="openSceneEditor"><q-icon name="mdi-movie-edit-outline" />Editar cena</button>
                  <button type="button" :disabled="!mayEdit || !maySplit || Boolean(busy)" @click="splitAtPlayhead"><q-icon name="mdi-content-cut" />Dividir</button>
                </template>
                <button type="button" :disabled="!timeline.duration || !mayEdit || Boolean(busy)" @click="masterAudioEditor?.open()"><q-icon name="mdi-waveform" />Áudio</button>
                <button type="button" :disabled="!mayEdit || Boolean(busy)" @click="pause(); projectScenesPanel?.openTools()"><q-icon name="mdi-crop" />Ajustar MP4</button>
                <template v-if="selectedScene">
                  <button type="button" :disabled="!mayEdit || Boolean(busy) || scenes.length >= maxStudioScenes" @click="duplicateScene"><q-icon name="mdi-content-copy" />Duplicar</button>
                  <button type="button" :disabled="!mayEdit || Boolean(busy) || scenes[0].id === sceneId" @click="moveScene(-1)"><q-icon name="mdi-arrow-left" />Mover antes</button>
                  <button type="button" :disabled="!mayEdit || Boolean(busy) || scenes.at(-1).id === sceneId" @click="moveScene(1)"><q-icon name="mdi-arrow-right" />Mover depois</button>
                  <button type="button" :disabled="!mayEdit || Boolean(busy)" @click="pause(); deleteScene()"><q-icon name="mdi-delete-outline" />Remover</button>
                </template>
                <button type="button" :disabled="!mayEdit || Boolean(busy)" @click="pause(); openInventory()"><q-icon name="mdi-folder-open-outline" />Outros projetos</button>
              </div>
            </AitoMasterTimeline>
          </div>
          <details ref="masterSettings" class="video-studio__composition">
          <summary>Composição e exportação <q-icon name="mdi-chevron-down" size="20px" aria-hidden="true" /></summary>
          <div class="video-studio__fields video-studio__fields--equal">
            <label>Formato Composição Vídeo Master<select v-model="formatId" :disabled="!mayEdit">
              <option value="auto">Automático{{ scenes.length ? ' · ' + format.label : '' }}</option>
              <option v-for="item in videoFormats" :key="item.id" :value="item.id">{{ item.title }} {{ item.label }}</option></select>
              <small v-if="formatId === 'auto'">O primeiro vídeo define o formato. Os demais aparecem inteiros, com margens quando necessário.</small>
            </label>
            <label>Formato Composição Cena<select :value="selectedScene?.formatId || ''" :disabled="!mayEdit || !selectedScene" @change="editScene({ formatId: $event.target.value || null })"><option value="">Herdar do Vídeo Master</option><option v-for="item in videoFormats" :key="item.id" :value="item.id">{{ item.title }} {{ item.label }}</option></select></label>
          </div>
          <input ref="masterAudioInput" type="file" accept="audio/*,.m4a,.mp3,.ogg,.opus,.wav,.aac,.flac" hidden @change="fileFrom($event, addMasterAudio)" />
          <audio v-if="narration" v-show="false" :src="narration.url" preload="metadata" aria-hidden="true" @loadedmetadata="narrationLength = $event.target.duration" />
          <div v-if="canRecord" class="video-studio__fields video-studio__fields--equal">
            <label>Exportar<select v-model="exportScope" :disabled="Boolean(busy)"><option value="all">Vídeo master</option><option value="scene">Cena selecionada</option></select></label>
            <label>Arquivo<select v-model="exportFormat" :disabled="!mayEdit"><option v-for="item in exportFormats" :key="item.extension" :value="item.extension">{{ item.label }}</option></select></label>
            <label>Qualidade<select v-model="resolution" :disabled="Boolean(busy)"><option value="medium">Resolução média</option><option value="high">Resolução alta</option></select><small>{{ exportSize.width }} × {{ exportSize.height }} px</small></label>
          </div>
          <div class="video-studio__actions">
            <button class="video-studio__primary" type="button" :disabled="!canRecord || !mayEdit || Boolean(busy) || !timeline.duration" @click="renderVideo"><q-icon name="mdi-movie-open-outline" size="19px" /> {{ busy === 'render' ? 'Exportando…' : exportScope === 'scene' ? 'Exportar cena selecionada' : 'Exportar vídeo final' }}</button>
            <button v-if="subtitles" class="video-studio__secondary" type="button" :disabled="!mayEdit" @click="downloadSubtitles"><q-icon name="mdi-subtitles-outline" size="19px" /> Legendas SRT</button>
          </div>
          </details>
          <div v-if="busy === 'render' || recording" ref="exportResult" class="video-studio__actions master-result">
            <button v-if="busy === 'render'" class="video-studio__secondary" type="button" @click="activeOperation?.abort()">Cancelar</button>
            <button v-if="recording" type="button" class="video-studio__secondary" @click="saveDeviceMedia(recording.blob, recording.filename, 'Vídeo Master')"><q-icon name="mdi-download-outline" size="19px" /> Baixar vídeo</button>
          </div>
          <q-linear-progress v-if="busy === 'render'" rounded :value="progress" :color="isDark ? 'grey-4' : 'teal-8'" aria-label="Progresso de exportação" />
          <p v-else-if="!canRecord" class="video-studio__hint">A exportação de vídeo depende do suporte do navegador.</p>
          <video v-if="recording" class="video-studio__rendered" :src="recording.url" controls playsinline preload="metadata" aria-label="Vídeo exportado" />
          <p v-if="!signedIn" class="video-studio__hint"><q-icon name="mdi-shield-lock-outline" size="17px" /> Entre para salvar projetos por 30 dias.</p>
        </section>
        </Teleport>
      <div v-if="referenceGalleriesVisible" class="video-studio__reference-galleries">
      <AitoMarketingStyles medium="scene" :disabled="!mayEdit || Boolean(busy)" :saving="libraryReferenceSaving" @use-reference="saveLibraryReference" />
      <AitoTrendingVideos ugc :signed-in="signedIn" :disabled="!mayEdit || Boolean(busy) || projectLoading || !activeId"
        :importing-id="importingTrendingId" @login="showAuth('login')" @select-reference="openUgcCreator"
        @recreate="id => addTrendingScene(id, false, 'ugc')" />
      <AitoTrendingVideos :key="'aito-trending:' + accountId + ':' + activeId + ':' + remakeMode"
        :signed-in="signedIn" :disabled="!mayEdit || Boolean(busy) || projectLoading || !activeId || (remakeMode && remakeSourceLocked)"
        :remake="remakeMode" :importing-id="importingTrendingId" @login="showAuth('login')" @recreate="id => addTrendingScene(id, remakeMode)" />
      <AitoGiphyReferences :key="'giphy-refs:' + accountId + ':' + activeId + ':' + remakeMode" :account-id="accountId" :admin-mode="adminMode" :dark="isDark"
        :format="!remakeMode && gifSlot?.type === 'image' ? 'image' : 'video'" :preserve-animation="remakeMode" :access="wallet.access" :signed-in="signedIn"
        :disabled="!mayEdit || Boolean(busy) || (remakeMode ? remakeSourceLocked || !activeId : preparingGif || optionsLoading || !gifSlot)"
        :scene-disabled="!mayEdit || Boolean(busy) || projectLoading || !activeId"
        :disabled-reason="remakeMode ? (remakeSourceLocked ? 'Aguarde antes de escolher outro vídeo-base.' : '') : (!gifSlot && !optionsLoading ? 'Escolha um modelo com espaço para mais uma referência.' : '')"
        @login="showAuth('login')" @source="remakeMode ? useRemakeGiphy($event) : useGiphyReference($event)" @scene="addStickerScene" @sticker="useGiphySticker" />
      </div>
      </div>
    </main>
    </q-page-container>
    <AitoStudioGenerationFooter :project-title="projectTitle" v-if="auxiliaryComposerVisible" v-model:open="composerOpen" v-model:fullscreen="composerFullscreen"
      :title="composerFullscreen ? (activeToolInfo?.label || 'Ferramenta de vídeo') : 'Gerar cena'" :icon="composerFullscreen ? (activeToolInfo?.icon || 'mdi-movie-open-outline') : 'mdi-movie-open-plus-outline'" collapsed-action-label="Abrir ferramenta"
      :tools="studioTools" :active-tool="activeTool" :tools-disabled="!mayEdit" @select-tool="selectStudioTool">
      <template #components>
        <AitoStudioComponentMenu v-model="componentTypeName" :types="menuComponentTypes" :icons="componentIcons" :dark="isDark"
          :disabled="!mayEdit" @open="openComponents" @add="addComponentType" />
      </template>
      <template #navigation><AitoStudioToolRail :items="studioTools" :active="activeTool" :disabled="!mayEdit" @select="selectFullscreenStudioTool" /></template>
      <div id="video-studio-fullscreen-content" ref="auxiliaryTarget" class="video-studio__auxiliary-content" />
      <template #shortcuts><AitoStudioFooterShortcuts :disabled="!mayEdit" @history="openGenerationHistory" @master="showMasterPreview" @storyboard="selectEditorTab('storyboard')" @voice="selectEditorTab('voice')" /></template>
    </AitoStudioGenerationFooter>
    <AitoStudioGenerationFooter :project-title="projectTitle" v-if="composerVisible" ref="generationFooter" v-model:open="composerOpen" v-model:fullscreen="composerFullscreen" :model-note="!gptVideoMode"
      :title="gptVideoMode ? 'GPT Video' : ugcMode ? 'UGC Creator' : transitionMode ? 'Gerar transição' : 'Gerar cena'" :subtitle="selectedModelName"
      :icon="gptVideoMode ? 'mdi-code-tags' : ugcMode ? 'mdi-account-voice' : transitionMode ? 'mdi-transition' : 'mdi-movie-open-plus-outline'"
      :tools="studioTools" :active-tool="activeTool" :tools-disabled="!mayEdit" @select-tool="selectStudioTool"
      @paste="pasteGenerationReference">
      <template #components>
        <AitoStudioComponentMenu v-model="componentTypeName" :types="menuComponentTypes" :icons="componentIcons" :dark="isDark"
          :disabled="!mayEdit" @open="openComponents" @add="addComponentType" />
      </template>
      <template #navigation><AitoStudioToolRail :items="studioTools" :active="activeTool" :disabled="!mayEdit" @select="selectFullscreenStudioTool" /></template>
      <template #shortcuts><AitoStudioFooterShortcuts :disabled="!mayEdit" @history="openGenerationHistory" @master="showMasterPreview" @storyboard="selectEditorTab('storyboard')" @voice="selectEditorTab('voice')" /></template>
      <template #action>
        <button v-if="!signedIn" class="video-studio__primary video-studio__quote-compact" type="button" @click="showAuth()">
          <q-icon name="mdi-login" size="18px" aria-hidden="true" /> Entrar
        </button>
        <button v-else-if="gptVideoMode" class="video-studio__primary video-studio__quote-compact" type="button"
          :disabled="gptVideoActionDisabled" @click="makeGptVideo">
          <q-spinner v-if="busy?.startsWith('gpt-video-')" size="18px" />
          <q-icon v-else :name="gptVideoQuote ? 'mdi-movie-open-play-outline' : 'mdi-calculator-variant-outline'" size="18px" />
          {{ gptVideoPending ? 'Consultar geração' : gptVideoQuote ? 'Confirmar' : 'Consultar preço' }}
        </button>
        <button v-else class="video-studio__primary video-studio__quote-compact" type="button"
          :disabled="videoQuoteActionDisabled" @click="makeVideo">
          <q-spinner v-if="busy === 'video' || busy === 'quote'" size="18px" />
          <q-icon v-else :name="videoQuote ? 'mdi-movie-open-play-outline' : 'mdi-calculator-variant-outline'" size="18px" aria-hidden="true" />
          <span class="video-studio__quote-compact-label">
            {{ busy === 'video' ? 'Enviando…' : busy === 'quote' ? 'Consultando…' : videoQuote ? 'Confirmar' : 'Consultar preço' }}
            <small v-if="quoteCost && !busy">Até {{ quoteCost }}</small>
          </span>
        </button>
      </template>
      <template v-if="!gptVideoMode" #after-note>
        <div class="video-studio__quote-action">
          <button v-if="!signedIn" class="video-studio__primary video-studio__quote-button" type="button" @click="showAuth()">
            <q-icon name="mdi-login" size="21px" /> Criar conta para usar IA
          </button>
          <button v-else class="video-studio__primary video-studio__quote-button" type="button"
            :disabled="videoQuoteActionDisabled" @click="makeVideo">
            <q-spinner v-if="busy === 'video' || busy === 'quote'" size="21px" />
            <q-icon v-else :name="videoQuote ? 'mdi-movie-open-play-outline' : 'mdi-calculator-variant-outline'" size="21px" />
            <span>{{ busy === 'video' ? 'Enviando para a fila…' : busy === 'quote' ? 'Consultando preço…' : videoQuote?.estimated ? 'Confirmar reserva e gerar' : videoQuote ? 'Confirmar e gerar' : 'Consultar preço antes de gerar' }}</span>
            <small v-if="quoteCost && !busy">Até {{ quoteCost }}</small>
          </button>
        </div>
      </template>
      <template v-if="gptVideoMode">
        <AitoVideoModelCarousel v-if="gptVideoCards.length" :cards="gptVideoCards" :selected-id="gptVideoModel.id" :active="true" />
        <p v-else class="video-studio__hint" role="status">GPT-6.3 Astra indisponível nesta conta.</p>
        <label>Descreva a animação
          <textarea ref="gptVideoInput" v-model="gptVideoPrompt" rows="4" maxlength="2000" :disabled="Boolean(busy) || !mayEdit"
            placeholder="Ex.: um mapa animado com um ponto luminoso percorrendo três cidades." />
        </label>
        <div class="video-studio__fields video-studio__fields--clip">
          <label>Arquivo<select v-model="gptVideoFormat" :disabled="Boolean(busy) || !mayEdit"><option value="mp4">MP4</option><option value="gif">GIF animado</option></select></label>
          <label>Proporção<select v-model="gptVideoAspect" :disabled="Boolean(busy) || !mayEdit"><option value="16:9">Horizontal 16:9</option><option value="9:16">Vertical 9:16</option><option value="1:1">Quadrado 1:1</option></select></label>
          <label>Duração<select v-model.number="gptVideoSeconds" :disabled="Boolean(busy) || !mayEdit"><option v-for="seconds in [3, 5, 8]" :key="seconds" :value="seconds">{{ seconds }} s</option></select></label>
        </div>
        <p class="video-studio__hint">O Astra renderiza animações sem áudio a partir da descrição. Use para vinhetas, diagramas e loops gráficos. Escolha MP4 para usar como vídeo no projeto.</p>
        <p v-if="gptVideoQuote" class="video-studio__estimate" role="status">Reserva máxima de {{ gptVideoCost }}. A cobrança inclui o uso do modelo e da execução na OpenAI.</p>
        <p v-if="error" class="video-studio__notice video-studio__notice--error" role="alert">{{ error }}</p>
        <p v-else-if="notice" class="video-studio__notice" role="status">{{ notice }}</p>
        <div class="video-studio__quote-action">
          <button v-if="!signedIn" class="video-studio__primary video-studio__quote-button" type="button" @click="showAuth()">Entrar para usar GPT Video</button>
          <button v-else class="video-studio__primary video-studio__quote-button" type="button"
            :disabled="gptVideoActionDisabled" @click="makeGptVideo">
            <q-spinner v-if="busy?.startsWith('gpt-video-')" size="20px" />
            <q-icon v-else :name="gptVideoQuote ? 'mdi-movie-open-play-outline' : 'mdi-calculator-variant-outline'" size="20px" />
            {{ busy === 'gpt-video-generate' ? 'Renderizando na OpenAI…' : busy === 'gpt-video-quote' ? 'Consultando preço…' : gptVideoPending ? 'Consultar geração' : gptVideoQuote ? 'Confirmar e gerar' : 'Consultar preço antes de gerar' }}
          </button>
        </div>
        <div v-if="gptVideoResult" class="video-studio__gpt-result">
          <img v-if="gptVideoResult.isGif" :src="gptVideoResult.url" alt="Animação GIF gerada" />
          <video v-else :src="gptVideoResult.url" controls playsinline preload="metadata" aria-label="Animação gerada" />
          <small v-if="tokenCost(gptVideoResult.billed)">Cobrança · {{ tokenCost(gptVideoResult.billed) }}</small>
          <div class="video-studio__actions">
            <q-btn no-caps outline icon="mdi-download-outline" label="Baixar animação" :href="gptVideoResult.url" :download="gptVideoResult.file.name" />
            <q-btn no-caps outline icon="mdi-content-save-outline" :label="gptVideoSaved ? 'Salvo no projeto' : 'Salvar no projeto'"
              :disable="gptVideoSaved || Boolean(busy) || !mayEdit" @click="saveGptVideo" />
          </div>
        </div>
        <q-btn v-else-if="gptVideoAttempt?.status === 'completed'" no-caps outline icon="mdi-refresh" label="Recuperar animação"
          :disable="Boolean(busy)" @click="checkGptVideo" />
      </template>
      <template v-else>
      <p v-if="appendToMaster" class="video-studio__hint">
        <q-icon name="mdi-movie-open-plus-outline" size="17px" />
        Ao concluir, o clipe entrará na esteira e ficará salvo em <strong>Componentes › Cenas</strong>.
      </p>
      <template v-if="ugcMode">
        <AitoComponentPrompt ref="clipPrompt" v-model="ugcDescription" :component-ids="promptComponentIds" :components="projectComponents"
          rows="3" :maxlength="maxUgcDescription" long-prompt-attachment label="Descreva seu vídeo UGC" placeholder="Conte quem aparece, o que está demonstrando e como a cena começa." :disabled="!mayEdit || Boolean(busy)" @update:component-ids="updateComposerMentions" />
        <AitoUgcCreatorFields v-model="ugcDraft" v-model:sample="voiceReferenceId" :project-voices="voiceComponents"
          :supports-voice="acceptsVoiceReference" :disabled="!mayEdit || Boolean(busy)" />
        <AitoTrendingVideos ugc select-only :disabled="!mayEdit || Boolean(busy)" @select-reference="selectUgcCreator" />
        <div v-if="ugcReference" class="video-studio__ugc-reference">
          <span><q-icon name="mdi-check-circle-outline" /> Estilo selecionado <strong>{{ ugcReference.title }}</strong></span>
          <div class="video-studio__actions">
            <q-btn flat dense no-caps icon="mdi-attachment" :label="reference ? 'Substituir vídeo-base pelo exemplo' : 'Anexar vídeo do exemplo'"
              :disable="!mayEdit || Boolean(busy)" @click="attachUgcReference" />
            <q-btn flat dense no-caps icon="mdi-close" label="Limpar estilo" :disable="!mayEdit || Boolean(busy)"
              @click="ugcDraft = { ...ugcDraft, referenceId: '' }" />
          </div>
        </div>
        <p v-if="!optionsLoading && !clipModels.length" class="video-studio__hint" role="status">
          {{ optionsError || 'Nenhum modelo aceita as referências e a voz escolhidas. Remova um anexo ou selecione uma voz nativa.' }}
        </p>
      </template>
      <AitoComponentPrompt v-else ref="clipPrompt" v-model="prompt" :component-ids="promptComponentIds" :components="projectComponents" rows="3" maxlength="20000" long-prompt-attachment
        :label="transitionMode ? 'Como a transição deve acontecer?' : 'Descrição da cena'" :placeholder="transitionMode ? 'Descreva como conectar as cenas…' : 'Descreva o cenário, o movimento, o estilo e as falas…'" :disabled="!mayEdit || Boolean(busy)" @update:component-ids="updateComposerMentions" />
      <div v-if="transitionMode && !sourceFrames.length" class="video-studio__reference">
        <h3>Clipes de origem</h3>
        <div class="video-studio__transition">
          <div v-for="(label, index) in transitionLabels" :key="label" class="video-studio__transition-clip">
            <label class="video-studio__drop" @dragover.prevent @drop.prevent="setTransitionClip(index, $event.dataTransfer.files[0])">
              <q-icon name="mdi-file-video-outline" size="22px" />
              <span><strong>{{ label }}</strong><small>{{ (index ? endReference : startReference)?.file.name || 'Anexe um vídeo ou escolha um componente como quadro' }}</small></span>
              <input class="video-studio__transition-input" type="file" :accept="videoReferenceAccept" :aria-label="label"
                :disabled="!mayEdit || Boolean(busy)" @change="fileFrom($event, file => { if (file) setTransitionClip(index, file) })" />
            </label>
            <q-select v-if="transitionProjectClips.length" dense outlined :dark="isDark" :disable="!mayEdit || Boolean(busy)"
              label="Escolher cena do projeto" :aria-label="`Escolher cena do projeto para ${label}`"
              :options="transitionProjectClips" option-value="id" option-label="title"
              :model-value="transitionProjectClips.find(clip => clip.file === (index ? endReference : startReference)?.file) || null"
              @update:model-value="setTransitionClip(index, $event.file)" />
            <template v-if="transitionClips[index] && !(index ? componentMedia.end : componentMedia.start)">
              <video class="video-studio__reference-preview" :src="transitionClips[index].url" controls playsinline preload="metadata" :aria-label="label" />
              <button class="video-studio__secondary" type="button" :disabled="!mayEdit || Boolean(busy)" :aria-label="'Remover ' + label" @click="setTransitionClip(index, null)">Remover</button>
            </template>
          </div>
        </div>
      </div>
      <div v-if="selectedReferenceVariant && !maxImageReferences" class="video-studio__actions">
        <button class="video-studio__secondary" type="button" :disabled="!mayEdit || Boolean(busy)" @click="selectReferenceVariant"><q-icon name="mdi-image-multiple-outline" size="18px" /> Usar referências neste modelo</button>
      </div>
      <section v-if="composerFullscreen && clipModels.length" class="video-studio__fullscreen-models" aria-label="Escolher modelo de vídeo">
        <div class="video-studio__scene-heading"><h3>Modelos de vídeo</h3><label>Ordenar por preço<select v-model="modelPriceOrder"><option value="asc">Mais barato → mais caro</option><option value="desc">Mais caro → mais barato</option></select></label><q-btn outline no-caps icon="mdi-view-grid-outline" label="Ver todos" @click="openModelGallery(generationMode)" /></div>
        <AitoVideoModelCarousel :cards="fullscreenModelCards" :selected-id="selectedConfig?.id" :active="composerFullscreen" start-at-beginning :disabled="!mayEdit || Boolean(busy)" @select="selectVideoModel" />
      </section>
      <AitoVideoModelSelect v-else-if="clipModels.length" show-description shared-catalog :source-limit="maxClipSeconds" @browse="openModelGallery(generationMode)"
        :model-value="selectedConfig?.id" :models="sortedClipModels" :tokens-per-usd="modelTokensPerUsd"
        :rate-text="audioChangesDefault ? 'Sob consulta' : offer?.seconds && Number.isFinite(offer?.priceUsdCents) ? tokenCost(offer.priceUsdCents / offer.seconds) && tokenCost(offer.priceUsdCents / offer.seconds) + '/s' : ''"
        :disable="!mayEdit || Boolean(busy)"
        @update:model-value="selectVideoModel" />
      <q-btn v-else outline no-caps icon="mdi-view-grid-outline" label="Ver todos os modelos" @click="openModelGallery(generationMode)" />
      <AitoVideoAudioToggle v-if="supportsGeneratedAudio && !(ugcMode && ugcWantsSpeech)" v-model="generateAudio" :disabled="!mayEdit || Boolean(busy)" />
      <AitoStudioReferenceCards :rows="componentReferenceRows" :components="projectComponents" :posters="componentPosters" :icons="componentIcons"
        :dark="isDark" :disabled="!mayEdit || Boolean(busy)" @add="addComposerComponent" @remove="removeComposerComponent"
        @role="setReferenceRole" @open-menu="openReferenceComponentMenu" />
      <div v-if="generationMode === 'reference' && !hasReference" class="video-studio__actions">
        <button class="video-studio__secondary" type="button" :disabled="!mayEdit || Boolean(busy)" @click="usePromptOnly">
          <q-icon name="mdi-text-box-outline" size="18px" /> Usar apenas a descrição
        </button>
      </div>
      <div v-if="sourceFrames.length || (continuationMode && startReference)" class="video-studio__reference">
        <h3>{{ transitionMode ? 'Quadros dos cortes' : 'Quadro de partida' }}</h3>
        <div class="video-studio__reference-images">
          <img v-for="(frame, index) in sourceFrames" :key="frame.url" :src="frame.url" :alt="index ? 'Primeiro quadro da próxima cena' : 'Último quadro da cena selecionada'" />
        </div>
        <div class="video-studio__actions">
          <input ref="imageReferenceInput" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden @change="chooseReferenceImages($event.target.files); $event.target.value = ''" />
          <button v-if="maxImageReferences" class="video-studio__secondary" type="button" :disabled="!mayEdit || referenceImages.length >= maxImageReferences" @click="imageReferenceInput?.click()">Anexar quadros intermediários ({{ referenceImages.length }}/{{ maxImageReferences }})</button>
          <div class="video-studio__reference-images"><div v-for="image in referenceImages" :key="image.url"><img :src="image.url" :alt="image.file.name" /><button class="video-studio__icon" type="button" :aria-label="`Remover ${image.file.name}`" @click="removeReferenceImage(image)"><q-icon name="mdi-close" size="18px" /></button></div></div>
        </div>
        <p v-if="referenceImages.length > maxImageReferences" class="video-studio__hint">Remova quadros intermediários para usar este modelo.</p>
      </div>
      <div v-else-if="generationMode !== 'text' && !needsFrames && (ugcMode || referenceCapabilities.base || maxImageReferences || videoBase || referenceImages.length)" class="video-studio__reference">
        <h3>{{ cartoonMode || ugcMode ? 'Referências opcionais' : 'Referências' }}</h3>
        <input ref="referenceInput" type="file" :accept="videoReferenceAccept" hidden @change="fileFrom($event, chooseReference)" />
        <button v-if="supportsVideoReference || ugcMode || referenceCapabilities.base" class="video-studio__drop" type="button" :disabled="!mayEdit || Boolean(componentMedia.base)" @dragover.prevent @drop.prevent="!componentMedia.base && chooseReference($event.dataTransfer.files[0])" @click="referenceInput?.click()"><q-icon name="mdi-file-video-outline" size="24px" /><span><strong>{{ videoBase?.file.name || 'Anexar vídeo-base' }}</strong><small>{{ referenceModel?.sourceDuration ? `Vídeo de ${referenceModel.sourceSecondsMin ?? 4} a ${Math.min(referenceModel.sourceSecondsMax ?? maxClipSeconds, maxClipSeconds)} segundos, até 60 MB` : 'MP4, MOV, WebM e formatos comuns · até 60 MB' }}</small></span></button>
        <video v-if="reference" class="video-studio__reference-preview" :src="reference.url" controls playsinline preload="metadata" aria-label="Vídeo-base selecionado" />
        <div v-if="videoBase" class="video-studio__actions">
          <button class="video-studio__secondary" type="button" :disabled="!mayEdit || Boolean(busy)" @click="analyzeReference"><q-spinner v-if="busy === 'analysis'" size="18px" /><q-icon v-else name="mdi-creation-outline" size="18px" /> {{ busy === 'analysis' ? 'Analisando quadros…' : 'Analisar quadros com IA' }}</button>
          <button v-if="reference" class="video-studio__secondary" type="button" :disabled="!mayEdit" @click="clearReference">Remover referência</button>
        </div>
        <input ref="imageReferenceInput" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" multiple hidden @change="chooseReferenceImages($event.target.files); $event.target.value = ''" />
        <button v-if="maxImageReferences || ugcMode" class="video-studio__drop" type="button" :disabled="!mayEdit || referenceImages.length >= (ugcMode ? ugcImageLimit : maxImageReferences)"
          @dragover.prevent @drop.prevent="chooseReferenceImages($event.dataTransfer.files)" @click="imageReferenceInput?.click()">
          <q-icon name="mdi-image-multiple-outline" size="24px" /><span><strong>Adicionar imagens ({{ referenceImages.length }}/{{ ugcMode ? ugcImageLimit : maxImageReferences }})</strong><small>JPEG, PNG ou WebP. Clique, arraste ou cole.</small></span>
        </button>
        <div v-if="referenceImages.length" class="video-studio__reference-images" aria-label="Imagens de referência">
          <div v-for="image in referenceImages" :key="image.url"><img :src="image.url" :alt="image.file.name" /><button class="video-studio__icon" type="button" :aria-label="`Remover ${image.file.name}`" :disabled="!mayEdit" @click="removeReferenceImage(image)"><q-icon name="mdi-close" size="18px" /></button></div>
        </div>
        <p v-if="videoBase && !supportsVideoReference" class="video-studio__hint">Remova o vídeo-base para usar este modelo.</p>
        <p v-else-if="referenceModel?.requiresVideo && !videoBase" class="video-studio__hint">Anexe um vídeo ou selecione um componente como vídeo-base.</p>
        <p v-else-if="visualReferenceCount < minimumImageReferences" class="video-studio__hint">Adicione {{ minimumImageReferences === 1 ? 'uma referência visual' : `pelo menos ${minimumImageReferences} referências visuais` }} para usar este modelo.</p>
        <p v-else-if="referenceImages.length > maxImageReferences" class="video-studio__hint">{{ maxImageReferences ? `Remova imagens para respeitar o limite de ${maxImageReferences} neste modo.` : 'Remova as imagens para usar este modelo.' }}</p>
        <p v-else-if="reference || referenceImages.length" class="video-studio__hint">As referências são enviadas à Higgsfield ao consultar o preço.</p>
        <p v-if="selectedConfig?.firstFrame && referenceImages.length" class="video-studio__hint">O centro da imagem inicial será enquadrado no formato escolhido.</p>
        <div v-if="referenceAnalysis" class="video-studio__analysis"><h3>Análise do vídeo-base</h3><p>{{ referenceAnalysis }}</p><button class="video-studio__secondary" type="button" :disabled="!mayEdit" @click="useReferenceAnalysis()">Adicionar ao prompt</button></div>
      </div>
      <label v-if="offer && referenceModel?.sourceDuration">Resolução<select v-model="videoOption" :disabled="!mayEdit"><option v-for="item in modelOptions" :key="item.id" :value="item.id">{{ item.label }}</option></select><small>A duração e a proporção seguem o vídeo-base.</small></label>
      <div v-else-if="offer" class="video-studio__fields video-studio__fields--clip">
        <div class="video-studio__aspect-control">
          <span>Formato</span>
          <q-select :model-value="offer.format" :options="videoAspectOptions" emit-value map-options :dark="isDark" dense outlined
            class="video-studio__aspect-select" aria-label="Formato do clipe" :disable="!mayEdit"
            @update:model-value="changeVideoConfiguration('format', $event)">
            <template #selected-item="scope">
              <span class="video-studio__aspect-icon" aria-hidden="true"><i :style="scope.opt.preview" /></span>{{ scope.opt.label }}
            </template>
            <template #option="scope">
              <q-item v-bind="scope.itemProps">
                <q-item-section avatar><span class="video-studio__aspect-icon" aria-hidden="true"><i :style="scope.opt.preview" /></span></q-item-section>
                <q-item-section><q-item-label>{{ scope.opt.label }}</q-item-label><q-item-label v-if="scope.opt.description" caption>{{ scope.opt.description }}</q-item-label></q-item-section>
              </q-item>
            </template>
          </q-select>
        </div>
        <label>Resolução<select :value="optionResolution(offer)" :disabled="!mayEdit" @change="changeVideoConfiguration('resolution', $event.target.value)"><option v-for="resolution in videoResolutions" :key="resolution" :value="resolution">{{ resolution }}</option></select></label>
        <label>Duração<select v-model="videoOption" :disabled="!mayEdit"><option v-for="item in videoDurations" :key="item.id" :value="item.id">{{ item.seconds }} s</option></select>
          <small v-if="durationEstimate">A partir de {{ durationEstimate }} por cena</small>
        </label>
      </div>
      <div v-if="error" role="alert" class="video-studio__notice video-studio__notice--error">
        <div class="video-studio__duration-issue">
          <div>{{ error }}</div>
          <template v-if="durationSuggestions.length">
            <strong>Modelos que aceitam este vídeo</strong>
            <div class="video-studio__actions">
              <q-btn v-for="item in durationSuggestions" :key="`${item.mode}:${item.id}`" outline no-caps dense
                icon="mdi-arrow-top-right" :label="item.label" :disable="!mayEdit || Boolean(busy)" @click="useDurationSuggestion(item)" />
            </div>
          </template>
          <span v-else-if="sourceDurationIssue?.message === error && sourceDurationIssue.file === videoBase?.file">Escolha outro vídeo-base para continuar.</span>
        </div>
        <q-btn flat round dense icon="mdi-close" aria-label="Fechar erro" class="video-studio__notice-close" @click="error = ''; dismissSourceDurationIssue()" />
      </div>
      <p v-else-if="composerFullscreen && notice" role="status" class="video-studio__notice">
        {{ notice }} <q-btn flat round dense icon="mdi-close" aria-label="Fechar aviso" class="video-studio__notice-close" @click="notice = ''" />
      </p>
      <label v-if="generationMode !== 'text' && !ugcMode && (acceptsVoiceReference || voiceReference) && voiceComponents.length">Voz de referência
        <select v-model="voiceReferenceId" :disabled="!mayEdit || Boolean(busy)">
          <option value="">Sem referência de voz</option>
          <option v-for="item in voiceComponents" :key="item.id" :value="item.id">{{ item.title }}</option>
        </select>
      </label>
      <p v-if="scriptTarget && offer && offer.seconds !== scriptTarget.duration" class="video-studio__hint">
        O modelo gera {{ offer.seconds }} s. A cena terá {{ scriptTarget.duration }} s no vídeo master.
      </p>
      <p v-if="videoQuote?.estimated" class="video-studio__estimate" role="status"><q-icon name="mdi-information-outline" size="18px" />
        O custo será confirmado após a geração.
      </p>
      </template>
    </AitoStudioGenerationFooter>
    <input ref="savedReelInput" type="file" hidden accept="video/mp4,.mp4" @change="selectSavedReel">
    <AitoDeviceMediaDownload ref="deviceDownload" :prepare-video="prepareDownloadVideo" />
    <q-dialog v-model="masterAddOpen" aria-labelledby="master-add-title">
      <q-card class="aito-ai-theme master-add">
        <q-card-section class="row items-center justify-between">
          <h2 id="master-add-title">Adicionar à montagem</h2>
          <q-btn v-close-popup flat round dense icon="mdi-close" aria-label="Fechar" />
        </q-card-section>
        <q-list>
          <q-item clickable :disable="!mayEdit" @click="chooseMasterAction('component')">
            <q-item-section avatar><q-icon name="mdi-folder-multiple-outline" /></q-item-section>
            <q-item-section><q-item-label>Adicionar cena</q-item-label><q-item-label caption>Escolha ou crie um componente em Cenas.</q-item-label></q-item-section>
            <q-item-section side><q-icon name="mdi-chevron-right" /></q-item-section>
          </q-item>
          <q-item clickable :disable="!mayEdit" @click="chooseMasterAction('text')">
            <q-item-section avatar><q-icon name="mdi-creation" /></q-item-section>
            <q-item-section><q-item-label>Gerar cena</q-item-label><q-item-label caption>Descreva a cena e use @ para mencionar componentes.</q-item-label></q-item-section>
            <q-item-section side><q-icon name="mdi-chevron-right" /></q-item-section>
          </q-item>
          <q-item clickable :disable="!mayEdit" @click="chooseMasterAction('transition')">
            <q-item-section avatar><q-icon name="mdi-transition" /></q-item-section>
            <q-item-section><q-item-label>Gerar transição</q-item-label><q-item-label caption>Conecte dois vídeos com IA.</q-item-label></q-item-section>
            <q-item-section side><q-icon name="mdi-chevron-right" /></q-item-section>
          </q-item>
        </q-list>
      </q-card>
    </q-dialog>
    <AitoProjectScenesPanel ref="projectScenesPanel" v-model="projectScenesOpen" :clips="clipLibrary" :disabled="!mayEdit || Boolean(busy)" :signed-in="signedIn"
      @cut-mp4="signedIn ? cutSourcesOpen = true : showAuth('login')"
      @adjust-mp4="signedIn ? cropSourcesOpen = true : showAuth('login')"
      @select="selectGenerated" @rename="renameProjectClip" @recover="recoverProjectClip"
      @use="projectClipAction('use', $event)" @add="projectClipAction('add', $event)" @save="projectClipAction('save', $event)"
      @variation="projectClipAction('variation', $event)" @download="projectClipAction('download', $event)" @remove="removeGenerated">
      <template #pending>
        <article v-for="job in trackedJobs" :key="job.requestId || job.id" class="video-studio__queued-clip">
          <small>{{ job.scriptTarget?.title || (job.timelineTransition ? 'Transição' : job.modelLabel || 'Cena') }}</small>
          <AitoVideoProgress v-if="videoGenerationActive(job.status)" :stage="job.status" :percent="job.progress" />
          <small v-else-if="videoReleasePending(job)" role="status">{{ releasePendingMessage(!job.releasePollingStopped, job) }}</small>
          <button type="button" class="video-studio__secondary" :disabled="Boolean(busy) || remakeBusy || projectLoading" @click="checkJob(job)">
            <q-icon name="mdi-refresh" size="16px" /> {{ videoReleasePending(job) ? 'Verificar estorno' : 'Verificar geração' }}
          </button>
        </article>
      </template>
      <template #details="{ clip }">
        <p v-if="!clip.expired && clip.reservedUsdCents !== undefined" class="video-studio__estimate">Reserva inicial de {{ tokenCost(clip.reservedUsdCents) }}. {{ adminMode ? 'Consulte os logs do Aito Admin para conferir o custo.' : 'Consulte o histórico da carteira para conferir o custo.' }}</p>
      </template>
    </AitoProjectScenesPanel>
    <q-dialog v-model="transitionDialogOpen" :persistent="Boolean(busy)" aria-labelledby="video-transition-title" @hide="timelineTransition = null">
      <q-card v-if="timelineTransition" class="aito-ai-theme video-studio__dialog" @paste="pasteTimelineTransitionFiles">
        <q-card-section class="video-studio__scene-heading">
          <h2 id="video-transition-title">Transição entre cenas</h2>
          <q-btn v-close-popup flat round dense icon="mdi-close" :disable="Boolean(busy)" aria-label="Fechar transição" />
        </q-card-section>
        <q-card-section class="video-studio__dialog-list">
          <div class="video-studio__transition-boundaries">
            <span><strong>Quadro final</strong>{{ timelineTransition.before.heading || `Cena ${timelineTransition.index + 1}` }}<img v-if="transitionThumbnails.end" :src="transitionThumbnails.end" alt="Quadro final da cena" /><small v-else>{{ transitionThumbnails.end === null ? 'Prévia indisponível' : 'Carregando quadro…' }}</small></span>
            <q-icon name="mdi-arrow-right" size="21px" />
            <span><strong>Quadro inicial</strong>{{ timelineTransition.after.heading || `Cena ${timelineTransition.index + 2}` }}<img v-if="transitionThumbnails.start" :src="transitionThumbnails.start" alt="Quadro inicial da cena" /><small v-else>{{ transitionThumbnails.start === null ? 'Prévia indisponível' : 'Carregando quadro…' }}</small></span>
          </div>
          <AitoVideoModelSelect v-if="transitionDialogModels.length" :model-value="transitionDialogModel?.id" :models="transitionDialogModels"
            :disable="Boolean(busy)"
            @update:model-value="value => updateTimelineTransition({ modelId: value, optionId: null, quote: null, error: '' })" />
          <label v-if="transitionDialogOffer">Duração e resolução
            <select :value="transitionDialogOffer.id" :disabled="Boolean(busy)" @change="updateTimelineTransition({ optionId: $event.target.value, quote: null, error: '' })">
              <option v-for="item in transitionOffers" :key="item.id" :value="item.id">{{ item.seconds }} s · {{ item.resolution }}</option>
            </select>
          </label>
          <AitoVideoAudioToggle v-if="transitionDialogModel?.generateAudio" :model-value="timelineTransition.generateAudio" :disabled="Boolean(busy)"
            @update:model-value="value => updateTimelineTransition({ generateAudio: value, quote: null, error: '' })" />
          <AitoComponentPrompt :model-value="timelineTransition.prompt" :component-ids="timelineTransition.componentIds || []" :components="projectComponents" rows="3" maxlength="20000" long-prompt-attachment :disabled="Boolean(busy)"
            label="Como a transição deve acontecer?" placeholder="Descreva o movimento entre as cenas…"
            @update:model-value="value => updateTimelineTransition({ prompt: value, quote: null, error: '' })"
            @update:component-ids="value => updateTimelineTransition({ componentIds: value, quote: null, error: '' })" />
          <input ref="transitionFileInput" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden
            @change="addTimelineTransitionFiles($event.target.files); $event.target.value = ''" />
          <button v-if="maxTimelineTransitionFiles" class="video-studio__secondary" type="button" :disabled="Boolean(busy) || timelineTransition.files.length >= maxTimelineTransitionFiles"
            @click="transitionFileInput?.click()" @dragover.prevent @drop.prevent="addTimelineTransitionFiles($event.dataTransfer.files)">
            <q-icon name="mdi-paperclip" size="18px" /> Anexar imagens opcionais ({{ timelineTransition.files.length }}/{{ maxTimelineTransitionFiles }})
          </button>
          <ul v-if="timelineTransition.files.length" class="video-studio__transition-filelist">
            <li v-for="(file, index) in timelineTransition.files" :key="index">
              <span>{{ file.name }}</span>
              <q-btn flat round dense icon="mdi-close" :aria-label="`Remover ${file.name}`" :disable="Boolean(busy)"
                @click="updateTimelineTransition({ files: timelineTransition.files.filter((_, row) => row !== index), quote: null, error: '' })" />
            </li>
          </ul>
          <p v-if="timelineTransition.files.length > maxTimelineTransitionFiles" class="video-studio__hint">Remova imagens adicionais para usar este modelo.</p>
          <p v-if="timelineTransition.error" class="video-studio__notice video-studio__notice--error" role="alert">{{ timelineTransition.error }}</p>
          <p v-else-if="optionsLoading" class="video-studio__hint" role="status">Consultando modelo de transição…</p>
          <p v-else-if="!transitionDialogOffer" class="video-studio__hint" role="status">O modelo de transição está indisponível para este formato.</p>
          <p v-if="timelineTransition.quote && transitionDialogOffer && !busy" class="video-studio__estimate" role="status">Até {{ tokenCost(timelineTransition.quote.billedUsdCents) }} · {{ transitionDialogOffer.seconds }} s · {{ transitionDialogOffer.resolution }}</p>
          <AitoVideoProgress v-if="busy === 'transition-generate'" stage="submitting" />
        </q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat no-caps label="Fechar" :disable="Boolean(busy)" />
          <q-btn v-if="timelineTransition" no-caps unelevated :color="isDark ? 'grey-3' : 'teal-8'" :text-color="isDark ? 'grey-10' : 'white'" icon="mdi-transition"
            :label="timelineTransition.quote ? 'Confirmar e gerar' : 'Cotar transição'" :loading="busy === 'transition-quote'"
            :disable="Boolean(busy) || transitionInQueue(timelineTransition.before.id, timelineTransition.after.id) || !transitionDialogOffer || timelineTransition.files.length > maxTimelineTransitionFiles || !timelineTransition.prompt.trim()" @click="createTimelineTransition" />
        </q-card-actions>
      </q-card>
    </q-dialog>
    <q-dialog v-model="inventoryOpen" persistent>
      <q-card class="aito-ai-theme video-studio__dialog">
        <q-card-section class="video-studio__scene-heading"><h2>Adicionar do projeto</h2><q-btn v-close-popup flat round dense icon="mdi-close" aria-label="Fechar lista de clipes" /></q-card-section>
        <q-card-section class="video-studio__dialog-list">
          <label>Buscar clipe ou projeto<input v-model="inventoryQuery" type="search" /></label>
          <label v-if="projects.length">Projeto<select v-model="inventoryProject"><option value="">Disponíveis neste navegador</option>
            <option v-for="project in projects" :key="project.id" :value="project.id">{{ project.title }}</option>
          </select></label>
          <p v-if="inventoryLoading" role="status" class="video-studio__hint">Carregando mídias do projeto…</p>
          <p v-else-if="inventoryError" role="alert" class="video-studio__hint">{{ inventoryError }}</p>
          <p v-else-if="!inventory.length" class="video-studio__hint">Nenhum clipe disponível neste projeto.</p>
          <PagedResults :items="inventory" :filter-key="inventoryProject + ':' + inventoryQuery" v-slot="{ items: pageItems }">
            <div v-for="clip in pageItems" :key="`${clip.projectId}:${clip.id}`" class="video-studio__inventory-item">
              <q-icon name="mdi-filmstrip" size="23px" /><span><strong>{{ clip.title || `Clipe ${clip.number}` }}</strong><small>{{ clip.project }} · Até {{ displayDate.format(clip.expiresAt) }}</small></span>
              <button type="button" class="video-studio__primary" :disabled="Boolean(busy)" @click="addGeneratedSequence(clip)"><q-icon name="mdi-playlist-plus" /> Adicionar</button>
            </div>
          </PagedResults>
        </q-card-section>
      </q-card>
    </q-dialog>
    <q-dialog v-model="projectColorOpen" aria-labelledby="video-project-color">
      <q-card class="aito-ai-theme video-studio__dialog video-studio__color-dialog">
        <q-card-section class="video-studio__scene-heading"><h2 id="video-project-color">Cor do projeto</h2><q-btn v-close-popup flat round dense icon="mdi-close" aria-label="Fechar seletor de cor" /></q-card-section>
        <q-card-section><q-color :dark="isDark" flat bordered format-model="hex" class="full-width" :model-value="projectColor" @update:model-value="setProjectColor" /></q-card-section>
      </q-card>
    </q-dialog>
    <q-dialog v-model="scriptOpen" :persistent="busy === 'script'">
      <q-card class="aito-ai-theme video-studio__dialog video-studio__plan">
        <q-card-section class="video-studio__plan-header">
          <div><h2 class="video-studio__component-dialog-title"><q-icon :name="componentIcons.Roteiros" size="21px" aria-hidden="true" /> <span>Roteiros</span></h2><p>{{ projectTitle }} · Roteiro master e cenas</p></div>
          <q-btn v-close-popup flat round dense icon="mdi-close" aria-label="Fechar roteiro" :disable="Boolean(busy)" />
        </q-card-section>
        <q-card-section class="scroll video-studio__plan-body">
          <q-btn outline no-caps icon="mdi-folder-outline" label="Componentes de roteiro salvos" :disable="Boolean(busy)" @click="scriptOpen = false; openComponents('Roteiros', true)" />
          <p v-if="scriptError" role="alert" class="video-studio__notice video-studio__notice--error">{{ scriptError }}</p>
          <label>Briefing<textarea v-model="scriptPrompt" rows="2" maxlength="20000" placeholder="Ex.: Reels mostrando como uma ideia vira vídeo" :disabled="Boolean(busy)" /></label>
          <label v-if="models.length">Modelo de roteiro
            <select v-model="planningModelId" :disabled="Boolean(busy)">
              <option value="">Automático</option>
              <option v-for="model in models" :key="model.id" :value="model.id">{{ model.label }}</option>
            </select>
          </label>
          <div class="video-studio__plan-editor">
              <AitoComponentPrompt v-model="masterScript" v-model:component-ids="masterComponentIds" :components="projectComponents" label="Roteiro master" rows="5" maxlength="20000" placeholder="Descreva a direção geral e mencione os componentes do projeto." :disabled="Boolean(busy)" />
              <q-btn flat round dense icon="mdi-creation-outline" aria-label="Gerar roteiro master com IA" :loading="busy === 'script'"
                :disable="Boolean(busy) || !scriptPrompt.trim()" @click="writeProjectScript('master')"><q-tooltip>Gerar roteiro master com IA</q-tooltip></q-btn>
          </div>
          <div class="video-studio__scene-heading video-studio__plan-actions">
            <h3>Roteiros de cena</h3>
            <div class="video-studio__actions">
              <q-btn outline no-caps icon="mdi-creation-outline" label="Dividir com IA" :loading="busy === 'script'"
                :disable="Boolean(busy) || (!scriptPrompt.trim() && !masterScript.trim())" @click="writeProjectScript('scenes')" />
              <q-btn outline no-caps icon="mdi-plus" label="Adicionar cena" :disable="Boolean(busy) || sceneScripts.length >= maxStudioScenes" @click="addScriptScene" />
            </div>
          </div>
          <article v-for="(item, index) in sceneScripts" :key="item.id" class="video-studio__plan-card">
            <div class="video-studio__scene-heading">
              <strong>Cena {{ index + 1 }}</strong>
              <q-btn flat round dense icon="mdi-delete-outline" :aria-label="`Excluir roteiro da cena ${index + 1}`" :disable="Boolean(busy)"
                @click="deleteScriptScene(item.id)" />
            </div>
            <div class="video-studio__fields">
              <label>Título<input :value="item.title" maxlength="100" :disabled="Boolean(busy)" @input="updateScriptScene(item.id, { title: $event.target.value })" /></label>
              <label>Tempo aproximado<select :value="item.duration" :disabled="Boolean(busy)" @change="updateScriptScene(item.id, { duration: $event.target.value })">
                <option v-for="seconds in studioAiSeconds" :key="seconds" :value="seconds">{{ seconds }} s</option>
              </select></label>
            </div>
            <AitoComponentPrompt :model-value="item.prompt" :component-ids="item.componentIds" :components="projectComponents" label="Roteiro da cena" rows="3" maxlength="20000" long-prompt-attachment placeholder="Ação, enquadramento, expressão e fala" :disabled="Boolean(busy)"
              @update:model-value="value => updateScriptScene(item.id, { prompt: value })" @update:component-ids="value => updateScriptScene(item.id, { componentIds: value })" />
            <q-select v-if="projectComponents.length" dense :dark="isDark" outlined multiple emit-value map-options use-chips label="Componentes da cena"
              :model-value="item.componentIds" :options="projectComponents" :max-values="12" option-label="title" option-value="id" :disable="Boolean(busy)"
              @update:model-value="value => updateScriptScene(item.id, { componentIds: value })" />
            <AitoVideoModelSelect v-if="scriptModelChoices.get(item.id)?.length" :model-value="item.modelId || ''"
              :models="[{ id: '', label: 'Seleção automática' }, ...scriptModelChoices.get(item.id)]" :disable="Boolean(busy)"
              @update:model-value="value => updateScriptScene(item.id, { modelId: value })" />
            <p v-else-if="options && !optionsLoading" class="video-studio__hint">Nenhum modelo aceita esta combinação de duração, proporção e referências.</p>
            <div class="video-studio__actions">
              <q-btn outline no-caps icon="mdi-creation-outline" label="Refinar com IA" :disable="Boolean(busy) || !item.prompt.trim()" @click="writeProjectScript('refine', item)" />
              <button type="button" class="video-studio__primary" :disabled="Boolean(busy) || scriptInQueue(item.id) || !item.prompt.trim()" @click="prepareScriptScene(item)">
                <q-icon name="mdi-movie-open-play-outline" size="18px" /> {{ scenes.some(scene => scene.scriptId === item.id) ? 'Gerar de novo' : 'Gerar cena' }}
              </button>
            </div>
          </article>
        </q-card-section>
      </q-card>
    </q-dialog>
    <q-dialog v-model="artworkOpen" :persistent="artworkBusy">
      <q-card class="aito-ai-theme video-studio__dialog" :dark="isDark">
        <q-card-section class="video-studio__scene-heading">
          <h2><q-icon name="mdi-creation-outline" /> Gerar GIF ou imagem</h2>
          <q-btn v-close-popup flat round dense icon="mdi-close" aria-label="Fechar geração" :disable="artworkBusy" />
        </q-card-section>
        <q-card-section class="video-studio__dialog-list">
          <q-input v-model="artworkPrompt" :dark="isDark" outlined type="textarea" rows="3" maxlength="20000"
            label="Descreva a arte" placeholder="Ex. luzes suaves sobre um estúdio verde, com espaço para o título" :disable="artworkBusy" />
          <q-file v-model="artworkFiles" :dark="isDark" outlined multiple clearable use-chips
            label="Até 3 imagens ou GIFs de referência" accept="image/png,image/jpeg,image/webp,image/gif" :max-files="3"
            :max-file-size="12 * 1024 * 1024" :disable="artworkBusy" @rejected="error = 'Use até três imagens ou GIFs de até 12 MB cada.'" />
          <p v-if="artworkFiles?.some(file => file.type === 'image/gif')" class="video-studio__hint">A IA usa um quadro de cada GIF como referência.</p>
          <div class="video-studio__fields">
            <label>Saída<select v-model="artworkOutput" :disabled="artworkBusy"><option value="image">Imagem</option><option value="gif">GIF animado</option></select></label>
            <label v-if="artworkOutput === 'gif'">Movimento<select v-model="artworkMotion" :disabled="artworkBusy"><option value="zoom">Zoom suave</option><option value="drift">Deslocamento lateral</option></select></label>
          </div>
          <p v-if="artworkOutput === 'gif'" class="video-studio__hint">A IA cria a imagem e o estúdio aplica o movimento selecionado em loop.</p>
          <div class="video-studio__actions">
            <button v-if="!artworkQuote" type="button" class="video-studio__primary" :disabled="artworkBusy || !artworkPrompt.trim()" @click="quoteCodeArtwork">
              <q-spinner v-if="artworkBusy" size="18px" /><q-icon v-else name="mdi-creation-outline" size="18px" />
              {{ busy === 'artwork-generate' ? 'Gerando…' : busy === 'artwork-animate' ? 'Preparando arte…' : 'Consultar custo' }}
            </button>
            <button v-else type="button" class="video-studio__primary" :disabled="artworkBusy" @click="generateCodeArtwork">
              <q-icon name="mdi-creation-outline" size="18px" /> Confirmar e gerar · até {{ tokenCost(artworkQuote.maxBilledUsdCents) || usd(artworkQuote.maxBilledUsdCents) }}
            </button>
          </div>
          <template v-if="artworkPreview">
            <img :src="artworkPreview" alt="Arte gerada" class="video-studio__reference-preview video-studio__artwork-preview" />
            <div class="video-studio__actions">
              <button type="button" class="video-studio__primary" :disabled="artworkBusy" @click="useGeneratedArtwork">Aplicar ao fundo</button>
              <button type="button" class="video-studio__secondary" :disabled="artworkBusy || !activeId || artworkSaved" @click="saveGeneratedArtwork">{{ artworkSaved ? 'Salvo em Cenários' : 'Salvar em Cenários' }}</button>
              <button type="button" class="video-studio__secondary" :disabled="artworkBusy" @click="downloadAitoIAFile(artworkResult, artworkResult.name)">Baixar</button>
              <button v-if="artworkOutput === 'gif' && artworkResult.type !== 'image/gif'" type="button" class="video-studio__secondary" :disabled="artworkBusy" @click="retryArtworkGif">Animar como GIF</button>
            </div>
          </template>
        </q-card-section>
      </q-card>
    </q-dialog>
    <q-dialog v-model="componentOpen" persistent aria-labelledby="video-component-dialog-title">
      <q-card class="aito-ai-theme video-studio__dialog video-studio__component-dialog">
        <q-card-section class="video-studio__scene-heading">
          <h2 id="video-component-dialog-title" class="video-studio__component-dialog-title">
            <q-icon :name="componentIcons[componentType] || 'mdi-folder-outline'" size="21px" aria-hidden="true" />
            <span>{{ componentForm ? `${editingComponent ? 'Editar' : 'Adicionar'} ${componentName}` : componentType }}</span>
          </h2>
          <q-btn v-close-popup flat round dense icon="mdi-close" aria-label="Fechar componentes" />
        </q-card-section>
        <q-card-section class="video-studio__dialog-list video-studio__component-dialog-body">
          <template v-if="componentForm">
            <p v-if="componentError" role="alert" class="video-studio__notice video-studio__notice--error">{{ componentError }}</p>
            <label>Nome<input :value="componentForm.title" maxlength="80" @input="updateComponentForm({ title: $event.target.value })" /></label>
            <label>Descrição<textarea :value="componentForm.prompt" rows="3" maxlength="20000" @input="updateComponentForm({ prompt: $event.target.value })" /></label>
            <label v-if="componentType === voiceComponentType">Adicionar referência de voz
              <input type="file" accept="audio/*,.mp3,.wav,.m4a" :disabled="componentLoading" @change="fileFrom($event, setComponentVoice)" />
            </label>
            <label v-else-if="componentType === soundComponentType">Adicionar som (até 10 MB)
              <input type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac" multiple @change="setComponentImage($event.target.files); $event.target.value = ''" />
            </label>
            <label v-else>Adicionar anexos de referência<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/*,audio/*,.mov,.mkv,.m4v" multiple @change="setComponentImage($event.target.files); $event.target.value = ''" /></label>
            <label v-if="componentType === 'Personagens'">Voz do personagem
              <select :value="componentForm.voiceId || ''" @change="updateComponentForm({ voiceId: $event.target.value })">
                <option value="">Sem voz vinculada</option>
                <option v-for="sample in voiceComponents" :key="sample.id" :value="sample.id">{{ sample.title }}</option>
              </select>
            </label>
            <div v-for="(file, index) in filesForComponent(componentForm)" :key="index" class="video-studio__component-asset">
              <div class="video-studio__component-asset-preview">
                <img v-if="file.type.startsWith('image/')" :src="componentPosters.get(file)" alt="" />
                <video v-else-if="file.type.startsWith('video/')" :src="componentPosters.get(file)"
                  :poster="file === componentForm.file ? componentForm.poster : undefined" controls playsinline preload="metadata" :aria-label="file.name" />
                <q-icon v-else :name="file.type.startsWith('audio/') ? 'mdi-waveform' : 'mdi-file-outline'" size="26px" aria-hidden="true" />
              </div>
              <span class="video-studio__component-asset-name" :title="file.name">{{ file.name }}</span>
              <q-btn flat round dense icon="mdi-close" :aria-label="`Remover anexo ${index + 1}`" @click="removeComponentAttachment(index)" />
              <audio v-if="file.type.startsWith('audio/')" :src="componentPosters.get(file)" controls preload="metadata" :aria-label="file.name" />
            </div>
            <small class="video-studio__hint">{{ filesForComponent(componentForm).length }}/{{ MAX_COMPONENT_FILES }} anexos · os nomes dos arquivos seguem o nome do componente.</small>
            <div class="video-studio__actions">
              <button type="button" class="video-studio__secondary" @click="componentForm = null">Cancelar</button>
              <button type="button" class="video-studio__primary" :disabled="componentLoading || !componentForm.title.trim() || ([voiceComponentType, soundComponentType].includes(componentType) && !componentForm.file)" @click="saveComponent">Salvar</button>
            </div>
          </template>
          <template v-else>
            <label>Buscar {{ componentName }}<input v-model="inventoryQuery" type="search" /></label>
            <div class="video-studio__actions" :class="{ 'scene-library-actions': componentType === 'Cenas' }">
              <button type="button" class="video-studio__primary" @click="editComponent()"><q-icon name="mdi-plus" /> Adicionar {{ componentName }}</button>
              <button v-if="componentType === 'Cenas'" type="button" class="video-studio__secondary" @click="componentOpen = false; openInventory()">Ver clipes prontos</button>
              <button v-if="componentType === 'Cenas'" type="button" class="video-studio__secondary" @click="componentOpen = false; selectEditorTab('scenes')"><q-icon name="mdi-filmstrip" /> Vídeo Master</button>
            </div>
            <div v-if="!builtInComponentTypes.includes(componentType)" class="video-studio__actions">
              <label>Renomear tipo<input v-model.trim="componentTypeName" maxlength="32" /></label>
              <button type="button" class="video-studio__secondary" :disabled="!componentTypeName" @click="changeCustomType(0, true)">Renomear</button>
              <small v-if="projectComponents.some(item => item.type === componentType)">Remova os itens para excluir este tipo.</small>
              <q-btn v-else outline no-caps color="negative" icon="mdi-delete-outline" label="Excluir tipo" :disable="!mayEdit || Boolean(busy)" @click="removeCustomType" />
            </div>
            <PagedResults :items="matchingComponents" :filter-key="componentType + ':' + inventoryQuery" v-slot="{ items: pageItems }">
              <div v-for="item in pageItems" :key="item.id" class="video-studio__inventory-item">
                <video v-if="componentVideo(item)" :src="componentPosters.get(item.file)" :poster="item.poster" class="video-studio__component-thumb" muted playsinline preload="metadata" :aria-label="item.title" />
                <img v-else-if="item.file?.type.startsWith('image/') && componentPosters.has(item.file)" :src="componentPosters.get(item.file)" class="video-studio__component-thumb" alt="" loading="lazy" /><q-icon v-else :name="item.file?.type.startsWith('audio/') ? 'mdi-waveform' : 'mdi-image-text'" size="23px" />
                <span><strong>{{ item.title }}</strong><small v-if="item.sourceClipId === highlightedClipId">Adicionado agora</small><small>{{ filesForComponent(item).length }} anexo(s)</small><small>{{ item.type === libraryReferenceType && item.prompt?.length > 120 ? item.prompt.slice(0, 120) + '…' : item.prompt }}</small><small v-if="item.voiceId">{{ voiceComponents.find(voice => voice.id === item.voiceId)?.title }}</small></span>
                <button v-if="(tab === 'scenes' || item.sourceClipId === highlightedClipId) && item.type === 'Cenas' && (componentVideo(item) || item.file?.type.startsWith('image/'))" type="button"
                  class="video-studio__primary" :disabled="!mayEdit || Boolean(busy) || scenes.length >= maxStudioScenes" @click="addMasterComponent(item)">
                  <q-icon name="mdi-playlist-plus" size="18px" /> Adicionar à montagem
                </button>
                <button type="button" class="video-studio__secondary" @click="useComponent(item)">{{ remakeMode && isRemakeReference(item) ? 'Usar em Refazer vídeos' : tab === 'scenes' && item.type === 'Cenas' ? 'Usar no prompt' : 'Usar' }}</button>
                <button v-if="item.type !== soundComponentType" type="button" class="video-studio__secondary" @click="useComponent(item, true)">Gerar variação</button>
                <button type="button" class="video-studio__icon" :aria-label="`Editar ${item.title}`" @click="editComponent(item)"><q-icon name="mdi-pencil-outline" /></button>
                <button v-if="['Cenas', soundComponentType].includes(item.type) && item.file" type="button" class="video-studio__icon" :aria-label="`Baixar ${item.title}`"
                  @click="saveDeviceMedia(item.file, item.file.name, item.title)"><q-icon name="mdi-download-outline" size="20px" /><q-tooltip>Baixar arquivo</q-tooltip></button>
                <q-btn flat no-caps color="negative" icon="mdi-delete-outline" label="Excluir" :aria-label="`Excluir componente ${item.title}`" :disable="!mayEdit || Boolean(busy)" @click="removeComponent(item)" />
              </div>
            </PagedResults>
          </template>
        </q-card-section>
      </q-card>
    </q-dialog>
    <q-dialog v-model="saveClipOpen" :persistent="savingClip">
      <q-card class="aito-ai-theme video-studio__dialog">
        <q-card-section><h2>Salvar clipe em projeto</h2><label>Projeto
          <select v-model="destinationProject" :disabled="savingClip">
            <option value="new">Criar novo projeto</option>
            <option v-for="project in projects.filter(item => item.id !== activeId)" :key="project.id" :value="project.id">{{ project.title }}</option>
          </select>
        </label></q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat no-caps label="Cancelar" :disable="savingClip" />
          <q-btn unelevated no-caps :color="isDark ? 'grey-3' : 'teal-8'" :text-color="isDark ? 'grey-10' : 'white'" label="Salvar" :loading="savingClip" @click="saveClipInProject" />
        </q-card-actions>
      </q-card>
    </q-dialog>
    <AitoStudioFrameAdjust v-if="frameAdjust" :key="frameAdjust.file.name" :source="frameAdjust.file"
      :initial-format="frameAdjust.initialFormat" :busy="busy === 'crop'" :error="error" @close="frameAdjust = null" @save="saveFrameAdjust" />
    <q-dialog v-model="cropSourcesOpen" aria-label="Escolher cena para ajustar MP4">
      <q-card class="aito-ai-theme video-studio__cut-sources">
        <q-card-section class="row items-center justify-between no-wrap"><h2>Ajustar cena do projeto</h2><q-btn v-close-popup round dense flat icon="mdi-close" aria-label="Fechar" /></q-card-section>
        <q-list v-if="videoCutSources.length" separator>
          <q-item v-for="item in videoCutSources" :key="item.id" clickable tag="button" class="full-width text-left" @click="cropSourcesOpen = false; openFrameAdjust(item.file, item.id.startsWith('scene-') ? item.id.slice(6) : null)">
            <q-item-section avatar><q-icon name="mdi-crop" /></q-item-section><q-item-section><q-item-label>{{ item.title }}</q-item-label></q-item-section>
          </q-item>
        </q-list>
        <q-card-section v-else>Nenhuma cena de vídeo disponível neste projeto.</q-card-section>
      </q-card>
    </q-dialog>
    <q-dialog v-model="cutSourcesOpen" aria-label="Escolher vídeo para recortar">
      <q-card class="aito-ai-theme video-studio__cut-sources">
        <q-card-section class="row items-center justify-between no-wrap">
          <h2>Recortar MP4</h2>
          <q-btn flat round dense v-close-popup icon="mdi-close" aria-label="Fechar seleção de cena" />
        </q-card-section>
        <q-list v-if="videoCutSources.length" separator>
          <q-item v-for="item in videoCutSources" :key="item.id" clickable tag="button" type="button" class="full-width text-left"
            @click="openReelCutter(item, true)">
            <q-item-section avatar><q-icon name="mdi-filmstrip" /></q-item-section>
            <q-item-section><q-item-label>{{ item.title }}</q-item-label>
              <q-item-label caption>{{ item.id.startsWith('scene-') ? 'Vídeo Master' : 'Cenas do projeto' }}</q-item-label>
            </q-item-section>
            <q-item-section side><q-icon name="mdi-content-cut" /></q-item-section>
          </q-item>
        </q-list>
        <q-card-section v-else>Nenhuma cena de vídeo disponível neste projeto.</q-card-section>
        <q-card-actions align="right"><q-btn outline no-caps icon="mdi-folder-open-outline" label="Escolher arquivo MP4" @click="savedReelInput?.click()" /></q-card-actions>
      </q-card>
    </q-dialog>
    <AitoReelCutter v-if="reelToCut" :reel="reelToCut" :project-title="projectTitle" :save-clip="saveReelScene" :analyze="analyzeReel" @close="reelToCut = null" />
    <AitoVideoModelGallery v-if="modelGalleryOpen" v-model="modelGalleryOpen" v-model:generation="modelGalleryGeneration"
      :generation-types="galleryGenerationTypes" :cards="galleryCards" :loading="optionsLoading"
      :disabled="!mayEdit || Boolean(busy)" :error="optionsError" @choose="useGalleryModel" @retry="loadOptions" />
    <AuthDialog v-if="authOpen" v-model="authOpen" :initial-mode="authMode" :return-path="route.fullPath" :show-project-login="false" @authenticated="wallet.syncSession()" />
    <AitoIAWallet v-if="walletOpen" v-model="walletOpen" :state="wallet" />
  </q-layout>
</template>

<style scoped>
.video-studio { min-height: 100dvh; color: var(--aito-ai-text); background: var(--aito-ai-glow), var(--aito-ai-bg); font-family: var(--aito-ai-font); }
.video-studio--composing .video-studio__header,
.video-studio--composing :deep(:is(.q-page-container, .q-drawer, .q-drawer__backdrop)) { visibility: hidden; }
.video-studio__auxiliary-content { display:grid; gap:14px; min-width:0; }
.video-studio__auxiliary-content > * { grid-column:auto !important; grid-row:auto !important; min-width:0; }
.video-studio__gpt-result { display:grid; justify-items:start; gap:10px; min-width:0; }
.video-studio__gpt-result > video, .video-studio__gpt-result > img {
  display:block; width:min(100%, 560px); max-height: min(55dvh, 440px); border-radius:12px; object-fit:contain; background:#111;
}
.video-studio__fullscreen-models { display:grid; gap:12px; min-width:0; }
.video-studio__ugc-reference { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; padding: 10px; border-radius: 12px; background: var(--aito-ai-panel); color: var(--aito-ai-text); }
.video-studio__ugc-reference strong { margin-inline-start: 4px; }
.video-studio__factory-intro { flex-wrap:wrap; }
.video-studio__factory-badge { display:inline-flex; align-items:center; gap:5px; color:var(--aito-ai-purple); background:var(--aito-ai-purple-soft); border:1px solid var(--aito-ai-purple-line); border-radius:999px; padding:4px 9px; font-size:.75rem; font-weight:700; }
.video-studio__fullscreen-models .video-studio__scene-heading { flex-wrap:wrap; }
.video-studio__fullscreen-models .video-studio__scene-heading label { min-width:min(230px,100%); }
.video-studio__notice-close { margin-left:auto; flex:none; }
.video-studio__duration-issue { display:grid; gap:7px; min-width:0; }
.video-studio__duration-issue .q-btn { padding-inline:8px; text-align:left; }
:global(html:has(.video-studio--composing)) { overflow: hidden; }
:global(html:has(.video-studio--composing) .aito-install-button--video) { visibility: hidden; }
.video-studio button, .video-studio input, .video-studio textarea, .video-studio select { font: inherit; }
.video-studio button, .video-studio a { -webkit-tap-highlight-color: transparent; }
.video-studio button:focus-visible, .video-studio a:focus-visible, .video-studio input:focus-visible, .video-studio select:focus-visible, .video-studio textarea:focus-visible, .video-studio summary:focus-visible { outline: 2px solid var(--aito-ai-purple); outline-offset: 3px; }
.video-studio button:disabled { cursor: not-allowed; opacity: .54; }
.video-studio a { text-decoration: none; }
.video-studio h1, .video-studio h2, .video-studio h3, .video-studio p { margin: 0; }
.video-studio__header { background: var(--aito-ai-header); color: var(--aito-ai-text); }
.video-studio__bar { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 12px; padding: calc(8px + env(safe-area-inset-top, 0px)) clamp(14px, 3vw, 40px) 8px; border-bottom: 1px solid var(--aito-ai-line); background: var(--aito-ai-header); }
.video-studio__header-start, .video-studio__brand, .video-studio__mode, .video-studio__account, .video-studio__balance { display: flex; align-items: center; }
.video-studio__header-start { gap: 8px; min-width: 0; }
.video-studio__header-start .q-btn, .video-studio__accent-btn { color: var(--aito-ai-accent); }
.video-studio__brand { width: max-content; gap: 6px; color: var(--aito-ai-text); font-size: 1.12rem; }
.video-studio__mode { justify-content: center; }
.video-studio__account { justify-self: end; gap: 8px; }
.video-studio__balance { gap: 6px; min-height: 36px; padding: 4px 7px; border: 1px solid var(--aito-ai-gold-line); border-radius: 8px; background: var(--aito-ai-gold-soft); color: var(--aito-ai-gold); cursor: pointer; white-space: nowrap; }
.video-studio__login, .video-studio__icon { border: 0; padding: 5px; border-radius: 7px; background: transparent; color: var(--aito-ai-muted); cursor: pointer; }
.video-studio__icon { display: inline-grid; width: 35px; height: 35px; place-items: center; }
.video-studio__icon:not(:disabled):hover, .video-studio__login:hover { color: var(--aito-ai-accent); background: var(--aito-ai-raised); }
.video-studio__main { width: min(1660px, 100%); margin: 0 auto; padding: clamp(20px, 4vw, 48px) clamp(12px, 3vw, 36px) 45px; }
.video-studio__intro { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px 24px; margin-bottom: 25px; }
.video-studio__project-heading { min-width: 0; }
.video-studio__project-name { display: flex; align-items: center; gap: 6px; }
.video-studio__intro h1 { font-size: clamp(2rem, 4vw, 3.15rem); line-height: 1.05; font-weight: 780; letter-spacing: -.045em; overflow-wrap: anywhere; }
.video-studio__color-button { flex: none; width: 44px; height: 44px; }
.video-studio__color-dot { display: block; width: 24px; height: 24px; border: 2px solid var(--aito-ai-line); border-radius: 50%; }
.video-studio__color-dialog { max-width: 350px; }
.video-studio__intro p { margin-top: 10px; color: var(--aito-ai-muted); }
.video-studio__grid { display: grid; grid-template-columns: minmax(0, 1.18fr) minmax(0, .82fr); align-items: start; gap: 14px; scroll-margin-top: calc(var(--video-header-height) + 6px); }
.video-studio__panel { min-width: 0; border: 1px solid var(--aito-ai-line); border-radius: 16px; background: var(--aito-ai-surface); }
.video-studio :deep(.video-studio__drawer) { color: var(--aito-ai-text); background: var(--aito-ai-surface); border-color: var(--aito-ai-line); }
.video-studio__drawer-content { display: flex; min-height: 100%; flex-direction: column; gap: 20px; padding: 20px 18px max(16px, env(safe-area-inset-bottom, 0px)); }
.video-studio__drawer-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.video-studio__drawer-heading span { display: block; margin-bottom: 4px; font-size: .76rem; color: var(--aito-ai-muted); }
.video-studio__drawer-section { display: grid; gap: 12px; padding-bottom: 19px; border-bottom: 1px solid var(--aito-ai-line); }
.video-studio__drawer-footer { display: grid; gap: 8px; padding-top: 4px; margin-top: auto; }
.video-studio__drawer-footer .q-btn { width: 100%; border: 1px solid var(--aito-ai-line); color: var(--aito-ai-accent); }
.video-studio__editor { grid-column: 2; grid-row: 2; overflow: hidden; }
.video-studio__tabs { grid-column: 1 / -1; grid-row: 1; position: sticky; top: calc(var(--video-header-height) + 5px); z-index: 32; display:flex; align-items:center; gap:8px; width: 100%; min-width:0; padding: 5px; border: 1px solid var(--aito-ai-line); border-radius: 12px; background: var(--aito-ai-panel); }
.video-studio__main-tabs { flex:1 1 auto; min-width:0; }
.video-studio__tabs :deep(.q-tab) { flex:0 0 auto; min-height: 42px; min-width: max-content; padding: 0 12px; color: var(--aito-ai-muted); border-radius: 999px; }
.video-studio__create-video-tab { flex:none; min-height:42px; padding-inline:15px; font-weight:750; color:var(--aito-ai-on-accent)!important; border:1px solid var(--aito-ai-line); border-radius:999px; background:var(--aito-ai-gradient)!important; box-shadow:0 4px 14px var(--aito-ai-shadow); }
.video-studio__create-video-tab:hover { filter:brightness(.94); }
.video-studio__grid > .video-studio__remake-host { display:contents; }
.video-studio__tabs :deep(.q-tab__content) { flex-direction: row !important; gap: 6px; min-width: max-content; white-space:nowrap; }
.video-studio__tabs :deep(.q-tab__label) { white-space:nowrap; }
.video-studio__tabs :deep(.q-tab__icon) { width: 18px; height: 18px; font-size: 18px; }
.video-studio__tabs :deep(.q-tab--active) { color: var(--aito-ai-accent); background: var(--aito-ai-accent-soft); }
.video-studio__tabs--ai :deep(.q-tab--active) { color: var(--aito-ai-purple); background: var(--aito-ai-purple-soft); }
.video-studio__reel-picker { display: grid; gap: .85rem; }
.video-studio__reel-hint { margin: 0; max-width: 60ch; color: var(--aito-ai-muted); line-height: 1.5; }
.video-studio__reel-actions { display: flex; flex-wrap: wrap; gap: .65rem; align-items: stretch; }
.video-studio__reel-actions .q-btn { min-height: 44px; max-width: 100%; padding-inline: .85rem; }
@media (max-width: 480px) { .video-studio__reel-actions .q-btn { flex: 1 1 100%; } }
.video-studio__cut-sources { width: min(480px, 100%); background: var(--aito-ai-panel); color: var(--aito-ai-text); }
.video-studio__cut-sources h2 { font-size: 1.2rem; font-weight: 700; margin: 0; line-height: 1.3; }
.video-studio__cut-sources .q-item { color: inherit; }
.video-studio__cut-sources .q-item__label--caption { color: var(--aito-ai-muted); }
.video-studio__grid--voice > .video-studio__editor,.video-studio__grid--voice > .video-studio__voice-library { grid-row: 2; }
.video-studio__voice-library { grid-column:1; display:grid; gap:12px; min-width:0; }
.video-studio__voice-providers { display:flex; flex-wrap:wrap; gap:8px; }
.video-studio__voice-providers .q-btn { background:var(--aito-ai-surface); color:var(--aito-ai-text); border:1px solid var(--aito-ai-line); border-radius:10px; }
.video-studio__voice-providers .q-btn[aria-pressed=true] { color:var(--aito-ai-accent-strong); background:var(--aito-ai-accent-soft); border-color:var(--aito-ai-accent); }
.video-studio__openai-mark { display:inline-block; width:1.3em; height:1.3em; margin-inline-end:.45em; background:currentColor; mask:url('/chatgpt-mark.svg') center / contain no-repeat; }
.video-studio__voice-track { border-top:1px solid var(--aito-ai-line); padding-top:14px; }
.video-studio__voice-track > header { flex-wrap:wrap; }
.video-studio__audio-login { display:flex; flex-wrap:wrap; align-items:center; gap:10px; color:var(--aito-ai-muted); }
.video-studio__audio-login p { margin:0; }
.video-studio__storyboard { grid-column:1/-1; grid-row:2; min-width:0; }
.video-studio__grid--code > .video-studio__editor { grid-area: 3 / 1; }
.video-studio__grid--code > .video-studio__preview--code { grid-area: 3 / 2; border-color: var(--aito-ai-line); background: var(--aito-ai-surface); }
.video-studio__preview--code header .q-icon { color: var(--aito-ai-accent); vertical-align: .05em; }
.video-studio__preview--code .video-studio__clip-empty { min-height: 220px; }
.video-studio__code-clip[aria-pressed=true] { color: var(--aito-ai-accent); border-color: var(--aito-ai-accent-strong); }
.video-studio__code-screen { display: grid; place-items: center; overflow: hidden; border-radius: 10px; background: var(--aito-ai-media-bg); }
.video-studio__code-screen video { display: block; width: 100%; max-height: min(49dvh, 460px); min-height: 96px; object-fit: contain; }
.video-studio__rendered-clip { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.video-studio__rendered-title { overflow-wrap: anywhere; }
.video-studio__delete-clip { flex: none; color: var(--aito-ai-error); }
.video-studio__delete-clip:hover:not(:disabled) { color: var(--aito-ai-error); border-color: var(--aito-ai-error-line); background: var(--aito-ai-error-soft); }
.video-studio__script-btn { color: var(--aito-ai-purple); border-radius: 8px; background: var(--aito-ai-purple-soft); }
.video-studio__section, .video-studio__preview { display: grid; gap: 14px; padding: clamp(13px, 2vw, 20px); }
.video-studio__preview { grid-column: 1; grid-row: 2; }
.video-studio__grid--generate > .aito-remake:not(.video-studio__remake-host) { grid-column: 1 / -1; grid-row: 3; order: 3; }
.video-studio__grid--generate > .aito-references { grid-column: 1 / -1; grid-row: 3; order: 3; }
.video-studio__grid--generate > .video-upscale { grid-column: 1 / -1; grid-row: 3; order: 3; }
.video-studio__grid--generate > .storyboard { grid-column: 1 / -1; grid-row: 3; order: 3; }
.video-studio__grid--generate > .video-studio__factory { grid-column: 1 / -1; grid-row: 3; order: 3; }
.video-studio__reference-galleries { grid-column: 1 / -1; grid-row: 3; display: grid; min-width: 0; gap: 14px; }
.video-studio__scene-heading, .video-studio__preview header, .video-studio__audio-meta { display: flex; align-items: center; justify-content: space-between; gap: 7px; }
.video-studio h2 { font-size: 1.13rem; font-weight: 730; line-height: 1.2; }
.video-studio h3 { font-size: 1rem; font-weight: 700; line-height: 1.2; }
.video-studio__preview header span, .video-studio__hint { color: var(--aito-ai-muted); font-size: .84rem; }
.video-studio__fields { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, .9fr); gap: 10px; }
.video-studio__fields--clip { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.video-studio__aspect-control { min-width: 0; display: grid; gap: 6px; align-content: start; color: var(--aito-ai-muted); font-size: .8rem; }
.video-studio__aspect-select :deep(.q-field__control) { background: var(--aito-ai-bg); border-radius: 8px; }
.video-studio__aspect-select :deep(.q-field__control::before) { border-color: var(--aito-ai-line); }
.video-studio__aspect-select :deep(.q-field__native) { gap: 7px; font-weight: 650; }
.video-studio__aspect-select :deep(.q-field__append) { padding-left: 2px; }
.video-studio__aspect-icon { display: inline-grid; place-items: center; width: 22px; min-height: 20px; flex: none; color: var(--aito-ai-accent); }
.video-studio__aspect-icon > i { display: block; border: 1.5px solid currentColor; border-radius: 3px; }
.video-studio__catalog { grid-column: 1 / -1; grid-row: 2; min-width: 0; position: relative; }
.video-studio__examples { display: flex; justify-content: center; gap: clamp(8px, 1.4vw, 20px); margin-block-end: 1rem; }

.video-studio__catalog-shell { position: relative; }
.video-studio__quote-action { display: flex; justify-content: center; }
.video-studio__quote-action .video-studio__quote-button {
  width: min(100%, 420px);
  min-height: 52px;
  justify-content: center;
  flex-wrap: wrap;
  padding: 11px 18px;
  font-size: 1rem;
}
.video-studio__quote-button small { flex-basis: 100%; font-size: .8rem; }
.video-studio__quote-compact-label { display: grid; min-width: 0; text-align: left; }
.video-studio__quote-compact-label small { font-size: .68em; }
.video-studio__catalog-refresh { position: absolute; inset: 5px 5px auto auto; width: 44px; height: 44px; color: var(--aito-ai-accent); }
.video-studio__catalog-refresh:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }
.video-studio__catalog-models { overflow: hidden; border: 1px solid var(--aito-ai-line); border-radius: 11px; background: var(--aito-ai-surface); }
.video-studio__catalog-models :deep(.q-expansion-item__container > .q-item) { min-height: 54px; padding: 8px 57px 8px 12px; }
.video-studio__catalog-models :deep(.q-item__section--avatar) { min-width: 36px; color: var(--aito-ai-accent); }
.video-studio__catalog-models :deep(.q-item__label--caption) { color: var(--aito-ai-accent); }
.video-studio__catalog-empty { padding: 12px; color: var(--aito-ai-muted); font-size: .85rem; }
.video-studio__catalog-browse { display: flex; justify-content: flex-end; padding: 2px 12px 4px; }
.video-studio__selected-model { color: var(--aito-ai-accent); font-size: .86rem; font-weight: 650; text-align: right; }
.video-studio label { display: grid; min-width: 0; gap: 6px; color: var(--aito-ai-muted); font-weight: 620; font-size: .84rem; }
.video-studio input:not([type=range], .q-field__native), .video-studio textarea, .video-studio select { width: 100%; padding: 9px; border: 1px solid var(--aito-ai-line); border-radius: 8px; color: var(--aito-ai-text); background: var(--aito-ai-bg); }
.video-studio textarea { min-height: 60px; resize: vertical; }
.video-studio input::placeholder, .video-studio textarea::placeholder { color: var(--aito-ai-muted); opacity: .75; }
.video-studio__main { padding-bottom: 80px; }
:global(html:has(.video-studio__main--master) .aito-install-button--video) { display:none; }
.video-studio__main--master { padding-top:8px !important; container: master / inline-size; }
.video-studio__main--master .video-studio__intro { margin-bottom:6px !important; }
.video-studio__main--master .video-studio__intro h1 { font-size:clamp(1.15rem, 2vw, 1.75rem); overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
.video-studio__grid--master {
  --master-top:calc(var(--video-header-height) + var(--video-tabs-height, 56px) + 12px);
  --stage-height:clamp(230px, calc(100dvh - var(--master-top) - 410px), 620px);
  grid-template-columns:minmax(0,1fr); gap:8px;
}
.video-studio__master-overview {
  position: sticky; top:var(--master-top); z-index:10; grid-column:1/-1; grid-row:2;
  display:flex; align-items:center; gap:6px; min-width:0; padding:5px 8px; backdrop-filter:blur(18px);
}
.master-bar__buttons { display:flex; gap:4px; }
.video-studio__master-overview button, .master-cut button {
  display:inline-flex; gap:7px; align-items:center; justify-content:center; flex:none; padding:0 12px;
  border:none; color:inherit; background:transparent; font-size:.83rem; font-weight:650; min-height:36px; border-radius:12px; cursor:pointer;
}
.video-studio__master-overview .q-icon,.master-edits .q-icon,.master-stage__empty button .q-icon { font-size:19px; }
.video-studio__master-overview button:hover:not(:disabled) { background:var(--aito-ai-accent-soft); }
.video-studio__master-overview .master-bar__toggle { margin-right:auto; padding:0 6px; }
.video-studio__master-overview .master-bar__export { background:var(--aito-ai-accent); color:var(--aito-ai-bg); border-radius:999px; padding:0 17px; }
.video-studio__master-overview .master-bar__export:hover:not(:disabled) { background:var(--aito-ai-accent); filter:brightness(1.12); }
.master-preview { display:grid; gap:10px; min-width:0; grid-column:1; grid-row:3; scroll-margin-top:calc(var(--master-top) + 58px); }
.master-result { scroll-margin-top:calc(var(--master-top) + 62px); }
.master-preview .video-studio__rendered { max-height:min(420px,48dvh); }
.master-cut { min-width:0; border-radius:19px; overflow:hidden; background:#111317; color:#fff; box-shadow:0 6px 22px #05071228; }
.master-stage { position:relative; display:grid; place-items:center; height:var(--stage-height); background:radial-gradient(ellipse at 50% 28%,#24292f,#0d0f12 80%); }
.master-stage canvas { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; cursor:pointer; }
.master-stage__empty { text-align:center; padding:8px; }
.master-stage__mark {
  position:relative; display:inline-grid; place-items:center; isolation:isolate; width:66px; height:48px; border-radius:11px;
  margin-bottom:15px; color:#93f2d5; background:linear-gradient(135deg,#235c55,#162c30); box-shadow:inset 0 0 0 1px #9bfbe14a,0 5px 12px #07090c66;
}
.master-stage__mark::before, .master-stage__mark::after {
  content:''; position:absolute; inset:4px -14px; border:1px solid #c1eee52b; border-radius:9px; transform:rotate(10deg); z-index:-1;
}
.master-stage__mark::after { transform:rotate(-10deg); }
.master-stage__empty h2 { font-size:clamp(1.15rem,2vw,1.65rem); line-height:1.2; font-weight:750; letter-spacing:-.025em; color:white; }
.master-stage__empty p { margin:6px auto 17px; max-width:34em; color:#c7cdd6; font-size:.9rem; line-height:1.35; }
.master-stage__empty div { display:flex; justify-content:center; flex-wrap:wrap; gap:8px; }
.master-stage__empty button { color:white; background:#393f49; }
.master-stage__empty button:last-child { background:#85efd2; color:#0b2520; }
.master-cut button:hover:not(:disabled) { filter:brightness(1.13); }
.master-cut .master-play { border-radius:50%; width:35px; padding:0; color:white; }
.master-time { font-variant-numeric:tabular-nums; font-size:.8rem; font-weight:620; margin-right:10px; white-space:nowrap; }
.master-time span { color:#afb8c5; font-weight:450; }
.master-cut .master-mode { border-radius:8px; min-height:30px; color:#ebeff4; background:#282c34; font-size:.77rem; }
.master-cut button[aria-pressed=true] { color:#85efd2; background:#21413f; }
.master-cut .master-join { min-height:30px; width:30px; border-radius:9px; padding:0; color:#15191e; background:#f6f8fc; box-shadow:0 1px 6px #0008; }
.master-edits { display:flex; justify-content:safe center; align-items:center; overflow:auto hidden; scrollbar-width:thin; padding:4px 8px; background:#20242b; gap:3px; touch-action:pan-x pan-y; }
.master-edits button { font-size:.8rem; min-height:38px; color:#e7ecf2; }
.master-edits button:enabled:hover, .master-play:enabled:hover { background:#ffffff14; }
.master-edits, .master-edits button { cursor:grab; user-select:none; }
.master-edits.is-grabbing, .master-edits.is-grabbing button { cursor:grabbing; }
.video-studio__composition {
  container: composition / inline-size;
  scroll-margin-top:calc(var(--master-top) + 58px);
  background:var(--aito-ai-panel); border-radius:14px; padding-inline:clamp(12px,2vw,20px); min-width:0;
}
.video-studio__composition summary { display:flex; align-items:center; justify-content:space-between; gap:8px; padding-block:14px; cursor:pointer; font-weight:700; }
.video-studio__composition[open] summary .q-icon { transform:rotate(180deg); }
.video-studio__composition > :is(div,section) { margin-bottom:16px; }
.video-studio__composition .video-studio__fields { grid-template-columns:minmax(0,1fr); align-items:start; gap:14px 16px; }
.video-studio__composition label { grid-template-columns:minmax(0,1fr); }
.video-studio__composition select { box-sizing:border-box; min-width:0; min-height:44px; }
@container composition (min-width:600px) {
  .video-studio__composition .video-studio__fields { grid-template-columns:none; grid-auto-flow:column; grid-auto-columns:minmax(0,1fr); }
}
@container composition (max-width:480px) {
  .video-studio__composition .video-studio__actions button { width:100%; }
}
.master-add { width:min(420px,100%); padding:4px 6px 12px; color:var(--aito-ai-text); }
.master-add h2 { margin:0; font-size:1.2rem; line-height:1.3; font-weight:740; letter-spacing:-.02em; }
.master-add .q-item { margin:2px 6px; padding:14px 10px; border-radius:15px; font-weight:660; }
.master-add .q-item:first-child { background:var(--aito-ai-accent-soft); }
.master-add .q-item__section--avatar { min-width:42px; padding-right:10px; color:var(--aito-ai-accent); }
.master-add .q-item__label--caption { color:var(--aito-ai-muted); font-weight:450; }
@media (min-width:901px) {
  .video-studio__grid--master:has(> .video-studio__editor:not(.video-studio__editor--portal)) { grid-template-columns:minmax(0,1fr) clamp(345px,30vw,450px); }
  .video-studio__grid--master > .video-studio__editor { grid-row:3; grid-column:2; max-height:calc(var(--stage-height) + 206px); overflow-y:auto; background:#16171a; }
  .video-studio__grid--master .video-studio__scene-edit { gap:10px; padding:14px; }
  .video-studio__scene-edit-heading { position:sticky; top:-14px; z-index:2; background:#222328; padding-block:8px; }
}
.video-studio__editor--portal { display:contents; }
.video-studio__scene-edit .video-studio__fields > label:only-child { grid-column:1/-1; }
.video-studio__scene-edit {
  --aito-ai-text:#f4f4f5; --aito-ai-muted:#c3c5cb; --aito-ai-line:#505159; --aito-ai-bg:#191a1e;
  --aito-ai-panel:#232429; --aito-ai-raised:#36373d; --aito-ai-accent:#e3e4ea; --aito-ai-accent-strong:#737781;
  --aito-ai-purple:#e4dafa; --aito-glass-input:#222328; --aito-glass-stroke:#4a4b54;
  --aito-glass-control:linear-gradient(#383940,#2b2c31); --aito-glass-purple:#36323f;
  color-scheme:dark; color:var(--aito-ai-text); background:linear-gradient(150deg,#232429,#141518 70%); border-radius:inherit;
}
.video-studio__scene-edit-heading { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.video-studio__scene-edit-title { margin:0; font-size:1.1rem; font-weight:730; line-height:1.25; min-width:0; }
.video-studio__scene-edit label { display:grid; gap:6px; min-width:0; color:var(--aito-ai-muted); font-weight:620; font-size:.84rem; }
.video-studio__scene-edit :is(input:not([type=range]),textarea) { width:100%; padding:9px; border:1px solid var(--aito-ai-line); border-radius:9px; color:var(--aito-ai-text); background:var(--aito-glass-input); }
.video-studio__scene-edit :is(input,textarea)::placeholder { color:var(--aito-ai-muted); opacity:.75; }
.video-studio__scene-volume { display:flex; align-items:end; gap:.7rem; flex-wrap:wrap; }
.video-studio__scene-volume label { flex:1 1 180px; min-width:0; }
.video-studio__transition-boundaries { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 10px; text-align: center; }
.video-studio__transition-boundaries span { display: grid; gap: 3px; min-width: 0; overflow-wrap: anywhere; padding: 8px; border: 1px solid var(--aito-ai-line); border-radius: 8px; color: var(--aito-ai-muted); }
.video-studio__transition-boundaries strong, .video-studio__transition-boundaries .q-icon { color: var(--aito-ai-accent); }
.video-studio__transition-filelist { display: grid; gap: 4px; padding: 0; margin: 0; list-style: none; }
.video-studio__transition-filelist li { display: flex; align-items: center; justify-content: space-between; gap: 5px; min-width: 0; }
.video-studio__transition-filelist span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.video-studio__drop { display: flex; width: 100%; align-items: center; gap: 9px; padding: 12px; border: 1px dashed var(--aito-ai-accent-strong); border-radius: 9px; color: var(--aito-ai-accent); background: var(--aito-ai-panel); text-align: left; cursor: pointer; }
.video-studio__drop span { min-width: 0; overflow-wrap: anywhere; }
.video-studio__drop small { display: block; margin-top: 3px; color: var(--aito-ai-muted); }
.video-studio__transition { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)); gap: 10px; }
.video-studio__transition-clip { min-width: 0; display: grid; align-content: start; gap: 7px; }
.video-studio__transition-clip .video-studio__drop { position: relative; }
.video-studio__transition-input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
.video-studio__transition-clip .video-studio__drop:focus-within { outline: 2px solid var(--aito-ai-accent); outline-offset: 2px; }
.video-studio__actions, .video-studio__scene-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
.video-studio__spacer { flex: 1; }
.video-studio__primary, .video-studio__secondary { display: inline-flex; min-height: 36px; gap: 5px; align-items: center; justify-content: center; padding: 6px 9px; border: 1px solid transparent; border-radius: 8px; font-weight: 690 !important; cursor: pointer; text-align: center; }
.video-studio__primary { background: var(--aito-ai-gradient); color: var(--aito-ai-on-accent); }
.video-studio__secondary { border-color: var(--aito-ai-line); background: var(--aito-ai-panel); color: var(--aito-ai-text); }
.video-studio__primary:not(:disabled):hover, .video-studio__secondary:not(:disabled):hover { filter: brightness(1.17); }
.video-studio__notice { display: flex; align-items: center; gap: 8px; margin-bottom: 12px !important; padding: 10px; border: 1px solid var(--aito-ai-line); border-radius: 8px; color: var(--aito-ai-accent); background: var(--aito-ai-accent-soft); }
.video-studio__notice--error { color: var(--aito-ai-error); border-color: var(--aito-ai-error-line); background: var(--aito-ai-error-soft); }
.video-studio__voice-options { display: grid; gap: 10px; min-width: 0; }
.video-studio__voice-group { min-width: 0; margin: 0; padding: 3px 0 0; border: 0; }
.video-studio__voice-group legend { margin-bottom: 3px; padding: 0; color: var(--aito-ai-muted); font-size: .8rem; }
.video-studio__voices { display: flex; flex-wrap: wrap; gap: 6px; }
.video-studio__voices button { display: inline-flex; align-items: center; gap: 6px; padding: 5px 8px; border: 1px solid var(--aito-ai-line); border-radius: 20px; color: var(--aito-ai-text); background: var(--aito-ai-panel); cursor: pointer; }
.video-studio__voices button[aria-pressed=true] { border-color: var(--aito-ai-purple); color: var(--aito-ai-purple); background: var(--aito-ai-purple-soft); }
.video-studio__voice-dot { width: 17px; height: 17px; border-radius: 50%; background: radial-gradient(circle at 68% 31%, hsl(var(--voice-hue) 91% 81%), hsl(var(--voice-hue) 62% 42%) 75%); }
.video-studio__audio { width: 100%; max-width: 100%; }
.video-studio__audio-meta strong { overflow-wrap: anywhere; }
.video-studio__generated { display: grid; gap: 8px; }
.video-studio__clip-empty { display: grid; min-height: 160px; gap: 8px; padding: 14px; align-content: center; justify-items: center; border: 1px dashed var(--aito-ai-line); border-radius: 10px; color: var(--aito-ai-muted); background: var(--aito-ai-panel); text-align: center; }
.video-studio__queued-clip { display: grid; gap: 7px; justify-items: start; margin: 8px 0; padding: 10px; border: 1px solid var(--aito-ai-line); border-radius: 8px; }
.video-studio__clip-list { display: flex; flex-wrap: wrap; gap: 7px; }
.video-studio__cartoon-info { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(260px,100%),1fr)); gap: 10px; padding: 12px; }
.video-studio__cartoon-info > div { grid-column: 1 / -1; }
.video-studio__cartoon-info article { display: flex; align-items: start; gap: 12px; padding: 10px; border: 1px solid var(--aito-ai-line); border-radius: 14px; background: var(--aito-ai-panel); }
.video-studio__cartoon-info img { width: 92px; aspect-ratio: 1; border-radius: 10px; object-fit: cover; }
.video-studio__cartoon-info strong, .video-studio__cartoon-info small { display: block; }
.video-studio__cartoon-info small { color: var(--aito-ai-muted); }
.video-studio__cartoon-info p { margin: 6px 0; font-size: .85rem; }
.video-studio__clip-list [aria-pressed=true] { border-color: var(--aito-ai-accent-strong); background: var(--aito-ai-accent-soft); color: var(--aito-ai-accent); }
.video-studio__estimate { color: var(--aito-ai-gold); font-size: .85rem; }
.video-studio__reference, .video-studio__analysis { display: grid; gap: 8px; min-width: 0; }
.video-studio__reference-images { display: flex; flex-wrap: wrap; gap: 6px; }
.video-studio__reference-images div { position: relative; }
.video-studio__reference-images img { display: block; width: 90px; height: 68px; border: 1px solid var(--aito-ai-line); border-radius: 7px; object-fit: cover; }
.video-studio__reference-images > img { width: min(44%, 190px); height: auto; aspect-ratio: 16 / 9; }
.video-studio__reference-images button { position: absolute; inset: 3px 3px auto auto; background: var(--aito-ai-bg); }
.video-studio__analysis { padding: 10px; border: 1px solid var(--aito-ai-purple-line); border-radius: 8px; background: var(--aito-ai-purple-soft); }
.video-studio__analysis p { max-height: 240px; overflow: auto; overflow-wrap: anywhere; white-space: pre-wrap; }
.video-studio__analysis button { justify-self: start; }
.video-studio__generated video, .video-studio__rendered, .video-studio__reference-preview { display: block; width: 100%; max-height: 420px; border-radius: 8px; background: var(--aito-ai-bg); }
.video-studio__reference-preview { max-height: 220px; }
.video-studio__artwork-preview { object-fit: contain; }
.video-studio__dialog { width: min(620px, 95vw); background: var(--aito-ai-surface); color: var(--aito-ai-text); }
.video-studio__dialog h2 { margin: 0 0 8px; font-size: 1.15rem; }
.video-studio__dialog-list { display: grid; gap: 10px; }
.video-studio__component-dialog { display: flex; flex-direction: column; overflow: hidden; }
.video-studio__component-dialog > .video-studio__scene-heading { flex: none; border-bottom: 1px solid var(--aito-ai-line); }
.video-studio__component-dialog-title { display: flex; align-items: center; gap: 9px; min-width: 0; overflow-wrap: anywhere; }
.video-studio__component-dialog-title .q-icon { flex: none; color: var(--aito-ai-accent); }
.video-studio__component-dialog-body { min-height: 0; grid-template-columns: minmax(0, 1fr); overflow: auto; overscroll-behavior: contain; }
.video-studio__component-asset { display: grid; grid-template-columns: clamp(72px, 24vw, 138px) minmax(0, 1fr) auto; align-items: center; gap: 8px; min-width: 0; padding: 8px; border: 1px solid var(--aito-ai-line); border-radius: 9px; background: var(--aito-ai-panel); }
.video-studio__component-asset-preview { display: grid; place-items: center; width: 100%; max-height: 88px; aspect-ratio: 16 / 10; overflow: hidden; border-radius: 6px; color: var(--aito-ai-accent); background: var(--aito-ai-bg); }
.video-studio__component-asset-preview :is(img, video) { display: block; width: 100%; height: 100%; min-width: 0; min-height: 0; object-fit: contain; }
.video-studio__component-asset-name { overflow-wrap: anywhere; font-size: .82rem; }
.video-studio__component-asset > audio { grid-column: 1 / -1; width: 100%; min-width: 0; }
.video-studio__plan { width: min(760px, 95vw); display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--aito-ai-purple-line); }
.video-studio__plan-header { display: flex; justify-content: space-between; align-items: flex-start; background: linear-gradient(130deg, var(--aito-ai-purple-soft), var(--aito-ai-panel)); }
.video-studio__plan-header p { margin: 0; color: var(--aito-ai-muted); }
.video-studio__plan-body { display: grid; gap: 16px; overflow-y: auto; max-height: min(72dvh, 760px); overscroll-behavior: contain; }
.video-studio__plan-editor { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-items: start; }
.video-studio__plan-editor .q-btn, .video-studio__plan-actions .q-btn { color: var(--aito-ai-purple); }
.video-studio__plan-actions { flex-wrap: wrap; }
.video-studio__plan-card { display: grid; gap: 9px; padding: 12px; border: 1px solid var(--aito-ai-line); border-radius: 10px; background: var(--aito-ai-panel); }
.video-studio__plan-card .video-studio__scene-heading { color: var(--aito-ai-accent); }
.video-studio__dialog label { display: grid; gap: 5px; }
.video-studio__dialog input, .video-studio__dialog textarea, .video-studio__dialog select { padding: 9px; min-width: 0; border: 1px solid var(--aito-ai-line); border-radius: 8px; color: var(--aito-ai-text); background: var(--aito-ai-bg); }
.video-studio__inventory-item { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; padding: 8px 4px; border-bottom: 1px solid var(--aito-ai-line); }
.video-studio__inventory-item span { display: grid; flex: 1; min-width: 95px; overflow-wrap: anywhere; color: var(--aito-ai-muted); }
.video-studio__inventory-item span strong { color: var(--aito-ai-text); }
.video-studio__component-thumb { width: 48px; height: 42px; border-radius: 6px; object-fit: cover; }
.video-studio__actions [aria-pressed=true] { color: var(--aito-ai-accent); border-color: var(--aito-ai-accent-strong); }
.video-studio__draft { flex-wrap: wrap; }
html[data-aito-ia-theme='light'] .video-studio { background: var(--aito-ai-glow), var(--aito-ai-bg); }
html[data-aito-ia-theme='light'] .video-studio__panel { background: var(--aito-ai-surface); box-shadow: 0 10px 30px var(--aito-ai-shadow); }
html[data-aito-ia-theme='light'] .video-studio__aspect-icon { color: var(--aito-ai-accent); }
html[data-aito-ia-theme='light'] .video-studio__grid--code > .video-studio__preview--code {
  border-color: var(--aito-ai-line);
  background: linear-gradient(145deg, var(--aito-ai-accent-soft), var(--aito-ai-surface) 52%);
}
html[data-aito-ia-theme='light'] .video-studio__delete-clip { color: var(--aito-ai-error); }
html[data-aito-ia-theme='light'] .video-studio__delete-clip:hover:not(:disabled) {
  color: var(--aito-ai-error);
  border-color: var(--aito-ai-error-line);
  background: var(--aito-ai-error-soft);
}
@media (max-width: 900px) {
  .video-studio__grid, .video-studio__grid--generate { grid-template-columns: minmax(0, 1fr); }
  .video-studio__grid > * { grid-column: 1 !important; grid-row: auto !important; order: 3; }
  .video-studio__grid > .video-studio__tabs { order: 1; width: 100%; }
  .video-studio__grid > .video-studio__reference-galleries { order: 6; }
  .video-studio__catalog { order: 3; }
  .video-studio__preview { order: 3; }
  .video-studio__editor { order: 5; }
  .video-studio__grid--voice .video-studio__editor { order: 3; }
  .video-studio__grid--code .video-studio__editor { order: 3; }
  .video-studio__preview--code { order: 4; }
}
@media (max-width: 640px) {
  .video-studio__bar { grid-template-columns: minmax(0, 1fr) auto; padding: calc(6px + env(safe-area-inset-top, 0px)) 8px 6px; gap: 5px; }
  .video-studio__header-start { gap: 2px; }
  .video-studio__header-start .q-btn { min-width: 38px; min-height: 40px; }
  .video-studio__brand { gap: 3px; font-size: .94rem; }
  .video-studio__brand img { width: 30px; height: 30px; }
  .video-studio__mode { grid-row: 2; grid-column: 1 / -1; }
  .video-studio__account { gap: 4px; }
  .video-studio__account :is(button, a) { white-space: nowrap; font-size: .76rem; }
  .video-studio__intro { align-items:center; display:grid; grid-template-columns:minmax(0,1fr) auto; gap:8px; margin-bottom: 15px; }
  .video-studio__intro h1 { font-size: 1.85rem; }
  .video-studio__intro p { margin-top: 4px; }
  .video-studio__tabs :deep(.q-tab__label) { font-size: .78rem; }
  .video-studio__tabs :deep(.q-tab__content) { gap: 4px; }
}
@media (max-width: 760px) {
  .video-studio__tabs { display:grid; grid-template-columns:minmax(0,1fr); gap:4px; padding:5px 7px 7px; border-radius:18px!important; }
  .video-studio__main-tabs { width:100%; min-width:0; }
  .video-studio__tabs :deep(.q-tab) { padding-inline:10px; }
  .video-studio__create-video-tab { width:100%; min-height:38px; }
}
.video-studio__preview { scroll-margin-top: calc(var(--video-header-height, 104px) + 72px); }
.video-studio__scene-edit-title { display:flex; align-items:center; gap:.75rem; }
.video-studio__scene-edit-title img { width:84px; height:54px; object-fit:contain; background:#141518; border-radius:6px; }
.video-studio__scene-edit-title small { display:block; font-size:.85rem; overflow-wrap:anywhere; }
.video-studio__transition-boundaries img { display:block; width:100%; height:75px; object-fit:contain; margin-top:.25rem; }
@media (max-width:900px) {
  .video-studio__master-overview { order:2; gap:2px; padding:3px; }
  .video-studio__master-overview button { min-width:40px; min-height:40px; padding:0 5px; gap:3px; }
  .video-studio__master-overview .master-bar__buttons { gap:0; }
  .video-studio__master-overview button:not(.master-bar__toggle) span { display:none; }
  .video-studio__master-overview .master-bar__export { padding:0 12px; font-size:.8rem; }
  .video-studio__grid--master { --stage-height:clamp(196px,calc(100dvh - var(--master-top) - 407px - env(safe-area-inset-bottom)),525px); gap:6px; }
  .video-studio__main--master { padding:6px 8px 60px; }
  .video-studio__main--master .video-studio__intro { margin:0 0 6px; }
  .master-cut { border-radius:15px; }
  .master-edits button { flex-direction:column; font-size:.7rem; gap:4px; min-height:48px; padding:0 10px; }
  .master-stage__empty p { font-size:.82rem; margin:6px auto 12px; max-width:24em; }
  .master-stage__empty button { font-size:.78rem; padding:0 10px; }
  .master-stage__mark { margin-bottom:12px; }
  .master-time { font-size:.75rem; margin-right:4px; }
  .master-cut .master-mode { padding:0 8px; }
  .master-cut .master-play { width:30px; }
  .video-studio__scene-edit { width:100%; align-content:start; overflow-y:auto; padding:max(12px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(20px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left)); }
  .video-studio__scene-edit-heading { position:sticky; top:0; z-index:1; background:#202126; padding-block:5px; }
  .video-studio__scene-edit :is(.video-studio__icon,.q-btn,.video-studio__secondary) { min-height:44px; }
}
@media (max-width:760px) {
  .video-studio__tabs.video-studio__tabs--scenes { display:flex; gap:4px; padding:3px 5px; }
  .video-studio__tabs--scenes .video-studio__create-video-tab { display:none; }
}
@media (max-width:520px) {
  .master-cut .master-mode span,.master-bar__toggle span { display:none; }
  .master-cut .master-mode { min-height:36px; width:36px; }
}
@media (max-width:370px) {
  .video-studio__master-overview button { min-width:35px; }
  .video-studio__master-overview .master-bar__export { padding:0 7px; }
  .master-stage__empty button { font-size:.72rem; padding:0 7px; gap:4px; }
  .master-time { font-size:.68rem; margin-right:0; }
}
@container master (max-width:760px) {
  .video-studio__master-overview .master-bar__buttons span { display:none; }
}
@media (max-height:730px) {
  .video-studio__grid--master { --stage-height:clamp(145px, calc(100dvh - var(--master-top) - 400px), 280px); }
  .master-stage__empty .master-stage__mark { display:none; }
  .video-studio__main--master .video-studio__intro { margin-bottom:0 !important; }
  .video-studio__main--master .video-studio__color-button { height:36px; width:36px; }
}
@media (max-width:760px) and (max-height:680px) {
  .master-stage:not(:has(.master-stage__empty)) { height:clamp(120px, calc(100dvh - var(--master-top) - 418px - env(safe-area-inset-bottom)), 145px); }
  .master-edits button { min-height:44px; gap:2px; }
}
@media (max-width:600px) {
  .video-studio__actions.scene-library-actions { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
  .scene-library-actions button:first-child { grid-column:1/-1; }
  .scene-library-actions button { padding:6px; min-height:40px; white-space:normal; }
}
.storyboard-picker { display:flex; flex-wrap:wrap; align-items:center; gap:10px; min-width:0; }
.storyboard-picker .q-field { flex:1 1 200px; min-width:0; }
@media (max-width:480px) {
  .storyboard-picker > * { width:100%; }
}
@media (max-width:900px) {
  .video-studio:has(.video-studio__main--master) .video-studio__header { transition:transform .2s ease; }
  .video-studio__header--hidden { transform:translateY(-110%); }
  .video-studio__main--master {
    --master-header:var(--video-header-height);
    padding:6px max(6px,env(safe-area-inset-right)) calc(78px + env(safe-area-inset-bottom)) max(6px,env(safe-area-inset-left));
  }
  .video-studio__main--immersive { --master-header:env(safe-area-inset-top, 0px); }
  .video-studio__grid--master {
    --master-top:calc(var(--master-header) + var(--video-tabs-height, 46px) + 10px);
    --before-editor:max(env(safe-area-inset-top), calc(var(--video-header-height) + 54px - var(--master-scroll, 0px)));
    min-height:calc(100dvh - 64px);
    align-content:start;
    gap:6px;
  }
  .video-studio__grid--master > .video-studio__tabs { top:calc(var(--master-header) + 4px); }
  .video-studio__grid--master :deep(.q-tabs__arrow) { height:100%; top:0; display:flex; align-items:center; }
  .video-studio__grid--master > .video-studio__master-overview { background:var(--aito-ai-surface); }
  .video-studio__grid--master > :is(.video-studio__tabs,.video-studio__master-overview) {
    position:sticky;
    transition:top .23s ease;
  }
  .video-studio__grid--master .master-preview { margin-top:5px; }
  .video-studio__grid--master .master-cut {
    display:flex;
    flex-direction:column;
    min-height:calc(100dvh - var(--video-tabs-height, 46px) - 149px - var(--before-editor) - env(safe-area-inset-bottom));
  }
  .video-studio__grid--master .master-stage { height:auto; flex:1 0 130px; }
  .video-studio__grid--master .master-stage:has(.master-stage__empty) { min-height:225px; }
}
@media (max-width:900px) and (prefers-reduced-motion:reduce) {
  .video-studio:has(.video-studio__main--master) .video-studio__header,
  .video-studio__grid--master > :is(.video-studio__tabs,.video-studio__master-overview) { transition:none; }
}
</style>
