import './mocks/obsidian'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { MockTFile, MockTFolder } from './mocks/obsidian'
import { moment } from 'obsidian'
import { DEFAULT_SETTINGS } from '../src/types'
import { t } from '../src/i18n'

// Keep the real Palette routing and async suggestion logic; stub only its UI host.
class ModalHost {
  inputEl = { value: '', closest: () => null }
  scope = {
    register: (mods: string[], key: string, callback: Function) => {
      this.handlers.set([...mods, key].join('+'), callback)
    },
  }
  handlers = new Map<string, Function>()
  instructions: { command: string; purpose: string }[] = []
  constructor(public app: unknown) {}
  setPlaceholder() {}
  setInstructions(value: typeof this.instructions) {
    this.instructions = value
  }
  close() {}
}
Object.assign(require.cache['obsidian']!.exports, {
  SuggestModal: ModalHost,
  Modal: ModalHost,
  AbstractInputSuggest: class {},
  setIcon: () => {},
})
const { UniversalPalette } = require('../src/ui/UniversalPalette')

describe('Palette mobile keyboard control', () => {
  it('does not create the dismiss control when disabled', () => {
    const palette = new UniversalPalette(
      {},
      { ...DEFAULT_SETTINGS, showMobileKeyboardDismiss: false },
      {},
      [],
    )
    palette.inputEl.closest = () => assert.fail('Disabled control must not be created')
    palette.setupMobileKeyboardDismiss()
    assert.equal(palette.mobileKeyboardButton, null)
  })

  it('sits beside the input, dismisses without closing the Palette, and cleans up', () => {
    const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')
    const documentMock = { activeElement: null as unknown }
    Object.defineProperty(globalThis, 'document', { configurable: true, value: documentMock })
    try {
      const handlers = new Map<string, (event: any) => void>()
      const inputHandlers = new Map<string, () => void>()
      const button = {
        hidden: false,
        addEventListener: (name: string, fn: (event: any) => void) => handlers.set(name, fn),
        remove: () => {
          removed = true
        },
      }
      let removed = false
      const close = {}
      let insertedBefore: unknown
      const container = {
        createEl: () => button,
        querySelector: () => close,
        insertBefore: (_button: unknown, target: unknown) => {
          insertedBefore = target
        },
      }
      const palette = new UniversalPalette({}, DEFAULT_SETTINGS, {}, [])
      let closed = false
      palette.close = () => {
        closed = true
      }
      Object.assign(palette.inputEl, {
        disabled: false,
        closest: () => container,
        addEventListener: (name: string, fn: () => void) => inputHandlers.set(name, fn),
        removeEventListener: (name: string) => inputHandlers.delete(name),
        blur: () => {
          documentMock.activeElement = null
          inputHandlers.get('blur')?.()
        },
      })
      documentMock.activeElement = palette.inputEl
      palette.setupMobileKeyboardDismiss()
      assert.equal(insertedBefore, close)
      assert.equal(button.hidden, false)
      for (const eventName of ['touchstart', 'pointerdown', 'click']) {
        documentMock.activeElement = palette.inputEl
        inputHandlers.get('focus')!()
        assert.equal(button.hidden, false)
        let prevented = false
        handlers.get(eventName)!({
          preventDefault: () => {
            prevented = true
          },
        })
        assert.equal(button.hidden, true, `${eventName} must dismiss immediately`)
        assert.equal(documentMock.activeElement, null)
        assert.equal(closed, false)
        if (eventName !== 'click') assert.equal(prevented, true)
      }
      palette.removeMobileKeyboardDismiss()
      assert.equal(removed, true)
      assert.equal(inputHandlers.size, 0)
    } finally {
      if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument)
      else Reflect.deleteProperty(globalThis, 'document')
    }
  })
})

