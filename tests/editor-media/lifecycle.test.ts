import '../mocks/obsidian'
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { DEFAULT_EDITOR_MEDIA } from '../../src/editor-media/settings'
import {
  canPreviewPaste,
  isPlainPasteShortcut,
  selectedPreviewUrl,
} from '../../src/editor-media/core'

// Load CodeMirror before installing the minimal document used by this lifecycle test.
require('@codemirror/language')
const blocks = new Map<string, unknown>()
let postProcessors = 0
let extensions = 0
let listeners = 0
let observers = 0
const callbacks: (() => void)[] = []
const domHandlers: { name: string; handler: (event: never) => void }[] = []
const obsidian = require('obsidian')
obsidian.Modal = class {}
obsidian.MarkdownView = class {}
obsidian.Plugin = class {
  app: unknown
  manifest: unknown
  cleanups: (() => void)[] = []
  constructor(app: unknown, manifest: unknown) {
    this.app = app
    this.manifest = manifest
  }
  register(fn: () => void) {
    this.cleanups.push(fn)
  }
  registerMarkdownCodeBlockProcessor(name: string, handler: unknown) {
    blocks.set(name, handler)
    this.register(() => blocks.delete(name))
  }
  registerMarkdownPostProcessor() {
    postProcessors++
    this.register(() => postProcessors--)
  }
  registerEditorExtension() {
    extensions++
    this.register(() => extensions--)
  }
  registerEvent() {
    listeners++
    this.register(() => listeners--)
  }
  registerDomEvent(_target: unknown, name: string, handler: (event: never) => void) {
    listeners++
    domHandlers.push({ name, handler })
    this.register(() => {
      listeners--
      domHandlers.splice(
        domHandlers.findIndex((entry) => entry.handler === handler),
        1,
      )
    })
  }
  unload() {
    this.onunload()
    for (const fn of this.cleanups.reverse()) fn()
  }
}
Object.assign(globalThis, {
  document: { body: { classList: { toggle() {}, remove() {} } }, querySelectorAll: () => [] },
  MutationObserver: class {
    observe() {
      observers++
    }
    disconnect() {
      observers--
    }
  },
})
const { EditorMedia } = require('../../src/editor-media/EditorMedia')
const owner = {
  app: {
    vault: { adapter: {}, on() {} },
    workspace: {
      onLayoutReady: (fn: () => void) => callbacks.push(fn),
      on() {},
      getActiveViewOfType: () => ({}),
    },
  },
  manifest: { id: 'seam', dir: '.obsidian/plugins/seam' },
}

test('all disabled features register no renderer, extension, observer, or vault listener', () => {
  const feature = new EditorMedia(owner, () => ({
    previews: false,
    captions: false,
    layouts: false,
    folding: false,
    autoSort: false,
    completed: false,
  }))
  feature.onload()
  assert.equal(blocks.size, 0)
  assert.equal(postProcessors + extensions + listeners + observers, 0)
  assert.deepEqual(feature.paletteItems(), [])
  feature.unload()
})

test('enabled renderers and listeners belong to Seam and are removed on unload', () => {
  const feature = new EditorMedia(owner, () => ({
    ...DEFAULT_EDITOR_MEDIA,
    previews: true,
    autoSort: true,
  }))
  feature.onload()
  assert.deepEqual([...blocks.keys()].sort(), ['seam-embed', 'seam-layout'])
  assert.equal(observers, 1)
  assert.equal(extensions, 1)
  assert.ok(listeners > 0)
  const items = feature.paletteItems()
  assert.equal(items.length, 4)
  assert.ok(
    items.every((item: { shortcutCommandId: string }) =>
      item.shortcutCommandId.startsWith('seam:'),
    ),
  )
  assert.ok(items.every((item: { id: string }) => !item.id.startsWith('utility:')))
  feature.unload()
  assert.equal(blocks.size, 0)
  assert.equal(postProcessors + extensions + listeners + observers, 0)
  // Deferred startup work from a removed module must not read the vault.
  for (const callback of callbacks) callback()
})

