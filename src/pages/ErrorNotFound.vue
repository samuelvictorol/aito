<template>
  <div class="aito-not-found fullscreen text-center q-pa-md flex flex-center">
    <div class="aito-not-found__panel">
      <div class="aito-not-found__code">
        404
      </div>

      <div class="text-h2">
        Página não encontrada
      </div>

      <q-btn
        class="q-mt-xl"
        color="teal-8"
        text-color="white"
        unelevated
        to="/"
        label="Voltar para a Aito"
        no-caps
      />
    </div>
  </div>
</template>

<script setup>
import { useMeta } from 'quasar'

useMeta({
  title: 'Página não encontrada | AitoSoftwares',
  meta: { robots: { name: 'robots', content: 'noindex,follow' } },
})
</script>

<style scoped>
.aito-not-found { background: #effaf6; color: #173c33; }
.aito-not-found__panel { width: min(100%, 680px); padding: clamp(26px, 6vw, 60px); border: 1px solid #fff; border-radius: 32px; background: #ffffffc9; box-shadow: 0 20px 60px #1b554226; }
.aito-not-found__code { font-size: clamp(96px, 22vw, 220px); line-height: 1; font-weight: 790; letter-spacing: -.085em; color: #0e8067; }
.aito-not-found .text-h2 { margin-top: 18px; font-size: clamp(20px,5vw,36px); font-weight: 680; letter-spacing: -.025em; line-height: 1.3; }
.aito-not-found .q-btn { border-radius: 99px; }
</style>
