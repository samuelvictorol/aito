<script setup>
import { computed, onBeforeUnmount, shallowRef, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'boot/axios'
import AitoComponentPrompt from './AitoComponentPrompt.vue'
import { studioPromptLength, studioPromptRequest } from 'src/services/aitoiaStudioPrompt'
import { aitoTokenCost, aitoTokens } from 'src/composables/useAitoIA'
import { useAitoIATheme } from 'src/composables/useAitoIATheme'
import { readAnswer } from 'src/services/aitoiaChat'
import { checkImageReference, putImageReference } from 'src/services/aitoiaVideoRemote'
import { visualComponentFile } from 'src/services/aitoiaComponentMedia'
import { exportMarketingImage, prepareMarketingReference, readMarketingImage } from 'src/services/aitoiaMarketingLocal'
import { downloadAitoIAFile } from 'src/services/aitoiaArchive'
import { setMarketingJobStatus } from 'src/services/aitoiaGenerationActivity'
import { openaiMarketingModelOptions } from 'src/services/aitoiaMarketingModels'
import { maxStoryboardPromptLength, storyboardLimits, storyboardType, storyboardFormats, storyboardStyles, storyboardLenses, storyboardShots, storyboardPanels,
  storyboardFormat, storyboardReferences, composeStoryboardPrompt, newStoryboardScript, newStoryboardScene } from 'src/services/aitoiaStoryboard'

const props = defineProps({
  components: { type: Array, default: () => [] }, access: { type: Function, required: true },
  run: { type: Function, required: true }, allowCredits: { type: Function, required: true }, persist: { type: Function, required: true },
  saveComponent: { type: Function, required: true }, signedIn: Boolean, adminMode: Boolean, accountId: String,
  projectId: String, walletId: String, models: Array, tokensPerUsd: Number, storageError: String, blocked: Boolean, busy: String,
})
const modelValue = defineModel({ type: Object, required: true })
const studio = shallowRef(modelValue.value)
watch(modelValue, value => { studio.value = value }, { flush: 'sync' })
const emit = defineEmits(['login', 'balance', 'use-video', 'master'])
const $q = useQuasar()
const { isDark } = useAitoIATheme()
const scriptOpen = ref(false)
const exampleOpen = ref(false)
const scriptsPanel = ref(null)
function showScripts() {
  scriptOpen.value = true
  scriptsPanel.value?.$el.scrollIntoView({ block: 'start' })
}
const imageOpen = ref(true)
const generatorPanel = ref(null)
const catalog = shallowRef(null)
const catalogBusy = ref(false)
const catalogError = ref('')
const error = ref('')
const notice = ref('')
const quote = shallowRef(null)
const aiAction = ref('')
const planningModelId = ref('')
const pendingStatus = ref('')
const jobCheck = ref(0)
const imageInput = ref(null)
const dragOver = ref(false)
const fullImage = ref(false)
const previews = shallowRef(new Map())
let catalogRequest

const editor = computed(() => studio.value.editor)
const script = computed(() => studio.value.scripts.find(item => item.id === studio.value.selectedScriptId))
const scene = computed(() => script.value?.scenes.find(item => item.id === studio.value.selectedSceneId))
const linkedScript = computed(() => studio.value.scripts.find(item => item.id === editor.value.scriptId))
const linkedScene = computed(() => linkedScript.value?.scenes.find(item => item.id === editor.value.sceneId))
const resultList = computed(() => studio.value.resultIds.map(id => props.components.find(item => item.id === id)).filter(item => item?.file instanceof Blob))
const selectedResult = computed(() => resultList.value.find(item => item.id === studio.value.selectedResultId) || resultList.value[0])
const modelChoices = computed(() => [
  ...openaiMarketingModelOptions(catalog.value, editor.value.formatId).filter(model => !model.disable).map(model => ({
    ...model, maxReferences: catalog.value.maxReferences, promptLimit: catalog.value.maxPromptCharacters, resolutions: [],
  })),
  ...(catalog.value?.imageModels || []).filter(model => model.quantityOptions?.includes(1)).map(model => ({ ...model,
    label: model.familyLabel + ' · ' + model.label })),
])
const imageModel = computed(() => modelChoices.value.find(item => item.id === editor.value.modelId))
const lens = computed(() => storyboardLenses.find(item => item.value === editor.value.lens))
const assets = computed(() => storyboardReferences(editor.value, props.components))
const referenceCount = computed(() => assets.value.references.length)
const selectedComponents = computed(() => props.components.filter(item => editor.value.componentIds.includes(item.id)))
const limit = computed(() => Math.min(storyboardLimits.references, imageModel.value?.maxReferences ?? storyboardLimits.references))
const composedPrompt = computed(() => composeStoryboardPrompt(editor.value, linkedScript.value, linkedScene.value))
const promptLimit = computed(() => imageModel.value?.promptLimit || 20000)
const hint = computed(() => {
  if (selectedComponents.value.length > storyboardLimits.components) return 'Selecione até seis componentes.'
  if (referenceCount.value > limit.value) return limit.value ? 'Remova referências ou desmarque componentes. O modelo admite até ' + limit.value + '.'
    : 'Este modelo não aceita referências. Escolha outro modelo ou remova as imagens.'
  if (referenceCount.value < (imageModel.value?.minReferences || 0)) return 'Este modelo exige pelo menos ' + imageModel.value.minReferences + ' imagens de referência.'
  if (studioPromptLength(composedPrompt.value) + studioPromptLength(assets.value.componentText.join('\n\n')) > promptLimit.value) return 'Reduza a descrição, o roteiro ou os componentes para o limite de caracteres do modelo.'
  return ''
})
const locked = computed(() => props.blocked || !!props.busy || !!quote.value || Boolean(studio.value.pending))
const chatModel = computed(() => (props.models || []).find(item => item.id === planningModelId.value) ||
  (props.models || []).find(item => /mini/i.test(item.id)) ||
  (props.models || []).find(item => item.id === 'gpt-6.1-sol') || (props.models || [])[0])
const tokenCost = cents => aitoTokenCost(cents, props.tokensPerUsd)
function imagePrice(model) {
  const estimate = model.estimatedAitoTokensPerImage
  return Number.isFinite(estimate) && estimate >= 0 ? `≈ ${aitoTokens(estimate)} AitoTokens/imagem` : 'Preço sob cotação'
}

function update(values) {
  studio.value = { ...studio.value, ...values }
  modelValue.value = studio.value
}
function edit(values) { update({ editor: { ...editor.value, ...values } }) }
function selectScript(id) {
  const chosen = studio.value.scripts.find(item => item.id === id)
  update({ selectedScriptId: id, selectedSceneId: chosen?.scenes[0]?.id || '' })
}
function addScript() {
  if (locked.value || studio.value.scripts.length >= storyboardLimits.scripts) return
  const next = newStoryboardScript({ title: 'Roteiro ' + (studio.value.scripts.length + 1) })
  update({ scripts: [...studio.value.scripts, next], selectedScriptId: next.id, selectedSceneId: '' })
}
function editScript(values, id = script.value?.id) {
  if (!id) return
  update({ scripts: studio.value.scripts.map(item => item.id === id ? { ...item, ...values } : item) })
}
function addScene() {
  if (!script.value || locked.value || script.value.scenes.length >= storyboardLimits.scenes) return
  const next = newStoryboardScene({ title: 'Cena ' + (script.value.scenes.length + 1) })
  update({ scripts: studio.value.scripts.map(item => item.id === script.value.id ? { ...item, scenes: [...item.scenes, next] } : item),
    selectedSceneId: next.id })
}
function editScene(values) {
  if (!scene.value) return
  editScript({ scenes: script.value.scenes.map(item => item.id === scene.value.id ? { ...item, ...values } : item) })
}
function moveScene(delta) {
  const scenes = [...script.value.scenes], index = scenes.findIndex(item => item.id === scene.value?.id)
  if (index < 0 || !scenes[index + delta]) return
  ;[scenes[index], scenes[index + delta]] = [scenes[index + delta], scenes[index]]
  editScript({ scenes })
}
function removeScript() {
  if (!script.value) return
  const id = script.value.id
  $q.dialog({ title: 'Remover roteiro?', message: 'As imagens já salvas continuarão nos componentes do projeto.',
    cancel: true, persistent: true, ok: { label: 'Remover', color: 'negative' } }).onOk(() => {
    const scripts = studio.value.scripts.filter(item => item.id !== id)
    const nextEditor = editor.value.scriptId === id ? { ...editor.value, scriptId: '', sceneId: '' } : editor.value
    update({ scripts, selectedScriptId: scripts[0]?.id || '', selectedSceneId: scripts[0]?.scenes[0]?.id || '', editor: nextEditor })
  })
}
function removeScene() {
  if (!scene.value) return
  const scriptId = script.value.id, sceneId = scene.value.id
  $q.dialog({ title: 'Remover cena do roteiro?', message: 'A imagem salva continuará nos componentes do projeto.',
    cancel: true, persistent: true, ok: { label: 'Remover', color: 'negative' } }).onOk(() => {
    const current = studio.value.scripts.find(item => item.id === scriptId)
    if (!current) return
    const scenes = current.scenes.filter(item => item.id !== sceneId)
    update({ scripts: studio.value.scripts.map(item => item.id === scriptId ? { ...item, scenes } : item),
      selectedSceneId: scenes[0]?.id || '', editor: editor.value.sceneId === sceneId ? { ...editor.value, sceneId: '' } : editor.value })
  })
}
function prepareScene() {
  if (!scene.value) return
  edit({ title: scene.value.title, prompt: scene.value.prompt, componentIds: [...scene.value.componentIds],
    scriptId: script.value.id, sceneId: scene.value.id })
  imageOpen.value = true
  generatorPanel.value?.$el.scrollIntoView({ block: 'start' })
}
function attachResultToScene() {
  if (!scene.value || !selectedResult.value) return
  editScene({ imageId: selectedResult.value.id })
  notice.value = 'Imagem vinculada à cena.'
  void props.persist()
}
function linkEditor(id) {
  const wanted = studio.value.scripts.find(item => item.id === id)
  edit({ scriptId: id || '', sceneId: wanted?.scenes[0]?.id || '' })
}

async function loadCatalog() {
  catalogRequest?.abort()
  const request = new AbortController()
  catalogRequest = request
  catalogBusy.value = true; catalogError.value = ''
  try {
    const client = props.adminMode ? props.access() : api
    const { data } = await client.get('/aitoia/marketing/catalog', { signal: request.signal })
    if (!request.signal.aborted) catalog.value = data.data
  } catch {
    if (!request.signal.aborted) catalogError.value = 'Não foi possível carregar os modelos de imagem.'
  } finally { if (catalogRequest === request) catalogBusy.value = false }
}
watch(() => props.adminMode, loadCatalog, { immediate: true })
watch([modelChoices, () => editor.value.modelId, () => editor.value.resolution], () => {
  if (!catalog.value || !modelChoices.value.length) return
  const model = imageModel.value || (editor.value.modelId === 'openai' && modelChoices.value.find(item => item.default)) || modelChoices.value[0]
  const resolution = model.resolutions.includes(editor.value.resolution) ? editor.value.resolution : model.resolutions[0] || ''
  if (model.id !== editor.value.modelId || resolution !== editor.value.resolution) edit({ modelId: model.id, resolution })
})
watch(() => props.walletId, () => { quote.value = null })

watch(() => [...editor.value.references, ...resultList.value.map(item => item.file),
  ...studio.value.scripts.flatMap(script => script.scenes).map(scene => props.components.find(item => item.id === scene.imageId)?.file).filter(Boolean)], files => {
  const next = new Map()
  for (const file of files) next.set(file, previews.value.get(file) || URL.createObjectURL(file))
  for (const [file, url] of previews.value) if (!next.has(file)) URL.revokeObjectURL(url)
  previews.value = next
}, { immediate: true })

async function addReferences(files) {
  if (!props.signedIn) { emit('login'); return }
  if (locked.value) return
  const added = Array.from(files || [])
  if (!added.length) return
  if (referenceCount.value + added.length > limit.value) { error.value = 'Você pode usar até ' + limit.value + ' referências no modelo selecionado.'; return }
  await props.run('storyboard-references', async signal => {
    error.value = ''
    try {
      const prepared = []
      for (const file of added) {
        const blob = await prepareMarketingReference(file, catalog.value?.maxReferenceBytes || 768 * 1024)
        signal.throwIfAborted()
        prepared.push(new File([blob], file.name || 'Referencia.webp', { type: blob.type }))
      }
      edit({ references: [...editor.value.references, ...prepared] })
      await props.persist()
    } catch (cause) { if (!signal.aborted) error.value = cause.message }
  })
}
function onPaste(event) {
  const files = Array.from(event.clipboardData?.files || []).filter(file => file.type.startsWith('image/'))
  if (files.length) { event.preventDefault(); event.stopPropagation(); void addReferences(files) }
}
function chooseReferenceInput() {
  if (!props.signedIn) { emit('login'); return }
  imageInput.value?.click()
}

function fail(cause) { error.value = cause.response?.data?.message || cause.message || 'Não foi possível concluir a solicitação.' }
function beginAI(action) {
  if (locked.value || !props.allowCredits()) return
  if (!chatModel.value) { error.value = 'A IA de texto está temporariamente indisponível.'; return }
  aiAction.value = action
}
async function useAI() {
  const action = aiAction.value
  aiAction.value = ''
  if (!action || !props.allowCredits() || !chatModel.value) return
  const model = chatModel.value, access = props.access()
  const targetScript = script.value, targetScene = scene.value
  const text = action === 'script' ? targetScript?.brief || '' : action === 'scene' ? targetScene?.prompt || '' : editor.value.prompt
  if (!text.trim()) return
  await props.run('storyboard-text', async signal => {
    error.value = ''
    try {
      const instructions = action === 'script'
        ? `Crie um roteiro audiovisual em português brasileiro com até ${storyboardLimits.scenes} cenas. Use planos claros, continuidade de personagens e cenário, início, desenvolvimento e conclusão. Retorne somente JSON {"scenes":[{"title":"", "prompt":"descrição visual, ação, câmera e iluminação","duration":5,"componentIds":[]}]}. Use componentes somente pelos IDs fornecidos. Duração de cada cena 1–30 segundos.`
        : 'Otimize esta descrição para geração visual. Preserve o objetivo e os nomes de componentes citados. Descreva ação, composição, consistência visual, luz, enquadramento e detalhes relevantes. Retorne só a descrição, sem explicações.'
      const context = props.components.slice(0, 30).map(item => ({ id: item.id, title: item.title, type: item.type, prompt: (item.prompt || '').slice(0, 220) }))
      const { data } = await access.post('/aitoia/responses', { model: model.id, walletId: props.walletId,
        ...(model.efforts?.length && { reasoning: { effort: model.efforts.includes('low') ? 'low' : model.efforts[0] } }),
        input: [{ role: 'user', content: instructions + '\nFormato: ' + storyboardFormat(editor.value.formatId).label + '\nDescrição: ' + text +
          '\nComponentes: ' + JSON.stringify(context) }] },
      { headers: { 'X-Aito-Request-Id': crypto.randomUUID() }, signal })
      signal.throwIfAborted()
      if (!access.current()) return
      const answer = readAnswer(data).trim()
      if (!answer) throw Error('A IA não retornou uma descrição.')
      if (action === 'script') {
        let created
        try { created = JSON.parse(answer.replace(/^```(?:json)?\s*|\s*```$/gi, '')).scenes }
        catch { throw Error('A IA não retornou um roteiro válido. Tente novamente.') }
        if (!Array.isArray(created) || !created.length || created.length > storyboardLimits.scenes) throw Error('A IA não retornou cenas válidas.')
        const valid = new Set(props.components.map(item => item.id))
        const scenes = created.map(item => newStoryboardScene({ ...item, id: undefined, imageId: undefined,
          componentIds: Array.isArray(item.componentIds) ? item.componentIds.filter(id => valid.has(id)) : [] }))
        if (!scenes.every(item => item.prompt.trim())) throw Error('O roteiro precisa de uma descrição em cada cena.')
        update({ scripts: studio.value.scripts.map(item => item.id === targetScript.id ? { ...item, scenes } : item),
          selectedSceneId: scenes[0].id })
      } else if (action === 'scene') {
        editScript({ scenes: targetScript.scenes.map(item => item.id === targetScene.id ? { ...item, prompt: answer.slice(0, maxStoryboardPromptLength) } : item) }, targetScript.id)
      } else edit({ prompt: answer.slice(0, maxStoryboardPromptLength) })
      await props.persist()
      notice.value = 'Descrição atualizada com IA.'
    } catch (cause) { if (!signal.aborted) fail(cause) }
    finally { if (access.current()) emit('balance') }
  })
}

async function prepareQuote() {
  if (!props.allowCredits()) return
  if (locked.value || !props.projectId || !imageModel.value || hint.value || !editor.value.prompt.trim()) return
  const access = props.access(), model = imageModel.value
  const input = { walletId: props.walletId, format: editor.value.formatId, referenceCount: referenceCount.value, purpose: 'storyboard',
    model: model.id === 'openai' ? undefined : model.id }
  const meta = { requestId: crypto.randomUUID(), title: editor.value.title.trim() || linkedScene.value?.title ||
    editor.value.prompt.trim().slice(0, 64), prompt: composedPrompt.value, mode: editor.value.mode, formatId: editor.value.formatId,
  scriptId: editor.value.scriptId, sceneId: editor.value.sceneId, submittedAt: Date.now() }
  const references = [...assets.value.references], componentText = [...assets.value.componentText]
  await props.run('storyboard-quote', async signal => {
    error.value = ''; notice.value = ''
    try {
      const prepared = []
      for (const item of references) {
        const file = await visualComponentFile(item.file, { signal })
        prepared.push(await prepareMarketingReference(file, catalog.value?.maxReferenceBytes || 768 * 1024))
      }
      signal.throwIfAborted()
      let body = { ...input, prompt: meta.prompt, components: componentText }
      if (model.openai) {
        body.references = await Promise.all(prepared.map(readMarketingImage))
      } else {
        const imageReferenceTokens = []
        for (const file of prepared) {
          const { data } = await access.post('/aitoia/video/references', { walletId: input.walletId, contentType: checkImageReference(file), sizeBytes: file.size }, { signal })
          imageReferenceTokens.push(await putImageReference(file, data.data, signal))
        }
        Object.assign(body, { model: model.id, resolution: editor.value.resolution, count: 1, imageReferenceTokens })
      }
      const { data } = await access.post('/aitoia/marketing/quote', studioPromptRequest(model.openai ? { ...input, prompt: body.prompt } : body), { signal })
      signal.throwIfAborted()
      if (!access.current()) return
      if (!Number.isFinite(data.data?.maxBilledUsdCents)) throw Error('Preço indisponível. Atualize o catálogo.')
      quote.value = { body: { ...body, ...data.data }, meta, model: model.label }
    } catch (cause) { if (!signal.aborted) fail(cause) }
  })
}

async function acceptResult(blob, meta) {
  const component = { id: meta.requestId, type: meta.mode === 'board' ? storyboardType : 'Cenas', title: meta.title,
    prompt: meta.prompt, file: new File([blob], 'Storyboard.png', { type: blob.type }), kind: 'storyboard' }
  props.saveComponent(component)
  const scripts = studio.value.scripts.map(item => item.id === meta.scriptId ? { ...item, scenes: item.scenes.map(scene =>
    scene.id === meta.sceneId ? { ...scene, imageId: component.id } : scene) } : item)
  update({ scripts, pending: null, resultIds: [component.id, ...studio.value.resultIds.filter(id => id !== component.id)].slice(0, storyboardLimits.results),
    selectedResultId: component.id })
  await props.persist()
  if (!props.storageError) notice.value = 'Imagem pronta e salva em Componentes → ' + component.type + '.'
}
async function generate() {
  const confirmed = quote.value
  if (!confirmed || confirmed.body.walletId !== props.walletId || !props.allowCredits()) return
  quote.value = null
  const access = props.access()
  const { body, meta } = confirmed
  await props.run('storyboard-generate', async signal => {
    error.value = ''
    try {
      if (body.imageReferenceTokens) {
        update({ pending: meta })
        await props.persist()
        // The job ID must survive a lost response or reload.
        if (props.storageError) { update({ pending: null }); throw Error(props.storageError) }
        signal.throwIfAborted()
        await access.post('/aitoia/marketing/generations', studioPromptRequest(body), { signal, headers: { 'X-Aito-Request-Id': meta.requestId } })
        return
      }
      const { data } = await access.post('/aitoia/marketing/generations', studioPromptRequest(body), { signal, timeout: 180000,
        headers: { 'X-Aito-Request-Id': meta.requestId } })
      const blob = await exportMarketingImage(data.data.image, storyboardFormat(meta.formatId), { fit: meta.mode === 'board' ? 'contain' : 'cover' })
      signal.throwIfAborted()
      if (access.current()) await acceptResult(blob, meta)
    } catch (cause) {
      const status = cause.response?.status
      if (body.imageReferenceTokens && status >= 400 && status < 500 && ![408, 409, 429].includes(status)) { update({ pending: null }); await props.persist() }
      if (!signal.aborted) fail(cause)
    } finally { if (access.current()) emit('balance') }
  })
}

watch([() => studio.value.pending?.requestId, () => props.busy, () => props.blocked, () => props.accountId, () => props.projectId, jobCheck],
  ([requestId, busy, blocked, owner, project], _, onCleanup) => {
    if (!requestId || busy || blocked || !owner || !project) return
    const meta = studio.value.pending, access = props.access(), controller = new AbortController(), { signal } = controller
    let timer, delay = 1800
    const current = () => !signal.aborted && access.current() && props.projectId === project && studio.value.pending?.requestId === requestId
    onCleanup(() => { controller.abort(); clearTimeout(timer) })
    async function poll() {
      try {
        pendingStatus.value = 'Acompanhando a geração de imagem…'
        const endpoint = '/aitoia/marketing/jobs/' + requestId
        const { data } = await access.get(endpoint, { signal })
        if (!current()) return
        const result = data.data
        setMarketingJobStatus(owner, requestId, result.status)
        if (result.status === 'failed') {
          update({ pending: null }); error.value = result.message || 'A geração foi encerrada sem imagem.'
          await props.persist(); emit('balance'); return
        }
        if (result.status === 'completed') {
          const response = await access.get(endpoint + '/images/0', { signal, responseType: 'blob' })
          const image = await exportMarketingImage(response.data, storyboardFormat(meta.formatId), { fit: meta.mode === 'board' ? 'contain' : 'cover' })
          if (!current()) return
          await acceptResult(image, meta); emit('balance'); return
        }
        if (result.status === 'reconciliation') pendingStatus.value = 'O provedor está confirmando a geração e sua cobrança.'
      } catch (cause) {
        if (!current()) return
        if (cause.response?.status === 410) {
          update({ pending: null }); error.value = 'A imagem expirou no provedor.'; await props.persist(); emit('balance'); return
        }
        pendingStatus.value = cause.response?.status === 404 ? 'Geração ainda não localizada no provedor. Verificando novamente…'
          : 'A conexão com o provedor não está disponível. Tentando novamente…'
      }
      if (current()) { timer = setTimeout(poll, delay); delay = Math.min(12000, delay + 1200) }
    }
    void poll()
  }, { immediate: true })

function stopTracking() {
  $q.dialog({ title: 'Encerrar acompanhamento?', message: 'A geração pode continuar no provedor e ser cobrada. A imagem poderá ser consultada no histórico enquanto estiver disponível.',
    cancel: true, persistent: true, ok: { label: 'Encerrar acompanhamento' } }).onOk(() => { update({ pending: null }); void props.persist(); emit('balance') })
}

onBeforeUnmount(() => {
  catalogRequest?.abort()
  for (const url of previews.value.values()) URL.revokeObjectURL(url)
})
</script>

<template>
  <section class="storyboard" aria-label="Criar Storyboard" @paste="onPaste">
    <header class="storyboard__hero">
      <div class="storyboard__hero-copy">
        <h2><q-icon name="mdi-view-dashboard-edit-outline" /> Criar storyboard</h2>
        <p>Organize o roteiro e visualize enquadramentos antes de produzir o vídeo.</p>
        <q-btn no-caps outline icon="mdi-script-text-outline" label="Roteiros e cenas" @click="showScripts" />
        <small>{{ studio.scripts.length }} {{ studio.scripts.length === 1 ? 'roteiro' : 'roteiros' }} · {{ resultList.length }} {{ resultList.length === 1 ? 'imagem' : 'imagens' }}</small>
      </div>
      <button type="button" class="storyboard__example" aria-label="Ampliar exemplo de storyboard" @click="exampleOpen = true">
        <img src="/aitoia-storyboard-example.webp" width="1120" height="630" alt="Prancha de seis quadros com um robô seguindo um pássaro de papel ao pôr do sol" />
        <span><q-icon name="mdi-magnify-plus-outline" size="16px" /> Ver exemplo</span>
      </button>
    </header>

    <q-expansion-item ref="generatorPanel" v-model="imageOpen" icon="mdi-image-multiple-outline" label="Gerar Imagem ou Storyboard" class="storyboard__section">
      <div class="storyboard__body storyboard__generator">
        <div class="storyboard__stack">
          <slot name="project" />
          <q-btn-toggle spread no-caps unelevated :model-value="editor.mode" :options="[{ label: 'Imagem única', value: 'image', icon: 'mdi-image-outline' },
            { label: 'Prancha storyboard', value: 'board', icon: 'mdi-view-grid-outline' }]" toggle-color="teal-7" class="storyboard__toggle"
            :disable="locked" @update:model-value="value => edit({ mode: value })" />
          <div class="storyboard__form-row">
            <q-input outlined dense :dark="isDark" :model-value="editor.title" label="Nome da imagem" maxlength="80" :disable="locked" @update:model-value="value => edit({ title: value })" />
            <q-select v-if="editor.mode === 'board'" outlined dense :dark="isDark" :model-value="editor.panels" label="Quadros da prancha" :options="storyboardPanels"
              :disable="locked" @update:model-value="value => edit({ panels: value })" />
          </div>
          <div v-if="studio.scripts.length" class="storyboard__form-row">
            <q-select outlined dense clearable :dark="isDark" :model-value="editor.scriptId" :options="studio.scripts" option-label="title" option-value="id"
              emit-value map-options label="Vincular ao roteiro" :disable="locked" @update:model-value="linkEditor" />
            <q-select v-if="linkedScript" outlined dense clearable :dark="isDark" :model-value="editor.sceneId" :options="linkedScript.scenes" option-label="title"
              option-value="id" emit-value map-options label="Cena vinculada" :disable="locked" @update:model-value="value => edit({ sceneId: value || '' })" />
          </div>
          <AitoComponentPrompt :model-value="editor.prompt" :component-ids="editor.componentIds" :components="components"
            label="Descreva a cena ou a sequência de quadros" placeholder="Ex.: personagem encontra um objeto, observa os detalhes e muda de direção. Mostre a sequência em planos diferentes."
            :maxlength="maxStoryboardPromptLength" :rows="5" long-prompt-attachment :disabled="locked" @update:model-value="value => edit({ prompt: value })"
            @update:component-ids="value => edit({ componentIds: value })" />
          <q-btn outline dense no-caps icon="mdi-auto-fix" label="Otimizar descrição com IA" :disable="locked || !editor.prompt.trim()" @click="beginAI('image')" />
          <q-input outlined dense :dark="isDark" :model-value="editor.style" label="Estilo visual" maxlength="220"
            placeholder="Escolha uma sugestão ou escreva seu estilo" :disable="locked" @update:model-value="value => edit({ style: value })" />
          <div class="storyboard__style-strip">
            <q-chip clickable v-for="style in storyboardStyles" :key="style" :outline="editor.style !== style" color="teal-7" text-color="white"
              :selected="editor.style === style" :disable="locked" @click="edit({ style })">{{ style }}</q-chip>
          </div>
          <div class="storyboard__form-row">
            <q-select outlined dense :dark="isDark" :model-value="editor.lens" :options="storyboardLenses" option-label="label" option-value="value"
              emit-value map-options label="Lente" :hint="lens?.note" :disable="locked" @update:model-value="value => edit({ lens: value })" />
            <q-select outlined dense :dark="isDark" :model-value="editor.shot" :options="storyboardShots" label="Ângulo / plano" :disable="locked" @update:model-value="value => edit({ shot: value })" />
          </div>
          <div class="storyboard__formats">
            <button v-for="format in storyboardFormats" :key="format.id" type="button" :aria-pressed="editor.formatId === format.id" :disabled="locked"
              @click="edit({ formatId: format.id })"><q-icon :name="format.icon" size="21px" />{{ format.label }}</button>
          </div>
          <q-select outlined stack-label :dark="isDark" :model-value="editor.modelId" :options="modelChoices" option-label="label" option-value="id" emit-value map-options
            :loading="catalogBusy" label="Modelo de imagem" :disable="locked || catalogBusy || !modelChoices.length" @update:model-value="value => edit({ modelId: value })">
            <template #selected><div v-if="imageModel" class="storyboard__selected-model">
              <strong>{{ imageModel.label }}</strong><small>{{ imagePrice(imageModel) }}</small>
            </div></template>
            <template #option="{ opt, itemProps }"><q-item v-bind="itemProps"><q-item-section>
              <q-item-label>{{ opt.label }}</q-item-label><q-item-label caption>{{ imagePrice(opt) }}</q-item-label>
            </q-item-section></q-item></template>
          </q-select>
          <div v-if="catalogError || (!catalogBusy && !modelChoices.length)" class="storyboard__status">{{ catalogError || 'Nenhum modelo de imagem disponível.' }}
            <q-btn flat dense no-caps icon="mdi-refresh" label="Atualizar" @click="loadCatalog" />
          </div>
          <q-select v-if="imageModel?.resolutions.length" outlined dense :dark="isDark" :model-value="editor.resolution" :options="imageModel.resolutions"
            label="Resolução" :disable="locked" @update:model-value="value => edit({ resolution: value })" />
          <input ref="imageInput" type="file" multiple accept="image/jpeg,image/png,image/webp" hidden @change="addReferences($event.target.files); $event.target.value = ''"/>
          <button class="storyboard__drop" :class="{ 'is-dragging': dragOver }" type="button" :disabled="locked || referenceCount >= limit"
            @click="chooseReferenceInput" @dragover.prevent="dragOver = true" @dragleave.prevent="dragOver = false"
            @drop.prevent="dragOver = false; addReferences($event.dataTransfer.files)">
            <q-icon name="mdi-image-plus-outline" size="24px" /><span><strong>Adicionar referências</strong><small>JPG, PNG ou WebP · {{ referenceCount }}/{{ limit }} incluindo componentes</small></span>
          </button>
          <div v-if="editor.references.length" class="storyboard__refs">
            <div v-for="(file, index) in editor.references" :key="index"><img :src="previews.get(file)" :alt="file.name || 'Referência'" />
              <q-btn flat round dense icon="mdi-close" aria-label="Remover referência" :disable="locked" @click="edit({ references: editor.references.filter((_, position) => position !== index) })"/>
            </div>
          </div>
          <div v-if="selectedComponents.length" class="storyboard__component-list">
            <q-chip v-for="item in selectedComponents" :key="item.id" removable :disable="locked" @remove="edit({ componentIds: editor.componentIds.filter(id => id !== item.id) })">
              @{{ item.title }}
            </q-chip>
          </div>
          <p v-if="hint" role="status" class="storyboard__hint">{{ hint }}</p>
          <q-btn unelevated no-caps class="storyboard__primary storyboard__generate" icon="mdi-image-auto-adjust" label="Consultar preço e gerar"
            :loading="props.busy === 'storyboard-quote' || props.busy === 'storyboard-generate'"
            :disable="locked || (signedIn && (!imageModel || !editor.prompt.trim() || !!hint))" @click="prepareQuote" />
        </div>
        <div class="storyboard__result storyboard__stack">
          <strong>Resultado</strong>
          <button v-if="selectedResult" class="storyboard__preview" type="button" aria-label="Ampliar imagem gerada" @click="fullImage = true">
            <img :src="previews.get(selectedResult.file)" :alt="selectedResult.title" /><q-icon name="mdi-fullscreen" size="22px"/>
          </button>
          <div v-else class="storyboard__preview storyboard__placeholder"><q-icon :name="editor.mode === 'board' ? 'mdi-view-grid-outline' : 'mdi-image-outline'" size="46px"/>
            <span>{{ editor.mode === 'board' ? 'Sua prancha de storyboard' : 'Sua imagem de cena' }}</span></div>
          <div v-if="studio.pending" class="storyboard__status">
            <q-spinner-dots color="teal" size="22px" />
            <span>{{ pendingStatus || 'Aguardando provedor…' }}</span>
            <q-btn flat dense round icon="mdi-refresh" aria-label="Consultar geração" @click="jobCheck++" />
            <q-btn flat dense round icon="mdi-close" aria-label="Encerrar acompanhamento" @click="stopTracking" />
          </div>
          <template v-if="selectedResult">
            <h3>{{ selectedResult.title }}</h3>
            <span class="storyboard__saved"><q-icon name="mdi-check-circle-outline"/> Salvo em {{ selectedResult.type }}</span>
            <div class="storyboard__result-actions">
              <q-btn outline dense no-caps label="Usar na geração de vídeo" icon="mdi-movie-open-plus-outline" :disable="locked" @click="emit('use-video', selectedResult)" />
              <q-btn outline dense no-caps label="Adicionar ao vídeo master" icon="mdi-filmstrip" :disable="locked" @click="emit('master', selectedResult)" />
              <q-btn flat dense no-caps label="Baixar imagem" icon="mdi-download-outline" @click="downloadAitoIAFile(selectedResult.file, selectedResult.file.name)" />
            </div>
          </template>
          <div v-if="resultList.length > 1" class="storyboard__results-list" aria-label="Imagens anteriores">
            <button v-for="item in resultList" :key="item.id" :aria-pressed="selectedResult?.id === item.id" type="button" @click="update({ selectedResultId: item.id })">
              <img :src="previews.get(item.file)" :alt="item.title" /><span>{{ item.title }}</span>
            </button>
          </div>
        </div>
      </div>
    </q-expansion-item>
    <p v-if="error" role="alert" class="storyboard__error">{{ error }}</p>
    <p v-if="notice" role="status" class="storyboard__notice">{{ notice }}</p>

    <q-expansion-item ref="scriptsPanel" v-model="scriptOpen" icon="mdi-script-text-outline" label="Roteiros e cenas" class="storyboard__section">
      <div class="storyboard__body">
        <div class="storyboard__toolbar">
          <q-select outlined dense :dark="isDark" :model-value="studio.selectedScriptId" :options="studio.scripts" option-label="title" option-value="id"
            emit-value map-options label="Roteiro" class="storyboard__grow" :disable="locked" @update:model-value="selectScript" />
          <q-btn outline no-caps icon="mdi-plus" label="Novo roteiro" :disable="locked || studio.scripts.length >= storyboardLimits.scripts" @click="addScript" />
          <q-btn v-if="script" flat round dense icon="mdi-trash-can-outline" aria-label="Remover roteiro" :disable="locked" @click="removeScript" />
        </div>
        <div v-if="script" class="storyboard__script-grid">
          <div class="storyboard__stack">
            <q-input outlined dense :dark="isDark" :model-value="script.title" maxlength="80" label="Título do roteiro" :disable="locked" @update:model-value="value => editScript({ title: value })" />
            <q-input outlined autogrow type="textarea" :dark="isDark" :model-value="script.brief" maxlength="4000" label="Briefing / roteiro"
              placeholder="História, objetivo, personagens, diálogo, ritmo…" :disable="locked" @update:model-value="value => editScript({ brief: value })" />
            <q-btn unelevated no-caps class="storyboard__primary" icon="mdi-creation-outline" :label="script.scenes.length ? 'Refazer roteiro com IA' : 'Gerar roteiro com IA'"
              :disable="locked || !script.brief.trim()" @click="beginAI('script')" />
          </div>
          <div class="storyboard__stack storyboard__scene-panel">
            <div class="storyboard__toolbar"><strong>Cenas · {{ script.scenes.length }}/{{ storyboardLimits.scenes }}</strong><q-space />
              <q-btn outline dense no-caps icon="mdi-plus" label="Adicionar cena" :disable="locked || script.scenes.length >= storyboardLimits.scenes" @click="addScene" />
            </div>
            <div class="storyboard__scene-strip" v-if="script.scenes.length" role="group" aria-label="Cenas do roteiro">
              <button v-for="(item, index) in script.scenes" :key="item.id" type="button" :disabled="locked" :aria-pressed="studio.selectedSceneId === item.id"
                @click="update({ selectedSceneId: item.id })">
                <img v-if="previews.get(components.find(component => component.id === item.imageId)?.file)" :src="previews.get(components.find(component => component.id === item.imageId)?.file)" alt="" />
                <q-icon v-else name="mdi-image-outline" size="21px" /><span><small>{{ index + 1 }}. · {{ item.duration }}s</small><strong>{{ item.title || 'Cena sem nome' }}</strong></span>
              </button>
            </div>
            <div v-if="scene" class="storyboard__stack">
              <div class="storyboard__toolbar storyboard__scene-fields">
                <q-input outlined dense :dark="isDark" :model-value="scene.title" maxlength="80" label="Título da cena" class="storyboard__grow"
                  :disable="locked" @update:model-value="value => editScene({ title: value })" />
                <q-input outlined dense :dark="isDark" type="number" :model-value="scene.duration" label="Duração (s)" min="1" max="30"
                  style="width:98px" :disable="locked" @update:model-value="value => editScene({ duration: Math.max(1, Math.min(30, Math.round(Number(value) || 5))) })" />
              </div>
              <AitoComponentPrompt :model-value="scene.prompt" :component-ids="scene.componentIds" :components="components" label="Descrição visual da cena"
                :maxlength="maxStoryboardPromptLength" :rows="3" long-prompt-attachment placeholder="Ação, câmera, elementos e cenário…" :disabled="locked"
                @update:model-value="value => editScene({ prompt: value })" @update:component-ids="value => editScene({ componentIds: value })" />
              <div class="storyboard__toolbar">
                <q-btn flat dense no-caps icon="mdi-arrow-up" aria-label="Mover cena para cima" :disable="locked || script.scenes[0].id === scene.id" @click="moveScene(-1)"/>
                <q-btn flat dense no-caps icon="mdi-arrow-down" aria-label="Mover cena para baixo" :disable="locked || script.scenes.at(-1).id === scene.id" @click="moveScene(1)"/>
                <q-btn flat dense no-caps icon="mdi-delete-outline" aria-label="Remover cena do roteiro" :disable="locked" @click="removeScene"/>
                <q-space />
                <q-btn outline dense no-caps icon="mdi-auto-fix" label="Otimizar" :disable="locked || !scene.prompt.trim()" @click="beginAI('scene')" />
                <q-btn unelevated dense no-caps class="storyboard__primary" label="Preparar imagem" icon="mdi-image-plus-outline"
                  :disable="locked" @click="prepareScene"/>
              </div>
              <q-btn v-if="selectedResult && scene.imageId !== selectedResult.id" outline dense no-caps icon="mdi-link-variant"
                label="Vincular imagem selecionada" :disable="locked" @click="attachResultToScene" />
            </div>
            <p v-else class="storyboard__empty">Crie uma cena manualmente ou gere um roteiro a partir do briefing.</p>
          </div>
        </div>
      </div>
    </q-expansion-item>

    <slot name="components" />
    <q-dialog v-model="exampleOpen">
      <q-card class="storyboard__example-full aito-ai-theme" :dark="isDark">
        <q-card-actions align="between"><strong>Exemplo de storyboard</strong>
          <q-btn v-close-popup flat dense round icon="mdi-close" aria-label="Fechar exemplo" />
        </q-card-actions>
        <img src="/aitoia-storyboard-example.webp" alt="Seis enquadramentos da história do robô e do pássaro de papel" />
      </q-card>
    </q-dialog>
    <q-dialog :model-value="!!quote" @update:model-value="value => { if (!value) quote = null }">
      <q-card v-if="quote" class="storyboard__dialog aito-ai-theme" :dark="isDark">
        <q-card-section><h3>Confirmar geração de imagem</h3>
          <p>{{ quote.model }} · {{ storyboardFormat(quote.meta.formatId).label }} · {{ quote.body.referenceCount }} referências</p>
          <div class="storyboard__price"><img src="/aitotokens.svg" width="26" height="26" alt="" /><strong>Limite de débito: {{ tokenCost(quote.body.maxBilledUsdCents) }}</strong></div>
        </q-card-section>
        <q-card-actions align="right"><q-btn v-close-popup flat no-caps label="Voltar"/><q-btn unelevated color="teal-8" no-caps label="Confirmar e gerar" @click="generate"/></q-card-actions>
      </q-card>
    </q-dialog>
    <q-dialog :model-value="!!aiAction" @update:model-value="value => { if (!value) aiAction = '' }">
      <q-card v-if="aiAction" class="storyboard__dialog aito-ai-theme" :dark="isDark">
        <q-card-section><h3>{{ aiAction === 'script' ? 'Gerar roteiro com IA' : 'Otimizar com IA' }}</h3>
          <q-select outlined dense :dark="isDark" :model-value="chatModel?.id" :options="models"
            option-value="id" option-label="label" emit-value map-options label="Modelo de texto" @update:model-value="planningModelId = $event" />
          <p>Modelo {{ chatModel?.label || chatModel?.id }}. O consumo de AitoTokens varia conforme o conteúdo e a resposta.</p>
          <p v-if="aiAction === 'script' && script?.scenes.length">As cenas do roteiro serão substituídas. As imagens já salvas permanecerão nos componentes.</p>
        </q-card-section>
        <q-card-actions align="right"><q-btn v-close-popup flat no-caps label="Cancelar"/><q-btn unelevated color="teal-8" no-caps label="Confirmar" @click="useAI"/></q-card-actions>
      </q-card>
    </q-dialog>
    <q-dialog v-model="fullImage"><q-card v-if="selectedResult" class="storyboard__dialog storyboard__lightbox aito-ai-theme" :dark="isDark">
      <q-card-actions align="right"><q-btn v-close-popup round flat dense icon="mdi-close" aria-label="Fechar imagem"/></q-card-actions>
      <img :src="previews.get(selectedResult.file)" :alt="selectedResult.title" />
    </q-card></q-dialog>
  </section>
