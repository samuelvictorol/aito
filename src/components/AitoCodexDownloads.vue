<script setup>
import { codexInstallerFilename, codexInstallerUrl, codexOfficialUrl } from 'src/services/aitoCodexInstall'
</script>

<template>
  <div class="codex-downloads">
    <a :href="codexOfficialUrl" class="codex-downloads__official" target="_blank" rel="noopener noreferrer">
      <q-icon name="mdi-microsoft-windows" /> Baixar Codex oficial <q-icon name="mdi-open-in-new" size="15px" />
    </a>
    <a :href="codexInstallerUrl" class="codex-downloads__setup" :download="codexInstallerFilename">
      <q-icon name="mdi-download" /> Baixar instalador AitoCodex
    </a>
  </div>
</template>

<style scoped>
.codex-downloads { display: flex; flex-wrap: wrap; gap: .65rem; }
.codex-downloads a { display: inline-flex; align-items: center; justify-content: center; gap: .55rem; min-height: 44px; padding: .65rem 1rem; border-radius: .65rem; font-weight: 700; line-height: 1.3; text-decoration: none; }
.codex-downloads a:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
.codex-downloads__official { border: 1px solid #92e2cc; background: #a1eed6; color: #0a302a; }
.codex-downloads__official:hover { background: #c6f9ea; }
.codex-downloads__setup { border: 1px solid #9ab5c6; background: #243a45; color: #effaff; }
.codex-downloads__setup:hover { background: #34505e; }
@media (max-width: 480px) { .codex-downloads a { width: 100%; } }
</style>
