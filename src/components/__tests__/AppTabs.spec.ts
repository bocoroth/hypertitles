import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

import AppTabs from '@/components/AppTabs.vue'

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

const mountTabs = () =>
  mount(AppTabs, {
    props: { modelValue: 'settings' },
    global: {
      plugins: [i18n],
    }
  })

describe('AppTabs.vue', () => {
  it('renders three tabs and selects Settings by default', () => {
    const wrapper = mountTabs()

    expect(wrapper.findAll('[role="tab"]')).toHaveLength(3)
    expect(wrapper.find('#nav-settings-tab').attributes('aria-selected')).toBe('true')
    expect(wrapper.findAll('[role="tabpanel"]')).toHaveLength(0)
  })

  it('switches tabs on click', async () => {
    const wrapper = mountTabs()

    await wrapper.find('#nav-editor-tab').trigger('click')

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['editor'])
  })

  it('supports arrow-key navigation between tabs', async () => {
    const wrapper = mountTabs()

    await wrapper.find('#nav-settings-tab').trigger('keydown', { key: 'ArrowRight' })

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['editor'])
  })
})
