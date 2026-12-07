<script setup>
import { computed, watch } from 'vue'
import { useAitoIA, aitoTokens, brl, usd } from 'src/composables/useAitoIA'
import { checkoutLink } from 'src/services/aitoiaChat'

const wallet = useAitoIA({ chatHistory: false })
const { accountId, walletId, status, history, historyLoading, historyOffset, historyLimit, historyTotal, walletError, paymentNotice, paymentBusy } = wallet
const wallets = computed(() => status.value?.wallets || [])
const states = { paid: 'Pago', approved: 'Pago', pending: 'Pendente', expired: 'Expirado', cancelled: 'Cancelado', failed: 'Falhou' }
const orderLink = order => checkoutLink(order.checkoutUrl || order.url)
const date = value => value ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value)) : ''
watch(accountId, id => { if (id) void wallet.loadHistory() }, { immediate: true })
</script>

<template>
  <section class="recharge-history" aria-labelledby="recharge-history-title">
    <header><h3 id="recharge-history-title">Histórico de recargas</h3><q-btn flat round icon="mdi-refresh" aria-label="Atualizar recargas" :loading="historyLoading" @click="wallet.loadHistory(historyOffset)" /></header>
    <label v-if="wallets.length > 1">Carteira <select :value="walletId" :disabled="historyLoading || Boolean(paymentBusy)" @change="wallet.selectWallet($event.target.value)"><option v-for="item in wallets" :key="item.id" :value="item.id">{{ item.label }}</option></select></label>
    <p v-if="walletError" role="alert">{{ walletError }}</p>
    <div v-if="paymentNotice" class="row items-center no-wrap" role="status"><span class="col">{{ paymentNotice }}</span><q-btn flat round dense icon="mdi-close" aria-label="Fechar aviso de pagamento" @click="paymentNotice = ''" /></div>
    <p v-if="historyLoading && !history.length" role="status">Carregando pagamentos…</p>
    <p v-else-if="!history.length">Nenhum pagamento nesta carteira.</p>
    <ul v-else>
      <li v-for="order in history" :key="order.orderNsu || order.id">
        <div><strong>{{ usd(order.usdCents) }}<template v-if="Number.isFinite(order.brlCents)"> · {{ brl(order.brlCents) }}</template></strong><small>{{ date(order.createdAt) }}<template v-if="order.couponCode"> · Cupom {{ order.couponCode }} · desconto {{ brl(order.discountCents) }}</template></small><small v-if="order.firstRechargeBonusUsdCents">Bônus de {{ aitoTokens(order.firstRechargeBonusUsdCents * 500) }} AitoTokens · {{ { applied: 'creditado', pending: 'aguardando crédito', cancelled: 'cancelado' }[order.firstRechargeBonusState] }}</small></div>
        <q-badge outline color="teal-3">{{ states[order.status] || order.status }}</q-badge>
        <q-btn v-if="order.status === 'pending' && orderLink(order)" flat dense no-caps :href="orderLink(order)" target="_blank" rel="noopener noreferrer" label="Abrir pagamento" />
        <q-btn v-if="order.status === 'pending'" flat dense no-caps :disable="Boolean(paymentBusy)" label="Verificar" @click="wallet.checkPayment(order)" />
      </li>
    </ul>
    <div v-if="historyTotal > historyLimit" class="recharge-history__pager"><q-btn flat no-caps label="Anteriores" :disable="!historyOffset || historyLoading" @click="wallet.loadHistory(Math.max(0, historyOffset - historyLimit))"/><q-btn flat no-caps label="Próximas" :disable="historyOffset + historyLimit >= historyTotal || historyLoading" @click="wallet.loadHistory(historyOffset + historyLimit)"/></div>
  </section>
</template>

<style scoped>
.recharge-history { display: grid; gap: 10px; padding: 16px; border: 1px solid #28554c; border-radius: 16px; background: linear-gradient(145deg,#123c36,#071c20); }
.recharge-history header, .recharge-history li, .recharge-history__pager { display: flex; align-items: center; gap: 8px; justify-content: space-between; flex-wrap: wrap; }
.recharge-history h3 { margin: 0; font-size: 1.15rem; }
.recharge-history p { margin: 0; color: #b7e1d9; }
.recharge-history ul { list-style: none; padding: 0; margin: 0; }
.recharge-history li { border-top: 1px solid #28554c; padding: 10px 0; }
.recharge-history li > div { display: grid; gap: 3px; flex: 1; min-width: 150px; }
.recharge-history small { color: #b7e1d9; }
.recharge-history select { max-width: 100%; padding: 8px; color: #e5fff6; background: #142b2c; border: 1px solid #345857; border-radius: 8px; }
</style>
