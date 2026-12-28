<script setup lang="ts">
import { onMounted } from 'vue'

import { Util } from '@/utils/Util'

// TODO: get i18n translations working with vue-mount-component

const props = defineProps({
  isEditorMode: {
    type: Boolean,
    required: false,
    default: false
  }
})

onMounted(() => {
  Util.debugLog('LineListControls module mounted.')
})
</script>

<template>
  <div class="goto-line-container hidden">
    <label class="goto-line-label">
      {{ $t('LineList.gotoline') }}
    </label>
    <input class="goto-line-input" type="text" />
    <button class="goto-line-view rounded bg-sky-600 px-2 py-1 text-xs text-white hover:bg-sky-500">
      {{ $t('LineList.view') }}
    </button>
    <button class="goto-line-cue rounded bg-amber-400 px-2 py-1 text-xs text-gray-900 hover:bg-amber-300" :class="{ hidden: props.isEditorMode }">
      {{ $t('LineList.cue') }}
    </button>
    <button class="goto-line-go rounded bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-500" :class="{ hidden: props.isEditorMode }">
      {{ $t('LineList.go') }}
    </button>
  </div>
</template>

<style lang="scss"></style>