describe('Palette date-query creation shortcuts', () => {
  it('shows a recoverable settings error for an invalid yearly format without creating a note', async () => {
    let writes = 0
    const app = {
      vault: {
        getAbstractFileByPath: () => null,
        create: async () => {
          writes++
        },
      },
    }
    const palette = new UniversalPalette(
      app,
      {
        ...DEFAULT_SETTINGS,
        confirmPeriodicNoteCreation: false,
        calendarUsePeriodicNotes: false,
        calendarYearlyFormat: 'GGGG',
      },
      { searchCombinedSpecialWithContent: async () => [] },
      [],
    )
    palette.disposeBaseRender = () => {}
    palette.renderActiveSpecialQueryInput = () => {}
    palette.inputEl.value = '@thisYear'
    const items = await palette.getSuggestions('@thisYear')
    assert.equal(items[0].id, 'period-query-error')
    assert.deepEqual(
      palette.instructions.map((entry: { purpose: string }) => entry.purpose),
      ['back', 'dismiss'],
    )
    palette.close = () => assert.fail('Error selection must not dismiss the Palette')
    palette.selectSuggestion(items[0], {})
    assert.equal(writes, 0)
  })

  for (const query of ['@today', '@yesterday', '@thisWeek', '@thisYear']) {
    for (const [shortcut, target] of [
      ['Enter', false],
      ['Mod+Enter', 'tab'],
      ['Shift+Enter', 'split'],
      ['Mod+Shift+Enter', 'split'],
    ] as const) {
      it(`${query} creates in the requested destination with ${shortcut}`, async () => {
        const files = new Map<string, MockTFile | MockTFolder>()
        files.set('Templates/Weekly.md', new MockTFile('Templates/Weekly.md'))
        files.set('Templates/Yearly.md', new MockTFile('Templates/Yearly.md'))
        const contents = new Map<string, string>()
        const opened: unknown[][] = []
        const app = {
          vault: {
            configDir: '.obsidian',
            adapter: {
              exists: async () => true,
              read: async () => JSON.stringify({ folder: 'Daily', format: 'YYYY-MM-DD' }),
            },
            getAbstractFileByPath: (path: string) => files.get(path),
            createFolder: async (path: string) => {
              files.set(path, new MockTFolder(path))
            },
            read: async () => '# {{title}}\n{{date:YYYY-MM-DD}}',
            create: async (path: string, content: string) => {
              const file = new MockTFile(path)
              files.set(path, file)
              contents.set(path, content)
              return file
            },
          },
          workspace: {
            getLeaf: (...args: unknown[]) => ({
              openFile: async (file: MockTFile) => {
                opened.push([...args, file.path])
              },
            }),
          },
        }
        const settings = {
          ...DEFAULT_SETTINGS,
          confirmPeriodicNoteCreation: false,
          calendarUsePeriodicNotes: false,
          calendarWeeklyFolder: 'Weekly',
          calendarWeeklyFormat: 'GGGG/[W]WW',
          calendarWeeklyTemplate: 'Templates/Weekly',
          calendarYearlyFolder: 'Yearly',
          calendarYearlyFormat: 'YYYY/[Goals]',
          calendarYearlyTemplate: 'Templates/Yearly',
        }
        const palette = new UniversalPalette(
          app,
          settings,
          { searchCombinedSpecialWithContent: async () => [] },
          [],
        )
        palette.disposeBaseRender = () => {}
        palette.renderActiveSpecialQueryInput = () => {}
        palette.inputEl.value = query
        const items = await palette.getSuggestions(query)
        assert.equal(items[0].type, 'create')
        assert.deepEqual(
          palette.instructions.map((entry: { purpose: string }) => entry.purpose),
          ['create', 'create in a new tab', 'create in split view', 'back', 'dismiss'],
        )
        palette.chooser = { values: items, selectedItem: 0 }
        if (shortcut === 'Enter') palette.onChooseSuggestion(items[0], {})
        else assert.equal(palette.handlers.get(shortcut)({ preventDefault() {} }), false)
        await new Promise((resolve) => setImmediate(resolve))
        assert.equal(opened.length, 1)
        assert.deepEqual(
          opened[0].slice(0, -1),
          target === 'split' ? ['split', 'vertical'] : [target],
        )
        assert.equal(opened[0][opened[0].length - 1], items[0].description)

        if (query === '@thisWeek') {
          assert.equal(
            items[0].description,
            `Weekly/${moment().format('GGGG')}/W${moment().format('WW')}.md`,
          )
          assert.ok(
            contents
              .get(items[0].description)
              ?.includes(moment().startOf('isoWeek').format('YYYY-MM-DD')),
          )
        }
        if (query === '@thisYear') {
          assert.equal(items[0].description, `Yearly/${moment().format('YYYY')}/Goals.md`)
          assert.equal(
            contents.get(items[0].description),
            `# Goals\n${moment().format('YYYY')}-01-01`,
          )
        }
        // Refreshing the query after creation must restore the open labels.
        await palette.getSuggestions(query)
        assert.equal(palette.instructions[1].purpose, 'open in a new tab')
      })
    }
  }
})

