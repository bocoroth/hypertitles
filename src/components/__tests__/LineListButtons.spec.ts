import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import LineListButtons from '@/components/LineListButtons.vue'

vi.mock('@/utils/Util', () => ({ Util: { debugLog: vi.fn() } }))

const t = (key: string) => {
  const map: Record<string, string> = {
    'LineList.gotoline': 'Go to line',
    'LineList.view': 'View',
    'LineList.cue': 'Cue',
    'LineList.go': 'Go'
  }
  return map[key] ?? key
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('LineListButtons.vue', () => {
  it('renders expected elements, translations and calls Util.debugLog on mount', async () => {
    const wrapper = mount(LineListButtons, {
      global: {
        mocks: { $t: t }
      }
    })

    const container = wrapper.find('.goto-line-container')
    expect(container.exists()).toBe(true)
    expect(container.classes()).toContain('hidden')

    const label = wrapper.find('.goto-line-label')
    expect(label.text()).toBe('Go to line')

    expect(wrapper.find('input.goto-line-input').exists()).toBe(true)

    const viewBtn = wrapper.find('.goto-line-view')
    expect(viewBtn.exists()).toBe(true)
    expect(viewBtn.text()).toBe('View')

    const cueBtn = wrapper.find('.goto-line-cue')
    const goBtn = wrapper.find('.goto-line-go')
    expect(cueBtn.text()).toBe('Cue')
    expect(goBtn.text()).toBe('Go')

    const { Util } = await import('@/utils/Util')
    expect(Util.debugLog).toHaveBeenCalledTimes(1)
    expect(Util.debugLog).toHaveBeenCalledWith('LineListButtons module mounted.')
  })

  it('applies hidden utility to cue and go buttons in editor mode', async () => {
    const wrapperEditor = mount(LineListButtons, {
      props: { isEditorMode: true },
      global: { mocks: { $t: t } }
    })
    expect(wrapperEditor.find('.goto-line-cue').classes()).toContain('hidden')
    expect(wrapperEditor.find('.goto-line-go').classes()).toContain('hidden')

    const wrapperNormal = mount(LineListButtons, {
      props: { isEditorMode: false },
      global: { mocks: { $t: t } }
    })
    expect(wrapperNormal.find('.goto-line-cue').classes()).not.toContain('hidden')
    expect(wrapperNormal.find('.goto-line-go').classes()).not.toContain('hidden')
  })
})
