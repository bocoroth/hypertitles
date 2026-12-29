import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

import EditBox from '@/components/EditBox.vue'
import LineListStore from '@/stores/LineListStore'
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
    setActivePinia(createPinia())
  })

  it('renders the component', () => {
    const wrapper = mount(EditBox)
    expect(wrapper.find('#editbox').exists()).toBe(true)
    expect((wrapper.get('#line-number').element as HTMLInputElement).value).toBe('1')
    expect((wrapper.get('#line-timed').element as HTMLInputElement).checked).toBe(false)
    expect(wrapper.get('button:disabled').text()).toBe('Delete')
  })

  it('loads the selected line text, number, and timing controls', async () => {
    const store = LineListStore()
    const selectedLine = {
      id: 4,
      startTime: '',
      endTime: '',
      durationMS: 2400,
      cssClass: 'md',
      text: '<p>Selected row</p>'
    }

    const wrapper = mount(EditBox)
    store.currentLine = selectedLine
    await flushPromises()

    expect((wrapper.get('#line-number').element as HTMLInputElement).value).toBe('4')
    expect((wrapper.get('#line-timed').element as HTMLInputElement).checked).toBe(true)
    expect((wrapper.get('#line-time').element as HTMLInputElement).value).toBe('2400')
    expect(wrapper.get('.ProseMirror').text()).toBe('Selected row')
    expect(wrapper.findAll('button').find((button) => button.text() === 'Delete')?.attributes('disabled')).toBeUndefined()
  })

  it('saves edited text and timing into the selected store line', async () => {
    const store = LineListStore()
    store.lineList.text = [{
      id: 2,
      startTime: 'start',
      endTime: 'end',
      durationMS: 1200,
      cssClass: 'md',
      text: '<p>Before</p>'
    }]
    store.currentLine = store.lineList.text[0]

    const wrapper = mount(EditBox)
    await flushPromises()
    await wrapper.get('#line-time').setValue('3600')
    const saveButton = wrapper.findAll('button').find((button) => button.text() === 'Save')
    await saveButton?.trigger('click')

    expect(store.lineList.text).toHaveLength(1)
    expect(store.lineList.text[0]).toMatchObject({
      id: 2,
      startTime: '00:00:00.000',
      endTime: '00:00:03.600',
      durationMS: 3600,
      cssClass: 'md',
      text: '<p style="text-align: center;">Before</p>'
    })
  })

  it('adds a line and selects the next blank line, treating zero duration as untimed', async () => {
    const store = LineListStore()
    const wrapper = mount(EditBox)
    await flushPromises()

    await wrapper.get('#line-number').setValue('1')
    const htmlModeButton = wrapper.findAll('button').find((button) => button.text() === 'Edit as HTML')
    await htmlModeButton?.trigger('click')
    await wrapper.get('textarea[aria-label="HTML source"]').setValue('<p>New row</p>')
    await wrapper.get('#line-timed').setValue(true)
    await wrapper.get('#line-time').setValue('1')
    await wrapper.get('#line-time').setValue('0')
    const saveButton = wrapper.findAll('button').find((button) => button.text() === 'Save')
    await saveButton?.trigger('click')

    expect(store.lineList.text).toHaveLength(1)
    expect(store.lineList.text[0]).toMatchObject({
      id: 1,
      startTime: '00:00:00.000',
      endTime: '00:00:00.000',
      durationMS: 0,
      text: '<p>New row</p>'
    })
    expect(store.currentLine).toBeNull()
    expect((wrapper.get('#line-number').element as HTMLInputElement).value).toBe('2')
    expect(wrapper.get('.ProseMirror').text()).toBe('')
    expect(wrapper.findAll('button').find((button) => button.text() === 'Delete')?.attributes('disabled')).toBeDefined()
  })

  it('requires confirmation to delete and selects the blank row after deleting the last line', async () => {
    const store = LineListStore()
    store.lineList.text = [{
      id: 1,
      startTime: '',
      endTime: '',
      durationMS: 0,
      cssClass: '',
      text: '<p>Remove me</p>'
    }]
    store.currentLine = store.lineList.text[0]

    const wrapper = mount(EditBox)
    await flushPromises()
    const deleteButton = wrapper.findAll('button').find((button) => button.text() === 'Delete')
    await deleteButton?.trigger('click')

    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(true)
    expect(store.lineList.text).toHaveLength(1)
    await wrapper.get('[role="alertdialog"] button').trigger('click')
    expect(store.lineList.text).toHaveLength(1)

    await deleteButton?.trigger('click')
    const confirmButton = wrapper.findAll('[role="alertdialog"] button').find((button) => button.text() === 'Delete')
    await confirmButton?.trigger('click')
    expect(store.lineList.text).toHaveLength(0)
    expect(store.currentLine).toBeNull()
    expect(wrapper.find('[role="alertdialog"]').exists()).toBe(false)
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

  it('cycles text alignment from the default center through right, justified, and left', async () => {
    const wrapper = mount(EditBox)
    await flushPromises()

    const htmlModeButton = wrapper.findAll('button').find((button) => button.text() === 'Edit as HTML')
    await htmlModeButton?.trigger('click')
    await wrapper.get('textarea[aria-label="HTML source"]').setValue('<p>Aligned text</p>')
    await htmlModeButton?.trigger('click')
    await flushPromises()

    expect(wrapper.get('button[aria-label="Cycle text alignment"]').attributes('data-alignment')).toBe('center')
    const paragraph = wrapper.get('.ProseMirror p')
    expect(paragraph.attributes('style')).toContain('text-align: center')

    for (const alignment of ['right', 'justify', 'left', 'center']) {
      await wrapper.get('button[aria-label="Cycle text alignment"]').trigger('click')
      expect(wrapper.get('.ProseMirror p').attributes('style')).toContain(`text-align: ${alignment}`)
      expect(wrapper.get('button[aria-label="Cycle text alignment"]').attributes('data-alignment')).toBe(alignment)
    }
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
