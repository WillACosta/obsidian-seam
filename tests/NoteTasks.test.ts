import './mocks/obsidian'
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { MockTFile } from './mocks/obsidian'
import { countNoteTasks, parseNoteTasks } from '../src/statistics/NoteCompletion'
import { nextTaskStatus, replaceTaskStatus, setTaskStatus } from '../src/tasks/NoteTasks'

describe('Note tasks', () => {
  const note = [
    '---',
    'tags: [x]',
    '---',
    '- [ ] First',
    '  - [x] Nested',
    '```',
    '- [ ] In code',
    '```',
    '> - [-] Quoted',
    '1. [>] Ordered',
    '- [<] Scheduled',
    '- plain item',
  ].join('\n')

  it('lists tasks in document order with their lines and status offsets', () => {
    assert.deepEqual(
      parseNoteTasks(note).map(({ line, status, text, statusOffset }) => [
        line,
        status,
        text,
        statusOffset,
      ]),
      [
        [3, ' ', 'First', 3],
        [4, 'x', 'Nested', 5],
        [8, '-', 'Quoted', 5],
        [9, '>', 'Ordered', 4],
        [10, '<', 'Scheduled', 3],
      ],
    )
  })

  it('keeps completion counts identical to the task list', () => {
    assert.deepEqual(countNoteTasks(note), {
      total: 4,
      unfinished: 1,
      partial: 0,
      completed: 3,
      percent: 75,
    })
  })

  it('marks tasks hidden behind an inline comment as read-only', () => {
    const [task] = parseNoteTasks('<!-- a -->- [ ] Hidden prefix')
    assert.equal(task.statusOffset, -1)
    assert.equal(replaceTaskStatus('<!-- a -->- [ ] Hidden prefix', task, 'x'), null)
  })

  it('toggles back to open when the same status is requested', () => {
    assert.equal(nextTaskStatus(' ', 'x'), 'x')
    assert.equal(nextTaskStatus('X', 'x'), ' ')
    assert.equal(nextTaskStatus('x', '-'), '-')
    assert.equal(nextTaskStatus('<', '<'), ' ')
  })

  it('replaces only the checkbox status and preserves line endings', () => {
    const content = '# T\r\n- [ ] One\r\n- [ ] Two\r\n'
    const [, second] = parseNoteTasks(content)
    assert.equal(replaceTaskStatus(content, second, '>'), '# T\r\n- [ ] One\r\n- [>] Two\r\n')
  })

  it('refuses stale tasks instead of editing the wrong line', () => {
    const [task] = parseNoteTasks('- [ ] One')
    assert.equal(replaceTaskStatus('- [x] One', task, '-'), null)
    assert.equal(replaceTaskStatus('Paragraph\n- [ ] One', task, '-'), null)
    assert.equal(replaceTaskStatus('', { ...task, line: 3 }, '-'), null)
  })

  it('edits closed notes atomically through Vault.process', async () => {
    let data = 'Intro\n- [ ] Task'
    const app = {
      workspace: { getActiveViewOfType: () => null },
      vault: {
        process: async (_file: unknown, fn: (value: string) => string) => (data = fn(data)),
      },
    }
    const file = new MockTFile('Note.md')
    const [task] = parseNoteTasks(data)
    assert.equal(await setTaskStatus(app as never, file as never, task, 'x'), 'Intro\n- [x] Task')
    assert.equal(await setTaskStatus(app as never, file as never, task, '-'), null)
    assert.equal(data, 'Intro\n- [x] Task')
  })

  it('edits the open editor so unsaved text and undo history are kept', async () => {
    const lines = ['- [ ] Task', 'unsaved']
    const editor = {
      lineCount: () => lines.length,
      getLine: (line: number) => lines[line],
      getValue: () => lines.join('\n'),
      replaceRange: (text: string, from: { line: number; ch: number }, to: { ch: number }) => {
        const line = lines[from.line]
        lines[from.line] = line.slice(0, from.ch) + text + line.slice(to.ch)
      },
    }
    const file = new MockTFile('Note.md')
    const app = {
      workspace: {
        getActiveViewOfType: () => ({ file, getMode: () => 'source', editor }),
      },
      vault: { process: () => assert.fail('Use the editor for the active note') },
    }
    const [task] = parseNoteTasks(editor.getValue())
    assert.equal(await setTaskStatus(app as never, file as never, task, '<'), '- [<] Task\nunsaved')
  })
})
