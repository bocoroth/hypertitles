import { acceptHMRUpdate, defineStore } from 'pinia'

import type { LineList, LineListState, ScriptLine, ScriptMetadata } from '@/types'

function formatTime(milliseconds: number): string {
  const hours = Math.floor(milliseconds / 3_600_000)
  const minutes = Math.floor((milliseconds % 3_600_000) / 60_000)
  const seconds = Math.floor((milliseconds % 60_000) / 1_000)
  const remainingMilliseconds = milliseconds % 1_000

  return [
    String(hours).padStart(2, '0'),
    String(minutes).padStart(2, '0'),
    `${String(seconds).padStart(2, '0')}.${String(remainingMilliseconds).padStart(3, '0')}`
  ].join(':')
}

function recalculateLineTimes(lines: ScriptLine[]) {
  let elapsedMilliseconds = 0

  for (const line of lines) {
    if (!Number.isSafeInteger(line.durationMS) || line.durationMS < 0) {
      throw new Error(`Line ${line.id} has an invalid duration.`)
    }

    line.startTime = formatTime(elapsedMilliseconds)
    elapsedMilliseconds += line.durationMS
    if (!Number.isSafeInteger(elapsedMilliseconds)) {
      throw new Error('The total line duration exceeds the supported range.')
    }
    line.endTime = formatTime(elapsedMilliseconds)
  }
}

const useLineListStore = defineStore('linelist', {
  persist: true,
  state: (): LineListState => ({
    currentLine: null,
    nextLine: null,
    currentSequence: null,
    lineAfterSequence: null,
    isEditorMode: false,
    lineList: {
      meta: {
        authorName: '',
        composerName: '',
        css: '',
        dateCreated: '',
        dateModified: '',
        editorName: '',
        performanceNotes: '',
        workTitle: ''
      },
      text: [],
      sequences: []
    }
  }),
  getters: {
    getCurrentLine(state): ScriptLine | null {
      return state.currentLine
    },
    getNextLine(state): ScriptLine | null {
      return state.nextLine
    },
    getIsEditorMode(state): boolean {
      return state.isEditorMode
    },
    getLineList(state): LineList {
      return state.lineList
    }
  },
  actions: {
    // Setters
    setCurrentLine(line: ScriptLine | null) {
      this.currentLine = line
    },
    setIsEditorMode(isEditor: boolean) {
      this.isEditorMode = isEditor
    },
    setMetaData(metaData: ScriptMetadata) {
      this.lineList.meta = metaData
    },
    setLineList(newLineList: LineList) {
      this.lineList = newLineList
    },
    setCurrentSequence(sequenceId: number | null) {
      this.currentSequence = sequenceId
    },
    setLineAfterSequence(lineNum: number | null) {
      this.lineAfterSequence = lineNum
    },
    // Adders
    addScriptLine(lineObj: ScriptLine) {
      this.lineList.text.push(lineObj)
      recalculateLineTimes(this.lineList.text)
    },
    saveScriptLine(lineObj: ScriptLine, existingLineId: number | null): ScriptLine {
      const duplicateLine = this.lineList.text.some(
        (line) => line.id === lineObj.id && line.id !== existingLineId
      )
      if (duplicateLine) {
        throw new Error(`Line number ${lineObj.id} is already in use.`)
      }

      if (existingLineId === null) {
        this.lineList.text.push(lineObj)
      } else {
        const index = this.lineList.text.findIndex((line) => line.id === existingLineId)
        if (index < 0) {
          throw new Error(`Line ${existingLineId} no longer exists.`)
        }
        this.lineList.text.splice(index, 1, lineObj)
      }

      recalculateLineTimes(this.lineList.text)
      const savedLine = this.lineList.text.find((line) => line.id === lineObj.id)
      if (!savedLine) {
        throw new Error(`Saved line ${lineObj.id} could not be found.`)
      }

      this.currentLine = savedLine
      return savedLine
    },
    deleteScriptLine(lineId: number): number {
      const index = this.lineList.text.findIndex((line) => line.id === lineId)
      if (index < 0) {
        throw new Error(`Line ${lineId} no longer exists.`)
      }

      this.lineList.text.splice(index, 1)
      recalculateLineTimes(this.lineList.text)
      return index
    }
  }
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useLineListStore, import.meta.hot))
}

export default useLineListStore