describe('Palette atomic special-query Backspace', () => {
  function host(value: string, caret = value.length) {
    const palette = new UniversalPalette(
      {},
      {
        ...DEFAULT_SETTINGS,
        confirmPeriodicNoteCreation: false,
        customSpecialSearches: [
          { id: 'custom', identifier: '@bookshelf', mode: 'base', hidden: false },
        ],
      },
      {},
      [],
    )
    Object.assign(palette.inputEl, {
      value,
      selectionStart: caret,
      selectionEnd: caret,
      setSelectionRange(start: number, end: number) {
        this.selectionStart = start
        this.selectionEnd = end
      },
    })
    let refreshes = 0
    palette.refreshSuggestions = () => {
      refreshes++
    }
    const event = { key: 'Backspace', preventDefault() {}, stopImmediatePropagation() {} }
    return { palette, event, refreshes: () => refreshes }
  }

  for (const token of [
    '@today',
    '@yesterday',
    '@calendar',
    '@thisWeek',
    '@thisYear',
    '@recentlyOpened',
    '@fleeting',
    '@permanent',
    '@recent',
    '@untagged',
    '@docs',
    '@images',
    '@task',
    '@todo',
    '@done',
    '@code',
    '@sources',
    '@last30days',
    '@bookshelf',
    '@CALENDAR',
    '@THISWEEK',
  ]) {
    it(`removes ${token} and its separator with one Backspace`, () => {
      const h = host(`${token} `)
      assert.equal(h.palette.removeSpecialQueryBeforeCaret(h.event), true)
      assert.equal(h.palette.inputEl.value, '')
      assert.equal(h.refreshes(), 1)
    })
  }

  it('removes only the query before the caret and preserves remaining filters', () => {
    const h = host('@todo @thisWeek #work plan', '@todo @thisWeek '.length)
    h.palette.selectedTags = ['reading']
    h.palette.excludedTags = ['archive']
    assert.equal(h.palette.removeSpecialQueryBeforeCaret(h.event), true)
    assert.equal(h.palette.inputEl.value, '@todo #work plan')
    assert.deepEqual(h.palette.selectedTags, ['reading'])
    assert.deepEqual(h.palette.excludedTags, ['archive'])
  })

  it('removes one query at a time from a composed prefix', () => {
    const h = host('')
    h.palette.composedQueryPrefix = '@todo @thisWeek '
    assert.equal(h.palette.removeSpecialQueryBeforeCaret(h.event), true)
    assert.equal(h.palette.composedQueryPrefix, '@todo ')
    assert.equal(h.palette.removeSpecialQueryBeforeCaret(h.event), true)
    assert.equal(h.palette.composedQueryPrefix, '')
  })

  it('leaves ordinary typing, incomplete queries, selections, and modified deletion alone', () => {
    for (const [value, caret] of [
      ['@cal', 4],
      ['@todo text', 10],
      ['@todone', 5],
    ] as const) {
      const h = host(value, caret)
      assert.equal(h.palette.removeSpecialQueryBeforeCaret(h.event), false)
      assert.equal(h.palette.inputEl.value, value)
    }
    for (const change of [
      { ctrlKey: true },
      { metaKey: true },
      { altKey: true },
      { shiftKey: true },
      { isComposing: true },
    ]) {
      const h = host('@todo')
      assert.equal(h.palette.removeSpecialQueryBeforeCaret({ ...h.event, ...change }), false)
    }
    const h = host('@todo')
    h.palette.inputEl.selectionStart = 0
    assert.equal(h.palette.removeSpecialQueryBeforeCaret(h.event), false)
  })
})

