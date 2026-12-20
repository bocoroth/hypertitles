import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import AppView from '@/components/AppView.vue'

describe('AppView.vue', () => {
  it('shows only the active view and keeps the other views mounted', () => {
    const wrapper = mount(AppView, {
      props: { activeTab: 'editor' },
      global: {
        stubs: ['settings-tab', 'editor-tab', 'performance-tab']
      }
    })

    expect(wrapper.findAll('[role="tabpanel"]')).toHaveLength(3)
    expect(wrapper.find('#nav-editor').attributes('aria-hidden')).toBe('false')
    expect(wrapper.find('#nav-settings').attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('#nav-performance').attributes('aria-hidden')).toBe('true')
  })
})
