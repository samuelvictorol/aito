import assert from 'node:assert/strict'
import test from 'node:test'
import { applyLiquidGlassScope, liquidGlassScope } from '../src/services/liquidGlassScope.js'

test('Liquid Glass scopes workspace, admin and public pages without changing excluded apps', () => {
  for (const name of ['aito-ia', 'aito-ia-video-studio', 'video-studio-tester', 'aito-ia-marketing-studio']) {
    assert.deepEqual(liquidGlassScope({ name }), { scope: 'studio', tone: 'theme' })
  }
  assert.deepEqual(liquidGlassScope({ name: 'admin-login', path: '/admin/login' }), { scope: 'admin', tone: 'dark' })
  assert.deepEqual(liquidGlassScope({ name: 'admin-panel', path: '/admin' }), { scope: 'admin', tone: 'dark' })
  assert.deepEqual(liquidGlassScope({ name: 'aito-home', path: '/links' }), { scope: 'public', tone: 'dark' })
  assert.deepEqual(liquidGlassScope({ name: 'bio-links', path: '/links-servicos' }), { scope: 'public', tone: 'dark' })
  assert.deepEqual(liquidGlassScope({ name: 'aito-tokens-product' }), { scope: 'public', tone: 'light' })
  for (const path of ['/sobre', '/quem-somos/', '/admin/comunicacao', '/admin/comunicacao/sistema', '/admin/comunicacao/contatos', '/comunicacao/app/', '/d/desktop/convite']) {
    assert.equal(liquidGlassScope({ path }), null, path)
  }
})

test('navigating into an excluded route removes only the glass theme attributes', () => {
  const element = { dataset: { existing: 'retained' } }
  applyLiquidGlassScope(element, { name: 'aito-ia', path: '/' })
  assert.equal(element.dataset.aitoGlass, 'studio')
  applyLiquidGlassScope(element, { name: 'communication-admin', path: '/admin/comunicacao' })
  assert.deepEqual(element.dataset, { existing: 'retained' })
  applyLiquidGlassScope(element, { name: 'admin-panel', path: '/admin' })
  assert.equal(element.dataset.aitoGlassTone, 'dark')
  applyLiquidGlassScope(element, null)
  assert.deepEqual(element.dataset, { existing: 'retained' })
})