describe('Note report Back shortcut', () => {
  it('keeps Mod+Enter inert in note statistics now that completion lives in the tasks view', () => {
    const palette = new UniversalPalette({}, DEFAULT_SETTINGS, {}, [])
    palette.mode = 'statistics'
    assert.equal(
      palette.handlers.get('Mod+Enter')({ preventDefault: () => assert.fail('No toggle') }),
      false,
    )
  })

  for (const query of ['> note statistics', '> statistics']) {
    it(`${query} returns to usable Palette search and removes report controls`, () => {
      const palette = new UniversalPalette({}, DEFAULT_SETTINGS, {}, [])
      let removedReport = false
      let removedDismiss = false
      const removedClasses: string[] = []
      let refreshed = false
      let focused = false
      palette.mode = 'statistics'
      palette.commandReturnQuery = query
      palette.statisticsHost = {
        remove: () => {
          removedReport = true
        },
      }
      palette.modalEl = {
        removeClass: (...classes: string[]) => removedClasses.push(...classes),
        querySelector: (selector: string) =>
          selector === '.seam-global-maximize'
            ? null
            : {
                remove: () => {
                  removedDismiss = true
                },
              },
      }
      Object.assign(palette.inputEl, {
        value: query,
        disabled: true,
        focus: () => {
          focused = true
        },
      })
      palette.refreshSuggestions = () => {
        refreshed = true
      }
      palette.updateInstructions('')
      assert.deepEqual(
        palette.instructions.map((entry: { purpose: string }) => entry.purpose),
        ['back', 'dismiss'],
      )
      let prevented = false
      assert.equal(
        palette.handlers.get('Mod+[')({
          preventDefault: () => {
            prevented = true
          },
        }),
        false,
      )
      assert.equal(prevented && removedReport && removedDismiss && refreshed && focused, true)
      assert.ok(removedClasses.includes('seam-global-maximized'))
      assert.ok(removedClasses.includes('seam-palette-statistics'))
      assert.equal(palette.mode, 'search')
      assert.equal(palette.statisticsHost, null)
      assert.equal(palette.inputEl.disabled, false)
      assert.equal(palette.inputEl.value, query)
    })
  }
  it('preserves normal input editing', () => {
    const palette = new UniversalPalette({}, DEFAULT_SETTINGS, {}, [])
    palette.mode = 'search'
    palette.inputEl.value = 'text'
    assert.equal(palette.handlers.has('Backspace'), false)
  })
})

