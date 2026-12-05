<template>
  <q-layout view="lHh Lpr lFf">
    <q-page-container>
      <q-page class="login-page row items-center justify-center">
        <q-form class="login-panel" @submit="login">
          <div class="login-brand">
            <q-img src="/aito-logo-restored.png" width="58px" height="38px" fit="contain" />
            <div>
              <div class="text-h6 text-weight-bold">Aito Admin</div>
              <div class="text-caption text-grey-7">Gestão e atendimento AitoSoftwares</div>
            </div>
          </div>

          <q-input v-model="form.email" outlined dense label="Email admin" type="email" autocomplete="username" />
          <q-input v-model="form.password" outlined dense label="Senha" type="password" autocomplete="current-password" class="q-mt-sm" />

          <q-btn unelevated no-caps class="full-width q-mt-md login-btn" icon="mdi-login" label="Entrar" type="submit" :loading="loading" :disable="restoring" />
          <q-btn flat no-caps class="full-width q-mt-sm login-home-btn" icon="mdi-shield-check-outline" label="Continuar neste dispositivo" type="button" :loading="restoring" :disable="loading" @click="restoreSession" />
          <q-btn flat no-caps class="full-width q-mt-sm login-home-btn" icon="mdi-home-outline" label="Inicio" type="button" @click="$router.push('/')" />
        </q-form>
      </q-page>
    </q-page-container>
    <LoginMfaDialog v-model="mfaOpen" :challenge="mfaChallenge" @verified="completeLogin" />
  </q-layout>
</template>

<script>
import { api } from 'boot/axios'
import LoginMfaDialog from 'components/LoginMfaDialog.vue'
import 'src/css/admin-overlays.css'

export default {
  name: 'AdminLoginPage',
  components: {LoginMfaDialog},
  data () {
    return {
      loading: false,
      restoring: false,
      mfaOpen:false,
      mfaChallenge:null,
      form: {
        email: '',
        password: ''
      }
    }
  },
  methods: {
    completeLogin(data) {
        localStorage.removeItem('aito_user_token')
        localStorage.removeItem('aito_user')
        localStorage.removeItem('aito_seller_token')
        localStorage.removeItem('aito_seller_user')
        localStorage.setItem('aito_admin_token', data.token)
        localStorage.setItem('aito_admin_user', JSON.stringify({ ...data.user, role: 'admin' }))
        const redirect = this.$route.query.redirect
        const safeRedirect = typeof redirect === 'string' && /^\/(?:admin(?:\/|[?#]|$)|videostudio-tester(?:[?#]|$))/.test(redirect) && !/[\\\r\n]/.test(redirect) && !redirect.startsWith('/admin/login') ? redirect : '/admin'
        this.$router.push(safeRedirect)
    },
    async restoreSession () {
      this.restoring = true
      try {
        const { data } = await api.post('/auth/session')
        if (data.user?.role !== 'admin' || !data.token) throw new Error('Sessão administrativa indisponível')
        this.completeLogin(data)
      } catch {
        this.$q.notify({ type: 'warning', message: 'Entre com seu e-mail e senha para confirmar o acesso neste dispositivo.' })
      } finally {
        this.restoring = false
      }
    },
    async login () {
      this.loading = true
      try {
        const { data } = await api.post('/admin/auth/login', this.form)
        if(data.requiresMfa){this.mfaChallenge=data;this.mfaOpen=true;return}
        this.completeLogin(data)
      } catch (error) {
        this.$q.notify({ type: 'negative', message: error.response?.data?.message || 'Nao foi possivel entrar.' })
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style scoped>
.login-page {
  position: relative;
  overflow: hidden;
  min-height: 100dvh;
  background: #101112;
  color: #f3f4f6;
  isolation: isolate;
  font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif;
  padding: 24px 0;
}

.login-page::before {
  position: absolute;
  inset: 0;
  z-index: -2;
  content: '';
  background: radial-gradient(ellipse at 23% 12%, #55565d 0%, transparent 53%), radial-gradient(ellipse at 86% 100%, #303237 0%, transparent 55%), #0c0d0e;
}

.login-page::after {
  position: absolute;
  inset: 0;
  z-index: -1;
  content: '';
  opacity: .48;
  background: linear-gradient(145deg, #ffffff08, transparent 45% 67%, #ffffff13 67% 67.3%, #ffffff04 67.3% 100%);
}

.login-panel {
  width: min(450px, calc(100vw - 32px));
  padding: clamp(20px, 5vw, 34px);
  background: linear-gradient(155deg, #46474dbd, #222326dd 72%);
  border: 1px solid #ffffff46;
  border-radius: 32px;
  box-shadow: inset 0 1px 0 #ffffff40, inset 0 -1px 0 #0005, 0 24px 70px #0008;
  -webkit-backdrop-filter: blur(24px) saturate(116%);
  backdrop-filter: blur(24px) saturate(116%);
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 25px;
}

.login-btn {
  background: linear-gradient(150deg,#d2fff0,#85dfbf 68%,#73c9ac);
  color: #10251d;
  border-radius: 999px;
  min-height: 48px;
  box-shadow: inset 0 1px 0 #ffffffb8, 0 6px 18px #0004;
  font-weight: 750;
}

.login-panel :deep(.q-field__control) { background: #ffffff0c; color: #f0f2f4; border-radius: 16px; min-height: 48px; box-shadow: inset 0 1px 0 #ffffff0f; }
.login-panel :deep(.q-field__control:before) { border-color: #ffffff32; border-radius: inherit; }
.login-panel :deep(.q-field--focused .q-field__control:after) { border-color: #8be5c9; border-radius: inherit; }
.login-panel :deep(.q-field__native) { color: #f0f2f4; }
.login-panel :deep(.q-field__label), .login-panel :deep(.q-field__marginal) { color: #c6c9cf; }
.login-home-btn { color: #c9ebdd; min-height: 42px; border-radius: 999px; background: #ffffff08; border: 1px solid #ffffff20; }
.login-brand .text-caption { color: #c5c8ce !important; }
.login-brand .text-h6 { color: #f5f6f7; letter-spacing: -.025em; }
@media (prefers-reduced-transparency: reduce) { .login-panel { background: #2a2b2e; backdrop-filter: none; -webkit-backdrop-filter: none; } }
</style>
