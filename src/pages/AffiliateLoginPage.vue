<script setup>
import { ref } from 'vue'
import { beginGoogleLogin } from 'src/services/google-login'

const loading = ref(false)
function signIn() {
  if (loading.value) return
  loading.value = true
  beginGoogleLogin('/affiliate', 'affiliate')
}
</script>

<template>
  <main class="affiliate-login">
    <div class="affiliate-login__card">
      <img src="/aito-logo-restored.png" alt="AitoSoftwares"/>
      <span class="affiliate-login__eyebrow">PROGRAMA DE AFILIADOS AITOTOKENS</span>
      <h1>Seu resultado.<br/>Seu próximo passo.</h1>
      <p>Acompanhe recargas indicadas, cupons, comissões e sua evolução no programa.</p>
      <q-btn class="affiliate-login__google" unelevated color="white" text-color="teal-10" no-caps icon="mdi-google" label="Entrar com Google" :loading="loading" @click="signIn"/>
      <div class="affiliate-login__note">
        <q-icon name="mdi-shield-check-outline" size="22px"/>
        <span>Use a conta Gmail cadastrada previamente pela equipe AitoSoftwares. Não é necessário criar senha ou receber códigos da Aito.</span>
      </div>
      <div class="affiliate-login__interest">
        Ainda não faz parte do programa?
        <router-link to="/afiliados">Conheça o programa de afiliados</router-link>
      </div>
    </div>
  </main>
</template>

<style scoped>
.affiliate-login{min-height:100vh;display:grid;place-items:center;text-align:center;padding:24px;background:radial-gradient(ellipse at top,#c0f3e5,#f1faf5);color:#164632}
.affiliate-login__card{display:grid;justify-items:center;gap:20px;width:min(100%,520px);padding:clamp(20px,5vw,42px);border:1px solid #fff;border-radius:28px;background:#ffffff9c;box-shadow:0 24px 70px #12684f22}
.affiliate-login img{width:76px;height:76px;object-fit:contain}
.affiliate-login h1{font-size:clamp(32px,7vw,52px);font-weight:800;line-height:1.1;margin:0}
.affiliate-login__eyebrow{font-size:10px;letter-spacing:.15em;color:#2f8b67;font-weight:800}
.affiliate-login p{max-width:400px;color:#4c7660;line-height:1.8;margin:0}
.affiliate-login__google{width:100%;min-height:48px;border:1px solid #a7d6c3;border-radius:12px;font-weight:700;box-shadow:0 6px 20px #1d6a4b13}
.affiliate-login__note{display:flex;align-items:center;text-align:left;gap:12px;padding:14px;border-radius:12px;background:#d9efe48c;color:#39664e;font-size:.78rem;line-height:1.5}
.affiliate-login__note .q-icon{flex:none}
.affiliate-login__interest{display:grid;gap:5px;color:#4c7660;font-size:.78rem}
.affiliate-login__interest>a{color:#22795a;font-weight:700}
</style>