describe('Combined note statistics title', () => {
  it('uses the current Daily Notes format only for the displayed daily note name', async () => {
    class Element {
      children: Element[] = []
      constructor(
        public tag = '',
        public text = '',
      ) {}
      empty() {
        this.children = []
      }
      addClass() {}
      removeAttribute() {}
      querySelector(tag: string): Element | null {
        for (const child of this.children) {
          if (child.tag === tag) return child
          const nested = child.querySelector(tag)
          if (nested) return nested
        }
        return null
      }
      createEl(tag: string, options: { text?: string } = {}) {
        const child = new Element(tag, options.text ?? '')
        this.children.push(child)
        return child
      }
      createDiv() {
        return this.createEl('div')
      }
      createSpan(options: { text?: string } = {}) {
        return this.createEl('span', options)
      }
    }
    let content = '- [ ] Todo\n- [x] Done'
    let dailySettings = { folder: 'Journal', format: 'YYYY-MM-DD' }
    const app = {
      vault: {
        configDir: '.obsidian',
        adapter: { exists: async () => true, read: async () => JSON.stringify(dailySettings) },
        cachedRead: async () => content,
      },
      workspace: { getActiveViewOfType: () => null },
    }
    const { SearchService } = require('../src/search/SearchService')
    const service = new SearchService(app, DEFAULT_SETTINGS)
    await service.refreshDailyNoteSettings()
    const palette = new UniversalPalette(app, DEFAULT_SETTINGS, service, [])
    const render = async (path: string, hasTasks = true) => {
      const file = Object.assign(new MockTFile(path), { stat: { mtime: 0, ctime: 0 } })
      const host = new Element()
      palette.createReportHost = () => {
        palette.mode = 'statistics'
        palette.statisticsHost = host
        return host
      }
      await palette.showNoteStatistics(file)
      const details = host.children.find((child) => child.tag === 'details') as
        | (Element & {
            open?: boolean
          })
        | undefined
      const hasToggleHint = palette.instructions.some(
        (item: { purpose: string }) => item.purpose === 'toggle task completion',
      )
      // Completion moved to the tasks view, whether or not the note has tasks.
      void hasTasks
      assert.equal(details, undefined)
      assert.equal(hasToggleHint, false)
      assert.equal(host.children.filter((child) => child.tag === 'header').length, 1)
      const header = host.children.find((child) => child.tag === 'header')!
      return {
        heading: header.children.find((child) => child.tag === 'h2')?.text,
        title: header.children.find((child) => child.tag === 'h3')?.text,
        path: header.children.find((child) => child.tag === 'p')?.text,
        original: file.path,
      }
    }
    assert.deepEqual(await render('Journal/2026-11-01.md'), {
      heading: 'Note statistics',
      title: '1 Nov. 2026',
      path: 'Journal/2026-11-01.md',
      original: 'Journal/2026-11-01.md',
    })
    // The format is re-read when opening the report, even after Obsidian settings change.
    dailySettings = { folder: 'Journal', format: 'DD-MM-YYYY' }
    assert.equal((await render('Journal/01-11-2026.md')).title, '1 Nov. 2026')
    assert.equal((await render('Other/01-11-2026.md')).title, '01-11-2026')
    assert.equal((await render('Journal/31-02-2026.md')).title, '31-02-2026')
    content = ''
    assert.equal((await render('Empty.md', false)).title, 'Empty')
    content = 'A note without tasks.'
    assert.equal((await render('No tasks.md', false)).title, 'No tasks')
  })
})

describe('Palette Back shortcut', () => {
  for (const query of ['', 'A typed note title'])
    it(`returns from quick-add with ${query || 'an empty input'}`, () => {
      const palette = new UniversalPalette({}, DEFAULT_SETTINGS, {}, [])
      palette.mode = 'quick-add'
      palette.inputEl.value = query
      palette.inputEl.focus = () => {}
      palette.refreshSuggestions = () => {}
      palette.updateInstructions(query)
      assert.ok(palette.instructions.some((item: { purpose: string }) => item.purpose === 'back'))
      assert.equal(palette.handlers.has('Backspace'), false)
      assert.equal(palette.handlers.get('Mod+[')({ preventDefault() {} }), false)
      assert.equal(palette.mode, 'search')
      assert.equal(palette.inputEl.value, '')
    })
})

