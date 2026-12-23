import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { DEFAULT_EDITOR_MEDIA, readEditorMediaSettings } from '../../src/editor-media/settings'

test('URL preview entry points are enabled by default while task movement remains opt-in', () => {
  const settings = readEditorMediaSettings(undefined)
  assert.equal(settings.previews, true)
  assert.equal(settings.previewPaste, true)
  assert.equal(settings.previewMenu, true)
  assert.equal(settings.previewSuggest, true)
  assert.equal(settings.previewSelection, true)
  assert.equal(settings.autoSort, false)
  assert.equal(settings.layouts, true)
  settings.layouts = false
  assert.equal(DEFAULT_EDITOR_MEDIA.layouts, true)
})

test('editor and media settings retain explicit opt-outs and reject non-boolean saved values', () => {
  assert.deepEqual(
    readEditorMediaSettings({
      captions: false,
      layouts: false,
      previews: false,
      previewPaste: false,
      folding: 'false',
      autoSort: 1,
      completed: null,
    }),
    {
      ...DEFAULT_EDITOR_MEDIA,
      captions: false,
      layouts: false,
      previews: false,
      previewPaste: false,
    },
  )
  assert.deepEqual(readEditorMediaSettings(null), DEFAULT_EDITOR_MEDIA)
})
