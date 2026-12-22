<script setup lang="ts">
// The EditBox module displays the Tiptap editor.

  import { convertFileSrc, invoke } from '@tauri-apps/api/core'
  import { open } from '@tauri-apps/plugin-dialog'
  import { mergeAttributes, Node } from '@tiptap/core'
  import Image from '@tiptap/extension-image'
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
const fontSizeSteps = [12, 14, 16, 18, 24, 30, 36, 48, 60, 72, 96, 144, 288]
const isHtmlMode = ref(false)
const sourceHtml = ref('')
const isInsertingImage = ref(false)
const imageError = ref('')
const isInsertingVideo = ref(false)
const videoError = ref('')
const contentAlignments = [
  { label: 'Top left', icon: 'north_west', horizontal: 'left', vertical: 'top' },
  { label: 'Top center', icon: 'north', horizontal: 'center', vertical: 'top' },
  { label: 'Top right', icon: 'north_east', horizontal: 'right', vertical: 'top' },
  { label: 'Middle left', icon: 'west', horizontal: 'left', vertical: 'middle' },
  { label: 'Center', icon: 'center_focus_strong', horizontal: 'center', vertical: 'middle' },
  { label: 'Middle right', icon: 'east', horizontal: 'right', vertical: 'middle' },
  { label: 'Bottom left', icon: 'south_west', horizontal: 'left', vertical: 'bottom' },
  { label: 'Bottom center', icon: 'south', horizontal: 'center', vertical: 'bottom' },
  { label: 'Bottom right', icon: 'south_east', horizontal: 'right', vertical: 'bottom' }
] as const
type ContentAlignment = (typeof contentAlignments)[number]
const selectedContentAlignment = ref<ContentAlignment>(contentAlignments[4])

function parseInlineStyles(element: HTMLElement) {
  const declarations: string[] = []
  const style = element.style

  for (let index = 0; index < style.length; index += 1) {
    const property = style.item(index)
    if (property === 'font-family' || property === 'font-size') {
      continue
    }

    const priority = style.getPropertyPriority(property)
    declarations.push(
      `${property}: ${style.getPropertyValue(property)}${priority ? ` !${priority}` : ''}`
    )
  }

  return declarations.join('; ') || null
}

const StyledDiv = Node.create({
  name: 'styledDiv',
  group: 'block',
  content: 'block*',
  defining: true,
  addAttributes() {
    return {
      style: { default: null }
    }
  },
  parseHTML() {
    return [{ tag: 'div' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes), 0]
  }
})

const Video = Node.create({
  name: 'video',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: null }
    }
  },
  parseHTML() {
    return [{ tag: 'video[src]' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['video', mergeAttributes(HTMLAttributes, { controls: '', preload: 'metadata' })]
  }
})

const StyledTextStyle = TextStyle.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      style: {
        default: null,
        parseHTML: (element: HTMLElement) => parseInlineStyles(element),
        renderHTML: (attributes: { style?: string | null }) =>
          attributes.style ? { style: attributes.style } : {}
      }
    }
  }
})

