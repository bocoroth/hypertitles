<script setup lang="ts">
import { convertFileSrc, invoke } from '@tauri-apps/api/core'
import { open } from '@tauri-apps/plugin-dialog'
import type { Editor } from '@tiptap/core'
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

type HorizontalAlignment = 'left' | 'center' | 'right'
type VerticalAlignment = 'top' | 'middle' | 'bottom'

const props = defineProps<{
  editor: Editor | undefined
  isHtmlMode: boolean
  sourceHtml: string
  lineNumber: string
  isLineTimed: boolean
  lineTime: string
  isBlankLine: boolean
  saveError: string
  alignmentX: HorizontalAlignment
  alignmentY: VerticalAlignment
}>()

const emit = defineEmits<{
  'update:isHtmlMode': [value: boolean]
  'update:sourceHtml': [value: string]
  'update:lineNumber': [value: string]
  'update:isLineTimed': [value: boolean]
  'update:lineTime': [value: string]
  'update:alignmentX': [value: HorizontalAlignment]
  'update:alignmentY': [value: VerticalAlignment]
  save: []
  delete: []
}>()

const fontFamilies = ref<string[]>([])
const selectedFont = ref<string>('')
const selectedFontSize = ref<number>(14)
type TextAlignment = 'left' | 'center' | 'right' | 'justify'
const textAlignments: TextAlignment[] = ['left', 'center', 'right', 'justify']
const textAlignmentIcons: Record<TextAlignment, string> = {
  left: 'format_align_left',
  center: 'format_align_center',
  right: 'format_align_right',
  justify: 'format_align_justify'
}
const currentTextAlignment = ref<TextAlignment>('center')
const fontSizeSteps = [12, 14, 16, 18, 24, 30, 36, 48, 60, 72, 96, 144, 288]
const isInsertingImage = ref(false)
const imageError = ref('')
const isInsertingVideo = ref(false)
const videoError = ref('')
const isDeleteConfirmationOpen = ref(false)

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

function updateTextAlignment() {
  const nodeType = props.editor?.isActive('heading') ? 'heading' : 'paragraph'
  const alignment = props.editor?.getAttributes(nodeType).textAlign
  currentTextAlignment.value = textAlignments.includes(alignment) ? alignment : 'center'
}

function cycleTextAlignment() {
  const currentIndex = textAlignments.indexOf(currentTextAlignment.value)
  const nextAlignment = textAlignments[(currentIndex + 1) % textAlignments.length]
  props.editor?.chain().focus().setTextAlign(nextAlignment).run()
  currentTextAlignment.value = nextAlignment
}

watch(
  () => props.editor,
  (editor, previousEditor) => {
    previousEditor?.off('selectionUpdate', updateTextAlignment)
    previousEditor?.off('transaction', updateTextAlignment)
    editor?.on('selectionUpdate', updateTextAlignment)
    editor?.on('transaction', updateTextAlignment)
    updateTextAlignment()
  },
  { immediate: true }
)

onMounted(() => {
  refreshFontFamilies()
})

onBeforeUnmount(() => {
  props.editor?.off('selectionUpdate', updateTextAlignment)
  props.editor?.off('transaction', updateTextAlignment)
})

function save() {
  emit('save')
}

function confirmDelete() {
  isDeleteConfirmationOpen.value = false
  emit('delete')
}

function toggleHtmlMode() {
  if (!props.isHtmlMode) {
    emit('update:sourceHtml', props.editor?.getHTML() ?? '')
    emit('update:isHtmlMode', true)
    return
  }

  props.editor?.commands.setContent(props.sourceHtml)
  emit('update:isHtmlMode', false)
}

function setContentAlignment(alignment: typeof contentAlignments[number]) {
  emit('update:alignmentX', alignment.horizontal)
  emit('update:alignmentY', alignment.vertical)
}

async function insertPicture() {
  imageError.value = ''
  await nextTick()

  if (!props.editor) {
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
    props.editor.chain().focus().setImage({ src }).run()
  } catch (error) {
    imageError.value = error instanceof Error ? error.message : String(error)
  } finally {
    isInsertingImage.value = false
  }
}

