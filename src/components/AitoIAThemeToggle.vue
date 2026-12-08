<script setup>
import { themeOptions, useAitoIATheme } from 'src/composables/useAitoIATheme'

const { theme, setTheme } = useAitoIATheme()
</script>

<template>
  <div class="aito-theme-toggle" role="group" aria-label="Tema da interface">
    <span class="aito-theme-toggle__label"><q-icon name="mdi-palette-outline" size="17px" /> Tema</span>
    <div class="aito-theme-toggle__choices">
      <button v-for="option in themeOptions" :key="option.value" type="button" :aria-label="option.label"
        :aria-pressed="theme === option.value" :style="{ '--swatch': option.color }" @click="setTheme(option.value)">
        <span class="aito-theme-toggle__swatch"><q-icon v-if="theme === option.value" name="mdi-check-bold" size="16px" /></span>
        <q-tooltip>{{ option.label }}</q-tooltip>
      </button>
    </div>
  </div>
</template>

<style scoped>
.aito-theme-toggle { display:flex; align-items:center; flex-wrap:wrap; justify-content:space-between; gap:4px; color:var(--aito-ai-text); }
.aito-theme-toggle__label { display:flex; align-items:center; gap:6px; font-size:.8rem; font-weight:650; }
.aito-theme-toggle__label .q-icon { color:var(--aito-ai-accent); }
.aito-theme-toggle__choices { display:flex; }
.aito-theme-toggle__choices button { display:grid; place-items:center; width:34px; height:34px; background:none; border:0; padding:0; border-radius:50%; color:#101820; cursor:pointer; }
.aito-theme-toggle__swatch { width:21px; height:21px; display:grid; place-items:center; background:var(--swatch); border:1px solid #80808080; border-radius:50%; }
@media (pointer: coarse) {
  .aito-theme-toggle__choices button { width:36px; height:38px; }
}
button[aria-pressed='true'] .aito-theme-toggle__swatch { outline:2px solid var(--aito-ai-text); outline-offset:2px; }
button:last-child .aito-theme-toggle__swatch { color:#fff; }
button:focus-visible { outline:2px solid var(--aito-ai-accent); }
</style>