describe('Note tasks view', () => {
  const setup = () => {
    const palette = new UniversalPalette({}, DEFAULT_SETTINGS, {}, [])
    const classes = new Set<string>()
    palette.modalEl = {
      toggleClass: (name: string, on: boolean) => (on ? classes.add(name) : classes.delete(name)),
      removeClass: (...names: string[]) => names.forEach((name) => classes.delete(name)),
    }
    palette.inputEl.setAttribute = () => {}
    palette.mode = 'tasks'
    palette.tasksFile = new MockTFile('Plan.md')
    palette.setNoteTasks([
      { line: 0, status: ' ', text: 'Write spec', statusOffset: 3 },
      { line: 1, status: 'x', text: 'Review sdd', statusOffset: 3 },
    ])
    return { palette, classes }
  }
  const key = (key: string, extra: Partial<KeyboardEvent> = {}) =>
    ({ key, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, ...extra }) as never
  const mod = process.platform === 'darwin' ? { metaKey: true } : { ctrlKey: true }
  const purposes = (palette: { instructions: { purpose: string }[] }) =>
    palette.instructions.map((item) => item.purpose)

  it('lists tasks in order, filters them, and keeps default hints plus Edit', () => {
    const { palette } = setup()
    assert.deepEqual(
      palette.getSuggestions('').map((item: { title: string }) => item.title),
      ['Write spec', 'Review sdd'],
    )
    assert.deepEqual(
      palette.getSuggestions('"sdd"').map((item: { title: string }) => item.title),
      ['Review sdd'],
    )
    palette.updateInstructions('')
    assert.deepEqual(purposes(palette), ['navigate', 'select', 'edit', 'back', 'dismiss'])
  })

  it('enters Edit mode, captures status keys, and leaves other typing alone', () => {
    const { palette, classes } = setup()
    const queued: [string, string][] = []
    palette.queueTaskStatus = (id: string, status: string) => queued.push([id, status])
    palette.getSelectedItem = () => palette.taskItems[1]
    assert.equal(palette.handleTaskKey(key('x')), false, 'Standard mode keeps filtering')
    assert.equal(palette.handleTaskKey(key('e', mod)), true)
    assert.equal(palette.taskEditMode, true)
    assert.equal(palette.inputEl.readOnly, true)
    assert.ok(classes.has('seam-palette-tasks-editing'))
    assert.deepEqual(purposes(palette), [
      'navigate',
      'select',
      'complete',
      'cancel',
      'move',
      'schedule',
      'exit edit',
      'back',
      'dismiss',
    ])
    for (const status of ['x', 'X', '-', '>', '<'])
      assert.equal(palette.handleTaskKey(key(status)), true)
    assert.equal(palette.handleTaskKey(key('a')), false)
    assert.equal(palette.handleTaskKey(key('x', mod)), false)
    assert.deepEqual(queued, [
      ['task-1', 'x'],
      ['task-1', 'x'],
      ['task-1', '-'],
      ['task-1', '>'],
      ['task-1', '<'],
    ])
    palette.handleTaskKey(key('e', mod))
    assert.equal(palette.taskEditMode, false)
    assert.equal(palette.inputEl.readOnly, false)
  })

  it('jumps to the selected task with Enter in both modes', () => {
    const { palette } = setup()
    const jumped: string[] = []
    palette.jumpToTask = (item: { id: string }) => jumped.push(item.id)
    palette.selectSuggestion(palette.taskItems[0], {})
    palette.taskEditMode = true
    palette.selectSuggestion(palette.taskItems[1], {})
    assert.deepEqual(jumped, ['task-0', 'task-1'])
  })

  it('toggles the completion summary with Mod+Enter and shows its hint only with tasks', () => {
    const { palette } = setup()
    const host = { hidden: true, hasChildNodes: () => true }
    palette.taskCompletionHost = host
    palette.handlers.get('Mod+Enter')({ preventDefault() {} })
    assert.equal(host.hidden, false)
    palette.handlers.get('Mod+Enter')({ preventDefault() {} })
    assert.equal(host.hidden, true)
    palette.updateInstructions('')
    assert.ok(purposes(palette).includes('toggle task completion'))
    host.hasChildNodes = () => false
    palette.updateInstructions('')
    assert.equal(purposes(palette).includes('toggle task completion'), false)
  })
})