async function insertVideo() {
  videoError.value = ''
  await nextTick()

  if (!props.editor) {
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
    props.editor.chain().focus().insertContent({ type: 'video', attrs: { src } }).run()
  } catch (error) {
    videoError.value = error instanceof Error ? error.message : String(error)
  } finally {
    isInsertingVideo.value = false
  }
}

async function refreshFontFamilies() {
  const systemFonts = await invoke<string[]>('get_system_fonts')
  const currentFont = props.editor?.getAttributes('textStyle').fontFamily || selectedFont.value

  if (currentFont && !systemFonts.includes(currentFont)) {
    systemFonts.unshift(currentFont)
  }

  fontFamilies.value = systemFonts.length > 0 ? systemFonts : ['Arial']
  selectedFont.value = currentFont || fontFamilies.value[0]
}

function setFontFamily(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  selectedFont.value = value
  props.editor?.chain().focus().setFontFamily(value).run()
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
  props.editor?.chain().focus().setFontSize(`${value}px`).run()
}

function updateLineNumber(event: Event) {
  emit('update:lineNumber', (event.target as HTMLInputElement).value)
}

function updateLineTimed(event: Event) {
  emit('update:isLineTimed', (event.target as HTMLInputElement).checked)
}

function updateLineTime(event: Event) {
  emit('update:lineTime', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <div class="mb-2.5 flex flex-wrap items-center gap-2">
    <!-- bold -->
    <button @click="props.editor?.chain().focus().toggleBold().run()" title="Bold"
      class="rounded border border-zinc-600 bg-zinc-700 px-1 py-0 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
      :aria-pressed="props.editor?.isActive('bold') ?? false">
      <span class="material-symbols-outlined">format_bold</span>
    </button>
    <!-- italic -->
    <button @click="props.editor?.chain().focus().toggleItalic().run()" title="Italic"
      class="rounded border border-zinc-600 bg-zinc-700 px-1 py-0 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
      :aria-pressed="props.editor?.isActive('italic') ?? false">
      <span class="material-symbols-outlined">format_italic</span>
    </button>
    <!-- underline -->
    <button @click="props.editor?.chain().focus().toggleUnderline().run()" title="Underline"
      class="rounded border border-zinc-600 bg-zinc-700 px-1 py-0 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
      :aria-pressed="props.editor?.isActive('underline') ?? false">
      <span class="material-symbols-outlined">format_underlined</span>
    </button>
    <!-- strike -->
    <button @click="props.editor?.chain().focus().toggleStrike().run()" title="Strikethrough"
      class="rounded border border-zinc-600 bg-zinc-700 px-1 py-0 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
      :aria-pressed="props.editor?.isActive('strike') ?? false">
      <span class="material-symbols-outlined">format_strikethrough</span>
    </button>
    <!-- code -->
    <button @click="props.editor?.chain().focus().toggleCode().run()" title="Code Block"
      class="rounded border border-zinc-600 bg-zinc-700 px-1 py-0 text-sm text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
      :aria-pressed="props.editor?.isActive('code') ?? false">
      <span class="material-symbols-outlined">code</span>
    </button>

    <!-- separator -->
    <div class="h-full w-5 bg-zinc-600"></div>

    <template v-if="!props.isHtmlMode">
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
      <button
        @click="cycleTextAlignment"
        :data-alignment="currentTextAlignment"
        :title="`Text alignment: ${currentTextAlignment}`"
        aria-label="Cycle text alignment"
        class="flex h-7 w-7 items-center justify-center rounded border border-zinc-600 bg-zinc-700 text-gray-100 hover:bg-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
      >
        <span class="material-symbols-outlined" aria-hidden="true">{{ textAlignmentIcons[currentTextAlignment] }}</span>
      </button>
    </template>

    <!-- separator -->
    <div class="h-full w-5 bg-zinc-600"></div>

    <div class="grid grid-cols-3 gap-0.5" role="group" aria-label="Content alignment">
      <button
        v-for="alignment in contentAlignments"
        :key="alignment.label"
        @click="setContentAlignment(alignment)"
        :aria-label="alignment.label"
        :aria-pressed="props.alignmentX === alignment.horizontal && props.alignmentY === alignment.vertical"
        :title="alignment.label"
        class="flex h-4 w-4 items-center justify-center rounded border border-zinc-600 bg-zinc-700 text-[10px] text-gray-100 hover:bg-zinc-600 aria-pressed:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
      >
        <span class="material-symbols-outlined alignment-icon" aria-hidden="true">{{ alignment.icon }}</span>
      </button>
    </div>

    <!-- separator -->
    <div class="h-full w-5 bg-zinc-600"></div>

    <button
      v-if="!props.isHtmlMode"
      @click="insertPicture"
      :disabled="isInsertingImage"
      aria-label="Insert image"
      title="Insert image from Pictures"
      class="flex h-7 w-7 items-center justify-center rounded border border-zinc-600 bg-zinc-700 text-gray-100 hover:bg-zinc-600 disabled:cursor-wait disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
    >
      <span class="material-symbols-outlined text-base" aria-hidden="true">image</span>
    </button>
    <button
      v-if="!props.isHtmlMode"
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
      :aria-pressed="props.isHtmlMode">{{ props.isHtmlMode ? 'Back to Preview' : 'Edit as HTML' }}</button>

    <div class="ml-auto flex items-center gap-2">
      <!-- line display duration (ms) -->
      <div v-if="props.isLineTimed" class="flex items-center gap-2">
        <label for="line-time" class="text-sm text-gray-100">Duration (ms):</label>
        <input id="line-time" type="text" :value="props.lineTime" @input="updateLineTime" class="w-16 rounded border border-zinc-600 bg-zinc-800 px-2 py-1 text-gray-100" />
      </div>

      <!-- line is timed? -->
      <input id="line-timed" type="checkbox" :checked="props.isLineTimed" @change="updateLineTimed" class="h-4 w-4 rounded border-zinc-600 bg-zinc-800 text-blue-600" />
      <label for="line-timed" class="text-sm text-gray-100">Timed</label>

      <!-- line number input -->
      <label for="line-number" class="text-sm text-gray-100">Line #:</label>
      <input id="line-number" type="text" :value="props.lineNumber" @input="updateLineNumber" class="w-16 rounded border border-zinc-600 bg-zinc-800 px-2 py-1 text-gray-100" />

      <button @click="save" class="rounded bg-blue-700 px-3 py-1.5 text-sm text-white hover:bg-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400">Save</button>
      <button
        @click="isDeleteConfirmationOpen = true"
        :disabled="props.isBlankLine"
        class="rounded bg-red-700 px-3 py-1.5 text-sm text-white hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
      >
        Delete
      </button>
    </div>
  </div>
  <div
    v-if="isDeleteConfirmationOpen"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
  >
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-line-title"
      aria-describedby="delete-line-message"
      class="w-full max-w-sm rounded-lg border border-zinc-600 bg-zinc-800 p-5 text-gray-100 shadow-xl"
    >
      <h2 id="delete-line-title" class="mb-2 text-lg font-semibold">Delete line?</h2>
      <p id="delete-line-message" class="mb-5">This line will be permanently removed.</p>
      <div class="flex justify-end gap-2">
        <button
          @click="isDeleteConfirmationOpen = false"
          class="rounded bg-zinc-600 px-3 py-1.5 text-sm text-white hover:bg-zinc-500"
        >
          Cancel
        </button>
        <button
          @click="confirmDelete"
          class="rounded bg-red-700 px-3 py-1.5 text-sm text-white hover:bg-red-600"
        >
          Delete
        </button>
      </div>
    </div>
  </div>
  <p v-if="props.saveError" class="mb-2 text-sm text-red-300" role="alert">{{ props.saveError }}</p>
  <p v-if="imageError" class="mb-2 text-sm text-red-300" role="alert">{{ imageError }}</p>
  <p v-if="videoError" class="mb-2 text-sm text-red-300" role="alert">{{ videoError }}</p>
</template>
