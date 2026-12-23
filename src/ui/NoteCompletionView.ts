import { detectLocale, t } from '../i18n'
import { NoteCompletion } from '../statistics/NoteCompletion'

/** One compact line above the task list: percentage, progress, and the remaining work. */
export function renderNoteCompletion(host: HTMLElement, report: NoteCompletion): void {
  host.empty()
  if (!report.total) return
  const percent = new Intl.NumberFormat(detectLocale(), { style: 'percent' }).format(
    report.percent / 100,
  )
  const number = new Intl.NumberFormat(detectLocale())
  const row = host.createDiv({ cls: 'seam-note-completion-row' })
  row.createSpan({ cls: 'seam-note-completion-percent', text: percent })
  row.createEl('progress', {
    cls: 'seam-note-completion-bar',
    attr: {
      max: '100',
      value: String(report.percent),
      'aria-label': t().completionTitle,
      'aria-valuetext': percent,
    },
  })
  const details = [
    t().completionDoneOf(number.format(report.completed), number.format(report.total)),
    ...(report.unfinished ? [t().completionOpenCount(number.format(report.unfinished))] : []),
    ...(report.partial ? [t().completionPartialCount(number.format(report.partial))] : []),
  ]
  row.createSpan({ cls: 'seam-note-completion-details', text: details.join(' · ') })
}
