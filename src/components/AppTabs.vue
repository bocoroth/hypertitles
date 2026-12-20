<script setup lang="ts">
import type { AppTabName } from '@/types'
import { computed, nextTick } from 'vue'

const tabNames: AppTabName[] = ['settings', 'editor', 'performance']

const props = defineProps<{ modelValue: AppTabName }>()
const emit = defineEmits<{
  'update:modelValue': [value: AppTabName]
}>()
const activeTab = computed(() => props.modelValue)

function selectTab(tab: AppTabName) {
  emit('update:modelValue', tab)
}

function handleTabKeydown(event: KeyboardEvent, currentTab: AppTabName) {
  const currentIndex = tabNames.indexOf(currentTab)
  let nextIndex: number

  switch (event.key) {
    case 'ArrowRight':
      nextIndex = (currentIndex + 1) % tabNames.length
      break
    case 'ArrowLeft':
      nextIndex = (currentIndex + tabNames.length - 1) % tabNames.length
      break
    case 'Home':
      nextIndex = 0
      break
    case 'End':
      nextIndex = tabNames.length - 1
      break
    default:
      return
  }

  event.preventDefault()
  const nextTab = tabNames[nextIndex]
  selectTab(nextTab)
  void nextTick(() => document.getElementById(`nav-${nextTab}-tab`)?.focus())
}
</script>

<template>
  <nav class="bg-[#222]">
    <div class="mt-1 flex border-b border-[#444] px-[10px]" id="nav-tab" role="tablist">
      <button
        id="nav-settings-tab"
        class="ml-[10px] inline-flex items-center border-b-2 border-transparent bg-transparent px-[7px] py-1 text-[#555] align-middle hover:text-[#eee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        :class="{ 'border-[#68a5ff] text-[#eee]': activeTab === 'settings' }"
        type="button"
        role="tab"
        aria-controls="nav-settings"
        :aria-selected="activeTab === 'settings'"
        :tabindex="activeTab === 'settings' ? 0 : -1"
        @click="selectTab('settings')"
        @keydown="handleTabKeydown($event, 'settings')"
      >
        <span class="material-symbols-outlined text-base">settings</span>
        {{ $t('App.settings') }}
      </button>
      <button
        id="nav-editor-tab"
        class="ml-[10px] inline-flex items-center border-b-2 border-transparent bg-transparent px-[7px] py-1 text-[#555] align-middle hover:text-[#eee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        :class="{ 'border-[#68a5ff] text-[#eee]': activeTab === 'editor' }"
        type="button"
        role="tab"
        aria-controls="nav-editor"
        :aria-selected="activeTab === 'editor'"
        :tabindex="activeTab === 'editor' ? 0 : -1"
        @click="selectTab('editor')"
        @keydown="handleTabKeydown($event, 'editor')"
      >
        <span class="material-symbols-outlined text-base">contract_edit</span>
        {{ $t('App.editor') }}
      </button>
      <button
        id="nav-performance-tab"
        class="ml-[10px] inline-flex items-center border-b-2 border-transparent bg-transparent px-[7px] py-1 text-[#555] align-middle hover:text-[#eee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        :class="{ 'border-[#68a5ff] text-[#eee]': activeTab === 'performance' }"
        type="button"
        role="tab"
        aria-controls="nav-performance"
        :aria-selected="activeTab === 'performance'"
        :tabindex="activeTab === 'performance' ? 0 : -1"
        @click="selectTab('performance')"
        @keydown="handleTabKeydown($event, 'performance')"
      >
        <span class="material-symbols-outlined text-base">developer_mode_tv</span>
        {{ $t('App.performance') }}
      </button>
    </div>
  </nav>
</template>
