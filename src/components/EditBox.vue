<script setup lang="ts">
// The EditBox module displays the Tiptap editor.

import { mergeAttributes, Node } from '@tiptap/core'
import Image from '@tiptap/extension-image'
import TextAlign from '@tiptap/extension-text-align'
import { FontFamily, FontSize, TextStyle } from '@tiptap/extension-text-style'
import { Placeholder } from '@tiptap/extensions'
import StarterKit from '@tiptap/starter-kit'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { onMounted, ref, watch } from 'vue'

import { Util } from '@/utils/Util'
import EditBoxControls from '@/components/EditBoxControls.vue'
import LineListStore from '@/stores/LineListStore'
import type { ScriptLine } from '@/types'

const lineListStore = LineListStore()
const lineNumber = ref('')
const isLineTimed = ref(false)
const lineTime = ref<string>('')
const isHtmlMode = ref(false)
const sourceHtml = ref('')
const saveError = ref('')
const alignmentX = ref<'left' | 'center' | 'right'>('center')
const alignmentY = ref<'top' | 'middle' | 'bottom'>('middle')

function getNextLineNumber(): number {
  return lineListStore.lineList.text.reduce((nextId, line) => Math.max(nextId, line.id + 1), 1)
}

function loadCurrentLine(line: ScriptLine | null) {
  lineNumber.value = String(line?.id ?? getNextLineNumber())
  isLineTimed.value = (line?.durationMS ?? 0) > 0
  lineTime.value = isLineTimed.value ? String(line?.durationMS) : ''
  sourceHtml.value = line?.text ?? ''
  saveError.value = ''
  editor.value?.commands.setContent(line?.text ?? '')
}

function saveLine() {
  saveError.value = ''

  const parsedLineNumber = Number(lineNumber.value)
  if (!/^\d+$/.test(lineNumber.value) || !Number.isSafeInteger(parsedLineNumber) || parsedLineNumber < 1) {
    saveError.value = 'Enter a positive whole-number line number.'
    return
  }

  let durationMS = 0
  if (isLineTimed.value) {
    durationMS = Number(lineTime.value)
    if (!/^\d+$/.test(lineTime.value) || !Number.isSafeInteger(durationMS)) {
      saveError.value = 'Enter a non-negative whole-number duration in milliseconds.'
      return
    }
  }

  const existingLine = lineListStore.currentLine
  let text = sourceHtml.value
  if (!isHtmlMode.value) {
    text = editor.value?.isEmpty ? '' : editor.value?.getHTML() ?? ''
  }
  const line: ScriptLine = {
    id: parsedLineNumber,
    cssClass: existingLine?.cssClass ?? '',
    durationMS,
    endTime: existingLine?.endTime ?? '',
    startTime: existingLine?.startTime ?? '',
    text,
    ...(existingLine?.sequenceAfter !== undefined ? { sequenceAfter: existingLine.sequenceAfter } : {})
  }

  try {
    lineListStore.saveScriptLine(line, existingLine?.id ?? null)
    if (!existingLine) {
      lineListStore.setCurrentLine(null)
      loadCurrentLine(null)
    }
  } catch (error) {
    saveError.value = error instanceof Error ? error.message : String(error)
  }
}

function deleteLine() {
  const currentLine = lineListStore.currentLine
  if (!currentLine) return

  saveError.value = ''
  try {
    const deletedIndex = lineListStore.deleteScriptLine(currentLine.id)
    lineListStore.setCurrentLine(lineListStore.lineList.text[deletedIndex] ?? null)
  } catch (error) {
    saveError.value = error instanceof Error ? error.message : String(error)
  }
}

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
  content: lineListStore.currentLine?.text ?? '',
  extensions: [
    StarterKit,
    StyledDiv,
    Image.configure({ allowBase64: true }),
    Video,
    TextAlign.configure({
      types: ['heading', 'paragraph'],
      defaultAlignment: 'center'
    }),
    FontFamily,
    FontSize,
    StyledTextStyle,
    Placeholder.configure(
      { placeholder: 'Enter text here...' }
    )
  ],
})

watch(() => lineListStore.currentLine, loadCurrentLine, { immediate: true })

onMounted(() => {
  editor.value?.commands.setContent(lineListStore.currentLine?.text ?? '')
  Util.debugLog('EditBox module mounted.')
})
</script>

<template>
  <div id="editbox" class="py-[10px] px-[10px] flex">
    <div class="min-w-0 flex-1">
      <EditBoxControls
        :editor="editor"
        v-model:is-html-mode="isHtmlMode"
        v-model:source-html="sourceHtml"
        v-model:line-number="lineNumber"
        v-model:is-line-timed="isLineTimed"
        v-model:line-time="lineTime"
        v-model:alignment-x="alignmentX"
        v-model:alignment-y="alignmentY"
        :is-blank-line="!lineListStore.currentLine"
        :save-error="saveError"
        @save="saveLine"
        @delete="deleteLine"
      />

      <!-- Editor area -->
      <div
        class="editbox-editor flex min-h-40 resize-y flex-col overflow-y-auto rounded-[5px] border-2 border-[#888] px-[15px] py-[15px]"
        :data-align-x="alignmentX"
        :data-align-y="alignmentY"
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
