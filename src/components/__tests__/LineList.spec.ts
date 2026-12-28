import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

import LineListStore from '@/stores/LineListStore'

vi.mock('@/utils/Util', () => ({ Util: { debugLog: vi.fn() } }))

vi.mock('openvue/datatable', () => {
  return {
    default: defineComponent({
      name: 'Datatable',
      props: {
        value: { type: Array, default: () => [] },
        selection: { type: Object, default: null },
        selectionMode: { type: String, default: '' },
        dataKey: { type: String, default: '' },
        scrollable: { type: Boolean, default: false },
        scrollHeight: { type: String, default: '' }
      },
      emits: ['update:selection'],
      setup(props: {
        value?: Array<{ lineNumber: number; start: string; end: string; lengthMS: number; cssClass: string; line: string }>
        selection: { lineNumber: number } | null
        selectionMode: string
        dataKey: string
        scrollable: boolean
        scrollHeight: string
      }, { emit }) {
        return () =>
          h(
        'div',
        {
          'data-testid': 'datatable-stub',
          'data-selection-mode': props.selectionMode,
          'data-datakey': props.dataKey,
          'data-scrollable': String(props.scrollable),
          'data-scrollheight': props.scrollHeight
        },
        [
          h('div', { 'data-testid': 'datatable-value-length' }, String((props.value || []).length)),
          ...(props.value || []).map((item) =>
            h(
              'div',
              {
                'data-line-number': String(item.lineNumber),
                'data-selected': String(props.selection?.lineNumber === item.lineNumber),
                'data-start': item.start,
                'data-end': item.end,
                'data-length-ms': String(item.lengthMS),
                'data-css-class': item.cssClass,
                onClick: () => emit(
                  'update:selection',
                  props.selection?.lineNumber === item.lineNumber ? null : item
                )
              },
              item.line
            )
          )
        ]
          )
      }
    })
  }
})

vi.mock('openvue/column', () => {
  return { default: defineComponent({ name: 'Column', props: ['field', 'header', 'style'], setup: () => () => null }) }
})

describe('LineList.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('calls Util.debugLog on mount', async () => {
    const { Util } = await import('@/utils/Util')
    const { default: LineList } = await import('@/components/LineList.vue')
    mount(LineList)
    expect(Util.debugLog).toHaveBeenCalled()
  })

  it('always renders a final blank row when the store is empty', async () => {
    const { default: LineList } = await import('@/components/LineList.vue')
    const wrapper = mount(LineList)
    const countEl = wrapper.find('[data-testid="datatable-value-length"]')
    expect(countEl.exists()).toBe(true)
    expect(countEl.text()).toBe('1')
    const blankRow = wrapper.find('[data-line-number="1"]')
    expect(blankRow.exists()).toBe(true)
    expect(blankRow.attributes('data-selected')).toBe('true')
    expect(blankRow.text()).toBe('')
    expect(blankRow.attributes('data-start')).toBe('')
    expect(blankRow.attributes('data-end')).toBe('')
    expect(blankRow.attributes('data-length-ms')).toBe('0')
    expect(blankRow.attributes('data-css-class')).toBe('')
  })

  it('passes selectionMode, dataKey and scroll props to datatable', async () => {
    const { default: LineList } = await import('@/components/LineList.vue')
    const wrapper = mount(LineList)
    const dt = wrapper.find('[data-testid="datatable-stub"]')
    expect(dt.exists()).toBe(true)
    expect(dt.attributes('data-selection-mode')).toBe('single')
    expect(dt.attributes('data-datakey')).toBe('lineNumber')
    expect(dt.attributes('data-scrollable')).toBe('true')
    expect(dt.attributes('data-scrollheight')).toBe('400px')
  })

  it('renders store lines and appends a blank row without adding it to the store', async () => {
    const store = LineListStore()
    store.lineList.text = [
      {
        id: 12,
        startTime: '00:00:01,000',
        endTime: '00:00:04,000',
        durationMS: 3000,
        cssClass: 'md',
        text: 'Stored line'
      }
    ]
    const { default: LineList } = await import('@/components/LineList.vue')
    const wrapper = mount(LineList)
    const rows = wrapper.findAll('[data-line-number]')
    expect(rows).toHaveLength(2)
    expect(rows[0].text()).toBe('Stored line')
    expect(rows[0].attributes('data-line-number')).toBe('12')
    expect(rows[0].attributes('data-start')).toBe('00:00:01,000')
    expect(rows[0].attributes('data-end')).toBe('00:00:04,000')
    expect(rows[0].attributes('data-length-ms')).toBe('3000')
    expect(rows[0].attributes('data-css-class')).toBe('md')
    expect(rows[1].text()).toBe('')
    expect(rows[1].attributes('data-line-number')).toBe('13')
    expect(store.lineList.text).toHaveLength(1)
  })

  it('displays HTML line content as plain text with slashes for line breaks', async () => {
    const store = LineListStore()
    store.lineList.text = [{
      id: 1,
      startTime: '',
      endTime: '',
      durationMS: 0,
      cssClass: '',
      text: '<p><span style="font-size: 30px;">Testing 1 2 3 <strong>bold</strong> <em>italic</em> <u>underline</u> <s>strike</s> </span><code>code</code><span style="font-size: 30px;"> </span><span style="font-size: 60px;">BIG</span><br>New line</p><p></p><p><span style="font-size: 30px;">New paragraph</span></p>'
    }]
    const { default: LineList } = await import('@/components/LineList.vue')
    const wrapper = mount(LineList)

    expect(wrapper.get('[data-line-number="1"]').text()).toBe(
      'Testing 1 2 3 bold italic underline strike code BIG / New line / New paragraph'
    )
  })

  it('keeps a row selected and synchronizes the selected line to the store', async () => {
    const store = LineListStore()
    store.lineList.text = [
      {
        id: 8,
        startTime: '',
        endTime: '',
        durationMS: 0,
        cssClass: '',
        text: 'Selected'
      }
    ]
    const { default: LineList } = await import('@/components/LineList.vue')
    const wrapper = mount(LineList)

    const storedRow = wrapper.get('[data-line-number="8"]')
    await storedRow.trigger('click')
    expect(store.currentLine?.text).toBe('Selected')
    expect(storedRow.attributes('data-selected')).toBe('true')

    await storedRow.trigger('click')
    expect(store.currentLine?.text).toBe('Selected')
    expect(storedRow.attributes('data-selected')).toBe('true')
  })

  it('selects the new final blank row after a line is added while the blank row was selected', async () => {
    const store = LineListStore()
    const { default: LineList } = await import('@/components/LineList.vue')
    const wrapper = mount(LineList)

    store.saveScriptLine({
      id: 1,
      startTime: '',
      endTime: '',
      durationMS: 0,
      cssClass: '',
      text: 'Just added'
    }, null)
    store.setCurrentLine(null)
    await nextTick()

    const rows = wrapper.findAll('[data-line-number]')
    expect(rows).toHaveLength(2)
    expect(rows[0].attributes('data-selected')).toBe('false')
    expect(rows[1].attributes('data-selected')).toBe('true')
    expect(rows[1].attributes('data-line-number')).toBe('2')
  })
})