const editor = useEditor({
  content: lineItem.value,
  extensions: [
    StarterKit,
    StyledDiv,
    Image.configure({ allowBase64: true }),
    Video,
    FontFamily,
    FontSize,
    StyledTextStyle,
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

function toggleHtmlMode() {
  if (!isHtmlMode.value) {
    sourceHtml.value = editor.value?.getHTML() ?? ''
    isHtmlMode.value = true
    return
  }

  editor.value?.commands.setContent(sourceHtml.value)
  isHtmlMode.value = false
}

function setContentAlignment(alignment: ContentAlignment) {
  selectedContentAlignment.value = alignment
}

async function insertPicture() {
  imageError.value = ''

  if (!editor.value) {
    imageError.value = 'The editor is not ready to insert an image.'
    return
  }

  isInsertingImage.value = true
  try {
    const defaultPath = await invoke<string>('get_picture_directory')
    const selectedPath = await open({
      defaultPath,
      multiple: false,
      filters: [{
        name: 'Images',
        extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp']
      }]
    })

    if (typeof selectedPath !== 'string') {
      return
    }

    const imagePath = await invoke<string>('resolve_picture_image', { filePath: selectedPath })
    const src = convertFileSrc(imagePath)
    editor.value.chain().focus().setImage({ src }).run()
  } catch (error) {
    imageError.value = error instanceof Error ? error.message : String(error)
  } finally {
    isInsertingImage.value = false
  }
}

async function insertVideo() {
  videoError.value = ''

  if (!editor.value) {
    videoError.value = 'The editor is not ready to insert a video.'
    return
  }

  isInsertingVideo.value = true
  try {
    const defaultPath = await invoke<string>('get_video_directory')
    const selectedPath = await open({
      defaultPath,
      multiple: false,
      filters: [{
        name: 'Videos',
        extensions: ['mp4', 'm4v', 'mov', 'webm', 'ogv', 'ogg']
      }]
    })

    if (typeof selectedPath !== 'string') {
      return
    }

    const videoPath = await invoke<string>('resolve_video_file', { filePath: selectedPath })
    const src = convertFileSrc(videoPath)
    editor.value.chain().focus().insertContent({ type: 'video', attrs: { src } }).run()
  } catch (error) {
    videoError.value = error instanceof Error ? error.message : String(error)
  } finally {
    isInsertingVideo.value = false
  }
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
  const input = event.target as HTMLInputElement
  const value = input.valueAsNumber

  if (!Number.isFinite(value)) {
    input.value = String(selectedFontSize.value)
    return
  }

  applyFontSize(Math.max(1, value))
}

function adjustFontSize(direction: 'increase' | 'decrease') {
  const nextSize = direction === 'increase'
    ? fontSizeSteps.find((size) => size > selectedFontSize.value)
    : [...fontSizeSteps].reverse().find((size) => size < selectedFontSize.value)

  if (nextSize !== undefined) {
    applyFontSize(nextSize)
  }
}

function applyFontSize(value: number) {
  selectedFontSize.value = value
  editor.value?.chain().focus().setFontSize(`${value}px`).run()
}
</script>

<template>
  <div id="editbox" class="py-[10px] px-[10px] flex">
    <div class="min-w-0 flex-1">
      <div class="mb-2.5 flex flex-wrap items-center gap-2">

        <!-- bold -->
        <button @click="editor?.chain().focus().toggleBold().run()" title="Bold"
        class="rounded border border-zinc-600 bg-zinc-700 px-1 py-0 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        :aria-pressed="editor?.isActive('bold') ?? false">
          <span class="material-symbols-outlined">format_bold</span>
        </button>
        <!-- italic -->
        <button @click="editor?.chain().focus().toggleItalic().run()" title="Italic"
        class="rounded border border-zinc-600 bg-zinc-700 px-1 py-0 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        :aria-pressed="editor?.isActive('italic') ?? false">
          <span class="material-symbols-outlined">format_italic</span>
        </button>
        <!-- underline -->
        <button @click="editor?.chain().focus().toggleUnderline().run()" title="Underline"
        class="rounded border border-zinc-600 bg-zinc-700 px-1 py-0 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        :aria-pressed="editor?.isActive('underline') ?? false">
          <span class="material-symbols-outlined">format_underlined</span>
        </button>
        <!-- strike -->
        <button @click="editor?.chain().focus().toggleStrike().run()" title="Strikethrough"
        class="rounded border border-zinc-600 bg-zinc-700 px-1 py-0 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        :aria-pressed="editor?.isActive('strike') ?? false">
          <span class="material-symbols-outlined">format_strikethrough</span>
        </button>
        <!-- code -->
        <button @click="editor?.chain().focus().toggleCode().run()" title="Code Block"
        class="rounded border border-zinc-600 bg-zinc-700 px-1 py-0 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        :aria-pressed="editor?.isActive('code') ?? false">
          <span class="material-symbols-outlined">code</span>
        </button>

        <!-- separator -->
        <div class="h-full w-5 bg-zinc-600"></div>

        <template v-if="!isHtmlMode">
          <!-- font selector -->
          <select v-model="selectedFont" @focus="refreshFontFamilies" @change="setFontFamily" class="rounded border border-zinc-600 bg-zinc-800 px-2 py-1 text-gray-100">
            <option v-for="font in fontFamilies" :key="font" :value="font">{{ font }}</option>
          </select>
          <!-- - button -->
          <button @click="adjustFontSize('decrease')" class="rounded border border-zinc-600 bg-zinc-700 px-3 py-1 text-sm text-gray-100 hover:bg-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400">-</button>
          <!-- font size px -->
          <input type="number" min="1" step="any" v-model="selectedFontSize" @change="setFontSize" placeholder="Font size (px)" class="w-16 rounded border border-zinc-600 bg-zinc-800 px-2 py-1 text-gray-100" />
          <!-- + button -->
          <button @click="adjustFontSize('increase')" class="rounded border border-zinc-600 bg-zinc-700 px-3 py-1 text-sm text-gray-100 hover:bg-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400">+</button>
        </template>

        <!-- separator -->
        <div class="h-full w-5 bg-zinc-600"></div>

        <div class="grid grid-cols-3 gap-0.5" role="group" aria-label="Content alignment">
          <button
            v-for="alignment in contentAlignments"
            :key="alignment.label"
            @click="setContentAlignment(alignment)"
            :aria-label="alignment.label"
            :aria-pressed="selectedContentAlignment.label === alignment.label"
            :title="alignment.label"
            class="flex h-4 w-4 items-center justify-center rounded border border-zinc-600 bg-zinc-700 text-[10px] text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            <span class="material-symbols-outlined alignment-icon" aria-hidden="true">{{ alignment.icon }}</span>
          </button>
        </div>

        <!-- separator -->
        <div class="h-full w-5 bg-zinc-600"></div>

        <button
          v-if="!isHtmlMode"
          @click="insertPicture"
          :disabled="isInsertingImage"
          aria-label="Insert image"
          title="Insert image from Pictures"
          class="flex h-7 w-7 items-center justify-center rounded border border-zinc-600 bg-zinc-700 text-gray-100 hover:bg-zinc-600 disabled:cursor-wait disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        >
          <span class="material-symbols-outlined text-base" aria-hidden="true">image</span>
        </button>
        <button
          v-if="!isHtmlMode"
          @click="insertVideo"
          :disabled="isInsertingVideo"
          aria-label="Insert video"
          title="Insert video from Videos"
          class="flex h-7 w-7 items-center justify-center rounded border border-zinc-600 bg-zinc-700 text-gray-100 hover:bg-zinc-600 disabled:cursor-wait disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        >
          <span class="material-symbols-outlined text-base" aria-hidden="true">videocam</span>
        </button>

        <!-- separator -->
        <div class="h-full w-5 bg-zinc-600"></div>

        <!-- edit as HTML -->
        <button @click="toggleHtmlMode"
          class="rounded border border-zinc-600 bg-zinc-700 px-3 py-1 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          :aria-pressed="isHtmlMode">{{ isHtmlMode ? 'Back to Preview' : 'Edit as HTML' }}</button>

        <div class="ml-auto flex items-center gap-2">
          <label for="line-number" class="text-sm text-gray-100">Line #:</label>
          <input id="line-number" type="text" v-model="lineItem" class="w-16 rounded border border-zinc-600 bg-zinc-800 px-2 py-1 text-gray-100" />

          <!-- save -->
          <button @click="save" class="rounded bg-blue-700 px-3 py-1.5 text-sm text-white hover:bg-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400">Save</button>
        </div>
      </div>
      <p v-if="imageError" class="mb-2 text-sm text-red-300" role="alert">{{ imageError }}</p>
      <p v-if="videoError" class="mb-2 text-sm text-red-300" role="alert">{{ videoError }}</p>

      <!-- Editor area -->
      <div
        class="editbox-editor flex min-h-40 resize-y flex-col overflow-y-auto rounded-[5px] border-2 border-[#888] px-[15px] py-[15px]"
        :data-align-x="selectedContentAlignment.horizontal"
        :data-align-y="selectedContentAlignment.vertical"
      >
        <textarea
          v-show="isHtmlMode"
          v-model="sourceHtml"
          aria-label="HTML source"
          spellcheck="false"
          class="min-h-0 flex-1 resize-none bg-transparent font-mono text-sm text-gray-100 outline-none"
        />
        <editor-content :editor="editor" class="editbox-tiptap flex min-h-0 flex-1 flex-col" v-show="!isHtmlMode" />
      </div>
    </div>
  </div>
</template>
