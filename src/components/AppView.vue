<script setup lang="ts">
import EditorTab from '@/views/EditorTab.vue'
import PerformanceTab from '@/views/PerformanceTab.vue'
import SettingsTab from '@/views/SettingsTab.vue'
import type { AppTabName } from '@/types'

defineProps<{ activeTab: AppTabName }>()
</script>

<template>
  <div class="min-h-0 flex-1 overflow-auto">
    <div
      id="nav-settings"
      class="min-h-full"
      role="tabpanel"
      aria-labelledby="nav-settings-tab"
      :aria-hidden="activeTab !== 'settings'"
      v-show="activeTab === 'settings'"
    >
      <settings-tab />
    </div>
    <div
      id="nav-editor"
      class="min-h-full"
      role="tabpanel"
      aria-labelledby="nav-editor-tab"
      :aria-hidden="activeTab !== 'editor'"
      v-show="activeTab === 'editor'"
    >
      <editor-tab ref="editorTab" />
    </div>
    <div
      id="nav-performance"
      class="min-h-full"
      role="tabpanel"
      aria-labelledby="nav-performance-tab"
      :aria-hidden="activeTab !== 'performance'"
      v-show="activeTab === 'performance'"
    >
      <performance-tab ref="performanceTab" />
    </div>
  </div>
</template>
