import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { studioVideoModels, upcomingVideoModels, chatVideoModels } from '../src/data/aitoiaVideoCatalog.js'

test('Cartoon uses compatible real model options and never offers unavailable models', async () => {
  const option = { id: '5s', seconds: 5 }
  const catalog = { videoModels: ['seedance-2.5', 'wan-3.0', 'magi-2', 'isekai', 'gemini-omni-flash-1.2'].map(id => ({ id, options: [option], maxImageReferences: 0 })),
    referenceModels: [{ id: 'wan-3.0-image', familyId: 'wan-3.0', mode: 'reference', maxImageReferences: 1, options: [option] }] }
  assert.deepEqual(studioVideoModels(catalog, { mode: 'cartoon', maxSeconds: 30 }).map(m => m.id), ['seedance-2.5', 'wan-3.0'])
  assert.deepEqual(studioVideoModels(catalog, { mode: 'cartoon', maxSeconds: 30, imageCount: 1 }).map(m => m.id), ['wan-3.0-image'])
  assert.ok(!chatVideoModels(catalog).some(m => m.id === 'magi-2'))
  for (const model of upcomingVideoModels) assert.ok((await readFile(new URL('../public' + model.cover, import.meta.url))).length > 0)
})

test('Trending confirms before import, offers fullscreen, random order, scrolling and pagination', async () => {
  const src = await readFile(new URL('../src/components/AitoTrendingVideos.vue', import.meta.url), 'utf8')
  assert.match(src, /function confirmRecreate\(\)[\s\S]*?emit\('recreate', id\)/)
  assert.match(src, /v-grab-scroll/)
  assert.match(src, /IntersectionObserver/)
  assert.match(src, /setInterval/)
  assert.match(src, /window\.matchMedia\('\(prefers-reduced-motion: reduce\)'\)/)
  assert.match(src, /maximized/)
  assert.match(src, /function shuffle\(/)
})

test('new payment links go through the checkout notice after a successful response', async () => {
  const checkouts = [
    ['src/components/AitoIAWallet.vue', /await props\.state\.checkout\(selected\.value, usedQuote\)[\s\S]*?if \(success && pending\.value\?\.url\)[\s\S]*?openPaymentCheckout\(pending\.value\.url\)/],
    ['src/components/KitProductCart.vue', /await api\.post\('\/products\/aitonotify\/checkout'[\s\S]*?openPaymentCheckout\(order\.value\.checkoutUrl\)/],
    ['src/pages/CoursePreviewPage.vue', /await api\.post\(\x60\/courses\/[\s\S]*?\/checkout\x60[\s\S]*?openPaymentCheckout\(response\.data\.data\?\.checkoutUrl\)/],
    ['src/pages/DesktopRenewalPage.vue', /await api\.post\('\/desktop-renewals\/checkout'[\s\S]*?openPaymentCheckout\(checkoutUrl\)/],
    ['src/pages/ProjectRechargePage.vue', /await call\(current, 'checkout'[\s\S]*?sessionStorage\.setItem\(current\.storageKey, result\.orderNsu\)[\s\S]*?openPaymentCheckout\(url\)/],
    ['communications/frontend/src/pages/AitoCreditsPage.vue', /await assistantCreditsApi\.checkout\(plan\.usdCents\)[\s\S]*?openPaymentCheckout\(result\.url\)/],
  ]
  for (const [file, expected] of checkouts) {
    const source = await readFile(new URL('../' + file, import.meta.url), 'utf8')
    assert.match(source, expected, file)
    assert.doesNotMatch(source, /window\.open\(|location\.assign\(|location\.href\s*=/, file)
  }
})
