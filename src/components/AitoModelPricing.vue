<script setup>
import PagedResults from 'src/components/PagedResults.vue'
import { computed, onMounted, ref } from 'vue'
import { api } from 'boot/axios'

defineProps({ dark: Boolean })
const families = ref([])
const loading = ref(true)
const failed = ref(false)
const query = ref('')
const type = ref('all')
const expanded = ref(new Set())
const types = [{ id: 'all', label: 'Todos' }, { id: 'video', label: 'Vídeo' }, { id: 'image', label: 'Imagem' }, { id: 'chat', label: 'Chat IA' }]
const numbers = new Intl.NumberFormat('pt-BR')
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const results = computed(() => {
  const term = normalize(query.value.trim())
  return families.value.filter(family => (type.value === 'all' || family.type === type.value) &&
    normalize([family.label, family.maker, ...family.modes.map(mode => mode.label)].join(' ')).includes(term))
})

async function load() {
  loading.value = true
  failed.value = false
  try { families.value = (await api.get('/aitoia/model-pricing')).data.data }
  catch { failed.value = true }
  finally { loading.value = false }
}
function toggle(id) {
  if (expanded.value.has(id)) expanded.value.delete(id)
  else expanded.value.add(id)
}
function price(mode) {
  const suffix = { image: ' / imagem', second: ' / s', millionTokens: ' / 1 mi de tokens' }
  return '≈ ' + numbers.format(mode.estimatedAitoTokens) + suffix[mode.unit]
}
const baseMode = family => family.modes.reduce((best, mode) => mode.estimatedAitoTokens < best.estimatedAitoTokens ? mode : best)
const resolutions = modes => {
  const values = [...new Set(modes.flatMap(mode => mode.resolutions))]
  return values.length ? values.join(' · ') : 'Do modelo'
}
const durations = modes => [...new Set(modes.map(mode => mode.durationLabel).filter(Boolean))].join(' · ') || 'Conforme a entrada'
onMounted(load)
</script>

<template>
  <section id="precos-modelos" class="model-pricing" :class="{ 'model-pricing--dark': dark }" aria-labelledby="model-pricing-title">
    <header>
      <h2 id="model-pricing-title">Preços dos modelos de IA</h2>
      <p>Compare os valores em AitoTokens por segundo de vídeo, por imagem ou por milhão de tokens no Chat IA. Expanda um modelo para consultar suas modalidades.</p>
    </header>
    <div class="model-pricing__tools">
      <div class="model-pricing__types" role="group" aria-label="Tipo de modelo">
        <button v-for="item in types" :key="item.id" type="button" :aria-pressed="type === item.id" @click="type = item.id">{{ item.label }}</button>
      </div>
      <label class="model-pricing__search"><q-icon name="mdi-magnify" aria-hidden="true" />
        <input v-model="query" type="search" aria-label="Buscar modelo ou modalidade" placeholder="Buscar modelo ou modalidade" />
      </label>
    </div>
    <p v-if="loading" role="status">Carregando os preços…</p>
    <p v-else-if="failed" role="alert">Não foi possível consultar os preços. <button type="button" @click="load">Tentar novamente</button></p>
    <p v-else-if="!results.length" role="status">Nenhum modelo encontrado para essa busca.</p>
    <PagedResults v-else :items="results" :filter-key="type + ':' + query" v-slot="{ items: pageItems }">
      <div class="model-pricing__scroll" tabindex="0" aria-label="Tabela de preços dos modelos">
        <table>
          <thead><tr><th scope="col">Modelo</th><th scope="col">Resolução</th><th scope="col">Duração</th><th scope="col">A partir de<br />AitoTokens</th></tr></thead>
          <tbody v-for="family in pageItems" :key="family.id">
            <tr class="model-pricing__family">
              <th scope="row">
                <button type="button" :aria-expanded="expanded.has(family.id)" @click="toggle(family.id)">
                  <q-icon :name="expanded.has(family.id) ? 'mdi-chevron-up' : 'mdi-chevron-down'" />
                  <span>{{ family.label }}<small>{{ family.modes.length }} {{ family.modes.length === 1 ? 'modalidade' : 'modalidades' }}<template v-if="family.availability === 'contact_sales'"> · Acesso sob consulta</template><template v-if="family.availability === 'legacy'"> · Modelo legado</template></small></span>
                </button>
              </th>
              <td>{{ family.type === 'chat' ? '—' : resolutions(family.modes) }}</td><td>{{ family.type === 'video' ? durations(family.modes) : '—' }}</td><td class="model-pricing__price">{{ price(baseMode(family)) }}</td>
            </tr>
            <template v-if="expanded.has(family.id)">
              <tr v-for="mode in family.modes" :key="mode.id" class="model-pricing__mode">
                <th scope="row">{{ mode.label }}</th><td>{{ family.type === 'chat' ? '—' : resolutions([mode]) }}</td>
                <td>{{ family.type === 'video' ? durations([mode]) : '—' }}</td><td class="model-pricing__price">{{ price(mode) }}</td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </PagedResults>
  </section>
