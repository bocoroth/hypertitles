import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import EditBox from '@/components/EditBox.vue'
import { Util } from '@/utils/Util'

vi.mock('@/utils/Util', () => ({
  Util: {
    debugLog: vi.fn()
  }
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
})
