<script setup lang="ts">
// The EditBox module displays the Tiptap editor.

// TODO: relay fonts from tauri
// TODO: relay images from tauri's pictureDir https://tauri.app/v1/api/js/path/#picturedir
  import { invoke } from '@tauri-apps/api/core'
  import { Placeholder } from '@tiptap/extensions'
  import StarterKit from '@tiptap/starter-kit'
  import { FontFamily, FontSize, TextStyle } from '@tiptap/extension-text-style'
  import { useEditor, EditorContent } from '@tiptap/vue-3'
  import { ref, onMounted } from 'vue'

import { Util } from '@/utils/Util'

const lineItem = ref<string>('')

const fontFamilies = ref<string[]>([])

const selectedFont = ref<string>('')
const selectedFontSize = ref<number>(14) // default font size in px

const editor = useEditor({
  content: lineItem.value,
  extensions: [
    StarterKit,
    FontFamily,
    FontSize,
    TextStyle,
    Placeholder.configure(
      { placeholder: 'Enter text here...' }
    )
  ],
})

onMounted(() => {
  editor.value?.commands.setContent(lineItem.value)
  selectedFont.value = editor.value?.getAttributes('textStyle').fontFamily || selectedFont.value
  refreshFontFamilies()
  Util.debugLog('EditBox module mounted.')
})

function save() {
  Util.debugLog('Saved content:', lineItem.value)
}

async function refreshFontFamilies() {
  const systemFonts = await invoke<string[]>('get_system_fonts')
  const currentFont = editor.value?.getAttributes('textStyle').fontFamily || selectedFont.value

  if (currentFont && !systemFonts.includes(currentFont)) {
    systemFonts.unshift(currentFont)
  }

  fontFamilies.value = systemFonts.length > 0 ? systemFonts : ['Arial']
  selectedFont.value = currentFont || fontFamilies.value[0]
}

async function setFontFamily(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  selectedFont.value = value
  editor.value?.chain().focus().setFontFamily(value).run()
}

function setFontSize(event: Event) {
  const value = (event.target as HTMLInputElement).value
  selectedFontSize.value = parseInt(value)
  editor.value?.chain().focus().setFontSize(`${value}px`).run()
}
</script>

<template>
  <div id="editbox" class="my-[15px] mx-[5px] flex">
    <div class="min-w-0 flex-1">
      <div class="mb-2.5 flex flex-wrap items-center gap-2">
        <!-- bold -->
        <button @click="editor?.chain().focus().toggleBold().run()"
          class="rounded border border-zinc-600 bg-zinc-700 px-3 py-1 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          :aria-pressed="editor?.isActive('bold') ?? false">Bold</button>
        <!-- italic -->
        <button @click="editor?.chain().focus().toggleItalic().run()"
          class="rounded border border-zinc-600 bg-zinc-700 px-3 py-1 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          :aria-pressed="editor?.isActive('italic') ?? false">Italic</button>
        <!-- underline -->
        <button @click="editor?.chain().focus().toggleUnderline().run()"
          class="rounded border border-zinc-600 bg-zinc-700 px-3 py-1 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          :aria-pressed="editor?.isActive('underline') ?? false">Underline</button>
        <!-- strike -->
        <button @click="editor?.chain().focus().toggleStrike().run()"
          class="rounded border border-zinc-600 bg-zinc-700 px-3 py-1 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          :aria-pressed="editor?.isActive('strike') ?? false">Strike</button>
        <!-- code -->
        <button @click="editor?.chain().focus().toggleCode().run()"
          class="rounded border border-zinc-600 bg-zinc-700 px-3 py-1 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          :aria-pressed="editor?.isActive('code') ?? false">Code</button>
        <!-- font selector -->
        <select v-model="selectedFont" @focus="refreshFontFamilies" @change="setFontFamily" class="rounded border border-zinc-600 bg-zinc-800 px-2 py-1 text-gray-100">
          <option v-for="font in fontFamilies" :key="font" :value="font">{{ font }}</option>
        </select>
        <!-- - button -->
        <button @click="selectedFontSize = Math.max(1, selectedFontSize - 1); setFontSize($event)" class="rounded border border-zinc-600 bg-zinc-700 px-3 py-1 text-sm text-gray-100 hover:bg-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400">-</button>
        <!-- font size px -->
        <input type="number" v-model="selectedFontSize" @change="setFontSize" placeholder="Font size (px)" class="w-28 rounded border border-zinc-600 bg-zinc-800 px-2 py-1 text-gray-100" />
        <!-- + button -->
        <button @click="selectedFontSize = selectedFontSize + 1; setFontSize($event)" class="rounded border border-zinc-600 bg-zinc-700 px-3 py-1 text-sm text-gray-100 hover:bg-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400">+</button>

        <!-- edit as HTML -->
        <button @click="editor?.chain().focus().toggleCodeBlock().run()"
          class="rounded border border-zinc-600 bg-zinc-700 px-3 py-1 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          :aria-pressed="editor?.isActive('codeBlock') ?? false">Edit as HTML</button>
      </div>
      <editor-content :editor="editor" class="tiptap rounded-[5px] border-2 border-[#888] px-[15px] pt-[15px]" />
    </div>
    <button @click="save" class="ml-2.5 self-start rounded bg-blue-700 px-3 py-1.5 text-sm text-white hover:bg-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400">Save</button>
  </div>
</template>