test('pasting a single URL inserts a preview and respects the paste setting', () => {
  const handlers = new Map<string, (...args: never[]) => void>()
  const settings = { ...DEFAULT_EDITOR_MEDIA, captions: false, layouts: false, folding: false }
  const localOwner = {
    ...owner,
    app: {
      ...owner.app,
      workspace: {
        ...owner.app.workspace,
        on: (name: string, callback: (...args: never[]) => void) => handlers.set(name, callback),
      },
    },
  }
  const feature = new EditorMedia(localOwner, () => settings)
  feature.onload()
  let inserted = ''
  let prevented = false
  const editor = {
    getCursor: () => ({ line: 0, ch: 7 }),
    getLine: () => 'Before after',
    getValue: () => 'Before after',
    replaceSelection: (value: string) => (inserted = value),
  }
  const paste = (text: string) => {
    prevented = false
    handlers.get('editor-paste')!(
      { clipboardData: { getData: () => text }, preventDefault: () => (prevented = true) } as never,
      editor as never,
    )
  }
  paste('https://example.com/path')
  assert.equal(prevented, true)
  assert.match(inserted, /^\n```seam-embed\n/)
  assert.match(inserted, /https:\/\/example\.com\/path/)
  assert.ok(inserted.endsWith('```\n\n'))
  paste('Some text https://example.com')
  assert.equal(prevented, false)
  // Cmd/Ctrl+Shift+V leaves the URL to the editor's own plain paste, once.
  inserted = ''
  const keydown = domHandlers.find((entry) => entry.name === 'keydown')!.handler
  const mod = obsidian.Platform.isMacOS ? { metaKey: true } : { ctrlKey: true }
  keydown({ key: 'V', code: 'KeyV', shiftKey: true, altKey: false, ...mod } as never)
  paste('https://example.com/raw')
  assert.equal(prevented, false)
  assert.equal(inserted, '')
  paste('https://example.com/next')
  assert.equal(prevented, true)
  settings.previewPaste = false
  paste('https://example.com')
  assert.equal(prevented, false)
  feature.unload()
})

test('automatic conversion accepts only single URLs outside literal code and frontmatter', () => {
  assert.equal(selectedPreviewUrl('https://example.com/a'), 'https://example.com/a')
  assert.equal(selectedPreviewUrl('https://example.com/a\nhttps://example.com/b'), null)
  assert.equal(selectedPreviewUrl('javascript:alert(1)'), null)
  assert.equal(canPreviewPaste('---\ntitle: ', 1, 7), false)
  assert.equal(canPreviewPaste('```js\nconst x = ', 1, 10), false)
  assert.equal(canPreviewPaste('`some code ', 0, 11), false)
  assert.equal(canPreviewPaste('```js\nx\n```\nNormal ', 3, 7), true)
})

test('the plain paste shortcut needs the platform modifier with Shift and V', () => {
  const key = (extra: Partial<KeyboardEvent>) =>
    ({
      key: 'v',
      code: 'KeyV',
      metaKey: false,
      ctrlKey: false,
      shiftKey: true,
      altKey: false,
      ...extra,
    }) as KeyboardEvent
  assert.equal(isPlainPasteShortcut(key({ metaKey: true }), true), true)
  assert.equal(isPlainPasteShortcut(key({ ctrlKey: true }), false), true)
  assert.equal(isPlainPasteShortcut(key({ ctrlKey: true }), true), false)
  assert.equal(isPlainPasteShortcut(key({ metaKey: true, shiftKey: false }), true), false)
  assert.equal(isPlainPasteShortcut(key({ metaKey: true, altKey: true }), true), false)
  // Non-Latin layouts report another character but the same physical key.
  assert.equal(isPlainPasteShortcut(key({ metaKey: true, key: 'м' }), true), true)
})
