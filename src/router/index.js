import { installLeadAttribution } from '../services/lead-attribution'
import { defineRouter } from '#q-app/wrappers'
import { createRouter, createMemoryHistory, createWebHistory, createWebHashHistory } from 'vue-router'
import routes from './routes'
import {installScreenLoading} from '../services/screen-loading'
import { applySiteManifest } from '../services/siteManifest'
import { landing3dSections } from '../data/landing3dSections'
import { api } from '../boot/axios'

const legacyVideoQuery = ['tab', 'ferramenta', 'draft', 'modo', 'auth', 'maintenance', 'recortarReel', 'adicionarGeracao']

/*
 * If not building with SSR mode, you can
 * directly export the Router instantiation;
 *
 * The function below can be async too; either use
 * async/await or return a Promise which resolves
 * with the Router instance.
 */

export default defineRouter(function (/* { store, ssrContext } */) {
  const createHistory = process.env.SERVER
    ? createMemoryHistory
    : (process.env.VUE_ROUTER_MODE === 'history' ? createWebHistory : createWebHashHistory)

  const Router = createRouter({
    scrollBehavior: (to, _from, savedPosition) => {
      if (to.name === 'whatsapp-solutions-product' && !to.hash) return { left: 0, top: 0 }
      if (savedPosition) return savedPosition
      if (/^#[a-z][a-z\d-]*$/i.test(to.hash) && ['landing-3d', 'whatsapp-solutions-product', 'aito-tokens-product', 'aito-codex-product', 'aitolearn-catalog', 'affiliate-landing'].includes(to.name)) {
        return { el: to.hash, top: 80 }
      }
      return { left: 0, top: 0 }
    },
    routes,

    // Leave this as is and make changes in quasar.conf.js instead!
    // quasar.conf.js -> build -> vueRouterMode
    // quasar.conf.js -> build -> publicPath
    history: createHistory(process.env.VUE_ROUTER_BASE)
  })

  if (!process.env.SERVER) {
    installLeadAttribution(Router)
    applySiteManifest({ path: window.location.pathname })
    Router.afterEach((route, _from, failure) => { if (!failure) applySiteManifest(route) })
  }

  Router.beforeEach(async (to, from) => {
    if (process.env.SERVER) return true

    if (to.path === '/' && to.hash && landing3dSections.some(section => `#${section.id}` === to.hash)) {
      return { name: 'landing-3d', query: to.query, hash: to.hash }
    }
    if (to.name === 'aito-home' && legacyVideoQuery.some(key => to.query[key] != null)) {
      return { name: 'aito-ia-video-studio', query: to.query, hash: to.hash }
    }

    const token = localStorage.getItem('aito_user_token')
    const affiliateToken = localStorage.getItem('aito_affiliate_token')
    let sessionUser = {}
    try {
      sessionUser = JSON.parse(localStorage.getItem('aito_user') || '{}')
    } catch (error) {
      sessionUser = {}
    }

    if (to.meta?.requiresAuth === 'user' && !token) {
      return { name: 'aito-ia', query: { auth: 'login' } }
    }



    if (to.meta?.requiresAuth === 'customer' && !token) {
      return '/customer/login'
    }

    if (to.meta?.requiresAuth === 'customer' && sessionUser.role !== 'customer') {
      return '/customer/login'
    }

    if (to.meta?.requiresAuth === 'admin') {
      const adminToken = localStorage.getItem('aito_admin_token')
      const login = { name: 'admin-login', query: { redirect: to.fullPath } }
      if (!adminToken) return login
      if (to.name === 'video-studio-tester' && from.name !== to.name) {
        try {
          await api.get('/auth/admin/credentials', { headers: { Authorization: `Bearer ${adminToken}` }, timeout: 10000 })
          if (adminToken !== localStorage.getItem('aito_admin_token')) return login
        } catch {
          return login
        }
      }
    }

    if (to.meta?.requiresAuth === 'affiliate' && !affiliateToken) return '/affiliate/login'
    if (to.meta?.requiresAuth === 'affiliate') {
      try {
        const affiliate = JSON.parse(localStorage.getItem('aito_affiliate_user') || '{}')
        if (affiliate.role !== 'affiliate') return '/affiliate/login'
      } catch (error) { return '/affiliate/login' }
    }

    return true
  })

  installScreenLoading(Router)
  return Router
})
