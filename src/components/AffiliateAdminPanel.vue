<script setup>
import { ref } from 'vue'
import AffiliateManager from './AffiliateManager.vue'
import AffiliatePurchaseManager from './AffiliatePurchaseManager.vue'
import CouponManager from './CouponManager.vue'
import AffiliateCampaignSettings from './AffiliateCampaignSettings.vue'
import AffiliateLegacyHistory from './AffiliateLegacyHistory.vue'

const props = defineProps({ initialTab: { type: String, default: 'performance' } })
const emit = defineEmits(['open-withdrawals','open-videos'])
const tab = ref(props.initialTab)
const tabs = [
  { name: 'performance', icon: 'mdi-chart-timeline-variant', label: 'Performance e logs' },
  { name: 'accounts', icon: 'mdi-account-group-outline', label: 'Afiliados' },
  { name: 'coupons', icon: 'mdi-ticket-percent-outline', label: 'Cupons' },
  { name: 'campaign', icon: 'mdi-bullhorn-outline', label: 'Campanha e margens' },
  { name: 'legacy', icon: 'mdi-history', label: 'Histórico anterior' },
]
</script>
<template>
  <section class="affiliate-admin-hub">
    <header><div><span>AITO · CRESCIMENTO</span><h1>Programa de afiliados</h1><p>Central de indicações para recargas de AitoTokens.</p></div><div class="affiliate-admin-hub__actions"><q-btn outline no-caps icon="mdi-bank-transfer-out" label="Gerenciar saques" @click="emit('open-withdrawals')"/><q-btn outline no-caps icon="mdi-video-outline" label="Vídeo da landing" @click="emit('open-videos')"/></div></header>
    <q-tabs v-model="tab" class="affiliate-admin-hub__tabs" no-caps align="left" mobile-arrows active-color="teal-3" indicator-color="teal-3">
      <q-tab v-for="option in tabs" :key="option.name" :name="option.name" :icon="option.icon" :label="option.label" />
    </q-tabs>
    <AffiliatePurchaseManager v-if="tab==='performance'" />
    <AffiliateManager v-else-if="tab==='accounts'" />
    <CouponManager v-else-if="tab==='coupons'" />
    <AffiliateCampaignSettings v-else-if="tab==='campaign'" />
    <AffiliateLegacyHistory v-else-if="tab==='legacy'" admin />
  </section>
</template>
<style scoped>
.affiliate-admin-hub{min-width:0;display:grid;gap:20px;color:#f2f3f5}.affiliate-admin-hub header{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap}.affiliate-admin-hub header span{font-size:.66rem;letter-spacing:.15em;font-weight:800;color:#8be5c9}.affiliate-admin-hub h1{font-size:clamp(25px,3.3vw,38px);line-height:1.15;font-weight:790;letter-spacing:-.025em;margin:5px 0}.affiliate-admin-hub p{font-size:.85rem;color:#b9bec5;margin:.5rem 0 0}.affiliate-admin-hub__actions{display:flex;gap:8px;flex-wrap:wrap}.affiliate-admin-hub__tabs{background:#151618;border:1px solid #ffffff22;border-radius:20px;padding:4px;max-width:100%;min-width:0}.affiliate-admin-hub__tabs :deep(.q-tab){min-height:46px;min-width:100px;padding-inline:12px;border-radius:15px;color:#c9ccd0}.affiliate-admin-hub__tabs :deep(.q-tab--active){background:#8be5c922;color:#c6f5e6;border:1px solid #8be5c946}.affiliate-admin-hub__tabs :deep(.q-tab__indicator){display:none}.affiliate-admin-hub__tabs :deep(.q-tab__content){gap:5px;flex-direction:row}.affiliate-admin-hub__tabs :deep(.q-tab__icon){width:20px;height:20px;font-size:20px}@media(max-width:700px){.affiliate-admin-hub__tabs{border-radius:16px}.affiliate-admin-hub__actions{gap:6px}.affiliate-admin-hub__actions>.q-btn{font-size:.72rem}}
</style>
