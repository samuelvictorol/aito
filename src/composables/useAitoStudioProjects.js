import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { AITOIA_RETENTION_MS, AITOIA_STUDIO_LIMIT, canRenewStudio, createAitoIALocalStore, renewStudioMedia } from '../services/aitoiaLocal.js'
import { createStudioCloud } from '../services/aitoiaStudioCloud.js'

const localDraftDelay = 250
const cloudSyncDelay = 1500

export function useAitoStudioProjects({
  studio, accountId, access, busy, defaultName, snapshot, restore, initializeNew, watch: fields, onPersisted, onRemoved,
}) {
  const activeId = ref('')
  const loading = ref(false)
  const storageError = ref('')
  const records = shallowRef([])
  const cloudState = ref('loading')
  const projects = computed(() => records.value.map(({ id, title, expiresAt, projectColor }) => ({ id, title, expiresAt, projectColor })))
  const atLimit = computed(() => projects.value.length >= AITOIA_STUDIO_LIMIT)
  let store
  let storeOwner = ''
  let cloud
  let operation
  let draftTimer, cloudTimer
  let pendingUpload
  let writes = Promise.resolve()
  let cloudWrites = Promise.resolve()
  let dirty = false
  let failedLocalWrite
  let expiredActive = false
  const cloudProjects = new Set()

  function remember(project) {
    records.value = [project, ...records.value.filter(item => item.id !== project.id)]
  }

  // Keep a local recovery copy while waiting for a pause in typing.
  function saveDraft(retryLocal = false) {
    clearTimeout(draftTimer)
    const retry = retryLocal && failedLocalWrite?.store === store && failedLocalWrite?.id === activeId.value
    if ((!dirty && !retry) || !store || !activeId.value || loading.value || expiredActive) return
    dirty = false
    const target = store
    const owner = storeOwner
    const id = activeId.value
    const previous = records.value.find(item => item.id === id)
    if (!previous || previous.expiresAt <= Date.now()) return
    const data = snapshot()
    const project = { ...data, id, createdAt: previous.createdAt, updatedAt: Date.now(), expiresAt: previous.expiresAt,
      title: data.title?.trim() || defaultName, cloudSaved: previous.cloudSaved, cloudUpdatedAt: previous.cloudUpdatedAt,
      cloudDirty: Boolean(cloud) }
    remember(project)
    const remote = cloud
    if (remote) pendingUpload = project
    writes = writes.then(async () => {
      try {
        const saved = await target.save(project)
        if (!remote) onPersisted?.(saved, owner)
        if (store === target) {
          if (failedLocalWrite?.id === id) failedLocalWrite = undefined
          storageError.value = ''
        }
      } catch {
        if (store === target) {
          if (activeId.value === id && !loading.value) failedLocalWrite = { store: target, id }
          storageError.value = 'O navegador não conseguiu salvar este projeto. Baixe as mídias que quiser guardar.'
        }
      }
    })
  }

  function flush({ retryLocal = false, waitForCloud = false } = {}) {
    clearTimeout(cloudTimer)
    saveDraft(retryLocal)
    const project = pendingUpload
    pendingUpload = undefined
    const target = store
    const owner = storeOwner
    const remote = cloud
    if (!project || !remote || !target || project.id !== activeId.value) {
      return waitForCloud ? Promise.all([writes, cloudWrites]) : writes
    }
    const isLatest = () => records.value.find(item => item.id === project.id)?.updatedAt === project.updatedAt
    cloudWrites = cloudWrites.then(async () => {
      if (cloud !== remote || project.expiresAt <= Date.now() || !isLatest()) return
      if (activeId.value === project.id && !dirty) cloudState.value = 'saving'
      try {
        const saved = await remote.save(project)
        onPersisted?.(saved, owner)
        if (cloud !== remote) return
        cloudProjects.add(project.id)
        const latest = isLatest()
        if (activeId.value === project.id && !dirty && latest) cloudState.value = 'saved'
        records.value = records.value.map(item => item.id === project.id ? { ...item, cloudSaved: true,
          cloudDirty: item.updatedAt !== project.updatedAt, cloudUpdatedAt: saved.cloudUpdatedAt, expiresAt: saved.expiresAt } : item)
        if (latest) {
          await target.save({ ...project, cloudSaved: true, cloudDirty: false, cloudUpdatedAt: saved.cloudUpdatedAt, expiresAt: saved.expiresAt })
        }
      } catch (cause) {
        if (cloud === remote && activeId.value === project.id && !dirty && isLatest()) {
          cloudState.value = 'local'
          if (cause.response?.status === 409) storageError.value = cause.response.data?.message || 'A cópia em nuvem foi alterada.'
        }
      }
    })
    return waitForCloud ? Promise.all([writes, cloudWrites]) : writes
  }

  watch(fields, () => {
    if (loading.value || !activeId.value || expiredActive) return
    dirty = true
    if (cloud) cloudState.value = 'pending'
    clearTimeout(draftTimer)
    clearTimeout(cloudTimer)
    draftTimer = setTimeout(saveDraft, localDraftDelay)
    cloudTimer = setTimeout(flush, cloudSyncDelay)
  }, { flush: 'sync' })

  async function loadProject(project, { reset = true, isNew = false } = {}) {
    operation?.abort()
    failedLocalWrite = undefined
    const controller = new AbortController()
    operation = controller
    loading.value = true
    expiredActive = false
    storageError.value = ''
    cloudState.value = 'loading'
    activeId.value = project?.id || ''
    let migrated = false
    let restored = false
    try {
      const resolved = project?.cloudOnly ? await cloud.expand(project, controller.signal) : project
      controller.signal.throwIfAborted()
      if (reset) migrated = (await restore(resolved, controller.signal)) === true
      controller.signal.throwIfAborted()
      if (isNew) await initializeNew?.(controller.signal)
      controller.signal.throwIfAborted()
      restored = true
      if (project?.cloudOnly && resolved) {
        remember(resolved)
        await store?.save(resolved).catch(cause => {
          if (cause.code !== 'AITOIA_RECORD_LIMIT') throw cause
        })
      }
      if (resolved && !controller.signal.aborted) cloudState.value = cloudProjects.has(resolved.id) && !resolved.cloudDirty ? 'saved' : 'local'
    } catch (cause) {
      if (!controller.signal.aborted) {
        failedLocalWrite = undefined
        // A failed download must never save the previous editor contents under the selected ID.
        if (!restored) activeId.value = ''
        cloudState.value = restored && cloudProjects.has(project?.id) ? 'saved' : 'local'
        storageError.value = restored ? 'Projeto aberto na nuvem. O navegador não conseguiu salvar a cópia local.'
          : cause.response?.data?.message || 'Não foi possível abrir este projeto. Selecione-o novamente para tentar de novo.'
      }
    } finally {
      if (operation === controller) {
        loading.value = false; operation = null
        if (migrated && !controller.signal.aborted && !storageError.value) { dirty = true; void flush() }
      }
    }
  }

  async function create({ reset = true, readImport, fromScratch = true } = {}) {
    const target = store
    const remote = cloud
    const owner = storeOwner
    if (!target || atLimit.value) return
    const previousId = activeId.value
    loading.value = true
    storageError.value = ''
    const controller = new AbortController()
    operation = controller
    const createdAt = Date.now()
    const id = crypto.randomUUID()
    const expiresAt = createdAt + AITOIA_RETENTION_MS
    try {
      const imported = readImport ? await readImport({ expiresAt, signal: controller.signal }) : null
      controller.signal.throwIfAborted()
      await writes
      controller.signal.throwIfAborted()
      const project = await target.save({ ...imported, id, title: imported?.title || defaultName, createdAt, expiresAt })
      if (store !== target) return
      if (remote) {
        try {
          await cloudWrites
          controller.signal.throwIfAborted()
          const saved = await remote.save(project)
          if (store !== target) return
          project.cloudSaved = true
          project.cloudUpdatedAt = saved.cloudUpdatedAt
          project.expiresAt = saved.expiresAt
          cloudProjects.add(id)
        } catch (cause) {
          if (cause.response?.data?.code === 'AITO_STUDIO_LIMIT' || [409, 429].includes(cause.response?.status)) {
            await target.remove(id)
            throw new Error(cause.response?.data?.message || 'Não foi possível criar o projeto agora. Tente novamente.')
          }
        }
      }
      controller.signal.throwIfAborted()
      onPersisted?.(project, owner)
      remember(project)
      await loadProject(project, { reset, isNew: fromScratch && !readImport })
      if (project.id !== activeId.value) return
      if (!imported) {
        dirty = true
        flush()
      }
    } catch (cause) {
      if (store === target && !controller.signal.aborted) {
        activeId.value = previousId
        storageError.value = cause.message || 'Não foi possível salvar o novo projeto.'
      }
    } finally {
      if (operation === controller) { operation = null; loading.value = false }
    }
  }

  function createProject({ fromScratch = true } = {}) {
    if (!store || busy.value || loading.value) return
    flush()
    return create({ fromScratch })
  }

  function importProject(readImport) {
    if (!store || busy.value || loading.value || atLimit.value) return
    flush()
    return create({ readImport })
  }

  function openProject(id) {
    if (id === activeId.value || busy.value || loading.value) return
    const project = records.value.find(item => item.id === id && item.expiresAt > Date.now())
    if (!project) return
    flush()
    return loadProject(project)
  }

  async function resolveProject(id) {
    const record = records.value.find(item => item.id === id && item.expiresAt > Date.now())
    if (!record) return null
    return record.cloudOnly ? cloud?.expand(record) : record
  }

  async function deleteProject(id) {
    if (!store || busy.value || loading.value) return
    flush()
    const target = store
    const remote = cloud
    const owner = storeOwner
    loading.value = true
    try {
      await Promise.all([writes, cloudWrites])
      if (remote && (cloudProjects.has(id) || records.value.find(item => item.id === id)?.cloudSaved)) await remote.remove(id)
      await target.remove(id)
      onRemoved?.(id, owner)
      if (store !== target) return
      cloudProjects.delete(id)
      records.value = records.value.filter(item => item.id !== id)
      if (activeId.value === id) {
        if (records.value.length) await loadProject(records.value[0])
        else await create()
      }
    } catch {
      if (store === target) storageError.value = 'O navegador não conseguiu excluir este projeto.'
    } finally { if (store === target) loading.value = false }
  }

  async function renewProject(id) {
    const target = store
    const remote = cloud
    const owner = storeOwner
    if (!target || busy.value || loading.value) return
    flush()
    const previous = records.value.find(item => item.id === id)
    if (!previous || !canRenewStudio(previous.expiresAt)) return
    loading.value = true
    storageError.value = ''
    try {
      await Promise.all([writes, cloudWrites])
      if (store !== target) return
      const current = records.value.find(item => item.id === id)
      if (!current) return
      let renewed
      if (remote && (cloudProjects.has(id) || current.cloudSaved)) {
        const saved = await remote.renew(id, current.expiresAt)
        if (store !== target) return
        if (current.cloudOnly) renewed = saved
        else {
          renewed = { ...renewStudioMedia(current, saved.expiresAt), cloudUpdatedAt: saved.cloudUpdatedAt }
          await target.save(renewed).catch(cause => {
            if (cause.code !== 'AITOIA_RECORD_LIMIT') throw cause
          })
        }
      } else renewed = await target.renew(id, current.expiresAt)
      if (store !== target) return
      onPersisted?.(renewed, owner)
      remember(renewed)
      if (activeId.value === id) await loadProject(renewed)
      else replaceExpiredProject()
    } catch (cause) {
      if (store === target) storageError.value = cause.response?.data?.message || cause.message || 'Não foi possível prorrogar o projeto.'
    } finally { if (store === target) loading.value = false }
  }

  function replaceExpiredProject() {
    if (!expiredActive || busy.value || loading.value || !store) return
    if (records.value.length) void loadProject(records.value[0])
    else void create()
  }
  watch(busy, replaceExpiredProject)

  watch(accountId, async (id, previous) => {
    flush()
    operation?.abort()
    operation = null
    const oldStore = store
    const oldCloud = cloud
    store = null
    failedLocalWrite = undefined
    storeOwner = ''
    cloud = null
    oldCloud?.dispose()
    cloudWrites = Promise.resolve()
    activeId.value = ''
    records.value = []
    cloudProjects.clear()
    storageError.value = ''
    expiredActive = false
    cloudState.value = 'loading'
    void writes.then(() => oldStore?.dispose())
    if (!id) {
      if (previous) await loadProject(null)
      return
    }
    loading.value = true
    const target = createAitoIALocalStore(`studio:${studio}:${id}`, { studio: true, maxRecords: AITOIA_STUDIO_LIMIT, onExpire: () => {
      if (store !== target) return
      records.value = records.value.filter(item => item.expiresAt > Date.now())
      expiredActive = !records.value.some(item => item.id === activeId.value)
      replaceExpiredProject()
    } })
    store = target
    storeOwner = id
    const remote = createStudioCloud(studio, access())
    cloud = remote
    try {
      const [local, uploaded] = await Promise.all([target.list(), remote?.list().catch(() => null) ?? null])
      if (store !== target) return
      const deleted = new Set(uploaded?.deletedIds)
      await Promise.all(local.filter(item => deleted.has(item.id)).map(item => target.remove(item.id))).catch(() => {})
      if (store !== target) return
      const savedById = new Map(local.filter(item => !deleted.has(item.id)).map(item => [
        item.id, renewStudioMedia(item, Math.max(item.expiresAt, item.createdAt + AITOIA_RETENTION_MS)),
      ]))
      for (const item of uploaded?.items || []) {
        cloudProjects.add(item.id)
        const duplicate = savedById.get(item.id)
        if (duplicate?.cloudDirty) savedById.set(item.id, { ...renewStudioMedia(duplicate, item.expiresAt), cloudSaved: true })
        else if (!duplicate || item.cloudUpdatedAt > (duplicate.cloudUpdatedAt ?? duplicate.updatedAt)) savedById.set(item.id, item)
        else savedById.set(item.id, { ...renewStudioMedia(duplicate, item.expiresAt), cloudSaved: true, cloudUpdatedAt: item.cloudUpdatedAt })
      }
      const saved = [...savedById.values()].filter(item => item.expiresAt > Date.now()).sort((a, b) => b.updatedAt - a.updatedAt)
      cloudState.value = uploaded === null ? 'local' : 'saved'
      records.value = saved
      if (!remote) saved.forEach(project => onPersisted?.(project, id))
      if (saved.length) {
        await loadProject(saved[0])
        if (uploaded && store === target) {
          const pending = saved.filter(item => item.cloudDirty && cloudProjects.has(item.id))
            .concat(saved.filter(item => !cloudProjects.has(item.id)).slice(0, Math.max(0, AITOIA_STUDIO_LIMIT - uploaded.items.length)))
          for (const project of pending) {
            cloudWrites = cloudWrites.then(async () => {
              if (cloud !== remote || records.value.find(item => item.id === project.id) !== project) return
              try {
                const synced = await remote.save(project)
                onPersisted?.(synced, id)
                if (cloud !== remote) return
                cloudProjects.add(project.id)
                const updated = { ...project, cloudSaved: true, cloudDirty: false, cloudUpdatedAt: synced.cloudUpdatedAt, expiresAt: synced.expiresAt }
                if (records.value.includes(project)) { remember(updated); await target.save(updated) }
                if (activeId.value === project.id && !dirty && records.value.includes(updated)) cloudState.value = 'saved'
              } catch (cause) {
                if (cloud === remote && activeId.value === project.id) {
                  cloudState.value = 'local'
                  if (cause.response?.status === 409) storageError.value = cause.response.data?.message || 'A cópia em nuvem foi alterada.'
                }
              }
            })
          }
        }
      }
      else await create({ reset: Boolean(previous) })
    } catch {
      if (store === target) {
        await loadProject(null, { reset: Boolean(previous) })
        if (store === target) storageError.value = 'O navegador não conseguiu abrir os projetos salvos.'
      }
    }
  }, { immediate: true })

  function retryCloud() {
    if (!cloud || cloudState.value !== 'local' || loading.value || expiredActive) return
    dirty = true
    void flush()
  }
  function flushWhenHidden() {
    if (document.visibilityState === 'hidden') flush()
  }
  onMounted(() => {
    document.addEventListener('visibilitychange', flushWhenHidden)
    window.addEventListener('pagehide', flush)
    window.addEventListener('online', retryCloud)
  })
  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', flushWhenHidden)
    window.removeEventListener('pagehide', flush)
    window.removeEventListener('online', retryCloud)
    flush()
    operation?.abort()
    const oldStore = store
    store = null
    void writes.then(() => oldStore?.dispose())
    const oldCloud = cloud
    void cloudWrites.then(() => oldCloud?.dispose())
  })

  return { projects, records, activeId, loading, storageError, cloudState, atLimit,
    createProject, importProject, openProject, resolveProject, deleteProject, renewProject, saveProject: flush }
}