</template>

<style scoped>
.storyboard__selected-model { display: grid; gap: 2px; min-width: 0; padding-block: 3px; line-height: 1.35; overflow-wrap: anywhere; color: var(--aito-ai-text); }
.storyboard__selected-model small { color: var(--aito-ai-muted); }
.storyboard{display:grid;gap:16px;min-width:0;grid-column:1/-1;color:var(--aito-ai-text)}
.storyboard__hero {
  display:grid; grid-template-columns:minmax(0,1fr) minmax(230px,32%); align-items:center; gap:18px;
  padding:clamp(14px,2vw,28px); border:1px solid var(--aito-ai-line); border-radius:18px; background:var(--aito-ai-surface);
}
.storyboard h2,.storyboard h3,.storyboard__dialog h3 { margin:0; font-size:1.16rem; line-height:1.3; font-weight:760; }
.storyboard__hero h2 { font-size:clamp(1.3rem,2vw,1.85rem); letter-spacing:-.025em; }
.storyboard__hero h2 .q-icon { color:var(--aito-ai-accent); vertical-align:-.12em; }
.storyboard__hero p { margin:6px 0 15px; max-width:48ch; color:var(--aito-ai-muted); }
.storyboard__hero small { display:inline-block; margin:6px 10px; color:var(--aito-ai-muted); }
.storyboard__example { position:relative; border:0; cursor:zoom-in; padding:0; overflow:hidden; border-radius:12px; box-shadow:0 4px 14px #0b14242b; }
.storyboard__example img,.storyboard__example-full img { display:block; width:100%; height:auto; }
.storyboard__example span { position:absolute; right:8px; bottom:8px; background:#0d1423e6; color:white; border-radius:20px; padding:5px 10px; font-size:12px; }
.storyboard__example-full { width:min(1120px,94vw); max-width:94vw; }
.storyboard__example-full img { max-height:75dvh; object-fit:contain; }
.storyboard__section { scroll-margin-top:calc(var(--video-header-height) + var(--video-tabs-height) + 24px); }
@media(max-width:650px){
  .storyboard__hero { grid-template-columns:minmax(0,1fr); gap:10px; }
  .storyboard__example { justify-self:center; width:min(100%,330px); }
  .storyboard__hero p { margin-bottom:8px; }
  .storyboard__toggle :deep(.q-btn) { font-size:.8rem; padding:6px; }
}
.storyboard__section{border:1px solid var(--aito-ai-line);border-radius:14px;background:var(--aito-ai-panel,var(--aito-ai-surface));overflow:hidden}
.storyboard__section :deep(.q-item){min-height:57px;font-weight:750}
.storyboard__body{padding:16px;display:grid;gap:16px}.storyboard__toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}.storyboard__grow{flex:1 1 180px;min-width:0}.storyboard__stack{display:grid;gap:12px;align-content:start;min-width:0}.storyboard__script-grid,.storyboard__generator{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;align-items:start}
.storyboard__scene-panel,.storyboard__result{padding:15px;border-radius:13px;border:1px solid var(--aito-ai-line);background:var(--aito-ai-surface)}
.storyboard__scene-strip,.storyboard__results-list,.storyboard__style-strip{display:flex;gap:7px;overflow-x:auto;padding:3px 0 7px;min-width:0;scrollbar-width:thin}
.storyboard__scene-strip button,.storyboard__results-list button,.storyboard__formats button{cursor:pointer;border:1px solid var(--aito-ai-line);border-radius:9px;background:var(--aito-ai-surface);color:inherit;display:flex;align-items:center;gap:8px;padding:9px;text-align:left}
.storyboard__scene-strip button{flex:0 0 auto;max-width:210px}.storyboard__scene-strip small,.storyboard__scene-strip strong{display:block}.storyboard__scene-strip strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:138px}.storyboard__scene-strip img{width:48px;height:38px;object-fit:cover;border-radius:6px}
.storyboard__scene-strip button[aria-pressed=true],.storyboard__formats button[aria-pressed=true],.storyboard__results-list button[aria-pressed=true]{border-color:#13bc9d;background:#13bc9d1c;box-shadow:0 0 0 1px #13bc9d55}.storyboard__formats button:disabled,.storyboard__scene-strip button:disabled{opacity:.55;cursor:default}
.storyboard__form-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.storyboard__toggle{border:1px solid var(--aito-ai-line);border-radius:10px;overflow:hidden}.storyboard__formats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.storyboard__formats button{font-size:.82rem;line-height:1.25;min-height:48px}
.storyboard__style-strip{flex-wrap:wrap;overflow:visible}.storyboard__style-strip :deep(.q-chip){margin:0}.storyboard__primary{background:#087e71;color:white;border-radius:10px}.storyboard__generate{min-height:46px}
.storyboard__price,.storyboard__status,.storyboard__saved{display:flex;align-items:center;gap:7px}.storyboard__price{background:#b58b1620;border-radius:9px;padding:9px;color:var(--aito-ai-text)}.storyboard__drop{display:flex;align-items:center;gap:10px;border:1px dashed #13bc9d;border-radius:10px;background:#13bc9d10;color:inherit;text-align:left;padding:12px;cursor:pointer}.storyboard__drop small{display:block;color:var(--aito-ai-muted)}.storyboard__drop.is-dragging{background:#13bc9d30}.storyboard__drop:disabled{opacity:.6;cursor:default}
.storyboard__refs{display:flex;gap:9px;flex-wrap:wrap}.storyboard__refs div{position:relative}.storyboard__refs img{width:82px;height:72px;object-fit:cover;border-radius:9px}.storyboard__refs .q-btn{position:absolute;right:1px;top:1px;background:#253632c0;color:white}.storyboard__component-list{display:flex;gap:4px;flex-wrap:wrap}
.storyboard__preview{display:grid;place-items:center;position:relative;min-height:230px;width:100%;border:0;border-radius:11px;overflow:hidden;background:#142e2920;color:inherit;padding:0}.storyboard__preview img{display:block;width:100%;max-height:520px;object-fit:contain;background:#000}.storyboard__preview>.q-icon:last-child{position:absolute;right:10px;bottom:10px;background:#132e29b0;color:white;border-radius:6px;padding:2px}.storyboard__placeholder{align-content:center;gap:14px;color:var(--aito-ai-muted);min-height:290px}.storyboard__placeholder>.q-icon:last-child{position:static;color:inherit;background:none}
.storyboard__results-list button{flex:0 0 106px;flex-direction:column;align-items:stretch;padding:4px;font-size:.72rem}.storyboard__results-list img{width:96px;height:64px;border-radius:5px;object-fit:cover}.storyboard__results-list span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.storyboard__saved{font-size:.86rem;color:#13a789}.storyboard__result-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.storyboard__empty,.storyboard__hint,.storyboard__status{margin:0;color:var(--aito-ai-muted);font-size:.9rem}.storyboard__error,.storyboard__notice{padding:12px;border-radius:10px;margin:0;line-height:1.4}.storyboard__error{background:#f4433618;color:#e25249}.storyboard__notice{background:#13bc9d18;color:#079880}.storyboard__dialog{max-width:530px;width:min(94vw,530px);color:var(--aito-ai-text);background:var(--aito-ai-surface)}.storyboard__dialog p{margin:10px 0}.storyboard__lightbox{width:min(94vw,980px);max-width:980px}.storyboard__lightbox img{display:block;max-width:100%;width:100%;max-height:82vh;object-fit:contain}
@media(max-width:960px){.storyboard__script-grid,.storyboard__generator{grid-template-columns:minmax(0,1fr)}.storyboard__preview{min-height:180px}.storyboard__placeholder{min-height:205px}}
@media(max-width:480px){.storyboard__body{padding:10px}.storyboard__hero{padding:14px}.storyboard__form-row{grid-template-columns:minmax(0,1fr)}.storyboard__formats button{font-size:.75rem}.storyboard__scene-panel,.storyboard__result{padding:11px}}
</style>