describe('Create a note from filtered searches without results', () => {
  const notices: string[] = []
  require.cache['obsidian']!.exports.Notice ??= class {
    constructor(message: string) {
      notices.push(message)
    }
  }
  const setup = () => {
    const created: { path: string; tags?: unknown }[] = []
    const opened: string[] = []
    const app = {
      vault: {
        getAbstractFileByPath: (path: string) =>
          path === 'Fleeting' || path === 'Projects' || path === 'Fleeting/Taken.md' ? {} : null,
        createFolder: async () => {},
        create: async (path: string) => {
          created.push({ path })
          return { path }
        },
      },
      fileManager: {
        processFrontMatter: async (_file: unknown, fn: (data: Record<string, unknown>) => void) => {
          const data: Record<string, unknown> = {}
          fn(data)
          created[created.length - 1].tags = data.tags
        },
      },
      workspace: {
        getLeaf: () => ({ openFile: async (file: { path: string }) => opened.push(file.path) }),
      },
    }
    const palette = new UniversalPalette(app, DEFAULT_SETTINGS, {}, [])
    palette.updateInstructions = () => {}
    return { palette, created, opened }
  }

  it('offers the typed text with chip tags and creates a matching note in Fleeting', async () => {
    const { palette, created, opened } = setup()
    const [item] = palette.withFilteredCreateSuggestion(
      [],
      '#projects/idea !#archived A new project for the house',
    )
    assert.equal(item.type, 'create')
    assert.equal(item.title, t().paletteCreateNoteTitle('A new project for the house'))
    assert.equal(item.description, 'Fleeting #projects/idea')
    assert.equal(palette.createSuggestionActive, true)
    await item.action()
    assert.deepEqual(created, [
      { path: 'Fleeting/A new project for the house.md', tags: ['projects/idea'] },
    ])
    assert.deepEqual(opened, ['Fleeting/A new project for the house.md'])
  })

  it('uses a folder filter, quoted titles, the first OR branch, and numbered conflicts', async () => {
    const { palette, created } = setup()
    const [inFolder] = palette.withFilteredCreateSuggestion([], '/Projects #a || #b "Plan - v2"')
    assert.equal(inFolder.description, 'Projects #a')
    await inFolder.action()
    const [taken] = palette.withFilteredCreateSuggestion([], '#x Taken')
    await taken.action()
    assert.deepEqual(
      created.map((entry) => entry.path),
      ['Projects/Plan - v2.md', 'Fleeting/Taken 1.md'],
    )
  })

  it('stays out of the way when there are results or no text to use as a title', () => {
    const { palette } = setup()
    const result = [{ id: 'n', title: 'Note', description: '', type: 'note' }]
    assert.equal(palette.withFilteredCreateSuggestion(result, '#tag text'), result)
    assert.deepEqual(palette.withFilteredCreateSuggestion([], '#tag /Projects'), [])
  })

  it('creates Permanent notes for @permanent and keeps custom query filters', () => {
    const { palette } = setup()
    const permanent = palette.filteredCreateSuggestion('Idea', '', DEFAULT_SETTINGS.permanentFolder)
    assert.equal(permanent.description, DEFAULT_SETTINGS.permanentFolder)
    const custom = palette.customSearchCreateSuggestion(
      { id: 'c1', identifier: '@ideas', filterQuery: '#projects/idea', mode: 'tags' },
      'House',
    )
    assert.equal(custom.customSearchId, 'c1')
    assert.equal(custom.description, 'Fleeting #projects/idea')
  })
})
