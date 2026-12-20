import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

import EditBox from '@/components/EditBox.vue'
import { Util } from '@/utils/Util'
import { invoke } from '@tauri-apps/api/core'

vi.mock('@/utils/Util', () => ({
  Util: {
    debugLog: vi.fn()
  }
}))

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn().mockResolvedValue(['Avenir Next', 'Noto Sans'])
}))

describe('EditBox.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the component', () => {
    const wrapper = mount(EditBox)
    expect(wrapper.find('#editbox').exists()).toBe(true)
  })

  it('renders the TipTap editing surface and toolbar controls', () => {
    const wrapper = mount(EditBox)

    expect(wrapper.find('.tiptap').exists()).toBe(true)
    expect(wrapper.find('select').exists()).toBe(true)
    expect(wrapper.find('input[type="number"]').exists()).toBe(true)
    expect(wrapper.findAll('button').map((button) => button.text())).toEqual([
      'Bold',
      'Italic',
      'Underline',
      'Strike',
      'Code',
      '-',
      '+',
      'Edit as HTML',
      'Save'
    ])
  })

  it('calls debugLog on mount', () => {
    mount(EditBox)
    expect(Util.debugLog).toHaveBeenCalledWith('EditBox module mounted.')
  })

  it('refreshes fonts on selector focus and selects a font when none is active', async () => {
    const wrapper = mount(EditBox)
    await flushPromises()

    const selector = wrapper.find('select')
    expect((selector.element as HTMLSelectElement).value).toBe('Avenir Next')

    await selector.trigger('focus')
    await flushPromises()

    expect(invoke).toHaveBeenCalledWith('get_system_fonts')
    expect(invoke).toHaveBeenCalledTimes(2)
    expect((selector.element as HTMLSelectElement).value).toBe('Avenir Next')
  })
})
