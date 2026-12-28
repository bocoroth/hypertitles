import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import LineListStore from '../LineListStore'

describe('LineListStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('should create the store', () => {
    const store = LineListStore()
    expect(store).toBeDefined()
  })

  it('should have correct initial state values', () => {
    const store = LineListStore()
    expect(store.currentLine).toBeNull()
    expect(store.nextLine).toBeNull()
    expect(store.currentSequence).toBeNull()
    expect(store.lineAfterSequence).toBeNull()
    expect(store.isEditorMode).toBe(false)
    expect(store.lineList.text).toEqual([])
  })

  it('should have correct data structure', () => {
    const store = LineListStore()
    expect(store.lineList).toBeDefined()
    expect(store.lineList.meta).toBeDefined()
    expect(store.lineList.text).toEqual([])
  })

  it('should have correct meta structure with empty strings', () => {
    const store = LineListStore()
    const meta = store.lineList.meta
    expect(meta.authorName).toBe('')
    expect(meta.composerName).toBe('')
    expect(meta.css).toBe('')
    expect(meta.dateCreated).toBe('')
    expect(meta.dateModified).toBe('')
    expect(meta.editorName).toBe('')
    expect(meta.performanceNotes).toBe('')
    expect(meta.workTitle).toBe('')
  })

  it('calculates cumulative start and end times when lines are saved', () => {
    const store = LineListStore()
    const durations = [500, 1000, 60_000]

    durations.forEach((durationMS, index) => {
      store.saveScriptLine({
        id: index + 1,
        startTime: '',
        endTime: '',
        durationMS,
        cssClass: '',
        text: ''
      }, null)
    })

    expect(store.lineList.text.map(({ startTime, endTime }) => [startTime, endTime])).toEqual([
      ['00:00:00.000', '00:00:00.500'],
      ['00:00:00.500', '00:00:01.500'],
      ['00:00:01.500', '00:01:01.500']
    ])
  })

  it('recalculates following line times after an edit or deletion', () => {
    const store = LineListStore()
    const lines = [500, 1000, 60_000].map((durationMS, index) => ({
      id: index + 1,
      startTime: '',
      endTime: '',
      durationMS,
      cssClass: '',
      text: ''
    }))
    lines.forEach((line) => store.saveScriptLine(line, null))

    store.saveScriptLine({ ...store.lineList.text[0], durationMS: 1000 }, 1)
    expect(store.lineList.text[1].startTime).toBe('00:00:01.000')
    expect(store.lineList.text[1].endTime).toBe('00:00:02.000')
    expect(store.lineList.text[2].startTime).toBe('00:00:02.000')

    store.deleteScriptLine(2)
    expect(store.lineList.text[1].startTime).toBe('00:00:01.000')
    expect(store.lineList.text[1].endTime).toBe('00:01:01.000')
  })
})
