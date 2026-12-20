import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

import App from '@/App.vue'
import { Util } from '@/utils/Util'

vi.mock('@/utils/Util')

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: {
    en: {
      App: {
        settings: 'Settings',
        editor: 'Editor',
        performance: 'Performance'
      }
    }
  }
})

describe('App.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the component', () => {
    const wrapper = mount(App, {
      global: {
        plugins: [i18n],
        stubs: ['settings-tab', 'editor-tab', 'performance-tab']
      }
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls setDebugMode on mount', () => {
    mount(App, {
      global: {
        plugins: [i18n],
        stubs: ['settings-tab', 'editor-tab', 'performance-tab']
      }
    })
    expect(Util.setDebugMode).toHaveBeenCalledWith(true)
  })

  it('calls debugLog on mounted', () => {
    mount(App, {
      global: {
        plugins: [i18n],
        stubs: ['settings-tab', 'editor-tab', 'performance-tab']
      }
    })
    expect(Util.debugLog).toHaveBeenCalledWith('App mounted.')
  })

  it('updates the displayed view when a tab is selected', async () => {
    const wrapper = mount(App, {
      global: {
        plugins: [i18n],
        stubs: ['settings-tab', 'editor-tab', 'performance-tab']
      }
    })

    await wrapper.find('#nav-editor-tab').trigger('click')

    expect(wrapper.find('#nav-editor').attributes('aria-hidden')).toBe('false')
    expect(wrapper.find('#nav-settings').attributes('aria-hidden')).toBe('true')
  })
})
