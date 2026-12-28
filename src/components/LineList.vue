<script setup lang="ts">
// The LineList module displays the datatable containing the current script.
import { computed, onMounted } from 'vue'
import Datatable from 'openvue/datatable'
import Column from 'openvue/column'

import LineListStore from '@/stores/LineListStore'
import { Util } from '@/utils/Util'

const lineListStore = LineListStore()

const blockElements = new Set([
  'address', 'article', 'blockquote', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'li', 'ol', 'p', 'pre', 'section', 'table', 'td', 'th', 'tr', 'ul'
])

function htmlToPlainText(html: string): string {
  const template = document.createElement('template')
  template.innerHTML = html

  const segments: string[] = []
  let segment = ''
  const pushSegment = () => {
    segments.push(segment.replace(/\s+/g, ' ').trim())
    segment = ''
  }

  const appendText = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      segment += node.textContent ?? ''
      return
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return

    const element = node as HTMLElement
    const tagName = element.tagName.toLowerCase()
    if (tagName === 'script' || tagName === 'style') return

    if (tagName === 'br' || blockElements.has(tagName)) pushSegment()
    for (const child of element.childNodes) appendText(child)
    if (blockElements.has(tagName)) pushSegment()
  }

  for (const child of template.content.childNodes) appendText(child)
  pushSegment()

  return segments.filter(Boolean).join(' / ')
}

interface LineListRow {
  lineNumber: number
  start: string
  end: string
  lengthMS: number
  cssClass: string
  line: string
}

const tableData = computed<LineListRow[]>(() => [
  ...lineListStore.lineList.text.map((line) => ({
    lineNumber: line.id,
    start: line.startTime,
    end: line.endTime,
    lengthMS: line.durationMS,
    cssClass: line.cssClass,
    line: htmlToPlainText(line.text)
  })),
  {
    lineNumber: lineListStore.lineList.text.reduce((nextId, line) => Math.max(nextId, line.id + 1), 1),
    start: '',
    end: '',
    lengthMS: 0,
    cssClass: '',
    line: ''
  }
])

const selectedLine = computed<LineListRow | null>({
  get: () => {
    const currentLine = lineListStore.currentLine
    return currentLine
      ? tableData.value.find((row) => row.lineNumber === currentLine.id) ?? tableData.value[tableData.value.length - 1]
      : tableData.value[tableData.value.length - 1]
  },
  set: (row) => {
    if (!row) return

    lineListStore.setCurrentLine(
      lineListStore.lineList.text.find((line) => line.id === row.lineNumber) ?? null
    )
  }
})

lineListStore.setCurrentLine(null)

onMounted(() => {
  Util.debugLog('LineList module mounted.')
})
</script>

<template>
  <div class="line-list-module">
    <Datatable
      :value="tableData"
      class="p-datatable-sm flex flex-col"
      responsiveLayout="scroll"
      :scrollable="true"
      scrollHeight="400px"
      selectionMode="single"
      dataKey="lineNumber"
      v-model:selection="selectedLine"
      :metaKeySelection="false"
    >
      <Column field="lineNumber" header="#" style="width: 3rem"></Column>
      <Column field="start" header="Start" style="width: 5rem"></Column>
      <Column field="end" header="End" style="width: 5rem"></Column>
      <Column field="lengthMS" header="Length (ms)" style="width: 7rem"></Column>
      <Column field="cssClass" header="Class" style="width: 7rem"></Column>
      <Column field="line" header="Line"></Column>
    </Datatable>
  </div>
</template>

<style scoped lang="scss"></style>
