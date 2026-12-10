<script setup>
import { fabInstagram, fabTiktok } from '@quasar/extras/fontawesome-v6'
</script>

<template>
  <nav class="aito-social-links" aria-label="Redes sociais e contato da Aito">
    <a href="https://www.tiktok.com/@aito.ia" aria-label="TikTok da Aito IA"><q-icon :name="fabTiktok" /> @Aito.ia</a>
    <a href="https://www.instagram.com/aito.ia/" aria-label="Instagram da Aito IA"><q-icon :name="fabInstagram" /> @Aito.ia</a>
    <a href="https://www.instagram.com/aitosoftwares/" aria-label="Instagram da AitoSoftwares"><q-icon :name="fabInstagram" /> @aitosoftwares</a>
    <a href="mailto:suporte.aitosoftwares@gmail.com"><q-icon name="mdi-email-outline" /> suporte.aitosoftwares@gmail.com</a>
  </nav>
</template>

<style scoped>
.aito-social-links { display: flex; justify-content: center; align-items: center; flex-wrap: wrap; gap: 0 24px; min-width: 0; }
.aito-social-links a { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; color: inherit; font-size: .88rem; overflow-wrap: anywhere; }
.aito-social-links .q-icon { flex: none; font-size: 19px; }
@media (max-width: 540px) {
  .aito-social-links { column-gap: 12px; }
  .aito-social-links a { gap: 5px; font-size: .8rem; }
}
</style>
