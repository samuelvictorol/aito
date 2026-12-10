<template>
  <section class="logins" aria-labelledby="logins-title">
    <header class="logins__header">
      <div>
        <span class="logins__eyebrow">Minha conta</span>
        <h2 id="logins-title">Logins e dispositivos</h2>
        <p>Confira os acessos à sua conta nos dois domínios da Aito. Os horários são locais.</p>
      </div>
      <q-btn flat round icon="mdi-refresh" aria-label="Atualizar histórico de logins" :loading="loading" @click="load()" />
    </header>
    <q-linear-progress v-if="loading" indeterminate color="teal-4" aria-label="Carregando logins" />
    <div v-if="!loading && !error && !items.length" class="logins__empty" role="status">
      <q-icon name="mdi-devices" size="36px" />
      <strong>Nenhum login registrado.</strong>
    </div>
    <ol v-if="items.length" class="logins__list" :aria-busy="loading">
      <li v-for="item in items" :key="item.id" class="logins__entry">
        <div class="logins__device">
          <q-icon :name="devices[item.device]?.icon || devices.unknown.icon" size="26px" />
          <div>
            <strong>{{ devices[item.device]?.label || devices.unknown.label }}</strong>
            <span>{{ [item.browser, item.os].filter(Boolean).join(' · ') || 'Navegador não informado' }}</span>
          </div>
        </div>
        <dl>
          <div>
            <dt>Login</dt>
            <dd>{{ methods[item.method] || 'Método não registrado' }}</dd>
            <dd v-if="item.origin">{{ item.origin.replace(/^https:\/\//, '') }}</dd>
          </div>
          <div>
            <dt>Entrada</dt>
            <dd><time :datetime="item.createdAt">{{ formatDate(item.createdAt) }}</time></dd>
          </div>
          <div>
            <dt>{{ item.revokedAt ? 'Encerramento' : 'Último acesso' }}</dt>
            <dd><time :datetime="item.revokedAt || item.lastUsedAt">{{ formatDate(item.revokedAt || item.lastUsedAt) }}</time></dd>
          </div>
        </dl>
        <span class="logins__status" :class="{ 'logins__status--current': item.current }">
          <q-icon v-if="item.current" name="mdi-check-circle-outline" />
          {{ statusLabel(item) }}
        </span>
      </li>
    </ol>
    <q-banner v-if="error" rounded class="bg-red-10 text-white" role="alert">
      Não foi possível carregar o histórico de logins.
      <template #action><q-btn flat no-caps label="Tentar novamente" @click="load(requestOffset)" /></template>
    </q-banner>
    <q-btn v-else-if="hasMore" class="logins__more" flat no-caps icon-right="mdi-chevron-down" label="Ver logins anteriores" :disable="loading" @click="load(nextOffset)" />
  </section>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { api } from 'boot/axios'

const props = defineProps({ token: { type: String, required: true } })
const methods = {
  google: 'Google', password: 'Senha', email_code: 'Código por e-mail',
  email_purchase: 'E-mail da compra', access_code: 'Código de acesso', trusted_device: 'Dispositivo confiável',
}
const devices = {
  desktop: { label: 'Computador', icon: 'mdi-laptop' },
  mobile: { label: 'Celular', icon: 'mdi-cellphone' },
  tablet: { label: 'Tablet', icon: 'mdi-tablet' },
  unknown: { label: 'Dispositivo não informado', icon: 'mdi-devices' },
}
const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
const formatDate = value => value && Number.isFinite(Date.parse(value)) ? dateFormat.format(new Date(value)) : '—'

function statusLabel(item) {
  if (item.current) return 'Sessão atual'
  if (item.revokedAt) return 'Encerrada'
  if (!item.expiresAt) return 'Registrada'
  return Date.parse(item.expiresAt) <= Date.now() ? 'Expirada' : 'Ativa'
}

const items = ref([])
const loading = ref(false)
const error = ref(false)
const hasMore = ref(false)
let requestOffset = 0
let nextOffset = 0
let controller

async function load(offset = 0) {
  if (loading.value) return
  requestOffset = offset
  controller = new AbortController()
  loading.value = true
  error.value = false
  try {
    const { data } = await api.get('/auth/logins', {
      headers: { Authorization: 'Bearer ' + props.token },
      params: { offset },
      signal: controller.signal,
    })
    if (controller.signal.aborted) return
    const page = data.data
    // New sessions can shift a page while the user reads the previous one.
    const merged = new Map((offset ? items.value : []).map(item => [item.id, item]))
    for (const item of page.items) merged.set(item.id, item)
    items.value = [...merged.values()]
    nextOffset = offset + page.items.length
    hasMore.value = page.hasMore && page.items.length > 0
  } catch {
    if (!controller.signal.aborted) error.value = true
  } finally {
    loading.value = false
  }
}

onMounted(() => load())
onBeforeUnmount(() => controller?.abort())
</script>

<style scoped>
.logins, .logins__list { display: grid; gap: .8rem; min-width: 0; }
.logins__header, .logins__entry { padding: clamp(1rem, 2vw, 1.4rem); border: 1px solid var(--public-dark-edge, #28554c); border-radius: var(--public-radius, 18px); background: var(--public-dark-surface, #0d2628); box-shadow: var(--public-dark-shadow); }
.logins__header, .logins__device, .logins__status { display: flex; align-items: center; gap: .7rem; }
.logins__header { justify-content: space-between; }
.logins__eyebrow { color: #9bf8df; font-size: .7rem; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; }
.logins__header h2 { margin: .3rem 0; font-size: clamp(1.5rem, 3vw, 2.1rem); line-height: 1.2; font-weight: 700; }
.logins__header p, .logins__device span, .logins dt { color: #bdd6d1; margin: 0; }
.logins__list { margin: 0; padding: 0; list-style: none; }
.logins__entry { display: grid; align-items: center; grid-template-columns: minmax(0, 1fr) minmax(0, 2.4fr) 8rem; gap: 1rem; overflow-wrap: anywhere; }
.logins__device .q-icon, .logins__more { color: #9bf8df; }
.logins__device span { display: block; font-size: .8rem; }
.logins dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .75rem; margin: 0; }
.logins dt { font-size: .76rem; }
.logins dd { margin: 0; font-size: .85rem; }
.logins__status { justify-self: end; gap: .35rem; padding: .35rem .65rem; border-radius: 99px; background: #ffffff15; font-weight: 600; font-size: .78rem; }
.logins__status--current { background: #a7f7e2; color: #0c332e; }
.logins__empty { display: grid; justify-items: center; gap: .5rem; padding: 2rem; color: #b7e1d9; }
.logins__more { justify-self: center; }
@media (max-width: 860px) {
  .logins__entry { grid-template-columns: minmax(0, 1fr) auto; gap: .8rem .5rem; }
  .logins dl { grid-column: 1 / -1; grid-row: 2; }
}
@media (max-width: 550px) {
  .logins dl { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .logins dl > div:first-child { grid-column: 1 / -1; }
  .logins dl > div:first-child dd { display: inline; }
  .logins dd + dd::before { content: ' · '; }
  .logins__device { gap: .4rem; }
  .logins__status { padding: .35rem .55rem; font-size: .72rem; }
}
</style>
