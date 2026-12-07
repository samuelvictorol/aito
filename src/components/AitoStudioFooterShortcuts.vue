<script setup>
defineProps({ disabled: Boolean })
const emit = defineEmits(['history', 'master', 'storyboard', 'voice'])
</script>

<template>
  <q-btn outline no-caps icon="mdi-history" label="Ver gerações" @click="emit('history')" />
  <q-btn outline no-caps icon="mdi-view-dashboard-edit-outline" label="Storyboard" :disable="disabled" @click="emit('storyboard')" />
  <q-btn outline no-caps icon="mdi-waveform" label="Vozes e Locução" :disable="disabled" @click="emit('voice')" />
  <q-btn unelevated no-caps color="teal-8" icon="mdi-filmstrip" label="Vídeo Master" :disable="disabled" @click="emit('master')" />
</template>
