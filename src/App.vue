<script setup lang="ts">
import 'material-symbols//outlined.css'

import AppTabs from '@/components/AppTabs.vue'
import AppView from '@/components/AppView.vue'
import StatusBar from '@/components/StatusBar.vue'
import type { AppTabName } from '@/types'
import { Util } from '@/utils/Util'

import { onBeforeMount, onMounted, ref } from 'vue'

const activeTab = ref<AppTabName>('settings')

onBeforeMount(() => {
  // set to true to enable debug logger
  Util.setDebugMode(true)
})

onMounted(() => {
  Util.debugLog('App mounted.')
})
</script>

<template>
  <div class="app-container flex h-screen flex-col bg-[#222] text-[#eee]">
    <AppTabs v-model="activeTab" />
    <AppView :active-tab="activeTab" />
    <status-bar />
  </div>
</template>

<style lang="scss">
.app-container {
  --p-editor-content-background: #111;
  --p-editor-content-color: #eee;
  --p-datatable-row-background: #222;
  --p-datatable-row-hover-background: #333;
  --p-datatable-row-color: #aaa;
  --p-datatable-row-hover-color: #aac;
}

// Material Symbols
.material-symbols-outlined {
  font-variation-settings:
    'FILL' 0,
    'wght' 400,
    'GRAD' 0,
    'opsz' 48;
}

</style>
