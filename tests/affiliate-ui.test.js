import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc'
import { aitoShare, affiliateState, campaignDateInput, campaignDateIso, currentAffiliatePeriod, netCommission, netPayment } from '../src/services/affiliatePresentation.js'

test('affiliate financial presentation does not double deduct refunds and distinguishes zero commissions', () => {
  const order = { amountCents: 5890, refundedCents: 1000, commissionCents: 1767, reversedCommissionCents: 300, state: 'available' }
  assert.equal(netPayment(order), 4890)
  assert.equal(netCommission(order), 1467)
  assert.equal(aitoShare(order), 3423)
  assert.equal(netPayment({ amountCents: 4890, refundedCents: 1000, netAmountCents: 4890 }), 4890)
  assert.equal(netCommission({ commissionCents: 1467, reversedCommissionCents: 300, netCommissionCents: 1467 }), 1467)
  assert.equal(affiliateState(order), 'Liberada')
  assert.equal(affiliateState({ ...order, commissionCents: 0, reversedCommissionCents: 0 }), 'Sem comissão')
  assert.equal(affiliateState({ ...order, state: 'reversed' }), 'Estornado')
  assert.equal(affiliateState({ ...order, state: 'held' }), 'Em carência')
})

test('campaign and report dates use Brasília independently of device time', () => {
  const timestamp = '2026-12-05T01:39:12.000Z'
  assert.equal(campaignDateInput(timestamp), '2026-12-04T22:39')
  assert.equal(campaignDateIso('2026-12-04T22:39'), '2026-12-05T01:39:00.000Z')
  assert.equal(campaignDateIso('invalid'), null)
  assert.deepEqual(currentAffiliatePeriod(new Date('2026-12-01T02:00:00Z')), { from: '2026-06-01', to: '' })
  assert.deepEqual(currentAffiliatePeriod(new Date('2026-12-01T03:00:00Z')), { from: '2026-07-01', to: '' })
})

test('new affiliate UI compiles and uses the authenticated recharge reporting endpoints', () => {
  const paths = ['components/AffiliateRechargeDashboard.vue', 'components/AffiliateCampaignSettings.vue', 'components/AffiliateLegacyHistory.vue', 'components/AffiliateAdminPanel.vue', 'components/AffiliateManager.vue', 'components/CouponManager.vue', 'components/AffiliatePurchaseManager.vue', 'pages/AffiliateHomePage.vue', 'pages/AdminPanelPage.vue', 'components/BusinessDashboard.vue']
  for (const file of paths) {
    const source = readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')
    const { descriptor, errors } = parse(source, { filename: file })
    assert.deepEqual(errors, [], file)
    const script = compileScript(descriptor, { id: file })
    if (descriptor.template) {
      const compiled = compileTemplate({ id: file, filename: file, source: descriptor.template.content, compilerOptions: { bindingMetadata: script.bindings } })
      assert.deepEqual(compiled.errors, [], file)
    }
  }
  const dashboard = readFileSync(new URL('../src/components/AffiliateRechargeDashboard.vue', import.meta.url), 'utf8')
  const campaign = readFileSync(new URL('../src/components/AffiliateCampaignSettings.vue', import.meta.url), 'utf8')
  assert.match(dashboard, /\/admin\/affiliate-dashboard/)
  assert.match(dashboard, /\/affiliate\/dashboard/)
  assert.match(dashboard, /adminConfirmationHeaders\(confirmation\)/)
  assert.match(dashboard, /brl\(t\.amountCents\)/)
  assert.match(campaign, /adminConfirmationHeaders\(confirmation\)/)
})
