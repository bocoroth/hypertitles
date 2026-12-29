<script setup lang="ts">
// The Settings tab controls user settings.
import { onMounted } from 'vue'

import { Util } from '@/utils/Util'

onMounted(() => {
  Util.debugLog('Settings view mounted.')
})
</script>

<template>
  <h1>{{ $t('app.settings') }}</h1>
  <!-- Sidebar for navigation and settings options -->
  <aside class="settings-sidebar">
    <nav>
      <ul>
        <li><a href="#general">{{ $t('settings.general.self') }}</a></li>
        <li><a href="#editor">{{ $t('settings.editor') }}</a></li>
        <li><a href="#displays">{{ $t('settings.displays') }}</a></li>
        <li><a href="#styles">{{ $t('settings.styles') }}</a></li>
        <li><a href="#keybindings">{{ $t('settings.keybindings') }}</a></li>
      </ul>
    </nav>
  </aside>
  <main class="settings-content">
    <!-- General settings section -->
    <section id="general">
      <h2>{{ $t('settings.general.self') }}</h2
      <!-- Language selection dropdown -->
      <label for="language">{{ $t('settings.general.language') }}</label>
      <select id="language" name="language">
        <option value="en">English</option>
        <option value="es">Español</option>
      </select>
    </section>

    <!-- Editor settings section -->
    <section id="editor">
      <h2>{{ $t('settings.editor') }}</h2>
      <!-- Global Styles -->
      <!-- Current File Styles -->
    </section>

    <!-- Displays settings section -->
    <section id="displays">
      <h2>{{ $t('settings.displays') }}</h2>
      <!-- List of connected displays -->
    </section>

    <!-- Keybindings settings section -->
    <section id="keybindings">
      <h2>{{ $t('settings.keybindings') }}</h2>
      <!-- List of keybindings -->
    </section>
  </main>
</template>

<style lang="scss" scoped></style>
