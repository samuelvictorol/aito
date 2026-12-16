<script setup>
import { ref } from 'vue'
import { useUserBadge } from 'src/composables/usePublicAccount'
import { beginGoogleLogin } from 'src/services/google-login'

const user = useUserBadge()
const failedPicture = ref('')
</script>

<template>
  <RouterLink v-if="user" to="/apps" class="home-account">
    <img v-if="user.picture && failedPicture !== user.picture" class="home-account__avatar"
      :src="user.picture" referrerpolicy="no-referrer" alt="" @error="failedPicture = user.picture" />
    <span v-else class="home-account__avatar" aria-hidden="true">{{ user.initials }}</span>
    Minha conta
  </RouterLink>
  <button v-else type="button" class="home-account" aria-label="Acessar Aito com Google"
    @click="beginGoogleLogin('/apps')">
    <img class="home-account__avatar" src="/icons/google-signin.png" alt="" />
    Acessar Aito
  </button>
</template>

<style scoped>
.home-account {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 44px;
  padding: 5px 15px 5px 6px;
  border: 1px solid #d1faff50;
  border-radius: 999px;
  color: #f4ffff;
  background: linear-gradient(150deg, #193c49ee, #06151def);
  backdrop-filter: blur(16px);
  box-shadow: inset 0 1px 0 #ffffff24, 0 5px 18px #0003;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.25;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
}
.home-account:hover { border-color: #abe7ee; }
.home-account:focus-visible { outline: 2px solid white; outline-offset: 3px; }
.home-account__avatar {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
  background: white;
  color: #0d3945;
  font-size: 12px;
}
@media (max-width: 600px) {
  .home-account { min-height: 38px; padding: 4px 12px 4px 5px; gap: 7px; font-size: 13px; }
  .home-account__avatar { width: 28px; height: 28px; }
}
</style>
