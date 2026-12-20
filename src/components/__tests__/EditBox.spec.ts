import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

import EditBox from '@/components/EditBox.vue'
import { Util } from '@/utils/Util'
import { convertFileSrc, invoke } from '@tauri-apps/api/core'
import { open } from '@tauri-apps/plugin-dialog'

vi.mock('@/utils/Util', () => ({
  Util: {
    debugLog: vi.fn()
  }
}))

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn((command: string) => {
    if (command === 'get_system_fonts') {
      return Promise.resolve(['Avenir Next', 'Noto Sans'])
    }
    if (command === 'get_picture_directory') {
      return Promise.resolve('/Pictures')
    }
    if (command === 'get_video_directory') {
      return Promise.resolve('/Videos')
    }
    if (command === 'resolve_picture_image') {
      return Promise.resolve('/Pictures/scene.png')
    }
    if (command === 'resolve_video_file') {
      return Promise.resolve('/Videos/clip.mp4')
    }
    return Promise.resolve(null)
  }),
  convertFileSrc: vi.fn((path: string) => `asset://localhost${path}`)
}))

vi.mock('@tauri-apps/plugin-dialog', () => ({
  open: vi.fn().mockResolvedValue(null)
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

    expect(wrapper.find('.editbox-editor').exists()).toBe(true)
    expect(wrapper.find('select').exists()).toBe(true)
    expect(wrapper.find('input[type="number"]').exists()).toBe(true)
    expect(wrapper.get('[role="group"][aria-label="Content alignment"]').findAll('button')).toHaveLength(9)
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

  it('steps through standard font sizes with the plus and minus buttons', async () => {
    const wrapper = mount(EditBox)
    const sizeInput = wrapper.get('input[type="number"]')
    const buttons = wrapper.findAll('button')
    const decreaseButton = buttons.find((button) => button.text() === '-')
    const increaseButton = buttons.find((button) => button.text() === '+')

    await increaseButton?.trigger('click')
    expect((sizeInput.element as HTMLInputElement).value).toBe('16')

    await decreaseButton?.trigger('click')
    expect((sizeInput.element as HTMLInputElement).value).toBe('14')

    await sizeInput.setValue('30')
    await sizeInput.trigger('change')
    await increaseButton?.trigger('click')
    expect((sizeInput.element as HTMLInputElement).value).toBe('36')

    await increaseButton?.trigger('click')
    expect((sizeInput.element as HTMLInputElement).value).toBe('48')

    await decreaseButton?.trigger('click')
    expect((sizeInput.element as HTMLInputElement).value).toBe('36')
  })

  it('aligns the editor content in each of the nine positions', async () => {
    const wrapper = mount(EditBox)
    const alignmentGroup = wrapper.get('[role="group"][aria-label="Content alignment"]')
    const bottomRight = alignmentGroup.get('button[aria-label="Bottom right"]')

    expect(alignmentGroup.findAll('button')).toHaveLength(9)
    expect(alignmentGroup.get('button[aria-label="Center"]').attributes('aria-pressed')).toBe('true')

    await bottomRight.trigger('click')

    expect(bottomRight.attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('.editbox-editor').attributes('data-align-x')).toBe('right')
    expect(wrapper.get('.editbox-editor').attributes('data-align-y')).toBe('bottom')
  })

  it('selects an image from Pictures and inserts it into the editor', async () => {
    vi.mocked(open).mockResolvedValue('/Pictures/scene.png')
    const wrapper = mount(EditBox)

    await wrapper.get('button[aria-label="Insert image"]').trigger('click')
    await flushPromises()

    expect(open).toHaveBeenCalledWith(expect.objectContaining({
      defaultPath: '/Pictures',
      multiple: false
    }))
    expect(invoke).toHaveBeenCalledWith('resolve_picture_image', { filePath: '/Pictures/scene.png' })
    expect(convertFileSrc).toHaveBeenCalledWith('/Pictures/scene.png')
    expect(wrapper.get('.ProseMirror img').attributes('src')).toBe('asset://localhost/Pictures/scene.png')
  })

  it('selects a video from Videos and inserts a playable video node', async () => {
    vi.mocked(open).mockResolvedValue('/Videos/clip.mp4')
    const wrapper = mount(EditBox)

    await wrapper.get('button[aria-label="Insert video"]').trigger('click')
    await flushPromises()

    expect(open).toHaveBeenCalledWith(expect.objectContaining({
      defaultPath: '/Videos',
      multiple: false
    }))
    expect(invoke).toHaveBeenCalledWith('resolve_video_file', { filePath: '/Videos/clip.mp4' })
    expect(convertFileSrc).toHaveBeenCalledWith('/Videos/clip.mp4')
    const video = wrapper.get('.ProseMirror video')
    expect(video.attributes('src')).toBe('asset://localhost/Videos/clip.mp4')
    expect(video.attributes('controls')).toBeDefined()
  })

  it('previews HTML source while preserving styled divs and spans', async () => {
    const wrapper = mount(EditBox)
    const toggleButton = wrapper.findAll('button').find((button) => button.text() === 'Edit as HTML')

    await toggleButton?.trigger('click')
    const source = wrapper.get('textarea[aria-label="HTML source"]')
    expect(source.isVisible()).toBe(true)
    await source.setValue(
      '<div style="background-color: red;"><p>Colored <span style="background-color: yellow; color: red;">inline</span></p></div>'
    )
    await toggleButton?.trigger('click')
    await flushPromises()

    const styledDiv = wrapper.find('.ProseMirror > div')
    expect(styledDiv.exists()).toBe(true)
    expect(styledDiv.attributes('style')).toContain('background-color: red')
    expect(styledDiv.text()).toBe('Colored inline')

    const styledSpan = wrapper.find('.ProseMirror span[style]')
    expect(styledSpan.attributes('style')).toContain('background-color: yellow')
    expect(styledSpan.attributes('style')).toContain('color: red')
    expect(styledSpan.text()).toBe('inline')

    expect((source.element as HTMLTextAreaElement).style.display).toBe('none')
  })
})
