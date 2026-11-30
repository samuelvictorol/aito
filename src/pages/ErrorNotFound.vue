<template>
  <div class="fullscreen bg-blue text-white text-center q-pa-md flex flex-center">
    <div>
      <div style="font-size: 30vh">
        404
      </div>

      <div class="text-h2">
        Página não encontrada
      </div>

      <q-btn
        class="q-mt-xl"
        color="white"
        text-color="blue"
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
