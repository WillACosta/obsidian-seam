import { App, MarkdownView, TFile } from 'obsidian'
import { NoteTask, parseNoteTasks, readNoteContent } from '../statistics/NoteCompletion'

/** Statuses the tasks view can set from Edit mode, keyed by the shortcut character. */
export const TASK_STATUS_SHORTCUTS: Readonly<Record<string, string>> = {
  x: 'x',
  X: 'x',
  '-': '-',
  '>': '>',
  '<': '<',
}

export async function readNoteTasks(app: App, file: TFile): Promise<NoteTask[]> {
  return parseNoteTasks(await readNoteContent(app, file))
}

/** Pressing the shortcut for the current status reopens the task. */
export function nextTaskStatus(current: string, requested: string): string {
  return current.toLowerCase() === requested.toLowerCase() ? ' ' : requested
}

/** Replaces one checkbox status, or returns null when the note no longer matches the task. */
export function replaceTaskStatus(content: string, task: NoteTask, status: string): string | null {
  if (task.statusOffset < 0 || status.length !== 1) return null
  let start = 0
  for (let line = 0; line < task.line; line++) {
    start = content.indexOf('\n', start)
    if (start < 0) return null
    start++
  }
  const index = start + task.statusOffset
  const end = content.indexOf('\n', start)
  if ((end >= 0 && index >= end) || content[index - 1] !== '[' || content[index] !== task.status)
    return null
  return content.slice(0, index) + status + content.slice(index + 1)
}

/**
 * Writes through the open editor when it shows this note, so unsaved text and undo history stay
 * intact; otherwise edits the file atomically. Returns the updated content, or null when stale.
 */
export async function setTaskStatus(
  app: App,
  file: TFile,
  task: NoteTask,
  status: string,
): Promise<string | null> {
  const view = app.workspace.getActiveViewOfType(MarkdownView)
  if (view?.file?.path === file.path && view.getMode() === 'source') {
    const editor = view.editor
    if (task.line >= editor.lineCount()) return null
    const updated = replaceTaskStatus(editor.getLine(task.line), { ...task, line: 0 }, status)
    if (updated === null) return null
    editor.replaceRange(
      status,
      { line: task.line, ch: task.statusOffset },
      { line: task.line, ch: task.statusOffset + 1 },
    )
    return editor.getValue()
  }
  let changed = false
  const content = await app.vault.process(file, (data) => {
    const updated = replaceTaskStatus(data, task, status)
    if (updated === null) return data
    changed = true
    return updated
  })
  return changed ? content : null
}

/** Opens the note at the task's line, like an outline heading. */
export async function openNoteTask(app: App, file: TFile, task: NoteTask): Promise<void> {
  await app.workspace.getLeaf(false).openFile(file, {
    active: true,
    eState: { line: task.line, focus: true },
  })
}
