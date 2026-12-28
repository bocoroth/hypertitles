<script setup lang="ts">
// The EditBox module displays the Tiptap editor.

  import { mergeAttributes, Node } from '@tiptap/core'
  import Image from '@tiptap/extension-image'
  import { Placeholder } from '@tiptap/extensions'
  import StarterKit from '@tiptap/starter-kit'
  import { FontFamily, FontSize, TextStyle } from '@tiptap/extension-text-style'
  import { useEditor, EditorContent } from '@tiptap/vue-3'
  import { ref, onMounted } from 'vue'

import { Util } from '@/utils/Util'
import EditBoxControls from '@/components/EditBoxControls.vue'

const lineItem = ref<string>('')
const isLineTimed = ref(false)
const lineTime = ref<string>('')
const isHtmlMode = ref(false)
const sourceHtml = ref('')
const alignmentX = ref<'left' | 'center' | 'right'>('center')
const alignmentY = ref<'top' | 'middle' | 'bottom'>('middle')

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
        v-model:line-item="lineItem"
        v-model:is-line-timed="isLineTimed"
        v-model:line-time="lineTime"
        v-model:alignment-x="alignmentX"
        v-model:alignment-y="alignmentY"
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