</template>

<style scoped>
.model-pricing { --pricing-bg: #fffdfa; --pricing-soft: #f7f8f3; --pricing-ink: #162722; --pricing-muted: #4b6359; --pricing-line: #d6dfd7; --pricing-accent: #0d6951; min-width: 0; color: var(--pricing-ink); }
.model-pricing--dark { --pricing-bg: #101f20; --pricing-soft: #182b2a; --pricing-ink: #f1fffc; --pricing-muted: #afccc3; --pricing-line: #345452; --pricing-accent: #9beacf; }
h2 { color: var(--pricing-ink); margin: 0; font-size: clamp(1.5rem, 4vw, 2.3rem); font-weight: 750; line-height: 1.15; }
header p { margin: .65rem 0 1.15rem; max-width: 75ch; }
p, td { color: var(--pricing-muted); }
.model-pricing__tools, .model-pricing__types, .model-pricing__search { display: flex; align-items: center; gap: .5rem; }
.model-pricing__tools { flex-wrap: wrap; justify-content: space-between; margin: 0 0 .85rem; }
button, input { font: inherit; color: inherit; }
button { cursor: pointer; }
.model-pricing__types button, .model-pricing__search { padding: .4rem .8rem; border: 1px solid var(--pricing-line); border-radius: .5rem; background: var(--pricing-bg); }
.model-pricing__types [aria-pressed=true] { color: #fff; background: #0c654e; border-color: #0c654e; }
.model-pricing__search input { width: min(15rem, 64vw); background: transparent; border: 0; }
.model-pricing__search input::placeholder { color: var(--pricing-muted); }
.model-pricing__scroll { max-height: 36rem; overflow: auto; border: 1px solid var(--pricing-line); border-radius: .7rem; scrollbar-color: var(--pricing-muted) var(--pricing-soft); }
table { min-width: 38rem; width: 100%; border-spacing: 0; text-align: left; }
th, td { padding: .65rem .8rem; border-bottom: 1px solid var(--pricing-line); line-height: 1.3; }
thead th { position: sticky; top: 0; background: var(--pricing-soft); z-index: 1; color: var(--pricing-muted); font-size: .78rem; }
th:first-child { width: 38%; }
.model-pricing__family { background: var(--pricing-bg); }
.model-pricing__family button { display: flex; align-items: center; gap: .5rem; width: 100%; padding: .2rem 0; border: 0; background: transparent; text-align: left; font-weight: 700; }
.model-pricing__family button small { display: block; padding-top: .2rem; color: var(--pricing-accent); font-weight: 500; }
.model-pricing__price { color: var(--pricing-ink); font-variant-numeric: tabular-nums; font-weight: 650; white-space: nowrap; }
.model-pricing__mode { background: var(--pricing-soft); font-size: .87rem; }
.model-pricing__mode th { padding-left: 2.4rem; font-weight: 550; }
@media (max-width: 600px) { table { min-width: 32rem; font-size: .85rem; } th, td { padding: .55rem; } .model-pricing__tools { align-items: flex-start; } }
</style>
